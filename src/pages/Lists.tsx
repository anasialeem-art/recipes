import { Heart, Search, SearchX, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { DishGrid } from '../components/DishCard'
import { Bdi, Button, Empty, IconButton, TopBar } from '../components/ui'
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
      <header className="pt-safe sticky top-0 z-30 bg-bg/95 px-4 backdrop-blur">
        <div className="relative py-3">
          <Search size={21} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input ref={input} autoFocus={!lastQuery} dir="auto" type="text" inputMode="search" enterKeyHint="search" autoComplete="off" aria-label="Search dishes"
            placeholder="Search in English or Arabic" value={query} onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="field min-h-13! pr-12! pl-12!" />
          {query && <IconButton label="Clear search" className="absolute! top-1/2 right-1 -translate-y-1/2" onClick={() => { change(''); input.current?.focus() }}><X size={20} /></IconButton>}
        </div>
      </header>
      <main className="pb-6">
        {results.length > 0 && <><p className="px-4 pb-3 text-muted" role="status">{plural(results.length, 'dish', 'dishes')}</p><DishGrid dishes={results} /></>}
        {query.trim() && !results.length && (
          <Empty icon={<SearchX size={34} />} title="Nothing found">
            <p>No dish matches <Bdi>{query.trim()}</Bdi>.</p>
            <Button kind="soft" className="mt-4" onClick={() => navigate(`/new?name=${encodeURIComponent(query.trim())}`)}>Add it as a new dish</Button>
          </Empty>
        )}
        {!query.trim() && <Empty icon={<Search size={34} />} title="Find a dish">Arabic dishes also show up when you type their name in Latin letters, like koshari.</Empty>}
      </main>
    </>
  )
}

export function FavoritesPage() {
  const { dishes } = useData()
  const favorites = dishes.filter((d) => d.favorite).sort(byName)
  return (
    <>
      <TopBar title="Favorites" />
      <main className="pt-1 pb-6">
        {favorites.length ? <DishGrid dishes={favorites} />
          : <Empty icon={<Heart size={34} />} title="No favorites yet">Tap the heart on a dish to keep it here.</Empty>}
      </main>
    </>
  )
}
