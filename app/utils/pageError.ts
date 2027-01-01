export type PageErrorKind = 'song' | 'concert'

/**
 * 把資料頁的 API 錯誤轉成整頁錯誤：找不到或編號無效一律回 404（讓搜尋引擎知道頁面不存在），
 * 其他錯誤維持原狀態碼，交給 app/error.vue 顯示。
 */
export function createPageError(error: unknown, kind: PageErrorKind) {
  const status = (error as { statusCode?: number } | null | undefined)?.statusCode
  const statusCode = !error || status === 400 || status === 404 ? 404 : (status ?? 500)
  return createError({
    statusCode,
    statusMessage: statusCode === 404 ? 'Not Found' : 'Server Error',
    data: { kind },
    fatal: true,
  })
}

/** 列表頁讀不到資料時回 503，避免以 200 送出空白頁，讓搜尋引擎誤判沒有內容 */
export function createUnavailableError() {
  return createError({ statusCode: 503, statusMessage: 'Service Unavailable', fatal: true })
}

/** 動態路由的 [id] 必須是正整數，否則直接 404，不打 API */
export function isPositiveIntParam(value: unknown): boolean {
  return typeof value === 'string' && /^[1-9]\d*$/.test(value)
}
