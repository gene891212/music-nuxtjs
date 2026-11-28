import type { H3Event } from 'h3'

function timingSafeMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let mismatch = 0
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return mismatch === 0
}

/**
 * 驗證管理員寫入權限：
 * 若未設定 runtimeConfig.adminPassword（空字串），則允許本地直接寫入；
 * 若已設定，則檢查 x-admin-password 或 Authorization: Bearer <password>。
 */
export function requireAdminAuth(event: H3Event): void {
  const { adminPassword } = useRuntimeConfig(event)
  if (!adminPassword) {
    return
  }

  const headerPassword = getHeader(event, 'x-admin-password')
  const authHeader = getHeader(event, 'authorization')
  const bearerToken =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : ''

  const candidate = headerPassword || bearerToken
  if (!candidate || !timingSafeMatch(candidate, adminPassword)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: invalid or missing admin password',
    })
  }
}
