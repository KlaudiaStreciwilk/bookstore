import Link from 'next/link'
import { FavoriteToggle, ShelfSelect, StarInput } from '@/components/ksiazka/book-controls'
import { ReviewCard, ReviewForm } from '@/components/ksiazka/review-card'
import { StarsDisplay } from '@/components/wspolne/rating'
import { UserAvatar } from '@/components/wspolne/user-avatar'
import type { User } from '@/lib/logowanie/types'
import { getBookRatingStats, getBookReviews, getBookState } from '@/lib/panel/data'
import { formatAverage, formatDate, votesLabel } from '@/lib/panel/format'
import type { Book } from '@/lib/dane/types'

// Public part of a book page: average rating, the reader's own controls and all reviews.
export async function BookCommunity({ book, user }: { book: Book; user: User | null }) {
  const [stats, reviews, state] = await Promise.all([
    getBookRatingStats(book.id),
    getBookReviews(book.id),
    user ? getBookState(user.id, book.id) : null,
  ])
  const ownReview = user && reviews.find((review) => review.userId === user.id)
  const ordered = ownReview ? [ownReview, ...reviews.filter((review) => review !== ownReview)] : reviews

  return (
    <section id="recenzje" className="book-community" aria-labelledby="recenzje-title">
      <div className="book-community-head">
        <h2 id="recenzje-title">Oceny i recenzje</h2>
        <p className="book-score">
          {stats.votes > 0 ? <><strong>{formatAverage(stats.average)}</strong><StarsDisplay value={Math.round(stats.average)} /><span>{votesLabel(stats.votes)}</span></> : <span>Brak ocen. Twoja może być pierwsza.</span>}
        </p>
      </div>

      {user && state ? (
        <div className="book-controls-row">
          <div className="book-control"><span className="panel-label">Twoja ocena</span><StarInput bookId={book.id} bookTitle={book.title} value={state.rating} /></div>
          <div className="book-control"><span className="panel-label">Półka</span><ShelfSelect bookId={book.id} bookTitle={book.title} status={state.status} /></div>
          <div className="book-control"><span className="panel-label">Ulubione</span><FavoriteToggle bookId={book.id} bookTitle={book.title} /></div>
        </div>
      ) : (
        <p className="book-community-login"><Link href={`/logowanie?next=${encodeURIComponent(`/ksiazka/${book.slug}`)}`}>Zaloguj się</Link>, aby ocenić tę książkę i napisać recenzję.</p>
      )}

      {user && !ownReview && (
        <div className="review-compose">
          <h3>Napisz recenzję</h3>
          <ReviewForm bookId={book.id} />
        </div>
      )}

      {ordered.length > 0 ? (
        <div className="review-list">
          {ordered.map((review) => (
            <ReviewCard
              key={review.id}
              reviewId={review.id}
              bookId={review.bookId}
              title={review.title}
              body={review.body}
              canEdit={review.userId === user?.id}
              header={(
                <header className="review-header">
                  <UserAvatar className="review-avatar" name={review.authorName} avatarUrl={review.authorAvatarUrl} />
                  <div>
                    <strong>{review.authorName}</strong>
                    <p className="review-meta">{review.rating && <StarsDisplay value={review.rating} />}<time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time></p>
                  </div>
                </header>
              )}
            />
          ))}
        </div>
      ) : (
        <p className="panel-empty-line">Nikt jeszcze nie zrecenzował tej książki.</p>
      )}
    </section>
  )
}

// Compact version for the opened book: the full reviews live on the book's own page. A plain
// <a> on purpose, because a client-side link would be intercepted and reopen this modal.
export function BookQuickActions({ book, rating, status, signedIn }: { book: Book; rating: number | null; status: Parameters<typeof ShelfSelect>[0]['status']; signedIn: boolean }) {
  return (
    <div className="book-social">
      {signedIn && (
        <>
          <StarInput bookId={book.id} bookTitle={book.title} value={rating} />
          <ShelfSelect bookId={book.id} bookTitle={book.title} status={status} />
        </>
      )}
      <a className="book-social-link" href={`/ksiazka/${book.slug}#recenzje`}>Zobacz recenzje</a>
    </div>
  )
}
