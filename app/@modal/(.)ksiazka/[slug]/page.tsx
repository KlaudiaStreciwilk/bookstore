import { notFound } from 'next/navigation'
import { BookQuickActions } from '@/components/ksiazka/book-community'
import { BookModal } from '@/components/ksiazka/book-modal'
import { getCurrentUser } from '@/lib/logowanie/session'
import { getBookBySlug, getBooks } from '@/lib/dane'
import { getBookRatingStats, getBookState } from '@/lib/panel/data'
import { isSupabaseConfigured } from '@/lib/baza_danych/config'

// Intercepts /ksiazka/[slug] during in-app navigation and shows the book over the current page.
export async function generateStaticParams() {
  const books = await getBooks()
  return books.map((book) => ({ slug: book.slug }))
}

export default async function BookModalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const book = await getBookBySlug(slug)
  if (!book) notFound()
  if (!isSupabaseConfigured) return <BookModal book={book} />

  const user = await getCurrentUser()
  const [stats, state] = await Promise.all([getBookRatingStats(book.id), user ? getBookState(user.id, book.id) : null])
  return <BookModal book={book} stats={stats} social={<BookQuickActions book={book} rating={state?.rating ?? null} status={state?.status ?? null} signedIn={Boolean(user)} />} />
}
