import { eq } from 'drizzle-orm'
import { blob } from 'hub:blob'
import { db, schema } from 'hub:db'

export const CONCERT_COVER_URL_PREFIX = '/images/concerts/'

const IMAGES_URL_PREFIX = '/images/'
const CONCERTS_BLOB_PREFIX = 'concerts/'

export function extractConcertCoverBlobPath(url: string | null | undefined): string | null {
  if (typeof url !== 'string' || !url.startsWith(CONCERT_COVER_URL_PREFIX)) {
    return null
  }

  const blobPath = url.slice(IMAGES_URL_PREFIX.length)
  if (
    blobPath.length <= CONCERTS_BLOB_PREFIX.length ||
    blobPath.includes('..') ||
    blobPath.includes('\\') ||
    blobPath.includes('?') ||
    blobPath.includes('#')
  ) {
    return null
  }

  return blobPath
}

export async function cleanupConcertCoverIfUnused(
  oldUrl: string | null | undefined
): Promise<void> {
  const blobPath = extractConcertCoverBlobPath(oldUrl)
  if (!blobPath) {
    return
  }

  try {
    const stillReferenced = await db
      .select({ id: schema.concerts.id })
      .from(schema.concerts)
      .where(eq(schema.concerts.cover_image_url, oldUrl!))
      .get()

    if (stillReferenced) {
      return
    }

    await blob.del(blobPath)
  } catch (error) {
    console.error(
      JSON.stringify({
        message: 'Failed to cleanup unused concert cover',
        blobPath,
        error: error instanceof Error ? error.message : String(error),
      })
    )
  }
}
