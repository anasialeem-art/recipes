import { Heart } from 'lucide-react'
import { label } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish, Status } from '../lib/types'
import { Bdi, LinkRow } from './ui'

const COLOR: Record<Status, string> = { 'want-to-try': '', cooked: 'text-done', mastered: 'text-gold' }
export const StatusLabel = ({ status }: { status: Status }) => <span className={COLOR[status]}>{label(status)}</span>

export function DishRow({ dish }: { dish: Dish }) {
  return (
    <LinkRow data-dish={dish.id} onClick={() => navigate(`/dish/${dish.id}`)}
      value={dish.favorite ? <Heart size={16} fill="currentColor" className="text-danger" aria-label="Favorite" /> : undefined}>
      <span className="block break-words"><Bdi>{dish.name}</Bdi></span>
      <span className="block pt-0.5 text-sub text-muted">{label(dish.time)} · <StatusLabel status={dish.status} /></span>
    </LinkRow>
  )
}

export const DishList = ({ dishes }: { dishes: Dish[] }) => <div className="px-4"><div className="list">{dishes.map((d) => <DishRow key={d.id} dish={d} />)}</div></div>
