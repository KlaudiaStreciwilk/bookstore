'use server'

import { createClient as createPlainClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/lib/logowanie/session'
import type { AuthResult, ChangePasswordValues, ProfileValues } from '@/lib/logowanie/types'
import { hasErrors, validateChangePassword, validateProfile } from '@/lib/logowanie/validation'
import { getBookById } from '@/lib/dane'
import { shelfLabel, type ActivityDetails, type ActivityType, type ReviewValues, type ShelfStatus } from '@/lib/panel/types'
import { MAX_AVATAR_BYTES, cleanText, detectImageType, isValidGoal, isValidRating, validateReview } from '@/lib/panel/validation'
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from '@/lib/baza_danych/config'
import { createClient } from '@/lib/baza_danych/server'

// Server Actions can be called directly with any arguments, so each one checks the session and
// its input itself. All queries also carry `user_id`, and RLS in the database enforces it again.

const SAVE_ERROR = 'Nie udało się zapisać. Spróbuj ponownie za chwilę.'
const LOGIN_REQUIRED: AuthResult<never> = { status: 'error', message: 'Zaloguj się, aby to zrobić' }
const UNKNOWN_BOOK: AuthResult<never> = { status: 'error', message: 'Nie znaleziono tej książki' }

type Supabase = Awaited<ReturnType<typeof createClient>>

async function session() {
  const user = isSupabaseConfigured ? await getCurrentUser() : null
  return user ? { user, supabase: await createClient() } : null
}

async function logActivity(supabase: Supabase, userId: string, type: ActivityType, bookId: string | null, details: ActivityDetails = {}) {
  const { error } = await supabase.from('activity_log').insert({ user_id: userId, type, book_id: bookId, details })
  if (error) console.error('Could not log activity:', error.message)
}

// Everything derived from this data (panel, book pages, catalog hearts) is rendered per request.
function refresh() {
  revalidatePath('/', 'layout')
}

// A row with no shelf and no heart carries no information.
async function dropEmptyUserBook(supabase: Supabase, userId: string, bookId: string) {
  await supabase.from('user_books').delete().eq('user_id', userId).eq('book_id', bookId).is('status', null).eq('is_favorite', false)
}

export async function setShelf(bookId: string, status: ShelfStatus | null): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  if (!(await getBookById(bookId))) return UNKNOWN_BOOK
  if (status !== null && !shelfLabel(status)) return { status: 'error', message: 'Nie ma takiej półki' }
  const { user, supabase } = auth

  if (status === null) {
    const { error } = await supabase.from('user_books').update({ status: null }).eq('user_id', user.id).eq('book_id', bookId)
    if (error) return { status: 'error', message: SAVE_ERROR }
    await dropEmptyUserBook(supabase, user.id, bookId)
    await logActivity(supabase, user.id, 'shelf_removed', bookId)
    refresh()
    return { status: 'success', message: 'Zdjęto z półki' }
  }

  const { error } = await supabase.from('user_books').upsert({ user_id: user.id, book_id: bookId, status }, { onConflict: 'user_id,book_id' })
  if (error) return { status: 'error', message: SAVE_ERROR }
  await logActivity(supabase, user.id, 'shelf_set', bookId, { status })
  refresh()
  return { status: 'success', message: `Dodano do półki „${shelfLabel(status)}”` }
}

export async function setFavorite(bookId: string, isFavorite: boolean): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  if (!(await getBookById(bookId))) return UNKNOWN_BOOK
  const { user, supabase } = auth

  const { error } = await supabase.from('user_books').upsert({ user_id: user.id, book_id: bookId, is_favorite: Boolean(isFavorite) }, { onConflict: 'user_id,book_id' })
  if (error) return { status: 'error', message: SAVE_ERROR }
  await dropEmptyUserBook(supabase, user.id, bookId)
  await logActivity(supabase, user.id, isFavorite ? 'favorite_added' : 'favorite_removed', bookId)
  refresh()
  return { status: 'success', message: isFavorite ? 'Dodano do ulubionych' : 'Usunięto z ulubionych' }
}

export async function setRating(bookId: string, value: number): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  if (!(await getBookById(bookId))) return UNKNOWN_BOOK
  if (!isValidRating(value)) return { status: 'error', message: 'Ocena musi mieć od 1 do 5 gwiazdek' }
  const { user, supabase } = auth

  const { error } = await supabase.from('ratings').upsert({ user_id: user.id, book_id: bookId, value }, { onConflict: 'user_id,book_id' })
  if (error) return { status: 'error', message: SAVE_ERROR }
  await logActivity(supabase, user.id, 'rating_set', bookId, { value })
  refresh()
  return { status: 'success', message: `Zapisano ocenę: ${value}★` }
}

export async function removeRating(bookId: string): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  const { user, supabase } = auth

  const { error } = await supabase.from('ratings').delete().eq('user_id', user.id).eq('book_id', bookId)
  if (error) return { status: 'error', message: SAVE_ERROR }
  await logActivity(supabase, user.id, 'rating_removed', bookId)
  refresh()
  return { status: 'success', message: 'Usunięto ocenę' }
}

