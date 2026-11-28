import { sql } from 'drizzle-orm'
import { type AnySQLiteColumn, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export type CoverAspect = '16:9' | '1:1'
export type LicenseStatus = 'official' | 'authorized' | 'self' | 'ai_draft' | 'unknown'

export interface StoredLyricLine {
  text: string
  translation?: string
  start_ms?: number
  end_ms?: number | null
  note?: string
}

export const songs = sqliteTable(
  'songs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    parent_song_id: integer('parent_song_id').references((): AnySQLiteColumn => songs.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    title_ruby: text('title_ruby'),
    aliases: text('aliases', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    artist: text('artist'),
    album_title: text('album_title'),
    composer: text('composer'),
    lyricist: text('lyricist'),
    arranger: text('arranger'),
    youtube_video_id: text('youtube_video_id'),
    cover_aspect: text('cover_aspect').$type<CoverAspect>().notNull().default('16:9'),
    default_language_code: text('default_language_code').notNull().default('ja'),
    lyric_offset_ms: integer('lyric_offset_ms').notNull().default(0),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  table => [
    index('songs_parent_song_id_idx').on(table.parent_song_id),
    index('songs_youtube_video_id_idx').on(table.youtube_video_id),
  ]
)

export const lyric_versions = sqliteTable(
  'lyric_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    song_id: integer('song_id')
      .notNull()
      .references(() => songs.id, { onDelete: 'cascade' }),
    language_code: text('language_code').notNull(),
    label: text('label'),
    translated_title: text('translated_title'),
    lines: text('lines', { mode: 'json' }).$type<StoredLyricLine[]>().notNull(),
    line_count: integer('line_count').notNull().default(0),
    is_default: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    source: text('source'),
    translator: text('translator'),
    license_status: text('license_status').$type<LicenseStatus>(),
    note: text('note'),
    sort_order: integer('sort_order').notNull().default(0),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  table => [
    index('lyric_versions_song_id_idx').on(table.song_id),
    index('lyric_versions_song_lang_idx').on(table.song_id, table.language_code),
  ]
)

export const concerts = sqliteTable(
  'concerts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    artist: text('artist'),
    concert_date: text('concert_date').notNull(),
    venue: text('venue'),
    cover_image_url: text('cover_image_url'),
    note: text('note'),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  table => [index('concerts_date_idx').on(table.concert_date)]
)

export const concert_items = sqliteTable(
  'concert_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    concert_id: integer('concert_id')
      .notNull()
      .references(() => concerts.id, { onDelete: 'cascade' }),
    sort_order: integer('sort_order').notNull(),
    section: text('section'),
    display_title: text('display_title').notNull(),
    song_id: integer('song_id').references(() => songs.id, { onDelete: 'set null' }),
    note: text('note'),
  },
  table => [
    index('concert_items_concert_order_idx').on(table.concert_id, table.sort_order),
    index('concert_items_song_id_idx').on(table.song_id),
  ]
)

export type SongRow = typeof songs.$inferSelect
export type NewSongRow = typeof songs.$inferInsert
export type LyricVersionRow = typeof lyric_versions.$inferSelect
export type NewLyricVersionRow = typeof lyric_versions.$inferInsert
export type ConcertRow = typeof concerts.$inferSelect
export type NewConcertRow = typeof concerts.$inferInsert
export type ConcertItemRow = typeof concert_items.$inferSelect
export type NewConcertItemRow = typeof concert_items.$inferInsert
