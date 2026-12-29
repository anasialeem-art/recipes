import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Count, DishesBlock, Meter, progress } from '../components/Blocks'
import { DishList } from '../components/DishList'
import { FilterBar } from '../components/FilterBar'
import { Surprise } from '../components/Surprise'
import { Button, Empty, IconButton, NotFound, TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { matches, type Filters } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish } from '../lib/types'

export const byName = (a: Dish, b: Dish) => a.name.localeCompare(b.name)

export function GroupPage({ id }: { id: string }) {
  const { groups, titles, dishes } = useData()
  const group = groups.find((g) => g.id === id)
  if (!group) return <NotFound />
  return (
    <>
      <TopBar title={group.name} backTo="/" large />
      <main className="grid grid-cols-2 gap-3 px-4 pt-1 pb-8">
        {titles.filter((t) => t.groupId === id).map((t) => <DishesBlock key={t.id} name={t.name} dishes={dishes.filter((d) => d.titleId === t.id)} onClick={() => navigate(`/title/${t.id}`)} />)}
      </main>
    </>
  )
}

// Filters stay on while the app is open, so coming back from a dish keeps the list.
const remembered = new Map<string, Filters>()

export function TitlePage({ id }: { id: string }) {
  const { titleMap, dishes } = useData()
  const [filters, setFilters] = useState<Filters>(remembered.get(id) ?? {})
  const title = titleMap.get(id)
  if (!title) return <NotFound />
  const all = dishes.filter((d) => d.titleId === id).sort(byName)
  const shown = all.filter((d) => matches(d, filters))
  const { cooked } = progress(shown)
  const change = (f: Filters) => { remembered.set(id, f); setFilters(f) }
  return (
    <>
      <TopBar title={title.name} backTo={`/group/${title.groupId}`} large>
        <IconButton label="Add dish" onClick={() => navigate(`/new?title=${id}`)}><Plus size={27} /></IconButton>
      </TopBar>
      <main className="pb-8">
        <FilterBar dishes={all} filters={filters} onChange={change} />
        <div className="card mx-4 mt-2 mb-3 p-4 pt-3">
          <div className="flex items-center justify-between gap-3">
            <div role="status"><Count n={shown.length} unit={shown.length === 1 ? 'dish' : 'dishes'} /></div>
            <Surprise dishes={shown}>{(roll) => <Button kind="soft" className="min-h-11! rounded-full! px-4! text-sub" disabled={!shown.length} onClick={roll}>Surprise me</Button>}</Surprise>
          </div>
          <Meter value={cooked} total={shown.length} className="mt-2.5" />
          <p className="pt-1.5 text-note text-muted tabular-nums">{cooked} cooked</p>
        </div>
        {shown.length ? <DishList dishes={shown} /> : (
          <Empty title={all.length ? 'No dish fits these filters' : 'No dishes yet'}>
            {all.length ? <Button kind="soft" className="mt-4" onClick={() => change({})}>Clear filters</Button>
              : <Button className="mt-4" onClick={() => navigate(`/new?title=${id}`)}>Add dish</Button>}
          </Empty>
        )}
      </main>
    </>
  )
}
