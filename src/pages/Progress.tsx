import { BackupReminder } from '../components/BackupReminder'
import { Group, LinkRow, TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { navigate } from '../lib/router'
import type { Dish } from '../lib/types'

/** Mastered dishes count as cooked too. */
export function progress(dishes: Dish[]) {
  const mastered = dishes.filter((d) => d.status === 'mastered').length
  return { total: dishes.length, mastered, cooked: mastered + dishes.filter((d) => d.status === 'cooked').length }
}

export function ProgressPage() {
  const { groups, titles, dishes } = useData()
  const all = progress(dishes)
  return (
    <>
      <TopBar title="Progress" large />
      <main className="space-y-7 px-4 pt-1 pb-8">
        <BackupReminder />
        <section aria-label="Overall" className="rounded-xl bg-surface p-4">
          <p className="text-title font-semibold tabular-nums">{all.cooked} of {all.total} dishes cooked</p>
          <div className="my-3 h-1.5 overflow-hidden rounded-full bg-fill">
            <div className="h-full rounded-full bg-accent-fill" style={{ width: all.total ? `max(${(all.cooked / all.total) * 100}%, ${all.cooked ? 6 : 0}px)` : 0 }} />
          </div>
          <p className="text-sub text-muted tabular-nums">{all.mastered} mastered</p>
        </section>
        {groups.map((g) => (
          <Group key={g.id} title={g.name}>
            {titles.filter((t) => t.groupId === g.id).map((t) => {
              const p = progress(dishes.filter((d) => d.titleId === t.id))
              return (
                <LinkRow key={t.id} value={`${p.cooked} of ${p.total}`} onClick={() => navigate(`/title/${t.id}`)}>
                  {t.name}{p.mastered > 0 && <span className="block text-sub text-gold">{p.mastered} mastered</span>}
                </LinkRow>
              )
            })}
          </Group>
        ))}
      </main>
    </>
  )
}
