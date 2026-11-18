import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { BookCommunity } from '@/components/ksiazka/book-community'
import { BookViewer } from '@/components/ksiazka/book-viewer'
import { SiteHeader } from '@/components/uklad/site-header'
import { getCurrentUser } from '@/lib/logowanie/session'
import { getBookBySlug, getBooks } from '@/lib/dane'
import { getBookRatingStats } from '@/lib/panel/data'
import { isSupabaseConfigured } from '@/lib/baza_danych/config'

type BookPageProps = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const books = await getBooks()
  return books.map((book) => ({ slug: book.slug }))
}

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const book = await getBookBySlug((await params).slug)
  return book ? { title: `${book.title} — ${book.author} | Książkarnia`, description: book.description } : {}
}

// Full page for a book, used when /ksiazka/[slug] is opened directly (shared link, refresh).
export default async function BookPage({ params }: BookPageProps) {
  const { slug } = await params
  const [book, user] = await Promise.all([getBookBySlug(slug), getCurrentUser()])
  if (!book) notFound()
  const stats = isSupabaseConfigured ? await getBookRatingStats(book.id) : undefined

  return (
    <div id="top" className="book-page-layout">
      <SiteHeader user={user} />
      <main className="book-page-main page-shell">
        <BookViewer book={book} stats={stats} />
        {isSupabaseConfigured && <BookCommunity book={book} user={user} />}
        <Link className="book-page-back" href="/#katalog"><ArrowLeft aria-hidden="true" /> Wróć do katalogu</Link>
      </main>
    </div>
  )
}
