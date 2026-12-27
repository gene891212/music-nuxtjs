import type { LyricsLine } from '~/types'

export type CoverAspect = '16:9' | '1:1'

export type LicenseStatus = 'official' | 'authorized' | 'self' | 'ai_draft' | 'unknown'

export interface SongRecord {
  id: number
  title: string
  title_ruby: string | null
  artist: string | null
  album_title: string | null
  composer: string | null
  lyricist: string | null
  arranger: string | null
  youtube_video_id: string | null
  cover_aspect: CoverAspect
  default_language_code: string
  lyric_offset_ms: number
  parent_song_id: number | null
  aliases: string[]
  created_at: string
  updated_at: string
}

export interface SongListRecord extends SongRecord {
  languages: string[]
  translated_titles: Record<string, string>
  has_lyrics: boolean
  lyric_version_count: number
}

export interface LyricVersionRecord {
  id: number
  song_id: number
  language_code: string
  label: string | null
  translated_title: string | null
  lines: LyricsLine[]
  line_count: number
  is_default: boolean
  source: string | null
  translator: string | null
  license_status: LicenseStatus | null
  note: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface RelatedSongSummary {
  id: number
  title: string
  artist: string | null
  youtube_video_id: string | null
  cover_aspect: CoverAspect
  parent_song_id: number | null
}

export interface SongConcertRef {
  concert_id: number
  title: string
  artist: string | null
  concert_date: string
  venue: string | null
  section: string | null
  sort_order: number
  display_title: string
  note: string | null
}

export interface SongDetailRecord extends SongRecord {
  lyric_versions: LyricVersionRecord[]
  related_versions: RelatedSongSummary[]
  concerts?: SongConcertRef[]
}

export interface CreateSongInput {
  title: string
  title_ruby?: string | null
  artist?: string | null
  album_title?: string | null
  composer?: string | null
  lyricist?: string | null
  arranger?: string | null
  youtube_video_id?: string | null
  cover_aspect?: CoverAspect
  default_language_code?: string | null
  lyric_offset_ms?: number
  parent_song_id?: number | null
  aliases?: string[]
}

export type UpdateSongInput = Partial<CreateSongInput>

export interface CreateLyricVersionInput {
  song_id: number
  language_code: string
  label?: string | null
  translated_title?: string | null
  lines?: LyricsLine[]
  is_default?: boolean
  source?: string | null
  translator?: string | null
  license_status?: LicenseStatus | null
  note?: string | null
  sort_order?: number
}

export type UpdateLyricVersionInput = Partial<Omit<CreateLyricVersionInput, 'song_id'>>

export interface ConcertLinkedSong {
  id: number
  title: string
  artist?: string | null
  youtube_video_id: string | null
  cover_aspect: CoverAspect
  sort_order?: number
  section?: string | null
}

export interface ConcertItemRecord {
  id: number
  concert_id: number
  sort_order: number
  section: string | null
  display_title: string
  song_id: number | null
  note: string | null
  song?: ConcertLinkedSong | null
}

export interface ConcertRecord {
  id: number
  title: string
  artist: string | null
  concert_date: string
  venue: string | null
  cover_image_url: string | null
  note: string | null
  created_at: string
  updated_at: string
  items?: ConcertItemRecord[]
  item_count?: number
  linked_count?: number
  preview_songs?: ConcertLinkedSong[]
}

export interface FeaturedSongRef {
  song_id: number
  concert: Pick<ConcertRecord, 'id' | 'title' | 'artist' | 'concert_date'>
}

export interface CreateConcertInput {
  title: string
  artist?: string | null
  concert_date: string
  venue?: string | null
  cover_image_url?: string | null
  note?: string | null
  items?: Array<{
    sort_order?: number
    section?: string | null
    display_title: string
    song_id?: number | null
    note?: string | null
  }>
}

export type UpdateConcertInput = Partial<CreateConcertInput>

export interface YouTubeOEmbedResponse {
  youtube_video_id: string
  title: string
  author_name: string
  is_topic: boolean
  cover_aspect: CoverAspect
}

export interface UploadedConcertCover {
  pathname: string
  url: string
  contentType: string
  size: number
}

const ADMIN_PASSWORD_STORAGE_KEY = 'ytm_admin_password'

/**
 * 管理員密碼狀態管理（於 client 端同步 localStorage）
 */
export const useAdminPassword = () => {
  const adminPassword = useState<string>('admin-password', () => '')

  if (import.meta.client && !adminPassword.value) {
    try {
      const saved = window.localStorage.getItem(ADMIN_PASSWORD_STORAGE_KEY)
      if (saved) {
        adminPassword.value = saved
      }
    } catch {
      // Ignore storage access errors
    }
  }

  const setAdminPassword = (value: string) => {
    adminPassword.value = value
    if (import.meta.client) {
      try {
        if (value) {
          window.localStorage.setItem(ADMIN_PASSWORD_STORAGE_KEY, value)
        } else {
          window.localStorage.removeItem(ADMIN_PASSWORD_STORAGE_KEY)
        }
      } catch {
        // Ignore storage access errors
      }
    }
  }

  const clearAdminPassword = () => setAdminPassword('')

  return {
    adminPassword,
    setAdminPassword,
    clearAdminPassword,
  }
}

/**
 * 資料庫操作 Composable（透過 Nuxt Nitro API 存取 SQLite / D1）
 */
export const useDatabase = () => {
  const { adminPassword } = useAdminPassword()

  const getAuthHeaders = (): Record<string, string> | undefined => {
    return adminPassword.value ? { 'x-admin-password': adminPassword.value } : undefined
  }

  const getSongs = async (): Promise<SongListRecord[]> => {
    return await $fetch<SongListRecord[]>('/api/songs')
  }

  const getSongById = async (songId: number): Promise<SongDetailRecord> => {
    return await $fetch<SongDetailRecord>(`/api/songs/${songId}`)
  }

  const createSong = async (song: CreateSongInput): Promise<SongRecord> => {
    return await $fetch<SongRecord>('/api/songs', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: song,
    })
  }

