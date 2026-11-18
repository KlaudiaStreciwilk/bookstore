import { FavoriteToggle } from '@/components/ksiazka/book-controls'
import { PanelBookRow, PanelEmpty, PanelHeading } from '@/components/panel/panel-parts'
import { requireUser } from '@/lib/logowanie/session'
import { getBooksById, getUserBooks } from '@/lib/panel/data'

export default async function FavoritesPage() {
  const user = await requireUser('/panel/ulubione')
  const [userBooks, booksById] = await Promise.all([getUserBooks(user.id), getBooksById()])
  const favorites = userBooks.filter((entry) => entry.isFavorite)

  return (
    <div className="panel-stack">
      <PanelHeading eyebrow="Blisko serca" title="Ulubione" />

      {favorites.length > 0 ? (
        <div className="panel-book-list">
          {favorites.map((entry) => {
            const book = booksById.get(entry.bookId)
            if (!book) return null
            return <PanelBookRow key={book.id} book={book}><FavoriteToggle bookId={book.id} bookTitle={book.title} /></PanelBookRow>
          })}
        </div>
      ) : (
        <PanelEmpty title="Nie masz jeszcze ulubionych książek" text="Znajdź coś dla siebie!" />
      )}
    </div>
  )
}
