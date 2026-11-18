import type { RatingStats, UserBook, UserRating } from '@/lib/panel/types'
import type { Book } from '@/lib/dane/types'

export type Recommendation = { book: Book; reason: string }

const LIKED_RATING = 4
const AUTHOR_WEIGHT = 3
const GENRE_WEIGHT = 2

// Votes when a book has them, otherwise the catalog's own score.
export function effectiveRating(book: Book, stats: Record<string, RatingStats>) {
  return stats[book.id]?.votes ? stats[book.id].average : book.rating
}

// Books sharing an author or genre with what the reader likes (favorites or rated 4★+), that
// they have not shelved or rated yet. With nothing to go on: the best rated books overall.
export function recommendBooks(books: Book[], userBooks: UserBook[], ratings: UserRating[], stats: Record<string, RatingStats>, limit = 4): Recommendation[] {
  const seen = new Set([...userBooks.map((entry) => entry.bookId), ...ratings.map((rating) => rating.bookId)])
  const likedIds = new Set([...userBooks.filter((entry) => entry.isFavorite).map((entry) => entry.bookId), ...ratings.filter((rating) => rating.value >= LIKED_RATING).map((rating) => rating.bookId)])
  const liked = books.filter((book) => likedIds.has(book.id))
  const candidates = books.filter((book) => !seen.has(book.id))
  const byRating = (a: Book, b: Book) => effectiveRating(b, stats) - effectiveRating(a, stats)

  const matching = candidates
    .map((book) => {
      const sameAuthor = liked.some((other) => other.author === book.author)
      const sameGenre = liked.filter((other) => other.genre === book.genre).length
      return { book, sameAuthor, score: (sameAuthor ? AUTHOR_WEIGHT : 0) + sameGenre * GENRE_WEIGHT }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || byRating(a.book, b.book))
    .map(({ book, sameAuthor }) => ({ book, reason: sameAuthor ? `Inna książka autorstwa: ${book.author}` : `Bo lubisz gatunek: ${book.genre}` }))

  const others = candidates
    .filter((book) => !matching.some((entry) => entry.book.id === book.id))
    .sort(byRating)
    .map((book) => ({ book, reason: 'Najwyżej oceniane' }))

  return [...matching, ...others].slice(0, limit)
}
