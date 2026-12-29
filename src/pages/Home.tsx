import { Plus, Search, Settings, X } from 'lucide-react'
import { BackupReminder } from '../components/BackupReminder'
import { Surprise } from '../components/Surprise'
import { ActionRow, Bdi, Group, IconButton, TopBar } from '../components/ui'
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
      <TopBar title="Recipes" large>
        <IconButton label="Settings and backup" onClick={() => navigate('/settings')}><Settings size={23} /></IconButton>
        <IconButton label="Add dish" onClick={() => navigate('/new')}><Plus size={27} /></IconButton>
      </TopBar>
      <main className="space-y-5 px-4 pb-8">
        <button type="button" onClick={() => navigate('/search')} className="search text-muted"><Search size={18} />Search {dishes.length} dishes</button>
        <BackupReminder />
        {cooking.length > 0 && (
          <Group title="Cooking now">
            {cooking.map((s) => {
              const dish = dishMap.get(s.dishId)!
              return (
                <div key={s.dishId} className="flex items-center">
                  <button type="button" className="row min-w-0 flex-1 pr-0!" onClick={() => navigate(`/cook/${s.dishId}`)}>
                    <span className="min-w-0"><span className="block truncate"><Bdi>{dish.name}</Bdi></span><span className="block text-sub text-accent">Continue at step {currentStep(s, dish) + 1} of {dish.steps.length}</span></span>
                  </button>
                  <IconButton label="Stop cooking this" className="text-muted!" onClick={() => db.cookSessions.delete(s.dishId)}><X size={20} /></IconButton>
                </div>
              )
            })}
          </Group>
        )}
        <div className="grid grid-cols-2 gap-3">
          {groups.map((g) => {
            const own = new Set(titles.filter((t) => t.groupId === g.id).map((t) => t.id))
            return (
              <button key={g.id} type="button" onClick={() => navigate(`/group/${g.id}`)} className="row h-31 flex-col items-start! justify-between rounded-xl bg-surface p-4!">
                <span className="text-title font-semibold">{g.name}</span>
                <span className="text-sub text-muted">{plural(dishes.filter((d) => own.has(d.titleId)).length, 'dish', 'dishes')}</span>
              </button>
            )
          })}
        </div>
        <Surprise dishes={dishes}>{(roll) => <Group><ActionRow onClick={roll}>Surprise me</ActionRow></Group>}</Surprise>
      </main>
    </>
  )
}
