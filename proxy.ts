import type { NextRequest } from 'next/server'
import { buildCsp, createNonce } from '@/lib/security/csp'
import { updateSession } from '@/lib/supabase/proxy'

export async function proxy(request: NextRequest) {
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
