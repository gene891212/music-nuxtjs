import { and, eq, gt, max } from 'drizzle-orm'
import { db, schema } from 'hub:db'

function toIsoDate(value: string | null | undefined): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function latest(...values: (string | null | undefined)[]): string | null {
  const dates = values.map(toIsoDate).filter((v): v is string => v !== null)
  return dates.length ? dates.sort().at(-1)! : null
}

export default defineEventHandler(async event => {
  const siteUrl = String(useRuntimeConfig(event).public.siteUrl).replace(/\/+$/, '')

  // 只收錄至少有一份非空歌詞的歌曲，避免把空白播放頁送進索引
  const [songRows, concertRows] = await Promise.all([
    db
      .select({
        id: schema.songs.id,
        updated_at: schema.songs.updated_at,
        lyrics_updated_at: max(schema.lyric_versions.updated_at),
      })
      .from(schema.songs)
      .innerJoin(
        schema.lyric_versions,
        and(
          eq(schema.lyric_versions.song_id, schema.songs.id),
          gt(schema.lyric_versions.line_count, 0)
        )
      )
      .groupBy(schema.songs.id),
    db
      .select({ id: schema.concerts.id, updated_at: schema.concerts.updated_at })
      .from(schema.concerts),
  ])

  const entries: { loc: string; lastmod: string | null }[] = [
    { loc: `${siteUrl}/`, lastmod: null },
    { loc: `${siteUrl}/songs`, lastmod: null },
    { loc: `${siteUrl}/concerts`, lastmod: null },
    ...songRows.map(row => ({
      loc: `${siteUrl}/player/${row.id}`,
      lastmod: latest(row.updated_at, row.lyrics_updated_at),
    })),
    ...concertRows.map(row => ({
      loc: `${siteUrl}/concerts/${row.id}`,
      lastmod: latest(row.updated_at),
    })),
  ]

  const body = entries
    .map(
      ({ loc, lastmod }) =>
        `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
    )
    .join('\n')

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
})
