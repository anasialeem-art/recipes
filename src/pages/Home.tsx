import { ChefHat, Plus, Search, Settings, X } from 'lucide-react'
import { BackupReminder } from '../components/BackupReminder'
import { Picture } from '../components/Picture'
import { Surprise } from '../components/Surprise'
import { Bdi, IconButton, TopBar } from '../components/ui'
import { currentStep, useSessions } from '../lib/cooking'
import { useData } from '../lib/data'
import { db } from '../lib/db'
import { navigate } from '../lib/router'
import { plural } from '../lib/util'

export function Home() {
  const { groups, titles, dishes, dishMap } = useData()
  const cooking = (useSessions() ?? []).filter((s) => dishMap.get(s.dishId)?.steps.length).sort((a, b) => b.updatedAt - a.updatedAt)
  return (
    <>
      <TopBar title="Recipes">
        <IconButton label="Add dish" onClick={() => navigate('/new')}><Plus /></IconButton>
        <IconButton label="Settings and backup" onClick={() => navigate('/settings')}><Settings /></IconButton>
      </TopBar>
      <main className="space-y-4 px-4 pt-1 pb-6">
        <button type="button" onClick={() => navigate('/search')} className="press field flex min-h-13 items-center gap-3 text-muted"><Search size={21} />Search {dishes.length} dishes</button>
        <BackupReminder />
        {cooking.map((s) => {
          const dish = dishMap.get(s.dishId)!
          return (
            <div key={s.dishId} className="flex items-center rounded-2xl bg-accent text-on-accent">
              <button type="button" className="press flex min-h-16 min-w-0 flex-1 items-center gap-3 pl-4 text-left" onClick={() => navigate(`/cook/${s.dishId}`)}>
                <ChefHat className="shrink-0" />
                <span className="min-w-0"><span className="block text-sm">Continue at step {currentStep(s, dish) + 1} of {dish.steps.length}</span><span className="block truncate text-lg font-bold"><Bdi>{dish.name}</Bdi></span></span>
              </button>
              <IconButton label="Stop cooking this" onClick={() => db.cookSessions.delete(s.dishId)}><X size={21} /></IconButton>
            </div>
          )
        })}
        <div className="grid grid-cols-2 gap-3">
          {groups.map((g) => {
            const own = new Set(titles.filter((t) => t.groupId === g.id).map((t) => t.id))
            const mine = dishes.filter((d) => own.has(d.titleId))
            // The tile shows the photo that was added last in this group.
            const newest = mine.filter((d) => d.photo).sort((a, b) => b.updatedAt - a.updatedAt)[0]
            return (
              <button key={g.id} type="button" onClick={() => navigate(`/group/${g.id}`)} className="press relative aspect-[4/5] overflow-hidden rounded-3xl text-left shadow-card">
                <div className={`absolute inset-x-0 top-0 ${newest ? 'bottom-0' : 'bottom-16'}`}><Picture photo={newest?.photo ?? null} look={g.id} /></div>
                <div className="absolute inset-x-0 bottom-0 bg-surface px-4 py-3">
                  <p className="text-lg leading-tight font-bold">{g.name}</p>
                  <p className="text-sm text-muted">{plural(mine.length, 'dish', 'dishes')}</p>
                </div>
              </button>
            )
          })}
        </div>
        <Surprise dishes={dishes} className="w-full" />
      </main>
    </>
  )
}
