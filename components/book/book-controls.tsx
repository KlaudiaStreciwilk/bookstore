'use client'

import { useId, useOptimistic, useTransition, type ReactNode } from 'react'
import { Heart, Star } from 'lucide-react'
import { useSharedFavorites } from '@/components/dostawcy/favorites-provider'
import { useToast } from '@/components/dostawcy/toast-provider'
import type { AuthResult } from '@/lib/logowanie/types'
import { setRating, setShelf } from '@/lib/panel/actions'
import { plural } from '@/lib/panel/format'
import { SHELVES, type ShelfStatus } from '@/lib/panel/types'

const STARS = [1, 2, 3, 4, 5]

// Radio buttons underneath, so the stars work with a keyboard and a screen reader.
export function StarInput({ bookId, bookTitle, value }: { bookId: string; bookTitle: string; value: number | null }) {
  const [shown, setShown] = useOptimistic(value)
  const [, startTransition] = useTransition()
  const { showResult } = useToast()
  const name = useId()

  function rate(next: number) {
    startTransition(async () => {
      setShown(next)
      showResult(await setRating(bookId, next))
    })
  }

  return (
    <fieldset className="star-input">
      <legend className="sr-only">Twoja ocena: {bookTitle}</legend>
      {STARS.map((star) => (
        <label key={star} className={`star-option ${shown && star <= shown ? 'is-on' : ''}`}>
          <input className="sr-only" type="radio" name={name} value={star} checked={shown === star} onChange={() => rate(star)} />
          <Star fill={shown && star <= shown ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className="sr-only">{star} {plural(star, 'gwiazdka', 'gwiazdki', 'gwiazdek')}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function ShelfSelect({ bookId, bookTitle, status }: { bookId: string; bookTitle: string; status: ShelfStatus | null }) {
  const [shown, setShown] = useOptimistic(status)
  const [, startTransition] = useTransition()
  const { showResult } = useToast()

  function change(next: ShelfStatus | null) {
    startTransition(async () => {
      setShown(next)
      showResult(await setShelf(bookId, next))
    })
  }

  return (
    <select className="panel-select" aria-label={`Półka: ${bookTitle}`} value={shown ?? ''} onChange={(event) => change((event.target.value || null) as ShelfStatus | null)}>
      <option value="">Bez półki</option>
      {SHELVES.map((shelf) => <option key={shelf.status} value={shelf.status}>{shelf.label}</option>)}
    </select>
  )
}

export function FavoriteToggle({ bookId, bookTitle }: { bookId: string; bookTitle: string }) {
  const { isFavorite, toggleFavorite } = useSharedFavorites()
  const favorite = isFavorite(bookId)

  return (
    <button className={`panel-favorite ${favorite ? 'is-favorite' : ''}`} type="button" aria-pressed={favorite} aria-label={favorite ? `Usuń ${bookTitle} z ulubionych` : `Dodaj ${bookTitle} do ulubionych`} onClick={() => toggleFavorite(bookId)}>
      <Heart fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
}

// A button running one prepared Server Action, e.g. `removeRating.bind(null, bookId)`.
export function ActionButton({ action, className = 'panel-button', label, children }: { action: () => Promise<AuthResult>; className?: string; label?: string; children: ReactNode }) {
  const [pending, startTransition] = useTransition()
  const { showResult } = useToast()

  return (
    <button className={className} type="button" disabled={pending} aria-label={label} onClick={() => startTransition(async () => showResult(await action()))}>
      {children}
    </button>
  )
}
