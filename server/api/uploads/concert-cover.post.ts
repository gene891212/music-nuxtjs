import { blob, ensureBlob } from 'hub:blob'
import { requireAdminAuth } from '../../utils/adminAuth'

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/webp': '.webp',
  'image/png': '.png',
  'image/jpeg': '.jpg',
}

export default defineEventHandler(async event => {
  requireAdminAuth(event)

  const form = await readFormData(event)
  const file = form.get('file')

  if (!(file instanceof Blob)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing image file',
    })
  }

  ensureBlob(file, {
    maxSize: '5MB' as Parameters<typeof ensureBlob>[1]['maxSize'],
    types: ['image/jpeg', 'image/png', 'image/webp'],
  })

  const ext = EXTENSION_BY_MIME[file.type]
  if (!ext) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Unsupported image type',
    })
  }

  const stored = await blob.put(`concerts/cover${ext}`, file, {
    addRandomSuffix: true,
    contentType: file.type,
  })

  return {
    pathname: stored.pathname,
    url: `/images/${stored.pathname}`,
    contentType: stored.contentType,
    size: stored.size,
  }
})
