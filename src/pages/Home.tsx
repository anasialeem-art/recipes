import { ChartNoAxesColumn, Dices, Plus, Search, Settings, X } from 'lucide-react'
import { BackupReminder } from '../components/BackupReminder'
import { Count, DishesBlock, GroupIcon, Head, Meter, progress } from '../components/Blocks'
import { Stars } from '../components/Stars'
import { Surprise } from '../components/Surprise'
import { Bdi, Button, Group, IconButton, TopBar } from '../components/ui'
import { currentStep, useSessions } from '../lib/cooking'
import { useData } from '../lib/data'
import { db } from '../lib/db'
import { navigate } from '../lib/router'
import { formatDate } from '../lib/util'

export function Home() {
  const { groups, titles, titleMap, dishes, dishMap } = useData()
  const groupOf = (titleId: string) => titleMap.get(titleId)?.groupId
  const cooking = (useSessions() ?? []).filter((s) => dishMap.get(s.dishId)?.steps.length).sort((a, b) => b.updatedAt - a.updatedAt)
  const byGroup = groups.map((g) => {
    const own = new Set(titles.filter((t) => t.groupId === g.id).map((t) => t.id))
    return { ...g, dishes: dishes.filter((d) => own.has(d.titleId)) }
  })
  const recent = dishes.flatMap((dish) => dish.cookLog.map((entry) => ({ dish, entry }))).sort((a, b) => b.entry.date.localeCompare(a.entry.date)).slice(0, 3)
  const all = progress(dishes)
  return (
    <>
      <TopBar title="Recipes" large>
        <IconButton label="Settings and backup" onClick={() => navigate('/settings')}><Settings size={23} /></IconButton>
        <IconButton label="Add dish" onClick={() => navigate('/new')}><Plus size={27} /></IconButton>
      </TopBar>
      <main className="space-y-3 px-4 pb-8">
        <button type="button" onClick={() => navigate('/search')} className="search mb-4 text-muted"><Search size={18} />Search {dishes.length} dishes</button>
        <BackupReminder />

        {cooking.map((s) => {
          const dish = dishMap.get(s.dishId)!
          const step = currentStep(s, dish) + 1
          return (
            <div key={s.dishId} data-group={groupOf(dish.titleId)} className="relative">
              <button type="button" className="card w-full p-4 pt-3.5 pr-14" onClick={() => navigate(`/cook/${s.dishId}`)}>
                <Head icon={<GroupIcon id={groupOf(dish.titleId)} />}>Cooking now</Head>
                <span className="block pt-2 text-title font-bold break-words"><Bdi>{dish.name}</Bdi></span>
                <span className="block text-sub text-muted">Continue at step {step} of {dish.steps.length}</span>
                <Meter value={step} total={dish.steps.length} className="mt-3 -mr-10" />
              </button>
              <IconButton label="Stop cooking this" className="absolute! top-0 right-0 text-muted!" onClick={() => db.cookSessions.delete(s.dishId)}><X size={20} /></IconButton>
            </div>
          )
        })}

        <div className="grid grid-cols-2 gap-3">
          {byGroup.map((g) => <DishesBlock key={g.id} name={g.name} group={g.id} icon={<GroupIcon id={g.id} />} dishes={g.dishes} onClick={() => navigate(`/group/${g.id}`)} />)}
        </div>

        <button type="button" className="card w-full p-4 pt-3.5" onClick={() => navigate('/progress')}>
          <Head icon={<ChartNoAxesColumn size={18} strokeWidth={2.6} />} opens>Progress</Head>
          <span className="block pt-2"><Count n={all.cooked} unit={`of ${all.total} dishes cooked`} /></span>
          {/* One bar in four parts, as long as each group is big. */}
          <span className="flex gap-1 pt-3">{byGroup.map((g) => <span key={g.id} data-group={g.id} style={{ flexGrow: g.dishes.length }}><Meter value={progress(g.dishes).cooked} total={g.dishes.length} /></span>)}</span>
        </button>

        <Surprise dishes={dishes}>
          {(roll) => (
            <div className="card p-4 pt-3.5">
              <Head icon={<Dices size={18} strokeWidth={2.3} />}>Not sure what to cook?</Head>
              <p className="pt-1.5 pb-3.5 text-sub text-muted">Get one of your dishes, most likely one you have not cooked yet.</p>
              <Button kind="soft" className="w-full" onClick={roll}>Surprise me</Button>
            </div>
          )}
        </Surprise>

        {recent.length > 0 && (
          <div className="pt-4">
            <Group title="Recently cooked">
              {recent.map(({ dish, entry }) => (
                <button key={entry.id + dish.id} type="button" data-group={groupOf(dish.titleId)} className="row" onClick={() => navigate(`/dish/${dish.id}`)}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-tint"><GroupIcon id={groupOf(dish.titleId)} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold"><Bdi>{dish.name}</Bdi></span><span className="block pt-0.5 text-sub text-muted">{formatDate(entry.date)}</span></span>
                  {entry.rating && <Stars value={entry.rating} />}
                </button>
              ))}
            </Group>
          </div>
        )}
      </main>
    </>
  )
}
