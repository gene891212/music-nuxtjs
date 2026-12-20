import { asc, desc, eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { stripInlineRuby } from '../../../app/utils/lyrics'
import { inNumberList } from '../../utils/db'

export default defineEventHandler(async () => {
  const concerts = await db
    .select()
    .from(schema.concerts)
    .orderBy(desc(schema.concerts.concert_date), desc(schema.concerts.id))

  if (concerts.length === 0) {
    return []
  }

  const concertIds = concerts.map(c => c.id)
  const itemRows = await db
    .select({
      concert_id: schema.concert_items.concert_id,
      sort_order: schema.concert_items.sort_order,
      section: schema.concert_items.section,
      song_id: schema.concert_items.song_id,
      song_title: schema.songs.title,
      youtube_video_id: schema.songs.youtube_video_id,
      cover_aspect: schema.songs.cover_aspect,
    })
    .from(schema.concert_items)
    .leftJoin(schema.songs, eq(schema.concert_items.song_id, schema.songs.id))
    .where(inNumberList(schema.concert_items.concert_id, concertIds))
    .orderBy(asc(schema.concert_items.sort_order), asc(schema.concert_items.id))

  const statsByConcertId = new Map<
    number,
    {
      item_count: number
      linked_count: number
      preview_songs: Array<{
        id: number
        title: string
        youtube_video_id: string | null
        cover_aspect: '16:9' | '1:1'
        sort_order: number
        section: string | null
      }>
      seenSongIds: Set<number>
    }
  >()

  for (const row of itemRows) {
    let stats = statsByConcertId.get(row.concert_id)
    if (!stats) {
      stats = { item_count: 0, linked_count: 0, preview_songs: [], seenSongIds: new Set() }
      statsByConcertId.set(row.concert_id, stats)
    }

    stats.item_count += 1
    if (row.song_id !== null) {
      stats.linked_count += 1
      if (
        row.song_title &&
        row.youtube_video_id &&
        !stats.seenSongIds.has(row.song_id) &&
        stats.preview_songs.length < 12
      ) {
        stats.seenSongIds.add(row.song_id)
        stats.preview_songs.push({
          id: row.song_id,
          title: stripInlineRuby(row.song_title),
          youtube_video_id: row.youtube_video_id,
          cover_aspect: row.cover_aspect ?? '16:9',
          sort_order: row.sort_order,
          section: row.section ?? null,
        })
      }
    }
  }

  return concerts.map(concert => {
    const stats = statsByConcertId.get(concert.id)
    return {
      ...concert,
      item_count: stats?.item_count ?? 0,
      linked_count: stats?.linked_count ?? 0,
      preview_songs: stats?.preview_songs ?? [],
    }
  })
})
