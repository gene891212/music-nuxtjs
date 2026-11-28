import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { stripInlineRuby } from '../../../app/utils/lyrics'
import { requireAdminAuth } from '../../utils/adminAuth'
import { toNullableString } from '../../utils/lyrics'
import { detectCoverAspect, normalizeYouTubeVideoId } from '../../utils/youtube'

const INLINE_RUBY_PATTERN = /\{[^{}|]+\|[^{}|]+\}/

function normalizeAliases(raw: unknown): string[] {
  const rawItems = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []

  const seen = new Set<string>()
  const result: string[] = []

  for (const item of rawItems) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }

  return result
}

export default defineEventHandler(async event => {
  requireAdminAuth(event)

  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid song ID',
    })
  }

  const existing = await db.select().from(schema.songs).where(eq(schema.songs.id, id)).get()
  if (!existing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Song not found',
    })
  }

  const body = await readBody<Record<string, unknown>>(event)
  const updates: Partial<typeof schema.songs.$inferInsert> = {
    updated_at: new Date().toISOString(),
  }

  if ('title' in body) {
    const rawTitle = typeof body.title === 'string' ? body.title.trim() : ''
    if (!rawTitle) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Song title cannot be empty',
      })
    }
    updates.title = stripInlineRuby(rawTitle)
    if (!('title_ruby' in body) && INLINE_RUBY_PATTERN.test(rawTitle)) {
      updates.title_ruby = rawTitle
    }
  }

  if ('title_ruby' in body) updates.title_ruby = toNullableString(body.title_ruby)
  if ('aliases' in body) updates.aliases = normalizeAliases(body.aliases)

  if ('parent_song_id' in body) {
    if (body.parent_song_id === null || body.parent_song_id === '') {
      updates.parent_song_id = null
    } else {
      const rawParent = body.parent_song_id
      const parsedParentId =
        typeof rawParent === 'number' || (typeof rawParent === 'string' && rawParent.trim() !== '')
          ? Number(rawParent)
          : NaN
      if (!Number.isInteger(parsedParentId) || parsedParentId <= 0 || parsedParentId === id) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Invalid parent_song_id',
        })
      }
      const parentSong = await db
        .select({ id: schema.songs.id })
        .from(schema.songs)
        .where(eq(schema.songs.id, parsedParentId))
        .get()
      if (!parentSong) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Parent song not found',
        })
      }
      updates.parent_song_id = parsedParentId
    }
  }

  if ('artist' in body) updates.artist = toNullableString(body.artist)
  if ('album_title' in body) updates.album_title = toNullableString(body.album_title)
  if ('composer' in body) updates.composer = toNullableString(body.composer)
  if ('lyricist' in body) updates.lyricist = toNullableString(body.lyricist)
  if ('arranger' in body) updates.arranger = toNullableString(body.arranger)

  if ('youtube_video_id' in body) {
    const normalizedId = normalizeYouTubeVideoId(body.youtube_video_id)
    updates.youtube_video_id = normalizedId
    if (normalizedId && normalizedId !== existing.youtube_video_id && !('cover_aspect' in body)) {
      updates.cover_aspect = await detectCoverAspect(normalizedId)
    }
  }

  if ('cover_aspect' in body) {
    if (body.cover_aspect !== '16:9' && body.cover_aspect !== '1:1') {
      throw createError({
        statusCode: 400,
        statusMessage: "cover_aspect must be '16:9' or '1:1'",
      })
    }
    updates.cover_aspect = body.cover_aspect
  }

  if ('default_language_code' in body) {
    updates.default_language_code = toNullableString(body.default_language_code) ?? 'ja'
  }

  if ('lyric_offset_ms' in body) {
    const parsed = Number(body.lyric_offset_ms)
    if (!Number.isFinite(parsed)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'lyric_offset_ms must be a finite number',
      })
    }
    updates.lyric_offset_ms = Math.trunc(parsed)
  }

  const updated = await db
    .update(schema.songs)
    .set(updates)
    .where(eq(schema.songs.id, id))
    .returning()
    .get()

  return {
    ...updated,
    title: stripInlineRuby(updated.title),
    aliases: updated.aliases ?? [],
  }
})
