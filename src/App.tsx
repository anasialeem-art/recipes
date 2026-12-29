import { useLayoutEffect, type ReactNode } from 'react'
import { TabBar } from './components/TabBar'
import { UpdatePrompt } from './components/UpdatePrompt'
import { NotFound, TopBar } from './components/ui'
import { DataProvider } from './lib/data'
import { savedScroll, useRoute } from './lib/router'
import { GroupPage, TitlePage } from './pages/Browse'
import { Home } from './pages/Home'
import { FavoritesPage, SearchPage } from './pages/Lists'

interface Route { page: ReactNode; bar: boolean }

function resolve(full: string): Route {
  const [path] = full.split('?')
  const [, name, id = ''] = path.split('/').map(decodeURIComponent)
  const tab = (page: ReactNode): Route => ({ page, bar: true })
  switch (name) {
    case '': return tab(<Home />)
    case 'search': return tab(<SearchPage />)
    case 'favorites': return tab(<FavoritesPage />)
    case 'progress': return tab(<TopBar title="Progress" />)
    case 'group': return tab(<GroupPage id={id} />)
    case 'title': return tab(<TitlePage key={id} id={id} />)
    default: return tab(<NotFound />)
  }
}

function Shell() {
  const { path, key } = useRoute()
  const { page, bar } = resolve(path)
  useLayoutEffect(() => { window.scrollTo(0, savedScroll(key)) }, [key])
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <div key={path} className="flex-1">{page}</div>
      <div className="sticky bottom-0 z-40">{bar && <TabBar path={path.split('?')[0]} />}</div>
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
