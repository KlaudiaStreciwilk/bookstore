'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Heart, Home, LibraryBig, LogOut, MessageSquareText, Settings, Star } from 'lucide-react'
import { signOut } from '@/lib/logowanie/actions'

const LINKS = [
  { href: '/panel', label: 'Start', icon: Home },
  { href: '/panel/polki', label: 'Moje półki', icon: LibraryBig },
  { href: '/panel/oceny', label: 'Oceny', icon: Star },
  { href: '/panel/recenzje', label: 'Recenzje', icon: MessageSquareText },
  { href: '/panel/ulubione', label: 'Ulubione', icon: Heart },
  { href: '/panel/ustawienia', label: 'Ustawienia', icon: Settings },
]

// A sidebar on larger screens; on phones every link stays visible as a button at the top.
export function PanelNav() {
  const pathname = usePathname()

  return (
    <nav className="panel-nav" aria-label="Panel użytkownika">
      <p className="panel-nav-title"><BookOpen aria-hidden="true" /> Mój panel</p>
      {LINKS.map(({ href, label, icon: Icon }) => {
        const current = pathname === href
        return <Link key={href} className={`panel-nav-link ${current ? 'is-current' : ''}`} href={href} aria-current={current ? 'page' : undefined}><Icon aria-hidden="true" /> {label}</Link>
      })}
      <form action={signOut} className="panel-nav-form">
        <button className="panel-nav-link" type="submit"><LogOut aria-hidden="true" /> Wyloguj</button>
      </form>
    </nav>
  )
}
