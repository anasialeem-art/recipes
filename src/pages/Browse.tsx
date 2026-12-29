import { Plus } from 'lucide-react'
import { useState } from 'react'
import { DishList } from '../components/DishList'
import { FilterBar } from '../components/FilterBar'
import { Surprise } from '../components/Surprise'
import { Button, Empty, IconButton, LinkRow, NotFound, TextButton, TopBar } from '../components/ui'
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
      <TopBar title={group.name} backTo="/" large />
      <main className="px-4 pt-1 pb-8">
        <div className="list">
          {titles.filter((t) => t.groupId === id).map((t) => (
            <LinkRow key={t.id} data-title={t.id} value={dishes.filter((d) => d.titleId === t.id).length} onClick={() => navigate(`/title/${t.id}`)}>{t.name}</LinkRow>
          ))}
        </div>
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
      <TopBar title={title.name} backTo={`/group/${title.groupId}`} large>
        <IconButton label="Add dish" onClick={() => navigate(`/new?title=${id}`)}><Plus size={27} /></IconButton>
      </TopBar>
      <main className="pb-8">
        <FilterBar dishes={all} filters={filters} onChange={change} />
        <div className="flex items-center justify-between pr-1 pl-8">
          <p className="text-sub text-muted" role="status">{plural(shown.length, 'dish', 'dishes')}</p>
          <Surprise dishes={shown}>{(roll) => <TextButton className="text-sub" disabled={!shown.length} onClick={roll}>Surprise me</TextButton>}</Surprise>
        </div>
        {shown.length ? <DishList dishes={shown} /> : (
          <Empty title={all.length ? 'No dish fits these filters' : 'No dishes yet'}>
            {all.length ? <Button kind="gray" className="mt-4" onClick={() => change({})}>Clear filters</Button>
              : <Button className="mt-4" onClick={() => navigate(`/new?title=${id}`)}>Add dish</Button>}
          </Empty>
        )}
      </main>
    </>
  )
}
