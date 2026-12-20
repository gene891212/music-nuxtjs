import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { requireAdminAuth } from '../../utils/adminAuth'
import { normalizeStoredLyricLines, parseLicenseStatus, toNullableString } from '../../utils/lyrics'

export default defineEventHandler(async event => {
  requireAdminAuth(event)

  const body = await readBody<Record<string, unknown>>(event)
  const rawSongId = body?.song_id
  const songId =
    typeof rawSongId === 'number' || (typeof rawSongId === 'string' && rawSongId.trim() !== '')
      ? Number(rawSongId)
      : NaN
  const languageCode = typeof body?.language_code === 'string' ? body.language_code.trim() : ''

  if (!Number.isInteger(songId) || songId <= 0 || !languageCode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'song_id and language_code are required',
    })
  }

  const song = await db
    .select({ id: schema.songs.id })
    .from(schema.songs)
    .where(eq(schema.songs.id, songId))
    .get()
  if (!song) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Song not found',
    })
  }

  const payloadObj =
    body?.payload && typeof body.payload === 'object'
      ? (body.payload as Record<string, unknown>)
      : undefined
  const lines = normalizeStoredLyricLines(body?.lines ?? payloadObj?.lines) ?? []

  let explicitIsDefault: boolean | undefined
  if (body?.is_default !== undefined && body?.is_default !== null) {
    if (typeof body.is_default !== 'boolean') {
      throw createError({
        statusCode: 400,
        statusMessage: 'is_default must be a boolean',
      })
    }
    explicitIsDefault = body.is_default
  }

  let sortOrder = 0
  if (body?.sort_order !== undefined && body?.sort_order !== null && body?.sort_order !== '') {
    const parsedSortOrder = Number(body.sort_order)
    if (!Number.isFinite(parsedSortOrder)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'sort_order must be a finite number',
      })
    }
    sortOrder = Math.trunc(parsedSortOrder)
  }

  const licenseStatus = parseLicenseStatus(body?.license_status)
  const label = toNullableString(body?.label)
  const translatedTitle = toNullableString(body?.translated_title)
  const source = toNullableString(body?.source)
  const translator = toNullableString(body?.translator)
  const note = toNullableString(body?.note)
  const lineCount = lines.length
  const now = new Date().toISOString()

  let isDefault: boolean
  if (explicitIsDefault === undefined) {
    const existingRow = await db
      .select({ id: schema.lyric_versions.id })
      .from(schema.lyric_versions)
      .where(eq(schema.lyric_versions.song_id, songId))
      .get()
    isDefault = !existingRow
  } else {
    isDefault = explicitIsDefault
  }

  const insertQuery = db
    .insert(schema.lyric_versions)
    .values({
      song_id: songId,
      language_code: languageCode,
      label,
      translated_title: translatedTitle,
      lines,
      line_count: lineCount,
      is_default: isDefault,
      source,
      translator,
      license_status: licenseStatus,
      note,
      sort_order: sortOrder,
      created_at: now,
      updated_at: now,
    })
    .returning()

  let created: typeof schema.lyric_versions.$inferSelect
  if (isDefault) {
    const [, insertedRows] = await db.batch([
      db
        .update(schema.lyric_versions)
        .set({ is_default: false })
        .where(eq(schema.lyric_versions.song_id, songId)),
      insertQuery,
    ])
    created = insertedRows[0]!
  } else {
    created = (await insertQuery.get())!
  }

  setResponseStatus(event, 201)
  return {
    ...created,
    lines: created.lines ?? [],
  }
})
