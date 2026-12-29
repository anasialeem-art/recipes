import { Star } from 'lucide-react'

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex text-gold" role="img" aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={17} fill={n <= value ? 'currentColor' : 'none'} />)}
    </span>
  )
}

export function StarPicker({ value, onChange }: { value: number | null; onChange: (n: number | null) => void }) {
  return (
    <div className="flex justify-between" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={n === 1 ? '1 star' : `${n} stars`} onClick={() => onChange(value === n ? null : n)}
          className="press grid size-15 place-items-center text-gold"><Star size={40} strokeWidth={1.6} fill={value && n <= value ? 'currentColor' : 'none'} /></button>
      ))}
    </div>
  )
}
