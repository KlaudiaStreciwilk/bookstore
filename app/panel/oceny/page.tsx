import { ActionButton, StarInput } from '@/components/ksiazka/book-controls'
import { PanelBookRow, PanelEmpty, PanelHeading } from '@/components/panel/panel-parts'
import { requireUser } from '@/lib/logowanie/session'
import { removeRating } from '@/lib/panel/actions'
import { getBooksById, getUserRatings } from '@/lib/panel/data'

export default async function RatingsPage() {
  const user = await requireUser('/panel/oceny')
  const [ratings, booksById] = await Promise.all([getUserRatings(user.id), getBooksById()])

  return (
    <div className="panel-stack">
      <PanelHeading eyebrow="Twoje zdanie" title="Moje oceny" lead={ratings.length > 0 ? 'Kliknij gwiazdki, aby zmienić ocenę.' : undefined} />

      {ratings.length > 0 ? (
        <div className="panel-book-list">
          {ratings.map((rating) => {
            const book = booksById.get(rating.bookId)
            if (!book) return null
            return (
              <PanelBookRow key={book.id} book={book}>
                <StarInput bookId={book.id} bookTitle={book.title} value={rating.value} />
                <ActionButton action={removeRating.bind(null, book.id)} label={`Usuń ocenę: ${book.title}`}>Usuń</ActionButton>
              </PanelBookRow>
            )
          })}
        </div>
      ) : (
        <PanelEmpty title="Nie masz jeszcze żadnych ocen" text="Oceń książkę, którą znasz. Dzięki temu lepiej dobierzemy dla Ciebie propozycje." />
      )}
    </div>
  )
}
