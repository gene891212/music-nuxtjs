import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createClient } from '@libsql/client'

const TOPIC_VIDEO_IDS = new Set(['quTQs77qN38', 'QFryFamyq4U'])

const PARENT_MAP = new Map([
  [5, 4],
  [7, 8],
])

const EXTRA_ALIASES = new Map([
  [1, ['Grace Note', 'gureesunooto', 'guresunoto']],
  [4, ['星屑維納斯', 'hoshikuzubiinasu', 'hoshikuzu venus']],
  [5, ['星屑維納斯 360RealityAudio', 'hoshikuzubiinasu']],
  [7, ['Ref:rain 3 nuits ver.']],
  [8, ['戀如雨止']],
])

function convertRubyOffsetsToInline(text, ruby) {
  if (!text || !Array.isArray(ruby) || ruby.length === 0) return text

  const sorted = [...ruby].sort((a, b) => a.s - b.s)
  let result = ''
  let lastIndex = 0

  for (const item of sorted) {
    if (item.s < lastIndex || item.e > text.length || item.s >= item.e) {
      continue
    }
    if (item.s > lastIndex) {
      result += text.slice(lastIndex, item.s)
    }
    result += `{${text.slice(item.s, item.e)}|${item.rt}}`
    lastIndex = item.e
  }

  if (lastIndex < text.length) {
    result += text.slice(lastIndex)
  }

  return result
}

async function main() {
  const dbPath = resolve(process.cwd(), '.data/db/sqlite.db')
  const seedPath = resolve(process.cwd(), 'data/supabase-complete-songs.json')

  const rawSongs = JSON.parse(readFileSync(seedPath, 'utf8'))
  const orderedSongs = [...rawSongs].sort((a, b) => {
    const aHasParent = PARENT_MAP.has(a.song_id) ? 1 : 0
    const bHasParent = PARENT_MAP.has(b.song_id) ? 1 : 0
    return aHasParent - bHasParent || a.song_id - b.song_id
  })

  const client = createClient({ url: `file:${dbPath.replace(/\\/g, '/')}` })

  let insertedSongs = 0
  let insertedVersions = 0

  for (const raw of orderedSongs) {
    const existing = await client.execute({
      sql: 'SELECT id FROM songs WHERE id = ?',
      args: [raw.song_id],
    })

    if (existing.rows.length === 0) {
      const titleRuby = raw.title_payload?.ruby?.length
        ? convertRubyOffsetsToInline(raw.title_payload.text || raw.title, raw.title_payload.ruby)
        : null

      const coverAspect = TOPIC_VIDEO_IDS.has(raw.youtube_video_id) ? '1:1' : '16:9'
      const parentSongId = PARENT_MAP.get(raw.song_id) ?? null

      const aliasSet = new Set()
      for (const t of raw.song_translations || []) {
        if (t?.title?.trim()) aliasSet.add(t.title.trim())
      }
      for (const extra of EXTRA_ALIASES.get(raw.song_id) || []) {
        aliasSet.add(extra)
      }

      await client.execute({
        sql: `INSERT INTO songs (
          id, parent_song_id, title, title_ruby, aliases, artist, album_title,
          composer, lyricist, arranger, youtube_video_id, cover_aspect,
          default_language_code, lyric_offset_ms, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          raw.song_id,
          parentSongId,
          raw.title,
          titleRuby,
          JSON.stringify([...aliasSet]),
          raw.artist ?? null,
          raw.album_title ?? null,
          raw.composer ?? null,
          raw.lyricist ?? null,
          raw.arranger ?? null,
          raw.youtube_video_id ?? null,
          coverAspect,
          raw.default_language_code ?? 'ja',
          0,
          raw.created_at,
          raw.updated_at,
        ],
      })
      insertedSongs += 1
    }

    const existingVer = await client.execute({
      sql: 'SELECT id FROM lyric_versions WHERE song_id = ?',
      args: [raw.song_id],
    })

    if (existingVer.rows.length === 0) {
      const jaCandidates = (raw.lyrics || []).filter(l => l.language_code === 'ja')
      const jaEntry =
        jaCandidates.find(l => (l.payload?.lines || []).some(line => line.ruby?.length)) ||
        jaCandidates[0]
      const zhEntry = (raw.lyrics || []).find(l => l.language_code === 'zh')

      const jaLines = jaEntry?.payload?.lines || []
      const zhLines = zhEntry?.payload?.lines || []
      const lineCount = Math.max(jaLines.length, zhLines.length)

      const mergedLines = []
      for (let i = 0; i < lineCount; i++) {
        const j = jaLines[i]
        const z = zhLines[i]
        const origText = j
          ? convertRubyOffsetsToInline(j.text, j.ruby)
          : (z?.text?.trim() ?? '')

        const line = { text: origText }
        if (j && z?.text?.trim()) {
          line.translation = z.text.trim()
        }
        const startMs = j?.start_ms ?? z?.start_ms
        if (typeof startMs === 'number' && Number.isFinite(startMs)) {
          line.start_ms = startMs
        }
        const endMs = j?.end_ms !== undefined ? j.end_ms : z?.end_ms
        if (endMs === null || typeof endMs === 'number') {
          line.end_ms = endMs
        }
        mergedLines.push(line)
      }

      const translatedTitle = raw.song_translations?.[0]?.title?.trim() || null
      const translator = zhEntry?.translator ?? jaEntry?.translator ?? null
      const source = zhEntry?.source ?? jaEntry?.source ?? null
      const label = translator === '官方Youtube' ? '官方中譯' : '中日雙語'
      const licenseStatus = translator === '官方Youtube' ? 'official' : 'unknown'

      await client.execute({
        sql: `INSERT INTO lyric_versions (
          song_id, language_code, label, translated_title, lines, line_count,
          is_default, source, translator, license_status, note, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          raw.song_id,
          zhEntry ? 'zh-TW' : (raw.default_language_code ?? 'ja'),
          label,
          translatedTitle,
          JSON.stringify(mergedLines),
          mergedLines.length,
          1,
          source,
          translator,
          licenseStatus,
          null,
          0,
          zhEntry?.created_at || jaEntry?.created_at || raw.created_at,
          zhEntry?.updated_at || jaEntry?.updated_at || raw.updated_at,
        ],
      })
      insertedVersions += 1
    }
  }

  console.log(`Seed complete: inserted ${insertedSongs} song(s), ${insertedVersions} lyric version(s).`)
  await client.close()
}

main().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
