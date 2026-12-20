import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { requireAdminAuth } from '../../utils/adminAuth'
import { cleanupConcertCoverIfUnused } from '../../utils/concertCover'

export default defineEventHandler(async event => {
  requireAdminAuth(event)

  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid concert ID',
    })
  }

  const deleted = await db
    .delete(schema.concerts)
    .where(eq(schema.concerts.id, id))
    .returning()
    .get()

  if (!deleted) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Concert not found',
    })
  }

  await cleanupConcertCoverIfUnused(deleted.cover_image_url)

  return {
    deleted: true,
    id,
  }
})
