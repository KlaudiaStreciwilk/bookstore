'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { Target } from 'lucide-react'
import { useToast } from '@/components/dostawcy/toast-provider'
import { setReadingGoal } from '@/lib/panel/actions'
import { plural } from '@/lib/panel/format'
import { MAX_GOAL } from '@/lib/panel/validation'

export function ReadingGoal({ year, target, readThisYear }: { year: number; target: number | null; readThisYear: number }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(target ?? 12))
  const [pending, startTransition] = useTransition()
  const { showResult } = useToast()
  const percent = target ? Math.min(100, Math.round((readThisYear / target) * 100)) : 0

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    startTransition(async () => {
      const result = await setReadingGoal(Number(draft))
      showResult(result)
      if (result.status === 'success') setEditing(false)
    })
  }

  return (
    <section className="panel-card reading-goal" aria-labelledby="goal-title">
      <div className="panel-card-head">
        <h2 id="goal-title"><Target aria-hidden="true" /> Cel na {year}</h2>
        {target !== null && !editing && <button className="panel-button" type="button" onClick={() => setEditing(true)}>Zmień cel</button>}
      </div>

      {target !== null && (
        <>
          <p className="reading-goal-count"><strong>{readThisYear}</strong> z {target} {plural(target, 'książki', 'książek', 'książek')}{readThisYear >= target && ' — cel osiągnięty!'}</p>
          <div className="reading-goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={`Postęp celu: ${percent}%`}><span style={{ width: `${percent}%` }} /></div>
        </>
      )}
      {target === null && !editing && <p className="panel-lead">Ile książek chcesz przeczytać w tym roku?</p>}

      {(target === null || editing) && (
        <form className="reading-goal-form" onSubmit={save}>
          <label className="panel-label" htmlFor="goal-target">Liczba książek</label>
          <input id="goal-target" className="auth-input" type="number" min={1} max={MAX_GOAL} required value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button className="panel-button panel-button-primary" type="submit" disabled={pending}>Zapisz cel</button>
          {editing && <button className="panel-button" type="button" onClick={() => setEditing(false)}>Anuluj</button>}
        </form>
      )}
    </section>
  )
}
