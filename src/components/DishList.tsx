import { ChevronRight, CircleCheck, Heart, Star } from 'lucide-react'
import { useData } from '../lib/data'
import { label } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish, Status } from '../lib/types'
import { GroupIcon } from './Blocks'
import { Bdi } from './ui'

const DONE = { cooked: { Icon: CircleCheck, color: 'text-done', fill: 'none' }, mastered: { Icon: Star, color: 'text-gold', fill: 'currentColor' } }

export function StatusLabel({ status, iconOnly }: { status: Status; iconOnly?: boolean }) {
  if (status === 'want-to-try') return iconOnly ? null : <span>{label(status)}</span>
  const { Icon, color, fill } = DONE[status]
  if (iconOnly) return <Icon size={19} strokeWidth={2.4} fill={fill} className={color} role="img" aria-label={label(status)} />
  return <span className={`inline-flex items-center gap-1 align-bottom font-medium ${color}`}><Icon aria-hidden size={16} strokeWidth={2.4} fill={fill} />{label(status)}</span>
}

/** Dishes as rows. A `mixed` list shows which group each one belongs to, by its icon and color. */
export function DishList({ dishes, mixed, hearts = true }: { dishes: Dish[]; mixed?: boolean; hearts?: boolean }) {
  const { titleMap } = useData()
  return (
    <div className="card rows mx-4">
      {dishes.map((dish) => {
        const title = titleMap.get(dish.titleId)
        return (
          <button key={dish.id} type="button" data-dish={dish.id} data-group={mixed ? title?.groupId : undefined} onClick={() => navigate(`/dish/${dish.id}`)} className="row">
            {mixed && <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-tint"><GroupIcon id={title?.groupId} /></span>}
            <span className="min-w-0 flex-1">
              <span className="block font-semibold break-words"><Bdi>{dish.name}</Bdi></span>
              <span className="block pt-0.5 text-sub text-muted">{label(dish.time)}{mixed && title && `\u00a0· ${title.name}`}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-sub text-muted">
              {hearts && dish.favorite && <Heart size={16} fill="currentColor" className="text-tint" aria-label="Favorite" />}
              <StatusLabel status={dish.status} iconOnly={mixed} />
            </span>
            <ChevronRight aria-hidden size={18} strokeWidth={2.4} className="-mr-1 -ml-1.5 shrink-0 text-faint" />
          </button>
        )
      })}
    </div>
  )
}
