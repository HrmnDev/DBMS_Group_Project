export default function StarRating({ rating, count }) {
  const stars = Array.from({ length: 5 }, (_, i) => i + 1)
  return (
    <div className="flex items-center gap-2">
      <div className="stars">
        {stars.map(s => (
          <span key={s} className={`star ${s <= Math.round(rating) ? 'star-filled' : 'star-empty'}`}>★</span>
        ))}
      </div>
      <span className="text-sm text-muted">
        {parseFloat(rating || 0).toFixed(1)}{count !== undefined && ` (${count})`}
      </span>
    </div>
  )
}
