import { supabaseUrl } from '@/lib/baza_danych/config'

// Content Security Policy with a fresh nonce per request (Next.js applies it to its own scripts).
// Only scripts carrying the nonce may run, so injected markup cannot execute JavaScript.
export function createNonce() {
  return Buffer.from(crypto.randomUUID()).toString('base64')
}

export function buildCsp(nonce: string) {
  const isDev = process.env.NODE_ENV === 'development'
  // Avatars are served by Supabase Storage; nothing else is loaded from outside the site.
  const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : ''
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    // Animations set inline style attributes, which a nonce cannot cover.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${supabaseOrigin}`.trim(),
    "font-src 'self'",
    `connect-src 'self'${isDev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]
  // A local Supabase runs on plain http; upgrading its URLs would break avatars.
  if (supabaseOrigin.startsWith('https:')) directives.push('upgrade-insecure-requests')
  return directives.join('; ')
}
