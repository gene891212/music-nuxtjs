import { blob } from 'hub:blob'

const CONCERTS_BLOB_PREFIX = 'concerts/'

export default defineEventHandler(event => {
  const pathname = getRouterParam(event, 'pathname') || ''

  if (
    !pathname.startsWith(CONCERTS_BLOB_PREFIX) ||
    pathname.length <= CONCERTS_BLOB_PREFIX.length ||
    pathname.includes('..') ||
    pathname.includes('\\')
  ) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Image not found',
    })
  }

  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')

  return blob.serve(event, pathname)
})
