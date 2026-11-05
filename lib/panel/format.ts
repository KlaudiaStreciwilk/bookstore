import { shelfLabel, type ActivityEntry } from '@/lib/panel/types'

// Polish plural: 1 głos, 2–4 głosy, 5+ głosów (but 22 głosy, 12 głosów).
export function plural(count: number, one: string, few: string, many: string) {
  if (count === 1) return one
  const lastDigit = count % 10
  const lastTwo = count % 100
  return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Warsaw' }).format(new Date(iso))
}

export function formatAverage(value: number) {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

export function votesLabel(votes: number) {
  return `${votes} ${plural(votes, 'głos', 'głosy', 'głosów')}`
}

export function activityText({ type, details }: ActivityEntry, bookTitle: string | undefined) {
  const book = bookTitle ? `„${bookTitle}”` : 'książkę'
  switch (type) {
    case 'rating_set': return `Oceniono ${book} na ${details.value}★`
    case 'rating_removed': return `Usunięto ocenę: ${book}`
    case 'shelf_set': return `Dodano ${book} do półki „${shelfLabel(details.status)}”`
    case 'shelf_removed': return `Zdjęto ${book} z półki`
    case 'favorite_added': return `Dodano ${book} do ulubionych`
    case 'favorite_removed': return `Usunięto ${book} z ulubionych`
    case 'review_added': return `Napisano recenzję: ${book}`
    case 'review_updated': return `Zmieniono recenzję: ${book}`
    case 'review_removed': return `Usunięto recenzję: ${book}`
    case 'goal_set': return `Ustawiono cel na ${details.year} rok: ${details.target} ${plural(details.target ?? 0, 'książka', 'książki', 'książek')}`
  }
}
