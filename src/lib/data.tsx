import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { db } from './db'
import type { Dish, Group, Title } from './types'

// The whole collection is a few hundred small records, so it is kept in memory
// and refreshed by Dexie on every write. Pages then render without loading states.

interface Data {
  groups: Group[]
  titles: Title[]
  dishes: Dish[]
  dishMap: Map<string, Dish>
  titleMap: Map<string, Title>
}

const Ctx = createContext<Data | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const groups = useLiveQuery(() => db.groups.toArray())
  const titles = useLiveQuery(() => db.titles.toArray())
  const dishes = useLiveQuery(() => db.dishes.toArray())
  const data = useMemo<Data | null>(() => {
    if (!groups || !titles || !dishes) return null
    const byOrder = (a: { order: number }, b: { order: number }) => a.order - b.order
    return {
      groups: [...groups].sort(byOrder),
      titles: [...titles].sort(byOrder),
      dishes,
      dishMap: new Map(dishes.map((d) => [d.id, d])),
      titleMap: new Map(titles.map((t) => [t.id, t])),
    }
  }, [groups, titles, dishes])
  return data && <Ctx.Provider value={data}>{children}</Ctx.Provider>
}

export function useData(): Data {
  const d = useContext(Ctx)
  if (!d) throw new Error('useData outside DataProvider')
  return d
}
