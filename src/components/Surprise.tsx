import { useState, type ReactElement } from 'react'
import { label, surprise } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish } from '../lib/types'
import { StatusLabel } from './DishList'
import { Sheet } from './Sheet'
import { Bdi, Button } from './ui'

/** Suggests one of the dishes it is given, which are the filtered ones. The caller draws the button. */
export function Surprise({ dishes, children }: { dishes: Dish[]; children: (roll: () => void) => ReactElement }) {
  const [pick, setPick] = useState<Dish | null>(null)
  const roll = () => setPick((p) => surprise(dishes, p?.id))
  return (
    <>
      {children(roll)}
      <Sheet open={!!pick} onClose={() => setPick(null)} title="How about this?" footer={
        <>
          <Button kind="soft" className="flex-1" disabled={dishes.length < 2} onClick={roll}>Another one</Button>
          <Button className="flex-1" onClick={() => navigate(`/dish/${pick!.id}`)}>Open</Button>
        </>
      }>
        {pick && (
          <div className="min-h-34 pt-3 pb-4">
            <p className="text-large font-bold text-balance break-words"><Bdi>{pick.name}</Bdi></p>
            <p className="pt-1.5 text-muted">{label(pick.time)} · {label(pick.cuisine)} · <StatusLabel status={pick.status} /></p>
          </div>
        )}
      </Sheet>
    </>
  )
}
