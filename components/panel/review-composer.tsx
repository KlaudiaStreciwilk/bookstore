'use client'

import { useState } from 'react'
import { ReviewForm } from '@/components/ksiazka/review-card'
import type { Book } from '@/lib/dane/types'

export function ReviewComposer({ books }: { books: Book[] }) {
  const [bookId, setBookId] = useState('')
  if (books.length === 0) return null

  return (
    <section className="panel-card" aria-labelledby="compose-title">
      <h2 id="compose-title">Napisz recenzję</h2>
      <label className="panel-label" htmlFor="compose-book">Książka</label>
      <select id="compose-book" className="panel-select panel-select-wide" value={bookId} onChange={(event) => setBookId(event.target.value)}>
        <option value="">Wybierz książkę…</option>
        {books.map((book) => <option key={book.id} value={book.id}>{book.title} — {book.author}</option>)}
      </select>
      {bookId && <ReviewForm key={bookId} bookId={bookId} onSaved={() => setBookId('')} />}
    </section>
  )
}
