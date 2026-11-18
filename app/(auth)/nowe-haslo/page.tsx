import type { Metadata } from 'next'
import Link from 'next/link'
import { NewPasswordForm } from '@/components/logowanie/new-password-form'
import { getCurrentUser } from '@/lib/logowanie/session'

export const metadata: Metadata = {
  title: 'Nowe hasło — Książkarnia',
}

// Reached from the password reset e-mail, whose link signs the reader in first.
export default async function NewPasswordPage() {
  const user = await getCurrentUser()

  return (
    <>
      <p className="eyebrow auth-eyebrow">Reset hasła</p>
      <h1 className="auth-title">Ustaw nowe hasło</h1>
      {user ? (
        <>
          <p className="auth-lead">Wybierz hasło, którego używasz tylko tutaj.</p>
          <NewPasswordForm />
        </>
      ) : (
        <>
          <p className="auth-lead">Ten link jest nieaktualny albo już został użyty.</p>
          <p className="auth-switch"><Link href="/reset-hasla">Poproś o nowy link</Link></p>
        </>
      )}
    </>
  )
}
