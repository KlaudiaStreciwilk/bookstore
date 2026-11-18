import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { User } from '@/lib/logowanie/types'
import { avatarUrl, isSupabaseConfigured } from '@/lib/baza_danych/config'
import { createClient } from '@/lib/baza_danych/server'

// Single source of truth for "who is logged in". The header switches between the
// guest buttons and the avatar menu based on this value. Cached per request.
export const getCurrentUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured) return null
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  const { data: profile } = await supabase.from('profiles').select('display_name, avatar_path').eq('id', data.user.id).maybeSingle()
  return {
    id: data.user.id,
    email: data.user.email ?? '',
    name: profile?.display_name ?? data.user.user_metadata?.display_name ?? data.user.email ?? 'Czytelnik',
    avatarUrl: avatarUrl(profile?.avatar_path),
  }
})

export async function requireUser(returnTo = '/panel'): Promise<User> {
  const user = await getCurrentUser()
  if (!user) redirect(`/logowanie?next=${encodeURIComponent(returnTo)}`)
  return user
}
