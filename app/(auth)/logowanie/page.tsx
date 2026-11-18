import type { Metadata } from 'next'
import Link from 'next/link'
import { FormStatus } from '@/components/formularze/form-field'
import { SignInForm } from '@/components/logowanie/sign-in-form'

export const metadata: Metadata = {
  title: 'Zaloguj się — Książkarnia',
}

type SignInPageProps = { searchParams: Promise<{ next?: string | string[]; blad?: string | string[] }> }

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { next, blad } = await searchParams

  return (
    <>
      <p className="eyebrow auth-eyebrow">Witaj ponownie</p>
      <h1 className="auth-title">Zaloguj się</h1>
      <p className="auth-lead">Wróć do swojej półki, ulubionych książek i rozpoczętych lektur.</p>
      {blad && <FormStatus result={{ status: 'error', message: 'Ten link jest nieaktualny. Zaloguj się albo poproś o nowy.' }} />}
      <SignInForm next={typeof next === 'string' ? next : undefined} />
      <p className="auth-switch">Nie masz konta? <Link href="/rejestracja">Załóż je</Link></p>
    </>
  )
}
