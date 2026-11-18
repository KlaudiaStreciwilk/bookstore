import Link from 'next/link'
import { BookCheck, Heart, MessageSquareText, Star } from 'lucide-react'
import { BookCover } from '@/components/catalog/book-cover'
import { Greeting } from '@/components/panel/greeting'
import { PanelSearch } from '@/components/panel/panel-search'
import { ReadingGoal } from '@/components/panel/reading-goal'
import { requireUser } from '@/lib/logowanie/session'
import { getBooks } from '@/lib/dane'
import { getActivity, getAllRatingStats, getReadingGoal, getUserBooks, getUserRatings, getUserReviews } from '@/lib/panel/data'
import { activityText, formatDate } from '@/lib/panel/format'
import { recommendBooks } from '@/lib/panel/recommendations'
import type { BookState } from '@/lib/panel/types'

export default async function PanelHomePage() {
  const user = await requireUser()
  const year = new Date().getFullYear()
  const [books, userBooks, ratings, reviews, goal, activity, stats] = await Promise.all([
    getBooks(),
    getUserBooks(user.id),
    getUserRatings(user.id),
    getUserReviews(user.id),
    getReadingGoal(user.id, year),
    getActivity(user.id),
    getAllRatingStats(),
  ])

  const readBooks = userBooks.filter((entry) => entry.status === 'read')
  const readThisYear = readBooks.filter((entry) => entry.readAt && new Date(entry.readAt).getFullYear() === year).length
  const tiles = [
    { label: 'Przeczytane', value: readBooks.length, icon: BookCheck, href: '/panel/polki?polka=przeczytane' },
    { label: 'Oceny', value: ratings.length, icon: Star, href: '/panel/oceny' },
    { label: 'Recenzje', value: reviews.length, icon: MessageSquareText, href: '/panel/recenzje' },
    { label: 'Ulubione', value: userBooks.filter((entry) => entry.isFavorite).length, icon: Heart, href: '/panel/ulubione' },
  ]
  const states: Record<string, BookState> = {}
  for (const book of books) {
    states[book.id] = { status: userBooks.find((entry) => entry.bookId === book.id)?.status ?? null, rating: ratings.find((rating) => rating.bookId === book.id)?.value ?? null }
  }
  const titles = new Map(books.map((book) => [book.id, book.title]))
  const recommendations = recommendBooks(books, userBooks, ratings, stats)

  return (
    <div className="panel-stack">
      <Greeting name={user.name} />

      <div className="stat-grid">
        {tiles.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} className="stat-tile" href={href}>
            <Icon aria-hidden="true" />
            <strong>{value}</strong>
            <span>{label}</span>
          </Link>
        ))}
      </div>

      <ReadingGoal year={year} target={goal?.target ?? null} readThisYear={readThisYear} />
      <PanelSearch books={books} states={states} />

      <section className="panel-card" aria-labelledby="picks-title">
        <h2 id="picks-title">Propozycje dla Ciebie</h2>
        {recommendations.length > 0 ? (
          <div className="pick-grid">
            {recommendations.map(({ book, reason }) => (
              <article key={book.id} className="pick">
                <Link className="pick-cover" href={`/ksiazka/${book.slug}`} scroll={false} aria-label={`Otwórz książkę ${book.title}`}><BookCover book={book} /></Link>
                <h3><Link href={`/ksiazka/${book.slug}`} scroll={false}>{book.title}</Link></h3>
                <p>{book.author}</p>
                <p className="pick-reason">{reason}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="panel-empty-line">Masz na półkach już cały nasz katalog. Imponujące!</p>
        )}
      </section>

      <section className="panel-card" aria-labelledby="activity-title">
        <h2 id="activity-title">Ostatnia aktywność</h2>
        {activity.length > 0 ? (
          <ol className="activity-list">
            {activity.map((entry) => (
              <li key={entry.id}><span>{activityText(entry, entry.bookId ? titles.get(entry.bookId) : undefined)}</span><time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time></li>
            ))}
          </ol>
        ) : (
          <p className="panel-empty-line">Tu pojawią się Twoje oceny, recenzje i zmiany na półkach. Zacznij od wyszukania książki powyżej.</p>
        )}
      </section>
    </div>
  )
}
