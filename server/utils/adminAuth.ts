import type { H3Event } from 'h3'

const encoder = new TextEncoder()

function timingSafeMatch(candidate: string, expected: string): boolean {
  const a = encoder.encode(candidate)
  const b = encoder.encode(expected)
  let mismatch = a.byteLength ^ b.byteLength
  for (let i = 0; i < b.byteLength; i++) {
    mismatch |= (a[i] ?? 0) ^ b[i]!
  }
  return mismatch === 0
}

function extractBearerToken(event: H3Event): string {
  const authHeader = getHeader(event, 'authorization')?.trim()
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return ''
  }
  return authHeader.slice(7).trim()
}

/**
 * 驗證管理員寫入權限（同步）：
 * - 開發環境若未設定 runtimeConfig.adminPassword（空字串），允許直接寫入；
 * - 生產環境採 fail-closed：未設定時記錄錯誤並回傳 401；
 * - 已設定時檢查 x-admin-password 或 Authorization: Bearer <password>。
 */
export function requireAdminAuth(event: H3Event): void {
  const { adminPassword } = useRuntimeConfig(event)
  if (!adminPassword) {
    if (import.meta.dev) {
      return
    }
    console.error(
      JSON.stringify({ message: 'NUXT_ADMIN_PASSWORD is not configured in production' })
    )
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: admin authentication is not configured',
    })
  }

  const candidate = getHeader(event, 'x-admin-password')?.trim() || extractBearerToken(event)
  if (!candidate || !timingSafeMatch(candidate, adminPassword)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: invalid or missing admin password',
    })
  }
}

/**
 * 驗證 Agent API 寫入權限（同步）：
 * - 開發環境若未設定 runtimeConfig.agentApiKey（空字串），允許直接寫入；
 * - 生產環境採 fail-closed：未設定時記錄錯誤並回傳 401；
 * - 已設定時檢查 x-agent-api-key 或 Authorization: Bearer <key>。
 */
export function requireAgentAuth(event: H3Event): void {
  const { agentApiKey } = useRuntimeConfig(event)
  if (!agentApiKey) {
    if (import.meta.dev) {
      return
    }
    console.error(JSON.stringify({ message: 'NUXT_AGENT_API_KEY is not configured in production' }))
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: agent authentication is not configured',
    })
  }

  const candidate = getHeader(event, 'x-agent-api-key')?.trim() || extractBearerToken(event)
  if (!candidate || !timingSafeMatch(candidate, agentApiKey)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: invalid or missing agent API key',
    })
  }
}
