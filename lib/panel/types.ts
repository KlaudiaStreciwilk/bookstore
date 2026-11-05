export type ShelfStatus = 'want_to_read' | 'reading' | 'read'

export const SHELVES: { status: ShelfStatus; label: string; slug: string }[] = [
  { status: 'want_to_read', label: 'Chcę przeczytać', slug: 'chce-przeczytac' },
  { status: 'reading', label: 'Czytam teraz', slug: 'czytam' },
  { status: 'read', label: 'Przeczytane', slug: 'przeczytane' },
]

export function shelfLabel(status: string | null | undefined) {
  return SHELVES.find((shelf) => shelf.status === status)?.label ?? null
}

export type UserBook = {
  bookId: string
  status: ShelfStatus | null
  isFavorite: boolean
  readAt: string | null
  updatedAt: string
}

export type UserRating = {
  bookId: string
  value: number
  updatedAt: string
}

export type RatingStats = {
  average: number
  votes: number
}

export type Review = {
  id: string
  userId: string
  bookId: string
  title: string | null
  body: string
  createdAt: string
  updatedAt: string
}

export type PublicReview = Review & {
  authorName: string
  authorAvatarUrl: string | null
  rating: number | null
}

export type ActivityType = 'rating_set' | 'rating_removed' | 'shelf_set' | 'shelf_removed' | 'favorite_added' | 'favorite_removed' | 'review_added' | 'review_updated' | 'review_removed' | 'goal_set'

export type ActivityDetails = { value?: number; status?: ShelfStatus; target?: number; year?: number }

export type ActivityEntry = {
  id: number
  type: ActivityType
  bookId: string | null
  details: ActivityDetails
  createdAt: string
}

export type ReadingGoal = {
  year: number
  target: number
}

export type BookState = {
  status: ShelfStatus | null
  rating: number | null
}

export type ReviewValues = {
  title: string
  body: string
}
