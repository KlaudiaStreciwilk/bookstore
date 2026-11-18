import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import { ActionButton, FavoriteToggle, ShelfSelect } from '@/components/ksiazka/book-controls'
import { PanelBookRow, PanelEmpty, PanelHeading } from '@/components/panel/panel-parts'
import { requireUser } from '@/lib/logowanie/session'
import { setShelf } from '@/lib/panel/actions'
import { getBooksById, getUserBooks } from '@/lib/panel/data'
import { SHELVES } from '@/lib/panel/types'

type ShelvesPageProps = { searchParams: Promise<{ polka?: string | string[] }> }

export default async function ShelvesPage({ searchParams }: ShelvesPageProps) {
  const user = await requireUser('/panel/polki')
  const { polka } = await searchParams
  const active = SHELVES.find((shelf) => shelf.slug === polka) ?? SHELVES[0]
  const [userBooks, booksById] = await Promise.all([getUserBooks(user.id), getBooksById()])
  const onShelf = userBooks.filter((entry) => entry.status === active.status)

  return (
    <div className="panel-stack">
      <PanelHeading eyebrow="Moja biblioteka" title="Moje półki" />

      <nav className="shelf-tabs" aria-label="Półki">
        {SHELVES.map((shelf) => (
          <Link key={shelf.slug} className={`shelf-tab ${shelf === active ? 'is-current' : ''}`} href={`/panel/polki?polka=${shelf.slug}`} aria-current={shelf === active ? 'page' : undefined}>
            {shelf.label} <span>{userBooks.filter((entry) => entry.status === shelf.status).length}</span>
          </Link>
        ))}
      </nav>

      {onShelf.length > 0 ? (
        <div className="panel-book-list">
          {onShelf.map((entry) => {
            const book = booksById.get(entry.bookId)
            if (!book) return null
            return (
              <PanelBookRow key={book.id} book={book}>
                <ShelfSelect bookId={book.id} bookTitle={book.title} status={entry.status} />
                <FavoriteToggle bookId={book.id} bookTitle={book.title} />
                <ActionButton action={setShelf.bind(null, book.id, null)} className="panel-icon-button" label={`Zdejmij ${book.title} z półki`}><Trash2 aria-hidden="true" /></ActionButton>
              </PanelBookRow>
            )
          })}
        </div>
      ) : (
        <PanelEmpty title={`Półka „${active.label}” jest pusta`} text="Znajdź coś dla siebie w katalogu albo w wyszukiwarce na stronie startowej panelu." />
      )}
    </div>
  )
}