// One review per reader and book: saving again replaces the reader's own review, and there is
// no way to point this action at somebody else's.
export async function saveReview(bookId: string, values: ReviewValues): Promise<AuthResult<keyof ReviewValues>> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  if (!(await getBookById(bookId))) return UNKNOWN_BOOK
  const fieldErrors = validateReview(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  const { user, supabase } = auth

  const { data: existing } = await supabase.from('reviews').select('id').eq('user_id', user.id).eq('book_id', bookId).maybeSingle()
  const { error } = await supabase.from('reviews').upsert({ user_id: user.id, book_id: bookId, title: cleanText(values.title) || null, body: cleanText(values.body) }, { onConflict: 'user_id,book_id' })
  if (error) return { status: 'error', message: SAVE_ERROR }
  await logActivity(supabase, user.id, existing ? 'review_updated' : 'review_added', bookId)
  refresh()
  return { status: 'success', message: existing ? 'Zapisano zmiany w recenzji' : 'Dziękujemy! Recenzja jest już widoczna' }
}

export async function deleteReview(reviewId: string): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  const { user, supabase } = auth

  const { data, error } = await supabase.from('reviews').delete().eq('id', reviewId).eq('user_id', user.id).select('book_id')
  if (error) return { status: 'error', message: SAVE_ERROR }
  if (!data.length) return { status: 'error', message: 'Nie znaleziono tej recenzji' }
  await logActivity(supabase, user.id, 'review_removed', data[0].book_id)
  refresh()
  return { status: 'success', message: 'Usunięto recenzję' }
}

export async function setReadingGoal(target: number): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  if (!isValidGoal(target)) return { status: 'error', message: 'Podaj liczbę książek od 1 do 1000' }
  const { user, supabase } = auth

  const year = new Date().getFullYear()
  const { error } = await supabase.from('reading_goals').upsert({ user_id: user.id, year, target }, { onConflict: 'user_id,year' })
  if (error) return { status: 'error', message: SAVE_ERROR }
  await logActivity(supabase, user.id, 'goal_set', null, { target, year })
  refresh()
  return { status: 'success', message: 'Zapisano cel czytelniczy' }
}

export async function updateProfile(values: ProfileValues): Promise<AuthResult<keyof ProfileValues>> {
  const fieldErrors = validateProfile(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  const { user, supabase } = auth

  const { error } = await supabase.from('profiles').update({ display_name: values.displayName.trim() }).eq('id', user.id)
  if (error) return { status: 'error', message: SAVE_ERROR }
  refresh()
  return { status: 'success', message: 'Zapisano nazwę' }
}

async function removeAvatarFiles(supabase: Supabase, userId: string, keep?: string) {
  const { data } = await supabase.storage.from('avatars').list(userId)
  const stale = (data ?? []).map((file) => `${userId}/${file.name}`).filter((path) => path !== keep)
  if (stale.length) await supabase.storage.from('avatars').remove(stale)
}

export async function uploadAvatar(formData: FormData): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  const { user, supabase } = auth

  const file = formData.get('avatar')
  if (!(file instanceof File) || file.size === 0) return { status: 'error', message: 'Wybierz plik ze zdjęciem' }
  if (file.size > MAX_AVATAR_BYTES) return { status: 'error', message: 'Zdjęcie może mieć najwyżej 2 MB' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = detectImageType(bytes)
  if (!type) return { status: 'error', message: 'Dozwolone formaty to JPG, PNG i WebP' }

  const path = `${user.id}/avatar-${Date.now()}.${type.extension}`
  const upload = await supabase.storage.from('avatars').upload(path, bytes, { contentType: type.contentType })
  if (upload.error) return { status: 'error', message: SAVE_ERROR }
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', user.id)
  if (error) return { status: 'error', message: SAVE_ERROR }
  await removeAvatarFiles(supabase, user.id, path)
  refresh()
  return { status: 'success', message: 'Zapisano nowy avatar' }
}

export async function removeAvatar(): Promise<AuthResult> {
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  const { user, supabase } = auth

  const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', user.id)
  if (error) return { status: 'error', message: SAVE_ERROR }
  await removeAvatarFiles(supabase, user.id)
  refresh()
  return { status: 'success', message: 'Usunięto avatar' }
}

export async function changePassword(values: ChangePasswordValues): Promise<AuthResult<keyof ChangePasswordValues>> {
  const fieldErrors = validateChangePassword(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  const auth = await session()
  if (!auth) return LOGIN_REQUIRED
  const { user } = auth

  // Checked with a throwaway client, so the visitor's own session stays untouched. That fresh
  // login also changes the password, which `secure_password_change` (recent login) requires.
  const verifier = createPlainClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error: wrongPassword } = await verifier.auth.signInWithPassword({ email: user.email, password: values.currentPassword })
  if (wrongPassword) {
    if (wrongPassword.status === 429) return { status: 'error', message: 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.' }
    return { status: 'error', fieldErrors: { currentPassword: 'Obecne hasło jest nieprawidłowe' } }
  }

  const { error } = await verifier.auth.updateUser({ password: values.newPassword })
  await verifier.auth.signOut({ scope: 'local' })
  if (error) {
    if (error.code === 'same_password') return { status: 'error', fieldErrors: { newPassword: 'Nowe hasło musi różnić się od obecnego' } }
    if (error.code === 'weak_password') return { status: 'error', fieldErrors: { newPassword: 'To hasło jest zbyt słabe. Wybierz trudniejsze.' } }
    return { status: 'error', message: SAVE_ERROR }
  }
 // Supabase ends the account's other sessions after a password change, including the one in
  // this browser. Signing in again with the new password stores a fresh session in the cookies,
  // so the next action (e.g. avatar upload) is still authorised.
  const supabase = await createClient()
  await supabase.auth.signInWithPassword({ email: user.email, password: values.newPassword })
  refresh()
  return { status: 'success', message: 'Hasło zostało zmienione' }
}
