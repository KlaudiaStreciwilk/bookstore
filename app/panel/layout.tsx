import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { PanelNav } from '@/components/panel/panel-nav'
import { SiteHeader } from '@/components/uklad/site-header'
import { requireUser } from '@/lib/logowanie/session'

export const metadata: Metadata = {
  title: 'Mój panel — Książkarnia',
  robots: { index: false },
}

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await requireUser()

  return (
    <div id="top" className="panel-page">
      <SiteHeader user={user} />
      <div className="panel-shell page-shell">
        <PanelNav />
        <main className="panel-main">{children}</main>
      </div>
    </div>
  )
}
