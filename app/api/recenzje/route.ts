import type { NextRequest } from 'next/server'
import { apiError, apiJson, enforceRateLimit, isSlug } from '@/lib/api/http'
import { getBookBySlug } from '@/lib/dane'
import { getBookReviews } from '@/lib/panel/data'
import type { PublicReview } from '@/lib/panel/types'

// Public reviews of a book. Hits the database on every call, so the limit is stricter than for the
// static catalog. Row Level Security already makes only public columns readable; we additionally
// shape the output so no internal identifiers leak.
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function toPublicReview(review: PublicReview) {
  return {
    author: review.authorName,
    avatarUrl: review.authorAvatarUrl,
    rating: review.rating,
    title: review.title,
    body: review.body,
    createdAt: review.createdAt,
  }
}

export async function GET(request: NextRequest) {
  const limited = enforceRateLimit(request, { name: 'recenzje', limit: 30, windowMs: 60_000 })
  if (limited) return limited

  const slug = (new URL(request.url).searchParams.get('ksiazka') ?? '').trim()
  if (!isSlug(slug)) return apiError(400, 'Podaj poprawny identyfikator książki (parametr „ksiazka”)')

  const book = await getBookBySlug(slug)
  if (!book) return apiError(404, 'Nie znaleziono książki')

  const reviews = await getBookReviews(book.id)
  return apiJson({ ksiazka: book.slug, count: reviews.length, reviews: reviews.map(toPublicReview) })
}
