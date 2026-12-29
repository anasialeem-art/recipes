import { ChevronRight, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { DishGrid } from '../components/DishCard'
import { FilterBar } from '../components/FilterBar'
import { Picture } from '../components/Picture'
import { Surprise } from '../components/Surprise'
import { Button, Empty, IconButton, NotFound, TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { matches, type Filters } from '../lib/filters'
import { navigate } from '../lib/router'
import type { Dish } from '../lib/types'
import { plural } from '../lib/util'

export const byName = (a: Dish, b: Dish) => a.name.localeCompare(b.name)

export function GroupPage({ id }: { id: string }) {
  const { groups, titles, dishes } = useData()
  const group = groups.find((g) => g.id === id)
  if (!group) return <NotFound />
  return (
    <>
      <TopBar title={group.name} backTo="/" />
      <main className="space-y-3 px-4 pt-1 pb-6">
        {titles.filter((t) => t.groupId === id).map((t) => (
          <button key={t.id} type="button" onClick={() => navigate(`/title/${t.id}`)} data-title={t.id}
            className="press flex w-full items-center gap-4 overflow-hidden rounded-2xl bg-surface pr-3 text-left shadow-card">
            <div className="size-24 shrink-0 overflow-hidden"><Picture photo={dishes.find((d) => d.titleId === t.id && d.photo)?.photo ?? null} look={t.id} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">{t.name}</p>
              <p className="text-muted">{plural(dishes.filter((d) => d.titleId === t.id).length, 'dish', 'dishes')}</p>
            </div>
            <ChevronRight className="text-muted" />
          </button>
        ))}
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
  const change = (f: Filters) => { remembered.set(id, f); setFilters(f) }
  return (
    <>
      <TopBar title={title.name} backTo={`/group/${title.groupId}`}>
        <IconButton label="Add dish" onClick={() => navigate(`/new?title=${id}`)}><Plus /></IconButton>
      </TopBar>
      <main className="pb-6">
        <FilterBar dishes={all} filters={filters} onChange={change} />
        <div className="flex items-center justify-between px-4 pb-3">
          <p className="text-muted" role="status">{plural(shown.length, 'dish', 'dishes')}</p>
          <Surprise dishes={shown} className="min-h-11! rounded-full! px-4! text-[15px]!" />
        </div>
        {shown.length ? <DishGrid dishes={shown} /> : (
          <Empty icon={<SearchX size={34} />} title={all.length ? 'No dish fits these filters' : 'No dishes yet'}>
            {all.length ? <Button kind="soft" className="mt-4" onClick={() => change({})}>Clear filters</Button>
              : <Button className="mt-4" onClick={() => navigate(`/new?title=${id}`)}>Add dish</Button>}
          </Empty>
        )}
      </main>
    </>
  )
}
