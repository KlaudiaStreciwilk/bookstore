'use client'

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

// Uses the reader's own clock, so the server renders a neutral line first.
export function Greeting({ name }: { name: string }) {
  const hour = useSyncExternalStore(subscribe, () => new Date().getHours(), () => null)
  const timeOfDay = hour === null ? ' ' : hour >= 5 && hour < 18 ? 'Dzień dobry' : 'Dobry wieczór'

  return (
    <header className="panel-heading">
      <p className="eyebrow panel-eyebrow">{timeOfDay}</p>
      <h1>Witaj, {name}!</h1>
    </header>
  )
}
