import { and, asc, eq, gt, isNotNull, isNull } from 'drizzle-orm'
import { db, schema } from 'hub:db'

const FEATURED_COUNT = 5
const DAY_MS = 24 * 60 * 60 * 1000
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000

// 後台日期可填 2024-06-22 或 2024.06.22，統一後才能比較先後
const toIsoDate = (value: string) => value.trim().slice(0, 10).replace(/[./]/g, '-')

/**
 * 首頁焦點曲目：最近看過的演唱會，每位歌手取一場、每場一首有歌詞的原曲。
 * 同一場的歌依台北時間的日期逐日輪替，當天每位訪客看到的都一樣。
 */
export default defineEventHandler(async () => {
  const taipeiNow = Date.now() + TAIPEI_OFFSET_MS
  const today = new Date(taipeiNow).toISOString().slice(0, 10)
  const dayNumber = Math.floor(taipeiNow / DAY_MS)

  const [concerts, rows] = await Promise.all([
    db.select().from(schema.concerts),
    db
      .selectDistinct({
        concert_id: schema.concert_items.concert_id,
        song_id: schema.songs.id,
        sort_order: schema.concert_items.sort_order,
      })
      .from(schema.concert_items)
      .innerJoin(schema.songs, eq(schema.concert_items.song_id, schema.songs.id))
      .innerJoin(schema.lyric_versions, eq(schema.lyric_versions.song_id, schema.songs.id))
      .where(
        and(
          isNull(schema.songs.parent_song_id),
          isNotNull(schema.songs.youtube_video_id),
          gt(schema.lyric_versions.line_count, 0)
        )
      )
      .orderBy(asc(schema.concert_items.sort_order)),
  ])

  const songIdsByConcertId = new Map<number, Set<number>>()
  for (const row of rows) {
    const songIds = songIdsByConcertId.get(row.concert_id) ?? new Set<number>()
    songIds.add(row.song_id)
    songIdsByConcertId.set(row.concert_id, songIds)
  }

  const attended = concerts
    .map(concert => ({ ...concert, concert_date: toIsoDate(concert.concert_date) }))
    .filter(concert => concert.concert_date <= today)
    .sort((a, b) => b.concert_date.localeCompare(a.concert_date) || b.id - a.id)

  const seenArtists = new Set<string>()
  const usedSongIds = new Set<number>()
  const featured = []

  for (const concert of attended) {
    if (featured.length === FEATURED_COUNT) break
    const artistKey = concert.artist?.trim().toLowerCase() || `concert-${concert.id}`
    if (seenArtists.has(artistKey)) continue

    const candidates = [...(songIdsByConcertId.get(concert.id) ?? [])].filter(
      id => !usedSongIds.has(id)
    )
    const songId = candidates[dayNumber % candidates.length]
    // 這場沒有可用的歌時不佔名額，改看同一位歌手的前一場
    if (songId === undefined) continue

    seenArtists.add(artistKey)
    usedSongIds.add(songId)
    featured.push({
      song_id: songId,
      concert: {
        id: concert.id,
        title: concert.title,
        artist: concert.artist,
        concert_date: concert.concert_date,
      },
    })
  }

  return featured
})
