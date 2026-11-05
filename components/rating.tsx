import { Star } from 'lucide-react'

export function Rating({ value }: { value: number }) {
  return <span className="rating"><span className="rating-stars" aria-label={`${value} na 5`}><Star fill="currentColor" aria-hidden="true" /></span><span>{value.toFixed(1)}</span></span>
}

// A full row of five stars for a whole-number rating.
export function StarsDisplay({ value }: { value: number }) {
  return (
    <span className="stars-display" role="img" aria-label={`Ocena: ${value} na 5`}>
      {[1, 2, 3, 4, 5].map((star) => <Star key={star} fill={star <= value ? 'currentColor' : 'none'} aria-hidden="true" />)}
    </span>
  )
}
