import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useData } from '../lib/data'
import { wouldBeCircular } from '../lib/links'
import { searchDishes } from '../lib/search'
import type { Dish } from '../lib/types'
import { Sheet } from './Sheet'
import { Bdi } from './ui'

/** Search for a dish to link. Dishes that would make a circle are shown but cannot be picked. */
export function DishPicker({ open, onClose, dish, onPick }: { open: boolean; onClose: () => void; dish: Dish; onPick: (id: string) => void }) {
  const { dishes, dishMap, titleMap } = useData()
  const [query, setQuery] = useState('')
  const linked = new Set(dish.components.map((c) => c.dishId))
  const found = useMemo(() => (query.trim() ? searchDishes(dishes, query) : [...dishes].sort((a, b) => a.name.localeCompare(b.name))), [dishes, query])
  return (
    <Sheet open={open} onClose={onClose} title="Link a recipe">
      <label className="search"><Search size={18} className="shrink-0 text-muted" /><input autoFocus dir="auto" className="input" placeholder="Search dishes" aria-label="Search dishes to link" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <ul className="card rows mt-4 h-[55dvh] overflow-y-auto!">
        {found.filter((d) => d.id !== dish.id).map((d) => {
          const why = linked.has(d.id) ? 'Already linked' : wouldBeCircular(dishMap, dish.id, d.id) ? 'Already uses this dish' : null
          return (
            <li key={d.id}>
              <button type="button" disabled={!!why} onClick={() => { onPick(d.id); setQuery(''); onClose() }} className="row disabled:opacity-40">
                <span className="min-w-0"><span className="block"><Bdi>{d.name}</Bdi></span><span className="block text-sub text-muted">{why ?? titleMap.get(d.titleId)?.name}</span></span>
              </button>
            </li>
          )
        })}
        {!found.length && <li className="py-8 text-center text-muted">Nothing found</li>}
      </ul>
    </Sheet>
  )
}
