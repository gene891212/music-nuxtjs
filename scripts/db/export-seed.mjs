import { access, mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createClient } from '@libsql/client'

const TABLES_IN_FK_ORDER = ['songs', 'lyric_versions', 'concerts', 'concert_items']

function parseArgs(argv) {
  let db = '.data/db/sqlite.db'
  let out = 'seed-data.sql'

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--db') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --db')
      db = value
    } else if (arg.startsWith('--db=')) {
      db = arg.slice('--db='.length)
      if (!db) throw new Error('Missing value for --db')
    } else if (arg === '--out') {
      const value = argv[++i]
      if (!value) throw new Error('Missing value for --out')
      out = value
    } else if (arg.startsWith('--out=')) {
      out = arg.slice('--out='.length)
      if (!out) throw new Error('Missing value for --out')
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  return {
    dbPath: resolve(process.cwd(), db),
    outPath: resolve(process.cwd(), out),
  }
}

function quoteIdent(name) {
  return `"${String(name).replaceAll('"', '""')}"`
}

function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL'
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (value instanceof ArrayBuffer) {
    return `X'${Buffer.from(value).toString('hex').toUpperCase()}'`
  }
  if (value instanceof Uint8Array) {
    const buf = Buffer.from(value.buffer, value.byteOffset, value.byteLength)
    return `X'${buf.toString('hex').toUpperCase()}'`
  }
  if (typeof value === 'string') {
    return `'${value.replaceAll("'", "''")}'`
  }
  return `'${String(value).replaceAll("'", "''")}'`
}

function buildInsertStatement(table, columns, values) {
  const columnList = columns.map(quoteIdent).join(', ')
  const valueList = values.map(sqlLiteral).join(', ')
  return `INSERT INTO ${quoteIdent(table)} (${columnList}) VALUES (${valueList});`
}

async function main() {
  const { dbPath, outPath } = parseArgs(process.argv.slice(2))

  await access(dbPath)

  const client = createClient({ url: pathToFileURL(dbPath).href })
  const lines = []
  const counts = {}
  const deferredParentUpdates = []

  try {
    for (const table of TABLES_IN_FK_ORDER) {
      const result = await client.execute(`SELECT * FROM ${quoteIdent(table)} ORDER BY "id" ASC`)
      const columns = result.columns
      counts[table] = result.rows.length

      if (table === 'songs') {
        const seenIds = new Set()

        for (const row of result.rows) {
          const parentId = row.parent_song_id
          const deferParent =
            parentId !== null && parentId !== undefined && !seenIds.has(Number(parentId))

          if (deferParent) {
            deferredParentUpdates.push({ id: row.id, parent_song_id: parentId })
          }

          const values = columns.map(col =>
            col === 'parent_song_id' && deferParent ? null : row[col]
          )
          lines.push(buildInsertStatement(table, columns, values))
          seenIds.add(Number(row.id))
        }

        for (const update of deferredParentUpdates) {
          lines.push(
            `UPDATE "songs" SET "parent_song_id" = ${sqlLiteral(update.parent_song_id)} WHERE "id" = ${sqlLiteral(update.id)};`
          )
        }
      } else {
        for (const row of result.rows) {
          const values = columns.map(col => row[col])
          lines.push(buildInsertStatement(table, columns, values))
        }
      }
    }
  } finally {
    await client.close()
  }

  await mkdir(dirname(outPath), { recursive: true })
  await writeFile(outPath, `${lines.join('\n')}\n`, 'utf8')

  const summary = TABLES_IN_FK_ORDER.map(table => `${table}=${counts[table] ?? 0}`).join(', ')
  console.log(`Exported seed data to ${outPath}`)
  console.log(`Row counts: ${summary}`)
  console.log(`Deferred parent_song_id updates: ${deferredParentUpdates.length}`)
}

main().catch(err => {
  console.error('Export failed:', err)
  process.exit(1)
})
