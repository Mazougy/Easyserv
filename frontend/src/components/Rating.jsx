import { Star } from 'lucide-react'

const ratingFormat = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 2 })

export default function Rating({ summary }) {
  if (!summary?.count) return <span className="rating rating--empty"><Star size={16} aria-hidden="true" /> No reviews yet</span>
  const { average, count } = summary
  return (
    <span className="rating">
      <Star size={16} aria-hidden="true" />
      <strong>{ratingFormat.format(average)} / 5</strong>
      <span className="muted">({count} {count === 1 ? 'review' : 'reviews'})</span>
    </span>
  )
}
