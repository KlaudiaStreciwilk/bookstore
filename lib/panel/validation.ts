import type { FieldErrors } from '@/lib/logowanie/types'
import type { ReviewValues } from '@/lib/panel/types'

export const MIN_REVIEW_LENGTH = 20
export const MAX_REVIEW_LENGTH = 5000
export const MAX_REVIEW_TITLE_LENGTH = 120
export const MAX_GOAL = 1000
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024

// Reviews are stored as plain text and React escapes them when rendering, so markup can never
// run. This only removes invisible control characters (keeping line breaks in the body).
export function cleanText(text: string) {
  return text.replace(/\r\n/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim()
}

// Same counting as Postgres `char_length`: an emoji counts as one character.
export const textLength = (text: string) => [...text].length

export function validateReview(values: ReviewValues): FieldErrors<keyof ReviewValues> {
  const errors: FieldErrors<keyof ReviewValues> = {}
  const body = cleanText(values.body)
  if (textLength(cleanText(values.title)) > MAX_REVIEW_TITLE_LENGTH) errors.title = `Tytuł może mieć najwyżej ${MAX_REVIEW_TITLE_LENGTH} znaków`
  if (!body) errors.body = 'Napisz treść recenzji'
  else if (textLength(body) < MIN_REVIEW_LENGTH) errors.body = `Recenzja musi mieć co najmniej ${MIN_REVIEW_LENGTH} znaków`
  else if (textLength(body) > MAX_REVIEW_LENGTH) errors.body = `Recenzja może mieć najwyżej ${MAX_REVIEW_LENGTH} znaków`
  return errors
}

export function isValidRating(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5
}

export function isValidGoal(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_GOAL
}

// Decided from the file's first bytes, not from the name or type the browser sent.
export function detectImageType(bytes: Uint8Array): { contentType: string; extension: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { contentType: 'image/jpeg', extension: 'jpg' }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { contentType: 'image/png', extension: 'png' }
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { contentType: 'image/webp', extension: 'webp' }
  return null
}
