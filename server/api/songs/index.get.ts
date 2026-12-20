import { asc, desc, like, or } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { stripInlineRuby } from '../../../app/utils/lyrics'
import { inNumberList } from '../../utils/db'

export default defineEventHandler(async event => {
  const query = getQuery(event)
  const keyword = typeof query.q === 'string' ? query.q.trim() : ''

  let rows
  if (keyword) {
    const pattern = `%${keyword}%`
    const matchedLyricRows = await db
      .select({ song_id: schema.lyric_versions.song_id })
      .from(schema.lyric_versions)
      .where(
        or(
          like(schema.lyric_versions.translated_title, pattern),
          like(schema.lyric_versions.label, pattern)
        )
      )

    const matchedSongIds = [...new Set(matchedLyricRows.map(r => r.song_id))]

    rows = await db
      .select()
      .from(schema.songs)
      .where(
        or(
          like(schema.songs.title, pattern),
          like(schema.songs.title_ruby, pattern),
          like(schema.songs.aliases, pattern),
          like(schema.songs.artist, pattern),
          like(schema.songs.album_title, pattern),
          ...(matchedSongIds.length > 0 ? [inNumberList(schema.songs.id, matchedSongIds)] : [])
        )
      )
      .orderBy(desc(schema.songs.created_at))
  } else {
    rows = await db.select().from(schema.songs).orderBy(desc(schema.songs.created_at))
  }

  if (rows.length === 0) {
    return []
  }

  const songIds = rows.map(row => row.id)
  const lyricRows = await db
    .select({
      id: schema.lyric_versions.id,
      song_id: schema.lyric_versions.song_id,
      language_code: schema.lyric_versions.language_code,
      translated_title: schema.lyric_versions.translated_title,
      line_count: schema.lyric_versions.line_count,
      is_default: schema.lyric_versions.is_default,
    })
    .from(schema.lyric_versions)
    .where(inNumberList(schema.lyric_versions.song_id, songIds))
    .orderBy(
      desc(schema.lyric_versions.is_default),
      asc(schema.lyric_versions.sort_order),
      asc(schema.lyric_versions.id)
    )

  const metaBySongId = new Map<
    number,
    {
      languages: string[]
      translated_titles: Record<string, string>
      lyric_version_count: number
    }
  >()

  for (const lyric of lyricRows) {
    let meta = metaBySongId.get(lyric.song_id)
    if (!meta) {
      meta = { languages: [], translated_titles: {}, lyric_version_count: 0 }
      metaBySongId.set(lyric.song_id, meta)
    }

    if (lyric.line_count > 0) {
      meta.lyric_version_count += 1
      if (!meta.languages.includes(lyric.language_code)) {
        meta.languages.push(lyric.language_code)
      }
    }

    const trimmedTitle = lyric.translated_title?.trim()
    if (trimmedTitle && !Object.hasOwn(meta.translated_titles, lyric.language_code)) {
      meta.translated_titles[lyric.language_code] = trimmedTitle
    }
  }

  return rows.map(row => {
    const meta = metaBySongId.get(row.id) ?? {
      languages: [],
      translated_titles: {},
      lyric_version_count: 0,
    }
    return {
      ...row,
      title: stripInlineRuby(row.title),
      aliases: row.aliases ?? [],
      languages: meta.languages,
      translated_titles: meta.translated_titles,
      lyric_version_count: meta.lyric_version_count,
      has_lyrics: meta.lyric_version_count > 0,
    }
  })
})
