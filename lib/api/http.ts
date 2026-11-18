import { NextResponse } from 'next/server'
import { clientIp, hitRateLimit } from '@/lib/bezpieczenstwo/rate-limit'

// Shared helpers for the public API route handlers: uniform JSON shape, safe headers, generic
// errors (never leak internals) and one place that enforces rate limits.

type JsonInit = { status?: number; cacheSeconds?: number }

export function apiJson(data: unknown, init: JsonInit = {}) {
  const cache = init.cacheSeconds && init.cacheSeconds > 0 ? `public, max-age=${init.cacheSeconds}` : 'no-store'
  return NextResponse.json(data, {
    status: init.status ?? 200,
    headers: { 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' },
  })
}

// Generic, client-safe error. The message is always something we are happy to show publicly.
export function apiError(status: number, message: string) {
  return apiJson({ error: message }, { status })
}

type LimitOptions = { name: string; limit: number; windowMs: number }

// Returns a ready 429 response when the caller is over the limit, or null to let the handler run.
export function enforceRateLimit(request: Request, options: LimitOptions): NextResponse | null {
  const verdict = hitRateLimit(`${options.name}:${clientIp(request)}`, options.limit, options.windowMs)
  if (verdict.ok) return null

  const response = apiError(429, 'Zbyt wiele żądań. Spróbuj ponownie za chwilę.')
  response.headers.set('Retry-After', String(verdict.resetSeconds))
  response.headers.set('RateLimit-Limit', String(verdict.limit))
  response.headers.set('RateLimit-Remaining', '0')
  response.headers.set('RateLimit-Reset', String(verdict.resetSeconds))
  return response
}

// Book ids/slugs are lowercase kebab-case; reject anything else before touching the data layer.
const SLUG_PATTERN = /^[a-z0-9-]{1,100}$/

export function isSlug(value: string): boolean {
  return SLUG_PATTERN.test(value)
}