  const updateSong = async (songId: number, song: UpdateSongInput): Promise<SongRecord> => {
    return await $fetch<SongRecord>(`/api/songs/${songId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: song,
    })
  }

  const deleteSong = async (songId: number): Promise<void> => {
    await $fetch(`/api/songs/${songId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
  }

  const createLyrics = async (lyrics: CreateLyricVersionInput): Promise<LyricVersionRecord> => {
    return await $fetch<LyricVersionRecord>('/api/lyrics', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: lyrics,
    })
  }

  const updateLyrics = async (
    lyricId: number,
    input: UpdateLyricVersionInput
  ): Promise<LyricVersionRecord> => {
    return await $fetch<LyricVersionRecord>(`/api/lyrics/${lyricId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: input,
    })
  }

  const deleteLyrics = async (lyricId: number): Promise<void> => {
    await $fetch(`/api/lyrics/${lyricId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
  }

  const getConcerts = async (): Promise<ConcertRecord[]> => {
    return await $fetch<ConcertRecord[]>('/api/concerts')
  }

  const getFeatured = async (): Promise<FeaturedSongRef[]> => {
    return await $fetch<FeaturedSongRef[]>('/api/featured')
  }

  const getConcertById = async (concertId: number): Promise<ConcertRecord> => {
    return await $fetch<ConcertRecord>(`/api/concerts/${concertId}`)
  }

  const createConcert = async (concert: CreateConcertInput): Promise<ConcertRecord> => {
    return await $fetch<ConcertRecord>('/api/concerts', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: concert,
    })
  }

  const updateConcert = async (
    concertId: number,
    concert: UpdateConcertInput
  ): Promise<ConcertRecord> => {
    return await $fetch<ConcertRecord>(`/api/concerts/${concertId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: concert,
    })
  }

  const deleteConcert = async (concertId: number): Promise<void> => {
    await $fetch(`/api/concerts/${concertId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
  }

  const fetchYouTubeMeta = async (urlOrId: string): Promise<YouTubeOEmbedResponse> => {
    return await $fetch<YouTubeOEmbedResponse>('/api/youtube/oembed', {
      query: { url: urlOrId },
    })
  }

  const uploadConcertCover = async (
    file: Blob,
    filename = 'cover.webp'
  ): Promise<UploadedConcertCover> => {
    const formData = new FormData()
    formData.append('file', file, filename)
    return await $fetch<UploadedConcertCover>('/api/uploads/concert-cover', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    })
  }

  return {
    getSongs,
    getSongById,
    createSong,
    updateSong,
    deleteSong,
    createLyrics,
    updateLyrics,
    deleteLyrics,
    getConcerts,
    getFeatured,
    getConcertById,
    createConcert,
    updateConcert,
    deleteConcert,
    uploadConcertCover,
    fetchYouTubeMeta,
  }
}
