import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { requireAdminAuth } from '../../utils/adminAuth'
import { toNullableString } from '../../utils/lyrics'

interface IncomingConcertItem {
  sort_order?: unknown
  section?: unknown
  display_title?: unknown
  song_id?: unknown
  note?: unknown
}

export default defineEventHandler(async event => {
  requireAdminAuth(event)

  const body = await readBody<Record<string, unknown>>(event)
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const concertDate = typeof body?.concert_date === 'string' ? body.concert_date.trim() : ''

  if (!title || !concertDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'title and concert_date are required',
    })
  }

  const now = new Date().toISOString()
  const rawItems = Array.isArray(body.items) ? (body.items as IncomingConcertItem[]) : []
  const normalizedItems = rawItems.flatMap((item, index) => {
    const displayTitle = typeof item?.display_title === 'string' ? item.display_title.trim() : ''
    if (!displayTitle) return []

    const sortOrder =
      item?.sort_order !== undefined && Number.isFinite(Number(item.sort_order))
        ? Math.trunc(Number(item.sort_order))
        : index + 1
    const songId =
      item?.song_id !== undefined &&
      item?.song_id !== null &&
      Number.isInteger(Number(item.song_id))
        ? Number(item.song_id)
        : null

    return [
      {
        sort_order: sortOrder,
        section: toNullableString(item?.section),
        display_title: displayTitle,
        song_id: songId,
        note: toNullableString(item?.note),
      },
    ]
  })

  const concert = await db
    .insert(schema.concerts)
    .values({
      title,
      artist: toNullableString(body.artist),
      concert_date: concertDate,
      venue: toNullableString(body.venue),
      cover_image_url: toNullableString(body.cover_image_url),
      note: toNullableString(body.note),
      created_at: now,
      updated_at: now,
    })
    .returning()
    .get()

  let createdItems: (typeof schema.concert_items.$inferSelect)[] = []
  if (normalizedItems.length > 0) {
    const itemQueries = normalizedItems.map(item =>
      db
        .insert(schema.concert_items)
        .values({
          concert_id: concert.id,
          ...item,
        })
        .returning()
    )
    try {
      const [firstQuery, ...restQueries] = itemQueries
      const batchResults = await db.batch([firstQuery!, ...restQueries])
      createdItems = batchResults.flat()
    } catch (err) {
      await db
        .delete(schema.concerts)
        .where(eq(schema.concerts.id, concert.id))
        .catch(() => {})
      throw err
    }
  }

  const result = {
    ...concert,
    items: createdItems,
  }

  setResponseStatus(event, 201)
  return result
})
