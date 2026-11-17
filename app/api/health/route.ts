import { apiJson } from '@/lib/api/http'

// Liveness probe: no data, no auth. Used to check that the server still answers during load tests.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET() {
  return apiJson({ status: 'ok', time: new Date().toISOString() })
}
