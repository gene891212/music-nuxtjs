import { extractYouTubeVideoId } from '../../../app/utils/youtube'

const TOPIC_CHANNEL_PATTERN = /\s-\s(Topic|主題|トピック)$/i

interface OEmbedPayload {
  title?: string
  author_name?: string
}

export default defineEventHandler(async event => {
  const query = getQuery(event)
  const rawInput =
    typeof query.id === 'string' && query.id.trim()
      ? query.id.trim()
      : typeof query.url === 'string' && query.url.trim()
        ? query.url.trim()
        : ''

  const id = extractYouTubeVideoId(rawInput)
  if (!id) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid or missing YouTube video ID or URL',
    })
  }

  let response: Response
  try {
    response = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
      { signal: AbortSignal.timeout(4000) }
    )
  } catch {
    throw createError({
      statusCode: 502,
      statusMessage: 'Failed to fetch YouTube oEmbed metadata',
    })
  }

  if (!response.ok) {
    throw createError({
      statusCode: response.status === 404 ? 404 : 502,
      statusMessage:
        response.status === 404
          ? 'YouTube video not found'
          : `YouTube oEmbed returned ${response.status}`,
    })
  }

  const data = (await response.json()) as OEmbedPayload
  const title = typeof data.title === 'string' ? data.title : ''
  const authorName = typeof data.author_name === 'string' ? data.author_name : ''
  const isTopic = TOPIC_CHANNEL_PATTERN.test(authorName)

  return {
    youtube_video_id: id,
    title,
    author_name: authorName,
    is_topic: isTopic,
    cover_aspect: isTopic ? ('1:1' as const) : ('16:9' as const),
  }
})
