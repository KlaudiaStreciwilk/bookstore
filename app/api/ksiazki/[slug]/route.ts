import type { NextRequest } from 'next/server'
import { apiError, apiJson, enforceRateLimit, isSlug } from '@/lib/api/http'
import { getBookBySlug } from '@/lib/dane'
import { getBookRatingStats } from '@/lib/panel/data'

// Public detail of one book plus its (public) rating statistics.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const limited = enforceRateLimit(request, { name: 'ksiazka', limit: 60, windowMs: 60_000 })
  if (limited) return limited

  const { slug } = await params
  if (!isSlug(slug)) return apiError(400, 'Nieprawidłowy identyfikator książki')

  const book = await getBookBySlug(slug)
  if (!book) return apiError(404, 'Nie znaleziono książki')

  const stats = await getBookRatingStats(book.id)
  return apiJson(
    {
      book: {
        slug: book.slug,
        title: book.title,
        author: book.author,
        genre: book.genre,
        year: book.year,
        description: book.description,
        longDescription: book.longDescription,
        quote: book.quote,
      },
      stats,
    },
    { cacheSeconds: 30 },
  )
}
