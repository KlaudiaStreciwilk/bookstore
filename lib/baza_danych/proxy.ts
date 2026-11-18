import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { safeNextPath } from '@/lib/logowanie/redirect'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '@/lib/baza_danych/config'

const GUEST_ONLY_PATHS = ['/logowanie', '/rejestracja']

// Refreshes the session cookie on every request and does the quick redirects.
// This is only the first check: pages and actions verify the user again on the server.
export async function updateSession(request: NextRequest, extraRequestHeaders: Record<string, string> = {}) {
  const { pathname, search, searchParams } = request.nextUrl
  const isPanel = pathname === '/panel' || pathname.startsWith('/panel/')
  const hasSessionCookie = request.cookies.getAll().some(({ name }) => name.startsWith('sb-'))
  // Built after any cookie refresh, so the page sees both the new session and the CSP nonce.
  const next = () => {
    const headers = new Headers(request.headers)
    Object.entries(extraRequestHeaders).forEach(([key, value]) => headers.set(key, value))
    return NextResponse.next({ request: { headers } })
  }
  let response = next()

  let isLoggedIn = false
  if (isSupabaseConfigured && hasSessionCookie) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = next()
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value))
        },
      },
    })
    const { data } = await supabase.auth.getUser()
    isLoggedIn = Boolean(data.user)
  }

  function redirectTo(target: URL) {
    const redirect = NextResponse.redirect(target)
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  if (isPanel && !isLoggedIn) {
    const target = new URL('/logowanie', request.url)
    target.searchParams.set('next', `${pathname}${search}`)
    return redirectTo(target)
  }
  if (isLoggedIn && GUEST_ONLY_PATHS.includes(pathname)) {
    return redirectTo(new URL(safeNextPath(searchParams.get('next')), request.url))
  }
  return response
}
