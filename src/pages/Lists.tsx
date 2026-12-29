import { CircleX, Search } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { DishList } from '../components/DishList'
import { Bdi, Button, Empty, TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { navigate } from '../lib/router'
import { searchDishes } from '../lib/search'
import { plural } from '../lib/util'
import { byName } from './Browse'

let lastQuery = ''

export function SearchPage() {
  const { dishes } = useData()
  const [query, setQuery] = useState(lastQuery)
  const input = useRef<HTMLInputElement>(null)
  const results = useMemo(() => searchDishes(dishes, query), [dishes, query])
  const change = (q: string) => { lastQuery = q; setQuery(q); window.scrollTo(0, 0) }
  return (
    <>
      <header className="bar pt-safe sticky top-0 z-30">
        <div className="px-4 py-2">
          <label className="search pr-0!">
            <Search size={18} className="shrink-0 text-muted" />
            <input ref={input} autoFocus={!lastQuery} dir="auto" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" aria-label="Search dishes"
              placeholder="Search in English or Arabic" value={query} onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="input" />
            {query && <button type="button" aria-label="Clear search" className="tap-text grid size-11 shrink-0 place-items-center text-muted" onClick={() => { change(''); input.current?.focus() }}><CircleX size={18} /></button>}
          </label>
        </div>
      </header>
      <main className="pb-8">
        {results.length > 0 && <><p className="px-5 pt-2 pb-2 text-sub text-muted" role="status">{plural(results.length, 'dish', 'dishes')}</p><DishList dishes={results} mixed /></>}
        {query.trim() && !results.length && (
          <Empty title="Nothing found">
            <p>No dish matches <Bdi>{query.trim()}</Bdi>.</p>
            <Button kind="soft" className="mt-5" onClick={() => navigate(`/new?name=${encodeURIComponent(query.trim())}`)}>Add it as a new dish</Button>
          </Empty>
        )}
        {!query.trim() && <Empty title="Find a dish">Arabic dishes also show up when you type their name in Latin letters, like koshari.</Empty>}
      </main>
    </>
  )
}

export function FavoritesPage() {
  const { dishes } = useData()
  const favorites = dishes.filter((d) => d.favorite).sort(byName)
  return (
    <>
      <TopBar title="Favorites" large />
      <main className="pt-1 pb-8">
        {favorites.length ? <DishList dishes={favorites} mixed hearts={false} /> : <Empty title="No favorites yet">Tap the heart on a dish to keep it here.</Empty>}
      </main>
    </>
  )
}
