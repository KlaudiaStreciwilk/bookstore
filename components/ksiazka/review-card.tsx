'use client'

import { useState, useTransition, type ReactNode } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { FormField, FormStatus, SubmitButton, fieldA11y } from '@/components/formularze/form-field'
import { useAuthForm } from '@/components/formularze/use-auth-form'
import { useToast } from '@/components/dostawcy/toast-provider'
import { deleteReview, saveReview } from '@/lib/panel/actions'
import { MIN_REVIEW_LENGTH, validateReview } from '@/lib/panel/validation'
import type { ReviewValues } from '@/lib/panel/types'

type ReviewFormProps = {
  bookId: string
  initialValues?: ReviewValues
  submitLabel?: string
  onSaved?: () => void
  onCancel?: () => void
}

export function ReviewForm({ bookId, initialValues = { title: '', body: '' }, submitLabel = 'Opublikuj recenzję', onSaved, onCancel }: ReviewFormProps) {
  const { showResult } = useToast()
  const { values, errors, pending, result, formRef, setValue, handleSubmit, reset } = useAuthForm({
    initialValues,
    validate: validateReview,
    submit: async (submitted: ReviewValues) => {
      const response = await saveReview(bookId, submitted)
      if (response.status === 'success') {
        showResult(response)
        reset()
        onSaved?.()
      }
      return response.status === 'success' ? { status: 'success' as const } : response
    },
  })
  const bodyHint = `Co najmniej ${MIN_REVIEW_LENGTH} znaków`

  return (
    <form ref={formRef} className="auth-form review-form" onSubmit={handleSubmit} noValidate>
      <FormField id={`review-title-${bookId}`} label="Tytuł (opcjonalnie)" error={errors.title}>
        <input className="auth-input" name="title" type="text" value={values.title} onChange={(event) => setValue('title', event.target.value)} {...fieldA11y(`review-title-${bookId}`, errors.title)} />
      </FormField>
      <FormField id={`review-body-${bookId}`} label="Treść recenzji" error={errors.body} hint={bodyHint}>
        <textarea className="auth-input panel-textarea" name="body" rows={5} value={values.body} onChange={(event) => setValue('body', event.target.value)} {...fieldA11y(`review-body-${bookId}`, errors.body, bodyHint)} />
      </FormField>
      <div className="panel-form-actions">
        <SubmitButton pending={pending} label={submitLabel} pendingLabel="Zapisywanie…" />
        {onCancel && <button className="panel-button" type="button" onClick={onCancel}>Anuluj</button>}
      </div>
      <FormStatus result={result?.message ? result : null} />
    </form>
  )
}

type ReviewCardProps = {
  reviewId: string
  bookId: string
  title: string | null
  body: string
  /** Author, stars and date; rendered on the server and passed in. */
  header: ReactNode
  /** Shown only for the reader's own review. The server still checks ownership on every action. */
  canEdit: boolean
}

// Text is rendered by React, so any markup in a review shows up as plain characters.
export function ReviewCard({ reviewId, bookId, title, body, header, canEdit }: ReviewCardProps) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()
  const { showResult } = useToast()

  if (editing) {
    return (
      <article className="review-card">
        <ReviewForm bookId={bookId} initialValues={{ title: title ?? '', body }} submitLabel="Zapisz zmiany" onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </article>
    )
  }

  return (
    <article className="review-card">
      {header}
      {title && <h3 className="review-title">{title}</h3>}
      <p className="review-body">{body}</p>
      {canEdit && (
        <div className="panel-form-actions">
          <button className="panel-button" type="button" onClick={() => setEditing(true)}><Pencil aria-hidden="true" /> Edytuj</button>
          {confirming ? (
            <>
              <button className="panel-button panel-button-danger" type="button" disabled={pending} onClick={() => startTransition(async () => showResult(await deleteReview(reviewId)))}>Tak, usuń recenzję</button>
              <button className="panel-button" type="button" onClick={() => setConfirming(false)}>Nie usuwaj</button>
            </>
          ) : (
            <button className="panel-button" type="button" onClick={() => setConfirming(true)}><Trash2 aria-hidden="true" /> Usuń</button>
          )}
        </div>
      )}
    </article>
  )
}
