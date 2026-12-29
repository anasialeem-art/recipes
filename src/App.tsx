import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { TabBar } from './components/TabBar'
import { TimerStrip } from './components/Timers'
import { UpdatePrompt } from './components/UpdatePrompt'
import { NotFound } from './components/ui'
import { DataProvider } from './lib/data'
import { savedScroll, useRoute } from './lib/router'
import { useAlarm, useTimers } from './lib/timers'
import { GroupPage, TitlePage } from './pages/Browse'
import { CookPage } from './pages/Cook'
import { DishPage } from './pages/DishPage'
import { EditorPage } from './pages/Editor'
import { FinishPage } from './pages/Finish'
import { Home } from './pages/Home'
import { FavoritesPage, SearchPage } from './pages/Lists'
import { ProgressPage } from './pages/Progress'
import { SettingsPage } from './pages/Settings'

interface Route { page: ReactNode; bar: boolean; cook?: boolean }

function resolve(full: string): Route {
  const [path, search] = full.split('?')
  const query = new URLSearchParams(search)
  const [, name, id = ''] = path.split('/').map(decodeURIComponent)
  const tab = (page: ReactNode): Route => ({ page, bar: true })
  switch (name) {
    case '': return tab(<Home />)
    case 'search': return tab(<SearchPage />)
    case 'favorites': return tab(<FavoritesPage />)
    case 'progress': return tab(<ProgressPage />)
    case 'settings': return tab(<SettingsPage />)
    case 'group': return tab(<GroupPage id={id} />)
    case 'title': return tab(<TitlePage key={id} id={id} />)
    case 'dish': return tab(<DishPage id={id} servings={Number(query.get('servings')) || undefined} />)
    case 'cook': return { page: <CookPage id={id} servings={Number(query.get('servings')) || undefined} />, bar: false, cook: true }
    case 'finish': return { page: <FinishPage id={id} />, bar: false }
    case 'edit': return { page: <EditorPage id={id} toRecipe={query.has('recipe')} />, bar: false }
    case 'new': return { page: <EditorPage id={null} titleId={query.get('title') ?? undefined} name={query.get('name') ?? undefined} />, bar: false }
    default: return tab(<NotFound />)
  }
}

function Shell() {
  const { path, key } = useRoute()
  const { page, bar, cook } = resolve(path)
  useAlarm(useTimers())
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
      <div ref={bottom} className="material sticky bottom-0 z-40 shadow-[0_-0.5px_0_var(--line)]">{!cook && <TimerStrip safe={!bar} />}{bar && <TabBar path={path.split('?')[0]} />}</div>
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
