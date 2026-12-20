import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, unlink } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createClient } from '@libsql/client'

const BUSINESS_TABLES = ['songs', 'lyric_versions', 'concerts', 'concert_items']
const SCRIPT_PATH = fileURLToPath(import.meta.url)

function parseArgs(argv) {
  let fromFile = null
  let db = '.data/db/sqlite.db'
  let binding = 'DB'
  let keepDump = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--from-file') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --from-file')
      fromFile = value
    } else if (arg.startsWith('--from-file=')) {
      fromFile = arg.slice('--from-file='.length)
      if (!fromFile) throw new Error('Missing value for --from-file')
    } else if (arg === '--db') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --db')
      db = value
    } else if (arg.startsWith('--db=')) {
      db = arg.slice('--db='.length)
      if (!db) throw new Error('Missing value for --db')
    } else if (arg === '--binding') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --binding')
      binding = value
    } else if (arg.startsWith('--binding=')) {
      binding = arg.slice('--binding='.length)
      if (!binding) throw new Error('Missing value for --binding')
    } else if (arg === '--keep-dump') {
      keepDump = true
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  return {
    fromFile: fromFile ? resolve(process.cwd(), fromFile) : null,
    dbPath: resolve(process.cwd(), db),
    binding,
    keepDump,
  }
}

function runWranglerExport(binding, dumpPath) {
  const wranglerJs = resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js')
  const exportArgs = ['d1', 'export', binding, '--remote', '--output', dumpPath]

  let result
  if (existsSync(wranglerJs)) {
    result = spawnSync(process.execPath, [wranglerJs, ...exportArgs], {
      stdio: 'inherit',
    })
  } else {
    const pnpmCmd = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
    result = spawnSync(pnpmCmd, ['exec', 'wrangler', ...exportArgs], {
      stdio: 'inherit',
      shell: process.platform === 'win32',
    })
  }

  if (result.error) {
    throw new Error(`Failed to execute wrangler export: ${result.error.message}`)
  }
  if (result.status !== 0) {
    throw new Error(`wrangler d1 export exited with code ${result.status ?? 'unknown'}`)
  }
}

