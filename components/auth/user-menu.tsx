'use client'

import { startTransition } from 'react'
import Link from 'next/link'
import { BookMarked, LogOut, Settings } from 'lucide-react'
import { Menu } from '@base-ui/react/menu'
import { UserAvatar } from '@/components/wspolne/user-avatar'
import { signOut } from '@/lib/logowanie/actions'
import type { User } from '@/lib/logowanie/types'

// Avatar + dropdown for a logged-in user. Base UI handles focus, arrow keys and Escape.
export function UserMenu({ user }: { user: User }) {
  return (
    <Menu.Root>
      <Menu.Trigger className="avatar-button" aria-label={`Menu konta: ${user.name}`}><UserAvatar name={user.name} avatarUrl={user.avatarUrl} /></Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="user-menu-positioner" side="bottom" align="end" sideOffset={10}>
          <Menu.Popup className="user-menu-popup">
            <div className="user-menu-header"><strong>{user.name}</strong><span>{user.email}</span></div>
            <Menu.LinkItem className="user-menu-item" closeOnClick render={<Link href="/panel" />}><BookMarked aria-hidden="true" /> Mój panel</Menu.LinkItem>
            <Menu.LinkItem className="user-menu-item" closeOnClick render={<Link href="/panel/ustawienia" />}><Settings aria-hidden="true" /> Ustawienia konta</Menu.LinkItem>
            <Menu.Separator className="user-menu-separator" />
            <Menu.Item className="user-menu-item" onClick={() => startTransition(() => signOut())}><LogOut aria-hidden="true" /> Wyloguj się</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
