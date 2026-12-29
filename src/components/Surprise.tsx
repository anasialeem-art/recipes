import { Dices } from 'lucide-react'
import { useState } from 'react'
import { label, surprise } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish } from '../lib/types'
import { StatusLabel } from './DishCard'
import { Picture } from './Picture'
import { Sheet } from './Sheet'
import { Bdi, Button } from './ui'

/** "Surprise me" button. Picks from the dishes it is given, which are the filtered ones. */
export function Surprise({ dishes, className }: { dishes: Dish[]; className?: string }) {
  const [pick, setPick] = useState<Dish | null>(null)
  const roll = () => setPick((p) => surprise(dishes, p?.id))
  return (
    <>
      <Button kind="soft" className={className} disabled={!dishes.length} onClick={roll}><Dices size={22} />Surprise me</Button>
      <Sheet open={!!pick} onClose={() => setPick(null)} title="How about this?" footer={
        <>
          <Button kind="plain" className="flex-1" disabled={dishes.length < 2} onClick={roll}>Another one</Button>
          <Button className="flex-1" onClick={() => navigate(`/dish/${pick!.id}`)}>Open</Button>
        </>
      }>
        {pick && (
          <>
            <div className="aspect-[16/10] overflow-hidden rounded-2xl"><Picture photo={pick.photo} look={pick.titleId} size="full" /></div>
            <p className="pt-4 text-2xl font-bold"><Bdi>{pick.name}</Bdi></p>
            <p className="pt-1 text-muted">{label(pick.time)} · {label(pick.cuisine)} · <StatusLabel status={pick.status} /></p>
          </>
        )}
      </Sheet>
    </>
  )
}
