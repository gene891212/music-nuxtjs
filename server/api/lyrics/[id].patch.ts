import { and, eq, ne } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { requireAdminAuth } from '../../utils/adminAuth'
import { normalizeStoredLyricLines, parseLicenseStatus, toNullableString } from '../../utils/lyrics'

export default defineEventHandler(async event => {
  requireAdminAuth(event)

  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid lyrics ID',
    })
  }

  const existing = await db
    .select()
    .from(schema.lyric_versions)
    .where(eq(schema.lyric_versions.id, id))
    .get()
  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Lyrics not found',
    })
  }

  const body = await readBody<Record<string, unknown>>(event)
  const updates: Partial<typeof schema.lyric_versions.$inferInsert> = {
    updated_at: new Date().toISOString(),
  }

  if ('language_code' in body) {
    const languageCode = typeof body.language_code === 'string' ? body.language_code.trim() : ''
    if (!languageCode) {
      throw createError({
        statusCode: 400,
        statusMessage: 'language_code cannot be empty',
      })
    }
    updates.language_code = languageCode
  }

  if ('label' in body) updates.label = toNullableString(body.label)
  if ('translated_title' in body) updates.translated_title = toNullableString(body.translated_title)

  const payloadObj =
    body?.payload && typeof body.payload === 'object'
      ? (body.payload as Record<string, unknown>)
      : undefined
  if ('lines' in body || (payloadObj && 'lines' in payloadObj)) {
    const normalizedLines = normalizeStoredLyricLines(
      'lines' in body ? body.lines : payloadObj?.lines
    )
    if (normalizedLines === undefined) {
      throw createError({
        statusCode: 400,
        statusMessage: 'lines must be an array',
      })
    }
    updates.lines = normalizedLines
    updates.line_count = normalizedLines.length
  }

  if ('is_default' in body) {
    if (typeof body.is_default !== 'boolean') {
      throw createError({
        statusCode: 400,
        statusMessage: 'is_default must be a boolean',
      })
    }
    updates.is_default = body.is_default
  }

  if ('source' in body) updates.source = toNullableString(body.source)
  if ('translator' in body) updates.translator = toNullableString(body.translator)
  if ('license_status' in body) updates.license_status = parseLicenseStatus(body.license_status)
  if ('note' in body) updates.note = toNullableString(body.note)

  if ('sort_order' in body) {
    const rawSortOrder = body.sort_order
    const parsedSortOrder =
      typeof rawSortOrder === 'number' ||
      (typeof rawSortOrder === 'string' && rawSortOrder.trim() !== '')
        ? Number(rawSortOrder)
        : NaN
    if (!Number.isFinite(parsedSortOrder)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'sort_order must be a finite number',
      })
    }
    updates.sort_order = Math.trunc(parsedSortOrder)
  }

  const updateQuery = db
    .update(schema.lyric_versions)
    .set(updates)
    .where(eq(schema.lyric_versions.id, id))
    .returning()

  let updated: typeof schema.lyric_versions.$inferSelect
  if (updates.is_default === true) {
    const [, updatedRows] = await db.batch([
      db
        .update(schema.lyric_versions)
        .set({ is_default: false })
        .where(
          and(eq(schema.lyric_versions.song_id, existing.song_id), ne(schema.lyric_versions.id, id))
        ),
      updateQuery,
    ])
    updated = updatedRows[0]!
  } else {
    updated = (await updateQuery.get())!
  }

  return {
    ...updated,
    lines: updated.lines ?? [],
  }
})
