import { Award, Check, Clock, Heart } from 'lucide-react'
import { label } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish, Status } from '../lib/types'
import { Picture } from './Picture'
import { Bdi } from './ui'

export function StatusLabel({ status }: { status: Status }) {
  if (status === 'want-to-try') return <span className="text-muted">Want to try</span>
  const mastered = status === 'mastered'
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${mastered ? 'text-gold' : 'text-accent'}`}>
      {mastered ? <Award size={15} /> : <Check size={15} strokeWidth={3} />}{label(status)}
    </span>
  )
}

export function DishCard({ dish }: { dish: Dish }) {
  return (
    <button type="button" onClick={() => navigate(`/dish/${dish.id}`)} data-dish={dish.id}
      className="press flex flex-col overflow-hidden rounded-2xl bg-surface text-left shadow-card">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Picture photo={dish.photo} look={dish.titleId} />
        {dish.favorite && <span className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-surface text-danger"><Heart size={17} fill="currentColor" aria-label="Favorite" /></span>}
      </div>
      <div className="flex w-full flex-1 flex-col p-3">
        <p className="line-clamp-2 flex-1 text-[16px] leading-snug font-semibold"><Bdi>{dish.name}</Bdi></p>
        <p className="mt-1.5 flex items-center gap-1 text-[13px] text-muted"><Clock size={14} />{label(dish.time)}</p>
        <p className="text-[13px]"><StatusLabel status={dish.status} /></p>
      </div>
    </button>
  )
}

export function DishGrid({ dishes }: { dishes: Dish[] }) {
  return <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3">{dishes.map((d) => <DishCard key={d.id} dish={d} />)}</div>
}
