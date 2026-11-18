export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

// Without these the site still works as a read-only catalog; accounts are simply unavailable.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export function avatarUrl(path: string | null | undefined) {
  return path ? `${supabaseUrl}/storage/v1/object/public/avatars/${path}` : null
}
