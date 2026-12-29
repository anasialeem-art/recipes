import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { TabBar } from './components/TabBar'
import { UpdatePrompt } from './components/UpdatePrompt'
import { NotFound, TopBar } from './components/ui'
import { DataProvider } from './lib/data'
import { savedScroll, useRoute } from './lib/router'
import { GroupPage, TitlePage } from './pages/Browse'
import { DishPage } from './pages/DishPage'
import { EditorPage } from './pages/Editor'
import { Home } from './pages/Home'
import { FavoritesPage, SearchPage } from './pages/Lists'

interface Route { page: ReactNode; bar: boolean }

function resolve(full: string): Route {
  const [path, search] = full.split('?')
  const query = new URLSearchParams(search)
  const [, name, id = ''] = path.split('/').map(decodeURIComponent)
  const tab = (page: ReactNode): Route => ({ page, bar: true })
  switch (name) {
    case '': return tab(<Home />)
    case 'search': return tab(<SearchPage />)
    case 'favorites': return tab(<FavoritesPage />)
    case 'progress': return tab(<TopBar title="Progress" />)
    case 'group': return tab(<GroupPage id={id} />)
    case 'title': return tab(<TitlePage key={id} id={id} />)
    case 'dish': return tab(<DishPage id={id} servings={Number(query.get('servings')) || undefined} />)
    case 'edit': return { page: <EditorPage id={id} toRecipe={query.has('recipe')} />, bar: false }
    case 'new': return { page: <EditorPage id={null} titleId={query.get('title') ?? undefined} name={query.get('name') ?? undefined} />, bar: false }
    default: return tab(<NotFound />)
  }
}

function Shell() {
  const { path, key } = useRoute()
  const { page, bar } = resolve(path)
  useLayoutEffect(() => { window.scrollTo(0, savedScroll(key)) }, [key])
  // Floating buttons sit just above whatever the bottom bar holds right now.
  const bottom = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = bottom.current!
    const o = new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', `${el.offsetHeight}px`))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <div key={path} className="flex-1">{page}</div>
      <div ref={bottom} className="sticky bottom-0 z-40">{bar && <TabBar path={path.split('?')[0]} />}</div>
    </div>
  )
}

export function App() {
  return (
    <DataProvider>
      <Shell />
      <UpdatePrompt />
    </DataProvider>
  )
}
