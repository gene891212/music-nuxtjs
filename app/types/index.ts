/**
 * Ruby 注音標記（用於日文假名等）
 * @example { s: 0, e: 1, rt: "ひら" } 表示文字索引 0-1 的注音是 "ひら"
 */
export interface RubyAnnotation {
  /** 起始字元索引（包含） */
  s: number
  /** 結束字元索引（不包含） */
  e: number
  /** 注音文字（ruby text） */
  rt: string
}

/**
 * 歌詞行（資料庫儲存格式）
 * 包含時間軸、可選的翻譯文字、單句備註和相容舊版的 Ruby 注音
 */
export interface LyricsLine {
  /** 歌詞文本（支援多行與行內 {漢字|かな} 標記） */
  text: string
  /** 對應翻譯文字（可選，支援多行） */
  translation?: string
  /** 開始時間（毫秒） */
  start_ms?: number
  /** 結束時間（毫秒），可能為 null */
  end_ms?: number | null
  /** 單句備註或譯註（可選） */
  note?: string
  /** Ruby 注音標記（可選，相容舊版格式） */
  ruby?: RubyAnnotation[]
}

/**
 * 歌詞資料結構
 */
export interface LyricsPayload {
  lines: LyricsLine[]
}
