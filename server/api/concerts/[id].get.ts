import { asc, eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { stripInlineRuby } from '../../../app/utils/lyrics'

export default defineEventHandler(async event => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid concert ID',
    })
  }

  const concert = await db.select().from(schema.concerts).where(eq(schema.concerts.id, id)).get()
  if (!concert) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Concert not found',
    })
  }

  const rows = await db
    .select({
      item: schema.concert_items,
      linked_id: schema.songs.id,
      linked_title: schema.songs.title,
      linked_artist: schema.songs.artist,
      linked_youtube_video_id: schema.songs.youtube_video_id,
      linked_cover_aspect: schema.songs.cover_aspect,
    })
    .from(schema.concert_items)
    .leftJoin(schema.songs, eq(schema.concert_items.song_id, schema.songs.id))
    .where(eq(schema.concert_items.concert_id, id))
    .orderBy(asc(schema.concert_items.sort_order), asc(schema.concert_items.id))

  const items = rows.map(row => ({
    ...row.item,
    song:
      row.linked_id !== null && row.linked_title !== null
        ? {
            id: row.linked_id,
            title: stripInlineRuby(row.linked_title),
            artist: row.linked_artist,
            youtube_video_id: row.linked_youtube_video_id,
            cover_aspect: row.linked_cover_aspect ?? '16:9',
          }
        : null,
  }))

  return {
    ...concert,
    items,
  }
})
