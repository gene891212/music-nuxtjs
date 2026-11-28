import type { RubyAnnotation } from '../../app/types'
import { convertRubyOffsetsToInline } from '../../app/utils/lyrics'
import type { LicenseStatus, StoredLyricLine } from '../db/schema'

interface IncomingLine {
  text?: unknown
  translation?: unknown
  start_ms?: unknown
  end_ms?: unknown
  note?: unknown
  ruby?: RubyAnnotation[]
}

const VALID_LICENSE_STATUSES = new Set<LicenseStatus>([
  'official',
  'authorized',
  'self',
  'ai_draft',
  'unknown',
])

export function toNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

export function parseLicenseStatus(value: unknown): LicenseStatus | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid license_status',
    })
  }
  const trimmed = value.trim()
  if (!trimmed) return null
  if (!VALID_LICENSE_STATUSES.has(trimmed as LicenseStatus)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid license_status',
    })
  }
  return trimmed as LicenseStatus
}

export function normalizeStoredLyricLines(rawLines: unknown): StoredLyricLine[] | undefined {
  if (!Array.isArray(rawLines)) return undefined
  return rawLines.map((item: IncomingLine) => {
    const rawText = typeof item?.text === 'string' ? item.text : String(item?.text ?? '')
    const text =
      Array.isArray(item?.ruby) && item.ruby.length > 0
        ? convertRubyOffsetsToInline(rawText, item.ruby)
        : rawText

    const line: StoredLyricLine = { text }
    const translation = toNullableString(item?.translation)
    if (translation) {
      line.translation = translation
    }
    if (item?.start_ms !== undefined && item?.start_ms !== null && item?.start_ms !== '') {
      const startMs = Number(item.start_ms)
      if (Number.isFinite(startMs)) {
        line.start_ms = Math.trunc(startMs)
      }
    }
    if (item?.end_ms !== undefined) {
      if (item.end_ms === null) {
        line.end_ms = null
      } else if (item.end_ms !== '') {
        const endMs = Number(item.end_ms)
        if (Number.isFinite(endMs)) {
          line.end_ms = Math.trunc(endMs)
        }
      }
    }
    const note = toNullableString(item?.note)
    if (note) {
      line.note = note
    }
    return line
  })
}
