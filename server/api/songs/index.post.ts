import { eq } from 'drizzle-orm'
import { db, schema } from 'hub:db'
import { stripInlineRuby } from '../../../app/utils/lyrics'
import { kanaToRomajiVariants } from '../../../app/utils/romaji'
import { requireAdminAuth } from '../../utils/adminAuth'
import { toNullableString } from '../../utils/lyrics'
import { detectCoverAspect, normalizeYouTubeVideoId } from '../../utils/youtube'

const INLINE_RUBY_PATTERN = /\{[^{}|]+\|[^{}|]+\}/

function normalizeAliases(raw: unknown, extra: string[] = []): string[] {
  const rawItems = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []

  const seen = new Set<string>()
  const result: string[] = []

  for (const item of [...rawItems, ...extra]) {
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

  const body = await readBody<Record<string, unknown>>(event)
  const rawTitle = typeof body?.title === 'string' ? body.title.trim() : ''
  if (!rawTitle) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Song title is required',
    })
  }

  const plainTitle = stripInlineRuby(rawTitle)
  const explicitTitleRuby = toNullableString(body.title_ruby)
  const titleRuby = explicitTitleRuby ?? (INLINE_RUBY_PATTERN.test(rawTitle) ? rawTitle : null)

  const romajiVariants = kanaToRomajiVariants(titleRuby ?? rawTitle)
  const aliases = normalizeAliases(body.aliases, romajiVariants)

  let parentSongId: number | null = null
  if (
    body.parent_song_id !== undefined &&
    body.parent_song_id !== null &&
    body.parent_song_id !== ''
  ) {
    const rawParent = body.parent_song_id
    const parsedParentId =
      typeof rawParent === 'number' || (typeof rawParent === 'string' && rawParent.trim() !== '')
        ? Number(rawParent)
        : NaN
    if (!Number.isInteger(parsedParentId) || parsedParentId <= 0) {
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
    parentSongId = parsedParentId
  }

  let lyricOffsetMs = 0
  if (
    body.lyric_offset_ms !== undefined &&
    body.lyric_offset_ms !== null &&
    body.lyric_offset_ms !== ''
  ) {
    const parsed = Number(body.lyric_offset_ms)
    if (!Number.isFinite(parsed)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'lyric_offset_ms must be a finite number',
      })
    }
    lyricOffsetMs = Math.trunc(parsed)
  }

  const youtubeVideoId = normalizeYouTubeVideoId(body.youtube_video_id)

  let coverAspect: '16:9' | '1:1' = '16:9'
  if (body.cover_aspect !== undefined && body.cover_aspect !== null && body.cover_aspect !== '') {
    if (body.cover_aspect !== '16:9' && body.cover_aspect !== '1:1') {
      throw createError({
        statusCode: 400,
        statusMessage: "cover_aspect must be '16:9' or '1:1'",
      })
    }
    coverAspect = body.cover_aspect
  } else if (youtubeVideoId) {
    coverAspect = await detectCoverAspect(youtubeVideoId)
  }

  const now = new Date().toISOString()

  const created = await db
    .insert(schema.songs)
    .values({
      parent_song_id: parentSongId,
      title: plainTitle,
      title_ruby: titleRuby,
      aliases,
      artist: toNullableString(body.artist),
      album_title: toNullableString(body.album_title),
      composer: toNullableString(body.composer),
      lyricist: toNullableString(body.lyricist),
      arranger: toNullableString(body.arranger),
      youtube_video_id: youtubeVideoId,
      cover_aspect: coverAspect,
      default_language_code: toNullableString(body.default_language_code) ?? 'ja',
      lyric_offset_ms: lyricOffsetMs,
      created_at: now,
      updated_at: now,
    })
    .returning()
    .get()

  setResponseStatus(event, 201)
  return {
    ...created,
    title: stripInlineRuby(created.title),
    aliases: created.aliases ?? [],
  }
})
