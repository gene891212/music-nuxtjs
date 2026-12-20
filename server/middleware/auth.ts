import { requireAdminAuth, requireAgentAuth } from '../utils/adminAuth'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export default defineEventHandler(event => {
  const { pathname } = getRequestURL(event)
  if (pathname !== '/api' && !pathname.startsWith('/api/')) {
    return
  }

  // Allow Nuxt DevTools Drizzle Studio (e.g. POST /api/_hub/db/launch-studio) in dev
  if (import.meta.dev && pathname.startsWith('/api/_hub/')) {
    return
  }

  if (SAFE_METHODS.has(event.method.toUpperCase())) {
    return
  }

  if (pathname === '/api/agent' || pathname.startsWith('/api/agent/')) {
    requireAgentAuth(event)
    return
  }

  requireAdminAuth(event)
})
