import Link from 'next/link'
import { ReviewCard } from '@/components/ksiazka/review-card'
import { PanelEmpty, PanelHeading } from '@/components/panel/panel-parts'
import { ReviewComposer } from '@/components/panel/review-composer'
import { requireUser } from '@/lib/logowanie/session'
import { getBooks } from '@/lib/dane'
import { getUserReviews } from '@/lib/panel/data'
import { formatDate } from '@/lib/panel/format'

export default async function ReviewsPage() {
  const user = await requireUser('/panel/recenzje')
  const [reviews, books] = await Promise.all([getUserReviews(user.id), getBooks()])
  const reviewedIds = new Set(reviews.map((review) => review.bookId))

  return (
    <div className="panel-stack">
      <PanelHeading eyebrow="Twoje słowa" title="Moje recenzje" />
      <ReviewComposer books={books.filter((book) => !reviewedIds.has(book.id))} />

      {reviews.length > 0 ? (
        <div className="review-list">
          {reviews.map((review) => {
            const book = books.find((candidate) => candidate.id === review.bookId)
            return (
              <ReviewCard
                key={review.id}
                reviewId={review.id}
                bookId={review.bookId}
                title={review.title}
                body={review.body}
                canEdit
                header={(
                  <header className="review-header">
                    <div>
                      <strong>{book ? <Link href={`/ksiazka/${book.slug}`} scroll={false}>{book.title}</Link> : 'Książka usunięta z katalogu'}</strong>
                      <p className="review-meta"><time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time></p>
                    </div>
                  </header>
                )}
              />
            )
          })}
        </div>
      ) : (
        <PanelEmpty title="Nie masz jeszcze żadnych recenzji" text="Podziel się wrażeniami z lektury. Wybierz książkę powyżej albo przejdź do katalogu." />
      )}
    </div>
  )
}
