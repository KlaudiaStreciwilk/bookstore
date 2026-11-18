'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { safeNextPath } from '@/lib/logowanie/redirect'
import type { AuthResult, NewPasswordValues, ResetPasswordValues, SignInValues, SignUpValues } from '@/lib/logowanie/types'
import { hasErrors, isSafeAuthInput, validateNewPassword, validateResetPassword, validateSignIn, validateSignUp } from '@/lib/logowanie/validation'
import { isSupabaseConfigured } from '@/lib/baza_danych/config'
import { createClient } from '@/lib/baza_danych/server'

const NOT_CONFIGURED = { status: 'info', message: 'Logowanie nie jest jeszcze skonfigurowane' } as const
const GENERIC_ERROR = 'Coś poszło nie tak. Spróbuj ponownie za chwilę.'
const BAD_INPUT = { status: 'error', message: GENERIC_ERROR } as const
const RATE_LIMITED = 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.'

// Links in e-mails point here. In production SITE_URL fixes it (https://…), so request headers
// cannot steer it; locally the request's own origin is used. Supabase also only redirects to
// addresses on its allow-list (`additional_redirect_urls`).
async function siteOrigin() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '')
  const requestHeaders = await headers()
  return requestHeaders.get('origin') ?? `http://${requestHeaders.get('host')}`
}

export async function signIn(values: SignInValues, next?: string): Promise<AuthResult<keyof SignInValues>> {
  if (!isSafeAuthInput(values)) return BAD_INPUT
  const fieldErrors = validateSignIn(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  if (!isSupabaseConfigured) return NOT_CONFIGURED

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: values.email.trim(), password: values.password })
  if (error) {
    if (error.code === 'invalid_credentials') return { status: 'error', message: 'Nieprawidłowy e-mail lub hasło' }
    if (error.code === 'email_not_confirmed') return { status: 'error', message: 'Najpierw potwierdź adres e-mail: kliknij link w wiadomości od nas' }
    if (error.status === 429) return { status: 'error', message: RATE_LIMITED }
    return { status: 'error', message: GENERIC_ERROR }
  }
  revalidatePath('/', 'layout')
  redirect(safeNextPath(next))
}

export async function signUp(values: SignUpValues): Promise<AuthResult<keyof SignUpValues>> {
  if (!isSafeAuthInput(values)) return BAD_INPUT
  const fieldErrors = validateSignUp(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  if (!isSupabaseConfigured) return NOT_CONFIGURED

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: values.email.trim(),
    password: values.password,
    options: {
      data: { display_name: values.displayName.trim() },
      emailRedirectTo: `${await siteOrigin()}/auth/callback`,
    },
  })
  if (error) {
    if (error.code === 'user_already_exists') return { status: 'error', fieldErrors: { email: 'To konto już istnieje. Zaloguj się albo zresetuj hasło.' } }
    if (error.code === 'weak_password') return { status: 'error', fieldErrors: { password: 'To hasło jest zbyt słabe. Wybierz trudniejsze.' } }
    if (error.status === 429) return { status: 'error', message: RATE_LIMITED }
    return { status: 'error', message: GENERIC_ERROR }
  }
  if (!data.session) return { status: 'success', message: 'Prawie gotowe! Sprawdź skrzynkę i kliknij link potwierdzający.' }
  revalidatePath('/', 'layout')
  redirect('/panel')
}

export async function resetPassword(values: ResetPasswordValues): Promise<AuthResult<keyof ResetPasswordValues>> {
  if (!isSafeAuthInput(values)) return BAD_INPUT
  const fieldErrors = validateResetPassword(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  if (!isSupabaseConfigured) return NOT_CONFIGURED

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(values.email.trim(), { redirectTo: `${await siteOrigin()}/auth/callback?next=/nowe-haslo` })
  if (error?.status === 429) return { status: 'error', message: RATE_LIMITED }
  // The same answer whether the account exists or not, so nobody can probe for addresses.
  return { status: 'success', message: 'Jeśli to konto istnieje, wysłaliśmy na nie link do ustawienia nowego hasła.' }
}

export async function setNewPassword(values: NewPasswordValues): Promise<AuthResult<keyof NewPasswordValues>> {
  if (!isSafeAuthInput(values)) return BAD_INPUT
  const fieldErrors = validateNewPassword(values)
  if (hasErrors(fieldErrors)) return { status: 'error', fieldErrors }
  if (!isSupabaseConfigured) return NOT_CONFIGURED

  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return { status: 'error', message: 'Link wygasł. Poproś o nowy na stronie resetu hasła.' }
  const { error } = await supabase.auth.updateUser({ password: values.password })
  if (error) {
    if (error.code === 'same_password') return { status: 'error', fieldErrors: { password: 'Nowe hasło musi różnić się od obecnego' } }
    if (error.code === 'weak_password') return { status: 'error', fieldErrors: { password: 'To hasło jest zbyt słabe. Wybierz trudniejsze.' } }
    return { status: 'error', message: GENERIC_ERROR }
  }
  redirect('/panel')
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured) {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }
  revalidatePath('/', 'layout')
  redirect('/')
}
