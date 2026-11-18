import type { ChangePasswordValues, FieldErrors, NewPasswordValues, ProfileValues, ResetPasswordValues, SignInValues, SignUpValues } from '@/lib/logowanie/types'

// Pure validators shared by the forms (instant feedback) and the server actions (trust boundary).
// Errors are returned in field order, so the first key is the first invalid field.

export const MIN_PASSWORD_LENGTH = 8
// Caps every auth field. 254 is the RFC 5321 limit for an e-mail address and is a sane upper
// bound for a name or password too; it stops oversized payloads from reaching the validators.
export const MAX_INPUT_LENGTH = 254
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Server Actions are public HTTP endpoints and can be called with any payload, not only the
// form's. The field validators below assume strings, so reject anything of the wrong shape or
// size first (A09: type and length checks at the trust boundary).
export function isSafeAuthInput(values: unknown): values is Record<string, unknown> {
  if (typeof values !== 'object' || values === null) return false
  return Object.entries(values).every(([key, value]) =>
    key === 'acceptTerms'
      ? typeof value === 'boolean'
      : typeof value === 'string' && value.length <= MAX_INPUT_LENGTH,
  )
}

function emailError(email: string) {
  if (!email.trim()) return 'Podaj adres e-mail'
  if (!EMAIL_PATTERN.test(email.trim())) return 'Podaj poprawny adres e-mail'
}

function displayNameError(displayName: string) {
  const name = displayName.trim()
  if (!name) return 'Podaj nazwę wyświetlaną'
  if (name.length < 2) return 'Nazwa musi mieć co najmniej 2 znaki'
  if (name.length > 40) return 'Nazwa może mieć najwyżej 40 znaków'
}

function newPasswordError(password: string) {
  if (!password) return 'Wpisz hasło'
  if (password.length < MIN_PASSWORD_LENGTH) return `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków`
  // Same rule as Supabase `password_requirements = "letters_digits"`.
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'Hasło musi zawierać litery (a–z) i cyfry'
}

export function hasErrors(errors: FieldErrors<string>) {
  return Object.values(errors).some(Boolean)
}

function compact<Field extends string>(errors: Record<Field, string | undefined>): FieldErrors<Field> {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors<Field>
}

export function validateSignIn(values: SignInValues) {
  return compact<keyof SignInValues>({
    email: emailError(values.email),
    password: values.password ? undefined : 'Podaj hasło',
  })
}

export function validateSignUp(values: SignUpValues) {
  return compact<keyof SignUpValues>({
    displayName: displayNameError(values.displayName),
    email: emailError(values.email),
    password: newPasswordError(values.password),
    confirmPassword: !values.confirmPassword ? 'Powtórz hasło' : values.confirmPassword !== values.password ? 'Hasła nie są takie same' : undefined,
    acceptTerms: values.acceptTerms ? undefined : 'Zaakceptuj regulamin, aby założyć konto',
  })
}

export function validateResetPassword(values: ResetPasswordValues) {
  return compact<keyof ResetPasswordValues>({
    email: emailError(values.email),
  })
}

export function validateNewPassword(values: NewPasswordValues) {
  return compact<keyof NewPasswordValues>({
    password: newPasswordError(values.password),
    confirmPassword: !values.confirmPassword ? 'Powtórz hasło' : values.confirmPassword !== values.password ? 'Hasła nie są takie same' : undefined,
  })
}

export function validateChangePassword(values: ChangePasswordValues) {
  return compact<keyof ChangePasswordValues>({
    currentPassword: values.currentPassword ? undefined : 'Podaj obecne hasło',
    newPassword: newPasswordError(values.newPassword),
    confirmPassword: !values.confirmPassword ? 'Powtórz nowe hasło' : values.confirmPassword !== values.newPassword ? 'Hasła nie są takie same' : undefined,
  })
}

export function validateProfile(values: ProfileValues) {
  return compact<keyof ProfileValues>({
    displayName: displayNameError(values.displayName),
  })
}
