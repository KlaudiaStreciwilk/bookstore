'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { FavoriteToggle, ShelfSelect, StarInput } from '@/components/ksiazka/book-controls'
import { BookCover } from '@/components/katalog/book-cover'
import type { BookState } from '@/lib/panel/types'
import type { Book } from '@/lib/dane/types'

const MAX_RESULTS = 6

export function PanelSearch({ books, states }: { books: Book[]; states: Record<string, BookState> }) {
  const [query, setQuery] = useState('')
  const normalized = query.trim().toLocaleLowerCase('pl')
  const results = useMemo(() => normalized ? books.filter((book) => `${book.title} ${book.author}`.toLocaleLowerCase('pl').includes(normalized)).slice(0, MAX_RESULTS) : [], [books, normalized])

  return (
    <section className="panel-card" aria-labelledby="search-title">
      <h2 id="search-title"><Search aria-hidden="true" /> Znajdź książkę</h2>
      <input className="auth-input panel-search-input" type="search" placeholder="Tytuł lub autor…" aria-labelledby="search-title" value={query} onChange={(event) => setQuery(event.target.value)} />
      {normalized && results.length === 0 && <p className="panel-empty-line">Nie mamy takiej książki. Spróbuj innego tytułu lub autora.</p>}
      {results.length > 0 && (
        <div className="panel-book-list">
          {results.map((book) => (
            <article key={book.id} className="panel-book">
              <Link className="panel-book-cover" href={`/ksiazka/${book.slug}`} scroll={false} tabIndex={-1} aria-hidden="true"><BookCover book={book} /></Link>
              <div className="panel-book-text">
                <h3><Link href={`/ksiazka/${book.slug}`} scroll={false}>{book.title}</Link></h3>
                <p>{book.author} · {book.genre}</p>
              </div>
              <div className="panel-book-controls">
                <StarInput bookId={book.id} bookTitle={book.title} value={states[book.id]?.rating ?? null} />
                <ShelfSelect bookId={book.id} bookTitle={book.title} status={states[book.id]?.status ?? null} />
                <FavoriteToggle bookId={book.id} bookTitle={book.title} />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
