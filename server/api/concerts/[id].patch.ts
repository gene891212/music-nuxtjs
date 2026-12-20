import { asc, eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { requireAdminAuth } from '../../utils/adminAuth'
import { cleanupConcertCoverIfUnused } from '../../utils/concertCover'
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

  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid concert ID',
    })
  }

  const existing = await db.select().from(schema.concerts).where(eq(schema.concerts.id, id)).get()
  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Concert not found',
    })
  }

  const body = await readBody<Record<string, unknown>>(event)
  const updates: Partial<typeof schema.concerts.$inferInsert> = {
    updated_at: new Date().toISOString(),
  }

  if ('title' in body) {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Concert title cannot be empty',
      })
    }
    updates.title = title
  }

  if ('concert_date' in body) {
    const concertDate = typeof body.concert_date === 'string' ? body.concert_date.trim() : ''
    if (!concertDate) {
      throw createError({
        statusCode: 400,
        statusMessage: 'concert_date cannot be empty',
      })
    }
    updates.concert_date = concertDate
  }

  if ('artist' in body) updates.artist = toNullableString(body.artist)
  if ('venue' in body) updates.venue = toNullableString(body.venue)
  if ('cover_image_url' in body) updates.cover_image_url = toNullableString(body.cover_image_url)
  if ('note' in body) updates.note = toNullableString(body.note)

  const previousCoverUrl = existing.cover_image_url

  const updateConcertQuery = db
    .update(schema.concerts)
    .set(updates)
    .where(eq(schema.concerts.id, id))
    .returning()

  const selectItemsQuery = db
    .select()
    .from(schema.concert_items)
    .where(eq(schema.concert_items.concert_id, id))
    .orderBy(asc(schema.concert_items.sort_order), asc(schema.concert_items.id))

  let updated: typeof schema.concerts.$inferSelect
  let items: (typeof schema.concert_items.$inferSelect)[]

  if (Array.isArray(body.items)) {
    const rawItems = body.items as IncomingConcertItem[]
    const insertItemQueries = []
    for (let index = 0; index < rawItems.length; index++) {
      const item = rawItems[index]
      const displayTitle = typeof item?.display_title === 'string' ? item.display_title.trim() : ''
      if (!displayTitle) continue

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

      insertItemQueries.push(
        db.insert(schema.concert_items).values({
          concert_id: id,
          sort_order: sortOrder,
          section: toNullableString(item?.section),
          display_title: displayTitle,
          song_id: songId,
          note: toNullableString(item?.note),
        })
      )
    }

    const batchResults = await db.batch([
      updateConcertQuery,
      db.delete(schema.concert_items).where(eq(schema.concert_items.concert_id, id)),
      ...insertItemQueries,
      selectItemsQuery,
    ])
    updated = (batchResults[0] as (typeof schema.concerts.$inferSelect)[])[0]!
    items = batchResults[batchResults.length - 1] as (typeof schema.concert_items.$inferSelect)[]
  } else {
    const [updatedRows, selectedItems] = await db.batch([updateConcertQuery, selectItemsQuery])
    updated = updatedRows[0]!
    items = selectedItems
  }

  const result = {
    ...updated,
    items,
  }

  if (
    'cover_image_url' in updates &&
    previousCoverUrl &&
    previousCoverUrl !== result.cover_image_url
  ) {
    await cleanupConcertCoverIfUnused(previousCoverUrl)
  }

  return result
})