function cleanD1DumpSql(rawSql) {
  return rawSql
    .replace(/^\uFEFF/, '')
    .replace(
      /^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["'`]?_cf_KV["'`]?\b[^;]*;\s*\r?\n?/gim,
      ''
    )
    .replace(/^\s*INSERT\s+(?:OR\s+\w+\s+)?INTO\s+["'`]?_cf_KV["'`]?\b[^;]*;\s*\r?\n?/gim, '')
}

async function unlinkIfExists(filePath) {
  try {
    await unlink(filePath)
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
  }
}

async function rollbackBackups(rotatedFiles) {
  for (const file of [...rotatedFiles].reverse()) {
    const bakPath = `${file}.bak`
    if (existsSync(bakPath)) {
      await rename(bakPath, file)
    }
  }
}

async function rotateExistingDbFiles(dbPath) {
  const candidates = [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]
  const rotatedFiles = []

  for (const file of candidates) {
    if (!existsSync(file)) continue
    try {
      await rename(file, `${file}.bak`)
      rotatedFiles.push(file)
    } catch (err) {
      await rollbackBackups(rotatedFiles)
      if (err.code === 'EBUSY' || err.code === 'EPERM') {
        console.error(
          `無法存取 ${dbPath}（檔案被鎖定），請先停止執行中的 pnpm dev 後再執行 pnpm db:pull`
        )
        process.exit(1)
      }
      throw err
    }
  }

  return rotatedFiles
}

async function runRestoreWorker(dumpPath, dbPath) {
  const rawSql = await readFile(dumpPath, 'utf8')
  const cleanedSql = cleanD1DumpSql(rawSql)
  const client = createClient({ url: pathToFileURL(dbPath).href })

  try {
    await client.executeMultiple(cleanedSql)

    await client.execute(
      'CREATE TABLE IF NOT EXISTS _hub_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)'
    )

    const d1MigrationsTable = await client.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='d1_migrations'"
    )
    if (d1MigrationsTable.rows.length > 0) {
      const hubCountResult = await client.execute('SELECT COUNT(*) AS count FROM _hub_migrations')
      if (Number(hubCountResult.rows[0]?.count ?? 0) === 0) {
        await client.execute(
          'INSERT INTO _hub_migrations (name) SELECT name FROM d1_migrations ORDER BY id ASC'
        )
      }
    }

    await client.execute(
      "UPDATE _hub_migrations SET name = substr(name, 1, length(name) - 4) WHERE name LIKE '%.sql'"
    )

    const tablesResult = await client.execute("SELECT name FROM sqlite_master WHERE type='table'")
    const existingTables = new Set(tablesResult.rows.map(row => String(row.name)))

    const counts = {}
    for (const table of BUSINESS_TABLES) {
      if (existingTables.has(table)) {
        const res = await client.execute(`SELECT COUNT(*) AS count FROM "${table}"`)
        counts[table] = Number(res.rows[0]?.count ?? 0)
      } else {
        counts[table] = null
      }
    }

    const migrationsResult = await client.execute(
      'SELECT id, name, applied_at FROM _hub_migrations ORDER BY id ASC'
    )

    const summary = BUSINESS_TABLES.map(table =>
      counts[table] === null ? `${table}=(missing)` : `${table}=${counts[table]}`
    ).join(', ')
    console.log(`Restored database to ${dbPath}`)
    console.log(`Row counts: ${summary}`)

    if (migrationsResult.rows.length > 0) {
      console.log(`Migrations (${migrationsResult.rows.length}):`)
      for (const row of migrationsResult.rows) {
        console.log(`  - ${row.name}`)
      }
    } else {
      console.log('Migrations: (none)')
    }
  } finally {
    await client.close()
  }
}

async function main() {
  const { fromFile, dbPath, binding, keepDump } = parseArgs(process.argv.slice(2))
  const dumpPath = fromFile ?? resolve(process.cwd(), 'dump.sql')

  if (process.env.PULL_RESTORE_WORKER === '1') {
    await runRestoreWorker(dumpPath, dbPath)
    return
  }

  if (!fromFile) {
    console.log(`Exporting remote D1 binding "${binding}" to ${dumpPath}...`)
    runWranglerExport(binding, dumpPath)
  }

  if (!existsSync(dumpPath)) {
    throw new Error(`SQL dump file not found: ${dumpPath}`)
  }

  await mkdir(dirname(dbPath), { recursive: true })
  const rotatedFiles = await rotateExistingDbFiles(dbPath)

  // Run libsql restore in a short-lived child process so Windows releases the
  // native file handle on exit (libsql@0.5.29 keeps prepared-statement handles
  // open after client.close(), which would otherwise cause EBUSY on rollback).
  const workerResult = spawnSync(process.execPath, [SCRIPT_PATH, ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: {
      ...process.env,
      PULL_RESTORE_WORKER: '1',
    },
  })

  if (workerResult.error || workerResult.status !== 0) {
    await unlinkIfExists(dbPath)
    await unlinkIfExists(`${dbPath}-wal`)
    await unlinkIfExists(`${dbPath}-shm`)
    await rollbackBackups(rotatedFiles)
    const reason =
      workerResult.error?.message ??
      `restore worker exited with code ${workerResult.status ?? 'unknown'}`
    console.error(`Restore failed (previous database restored): ${reason}`)
    process.exit(1)
  }

  for (const file of rotatedFiles) {
    await unlinkIfExists(`${file}.bak`)
  }
  if (!fromFile && !keepDump) {
    await unlinkIfExists(dumpPath)
  }
}

main().catch(err => {
  console.error('Pull failed:', err)
  process.exit(1)
})
