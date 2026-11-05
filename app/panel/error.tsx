'use client'

import { BookOpen } from 'lucide-react'

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><BookOpen aria-hidden="true" /></div>
      <h3>Nie udało się wczytać panelu</h3>
      <p>Twoje dane są bezpieczne. Spróbuj ponownie za chwilę.</p>
      <button className="primary-cta compact-cta" type="button" onClick={reset}>Spróbuj ponownie</button>
    </div>
  )
}
