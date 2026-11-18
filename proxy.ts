import { NextResponse, type NextRequest } from 'next/server'
import { buildCsp, createNonce } from '@/lib/bezpieczenstwo/csp'
import { clientIp, hitRateLimit } from '@/lib/bezpieczenstwo/rate-limit'
import { updateSession } from '@/lib/baza_danych/proxy'

// Site-wide ceiling per client, across every route (pages, Server Actions, API). Normal browsing
// stays far below it; a flood is cut here with a cheap 429 before it reaches page rendering or the
// database, so one client cannot exhaust the server. API routes keep their own stricter limits.
const GLOBAL_LIMIT = 120
const GLOBAL_WINDOW_MS = 60_000

export async function proxy(request: NextRequest) {
  const verdict = hitRateLimit(`global:${clientIp(request)}`, GLOBAL_LIMIT, GLOBAL_WINDOW_MS)
  if (!verdict.ok) {
    return new NextResponse('Zbyt wiele żądań. Spróbuj ponownie za chwilę.', {
      status: 429,
      headers: {
        'Retry-After': String(verdict.resetSeconds),
        'RateLimit-Limit': String(verdict.limit),
        'RateLimit-Remaining': '0',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })
  }

  const nonce = createNonce()
  const csp = buildCsp(nonce)
  const response = await updateSession(request, { 'x-nonce': nonce, 'content-security-policy': csp })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  // Everything except build output and static files.
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|webp|ico|pdf|woff2?)$).*)'],
}
