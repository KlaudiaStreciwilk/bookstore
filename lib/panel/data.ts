import { getBooks } from '@/lib/dane'
import { avatarUrl, isSupabaseConfigured } from '@/lib/baza_danych/config'
import { createClient } from '@/lib/baza_danych/server'
import type { ActivityEntry, BookState, PublicReview, RatingStats, ReadingGoal, Review, ShelfStatus, UserBook, UserRating } from '@/lib/panel/types'
import type { Book } from '@/lib/dane/types'

type ReviewRow = { id: string; user_id: string; book_id: string; title: string | null; body: string; created_at: string; updated_at: string }
type PublicReviewRow = ReviewRow & { profiles: { display_name: string; avatar_path: string | null } | null }

const toReview = (row: ReviewRow): Review => ({ id: row.id, userId: row.user_id, bookId: row.book_id, title: row.title, body: row.body, createdAt: row.created_at, updatedAt: row.updated_at })

// Panel queries throw, so app/panel/error.tsx can show a friendly message.
function unwrap<Row>({ data, error }: { data: Row | null; error: { message: string } | null }): Row {
  if (error) throw new Error(error.message)
  return data as Row
}

export async function getUserBooks(userId: string): Promise<UserBook[]> {
  const supabase = await createClient()
  const rows = unwrap(await supabase.from('user_books').select('book_id, status, is_favorite, read_at, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }))
  return rows.map((row) => ({ bookId: row.book_id, status: row.status as ShelfStatus | null, isFavorite: row.is_favorite, readAt: row.read_at, updatedAt: row.updated_at }))
}

export async function getUserRatings(userId: string): Promise<UserRating[]> {
  const supabase = await createClient()
  const rows = unwrap(await supabase.from('ratings').select('book_id, value, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }))
  return rows.map((row) => ({ bookId: row.book_id, value: row.value, updatedAt: row.updated_at }))
}

export async function getUserReviews(userId: string): Promise<Review[]> {
  const supabase = await createClient()
  const rows = unwrap(await supabase.from('reviews').select('id, user_id, book_id, title, body, created_at, updated_at').eq('user_id', userId).order('created_at', { ascending: false }))
  return rows.map(toReview)
}

export async function getReadingGoal(userId: string, year: number): Promise<ReadingGoal | null> {
  const supabase = await createClient()
  return unwrap(await supabase.from('reading_goals').select('year, target').eq('user_id', userId).eq('year', year).maybeSingle())
}

export async function getActivity(userId: string, limit = 10): Promise<ActivityEntry[]> {
  const supabase = await createClient()
  const rows = unwrap(await supabase.from('activity_log').select('id, type, book_id, details, created_at').eq('user_id', userId).order('id', { ascending: false }).limit(limit))
  return rows.map((row) => ({ id: row.id, type: row.type, bookId: row.book_id, details: row.details, createdAt: row.created_at }))
}

export async function getBooksById(): Promise<Map<string, Book>> {
  const books = await getBooks()
  return new Map(books.map((book) => [book.id, book]))
}

// Below: data for public pages. If the database is unavailable the catalog must still work,
// so these log the problem and fall back to "no data" instead of throwing.

export async function getAllRatingStats(): Promise<Record<string, RatingStats>> {
  if (!isSupabaseConfigured) return {}
  const supabase = await createClient()
  const { data, error } = await supabase.from('book_rating_stats').select('book_id, votes, average')
  if (error) {
    console.error('Could not load rating stats:', error.message)
    return {}
  }
  return Object.fromEntries(data.map((row) => [row.book_id, { votes: row.votes, average: row.average }]))
}

export async function getBookRatingStats(bookId: string): Promise<RatingStats> {
  const noVotes = { votes: 0, average: 0 }
  if (!isSupabaseConfigured) return noVotes
  const supabase = await createClient()
  const { data, error } = await supabase.from('book_rating_stats').select('votes, average').eq('book_id', bookId).maybeSingle()
  if (error) console.error('Could not load rating stats:', error.message)
  return data ?? noVotes
}

export async function getFavoriteIds(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('user_books').select('book_id').eq('user_id', userId).eq('is_favorite', true)
  if (error) console.error('Could not load favorites:', error.message)
  return (data ?? []).map((row) => row.book_id)
}

export async function getBookState(userId: string, bookId: string): Promise<BookState> {
  const supabase = await createClient()
  const [shelf, rating] = await Promise.all([
    supabase.from('user_books').select('status').eq('user_id', userId).eq('book_id', bookId).maybeSingle(),
    supabase.from('ratings').select('value').eq('user_id', userId).eq('book_id', bookId).maybeSingle(),
  ])
  return { status: (shelf.data?.status ?? null) as ShelfStatus | null, rating: rating.data?.value ?? null }
}

export async function getBookReviews(bookId: string): Promise<PublicReview[]> {
  if (!isSupabaseConfigured) return []
  const supabase = await createClient()
  const [reviews, ratings] = await Promise.all([
    supabase.from('reviews').select('id, user_id, book_id, title, body, created_at, updated_at, profiles(display_name, avatar_path)').eq('book_id', bookId).order('created_at', { ascending: false }),
    supabase.from('ratings').select('user_id, value').eq('book_id', bookId),
  ])
  if (reviews.error) {
    console.error('Could not load reviews:', reviews.error.message)
    return []
  }
  const ratingByUser = new Map((ratings.data ?? []).map((rating) => [rating.user_id, rating.value]))
  return (reviews.data as unknown as PublicReviewRow[]).map((row) => ({
    ...toReview(row),
    authorName: row.profiles?.display_name ?? 'Czytelnik',
    authorAvatarUrl: avatarUrl(row.profiles?.avatar_path),
    rating: ratingByUser.get(row.user_id) ?? null,
  }))
}
