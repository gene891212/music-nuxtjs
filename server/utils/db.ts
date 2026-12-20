import { type SQL, type SQLWrapper, sql } from 'drizzle-orm'

/**
 * Cloudflare D1 單一 SQL 查詢最多允許 100 個綁定參數（超過時 inArray 會失敗）。
 * 改將 ID 陣列序列化為單一 JSON 字串參數並以 SQLite / D1 內建的 json_each() 展開。
 */
export function inNumberList(column: SQLWrapper, ids: readonly number[]): SQL {
  if (ids.length === 0) {
    return sql`0`
  }
  return sql`${column} IN (SELECT value FROM json_each(${JSON.stringify(ids)}))`
}
