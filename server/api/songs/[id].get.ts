import { and, asc, desc, eq, ne, or } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { stripInlineRuby } from '../../../app/utils/lyrics'

export default defineEventHandler(async event => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid song ID',
    })
  }

  const song = await db.select().from(schema.songs).where(eq(schema.songs.id, id)).get()
  if (!song) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Song not found',
    })
  }

  const lyricVersionRows = await db
    .select()
    .from(schema.lyric_versions)
    .where(eq(schema.lyric_versions.song_id, id))
    .orderBy(
      desc(schema.lyric_versions.is_default),
      asc(schema.lyric_versions.sort_order),
      asc(schema.lyric_versions.id)
    )

  const rootId = song.parent_song_id ?? song.id
  const relatedRows = await db
    .select({
      id: schema.songs.id,
      title: schema.songs.title,
      artist: schema.songs.artist,
      youtube_video_id: schema.songs.youtube_video_id,
      cover_aspect: schema.songs.cover_aspect,
      parent_song_id: schema.songs.parent_song_id,
    })
    .from(schema.songs)
    .where(
      and(
        ne(schema.songs.id, id),
        or(eq(schema.songs.id, rootId), eq(schema.songs.parent_song_id, rootId))
      )
    )
    .orderBy(asc(schema.songs.id))

  const related_versions = relatedRows.map(v => ({
    ...v,
    title: stripInlineRuby(v.title),
  }))

  const concerts = await db
    .select({
      concert_id: schema.concerts.id,
      title: schema.concerts.title,
      artist: schema.concerts.artist,
      concert_date: schema.concerts.concert_date,
      venue: schema.concerts.venue,
      section: schema.concert_items.section,
      sort_order: schema.concert_items.sort_order,
      display_title: schema.concert_items.display_title,
      note: schema.concert_items.note,
    })
    .from(schema.concert_items)
    .innerJoin(schema.concerts, eq(schema.concert_items.concert_id, schema.concerts.id))
    .where(eq(schema.concert_items.song_id, id))
    .orderBy(desc(schema.concerts.concert_date), asc(schema.concert_items.sort_order))

  return {
    ...song,
    title: stripInlineRuby(song.title),
    aliases: song.aliases ?? [],
    lyric_versions: lyricVersionRows.map(row => ({
      ...row,
      lines: row.lines ?? [],
    })),
    related_versions,
    concerts,
  }
})
