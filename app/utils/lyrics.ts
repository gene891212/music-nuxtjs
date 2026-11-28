/**
 * 歌詞解析工具函數
 * 支援 SRT、LRC 和純文字格式
 */

import type { LyricsLine, LyricsPayload, RubyAnnotation } from '../types'

export interface RubyPart {
  type: 'text' | 'ruby'
  content: string
  rt?: string
}

/**
 * 將舊版 Ruby 字元索引陣列轉換為行內 `{漢字|かな}` 語法
 */
export function convertRubyOffsetsToInline(text: string, ruby?: RubyAnnotation[]): string {
  if (!text || !ruby || ruby.length === 0) return text

  const sorted = [...ruby].sort((a, b) => a.s - b.s)
  let result = ''
  let lastIndex = 0

  for (const item of sorted) {
    if (item.s < lastIndex || item.e > text.length || item.s >= item.e) {
      continue
    }
    if (item.s > lastIndex) {
      result += text.slice(lastIndex, item.s)
    }
    result += `{${text.slice(item.s, item.e)}|${item.rt}}`
    lastIndex = item.e
  }

  if (lastIndex < text.length) {
    result += text.slice(lastIndex)
  }

  return result
}

/**
 * 解析行內 `{漢字|かな}` 標記（亦相容舊版 ruby 偏移陣列）
 */
export function parseInlineRuby(text: string, legacyRuby?: RubyAnnotation[]): RubyPart[] {
  if (!text) return []

  const normalized =
    legacyRuby && legacyRuby.length > 0 && !/\{[^{}|]+\|[^{}|]+\}/.test(text)
      ? convertRubyOffsetsToInline(text, legacyRuby)
      : text

  const parts: RubyPart[] = []
  const regex = /\{([^{}|]+)\|([^{}|]+)\}/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: normalized.slice(lastIndex, match.index),
      })
    }
    parts.push({
      type: 'ruby',
      content: match[1]!,
      rt: match[2]!,
    })
    lastIndex = regex.lastIndex
  }

  if (lastIndex < normalized.length) {
    parts.push({
      type: 'text',
      content: normalized.slice(lastIndex),
    })
  }

  return parts.length > 0 ? parts : [{ type: 'text', content: normalized }]
}

/**
 * 移除行內 `{漢字|かな}` 標記，保留純文字
 */
export function stripInlineRuby(text: string): string {
  if (!text) return ''
  return text.replace(/\{([^{}|]+)\|([^{}|]+)\}/g, '$1')
}

/**
 * 解析 SRT 字幕格式
 */
export function parseSRT(content: string): LyricsPayload {
  const lines: LyricsLine[] = []
  const normalized = content.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return { lines }

  const blocks = normalized.split(/\n{2,}/)

  for (const block of blocks) {
    const linesArray = block.split('\n')
    const timeLineIndex = linesArray[1]?.includes('-->')
      ? 1
      : linesArray[0]?.includes('-->')
        ? 0
        : -1
    if (timeLineIndex === -1) continue

    const timecode = linesArray[timeLineIndex]
    if (!timecode) continue

    const text = linesArray.slice(timeLineIndex + 1).join('\n')

    const timeMatch = timecode.match(
      /(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})\s+-->\s+(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})/
    )
    if (
      timeMatch &&
      timeMatch[1] &&
      timeMatch[2] &&
      timeMatch[3] &&
      timeMatch[4] &&
      timeMatch[5] &&
      timeMatch[6] &&
      timeMatch[7] &&
      timeMatch[8]
    ) {
      const startMs =
        parseInt(timeMatch[1], 10) * 3600000 +
        parseInt(timeMatch[2], 10) * 60000 +
        parseInt(timeMatch[3], 10) * 1000 +
        parseInt(timeMatch[4], 10)
      const endMs =
        parseInt(timeMatch[5], 10) * 3600000 +
        parseInt(timeMatch[6], 10) * 60000 +
        parseInt(timeMatch[7], 10) * 1000 +
        parseInt(timeMatch[8], 10)

      lines.push({ start_ms: startMs, end_ms: endMs, text })
    }
  }

  return { lines }
}

const LRC_TIMESTAMP_REGEX = /\[(\d{1,2}):(\d{2})(?:[.:](\d+))?\]/g
const LRC_DETECT_REGEX = /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/
const LRC_META_TAG_REGEX = /^\[[a-zA-Z]+:[^\]]*\]$/

/**
 * 解析 LRC 歌詞格式（支援單行多時間戳與無時間戳多行延續）
 */
export function parseLRC(content: string): LyricsPayload {
  const lines: LyricsLine[] = []
  const lrcLines = content.replace(/\r\n?/g, '\n').split('\n')
  const timestamps: Array<{ start_ms: number; text: string }> = []
  let lastTimestampIndices: number[] = []

  for (const line of lrcLines) {
    const trimmedLine = line.trim()
    if (!trimmedLine) continue

    const matches = [...line.matchAll(LRC_TIMESTAMP_REGEX)]
    if (matches.length === 0) {
      if (LRC_META_TAG_REGEX.test(trimmedLine)) {
        continue
      }
      if (lastTimestampIndices.length > 0) {
        for (const idx of lastTimestampIndices) {
          const entry = timestamps[idx]
          if (entry) {
            entry.text = entry.text ? `${entry.text}\n${trimmedLine}` : trimmedLine
          }
        }
      }
      continue
    }

    const text = line.replace(LRC_TIMESTAMP_REGEX, '').trim()
    const pushedIndices: number[] = []

    for (const match of matches) {
      if (!match[1] || !match[2]) continue
      const minutes = parseInt(match[1], 10)
      const seconds = parseInt(match[2], 10)
      const frac = match[3] ? match[3].slice(0, 3).padEnd(3, '0') : ''
      const milliseconds = frac ? parseInt(frac, 10) : 0
      const start_ms = minutes * 60000 + seconds * 1000 + milliseconds

      pushedIndices.push(timestamps.length)
      timestamps.push({ start_ms, text })
    }

    lastTimestampIndices = pushedIndices
  }

  timestamps.sort((a, b) => a.start_ms - b.start_ms)

  for (let i = 0; i < timestamps.length; i++) {
    const current = timestamps[i]!
    const next = timestamps[i + 1]

    const end_ms = next ? next.start_ms : null

    lines.push({
      start_ms: current.start_ms,
      end_ms: end_ms,
      text: current.text,
    })
  }

  return { lines }
}

/**
 * 自動檢測並解析歌詞格式（SRT、LRC 或純文字）
 */
export function parseAuto(content: string): LyricsPayload {
  const trimmed = content.replace(/\r\n?/g, '\n').trim()
  if (!trimmed) return { lines: [] }

  if (trimmed.includes('-->')) {
    return parseSRT(trimmed)
  }

  if (LRC_DETECT_REGEX.test(trimmed)) {
    return parseLRC(trimmed)
  }

  const lines: LyricsLine[] = trimmed
    .split('\n')
    .filter(line => line.trim())
    .map(text => ({ text }))

  return { lines }
}
