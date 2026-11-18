import { NextResponse, type NextRequest } from 'next/server'
import { safeNextPath } from '@/lib/logowanie/redirect'
import { createClient } from '@/lib/baza_danych/server'

// Landing point for links in e-mails (account confirmation, password reset).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(safeNextPath(searchParams.get('next')), request.url))
  }
  return NextResponse.redirect(new URL('/logowanie?blad=link', request.url))
}
