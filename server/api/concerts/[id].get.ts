import { asc, eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'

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

  const items = await db
    .select()
    .from(schema.concert_items)
    .where(eq(schema.concert_items.concert_id, id))
    .orderBy(asc(schema.concert_items.sort_order), asc(schema.concert_items.id))

  return {
    ...concert,
    items,
  }
})
