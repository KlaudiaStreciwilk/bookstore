import type { NextRequest } from 'next/server'
import { apiError, apiJson, enforceRateLimit } from '@/lib/api/http'
import { getBooks, getGenres } from '@/lib/dane'
import type { Book } from '@/lib/dane/types'

// Public, read-only catalog as JSON. Backed by the static catalog, so there is nothing private to
// leak; the endpoint still validates its query and rate-limits callers.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_QUERY_LENGTH = 80

// Only the fields the catalog already shows publicly.
function toPublicBook(book: Book) {
  return {
    slug: book.slug,
    title: book.title,
    author: book.author,
    genre: book.genre,
    year: book.year,
    rating: book.rating,
    tag: book.tag ?? null,
    description: book.description,
  }
}

export async function GET(request: NextRequest) {
  const limited = enforceRateLimit(request, { name: 'ksiazki', limit: 60, windowMs: 60_000 })
  if (limited) return limited

  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') ?? '').trim()
  const gatunek = (searchParams.get('gatunek') ?? '').trim()

  if (q.length > MAX_QUERY_LENGTH || gatunek.length > MAX_QUERY_LENGTH) {
    return apiError(400, 'Zbyt długi parametr wyszukiwania')
  }
  if (gatunek && !(await getGenres()).includes(gatunek)) {
    return apiError(400, 'Nieznany gatunek')
  }

  let books = await getBooks()
  if (gatunek) books = books.filter((book) => book.genre === gatunek)
  if (q) {
    const needle = q.toLowerCase()
    books = books.filter(
      (book) => book.title.toLowerCase().includes(needle) || book.author.toLowerCase().includes(needle),
    )
  }

  return apiJson({ count: books.length, books: books.map(toPublicBook) }, { cacheSeconds: 60 })
}
