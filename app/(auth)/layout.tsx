import type { ReactNode } from 'react'
import { AuthShowcase } from '@/components/logowanie/auth-showcase'
import { SiteHeader } from '@/components/uklad/site-header'
import { getCurrentUser } from '@/lib/logowanie/session'
import { getBooks } from '@/lib/dane'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const [user, books] = await Promise.all([getCurrentUser(), getBooks()])

  return (
    <div id="top" className="auth-page">
      <SiteHeader user={user} />
      <main className="auth-main page-shell">
        <div className="auth-card">{children}</div>
        <AuthShowcase books={books} />
      </main>
    </div>
  )
}
