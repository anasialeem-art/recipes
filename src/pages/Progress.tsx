import { Award, CircleCheck } from 'lucide-react'
import { BackupReminder } from '../components/BackupReminder'
import { Count, GroupIcon, Head, Meter, progress } from '../components/Blocks'
import { TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { navigate } from '../lib/router'

export function ProgressPage() {
  const { groups, titles, dishes } = useData()
  const all = progress(dishes)
  const inGroup = (id: string) => titles.filter((t) => t.groupId === id).map((t) => ({ ...t, ...progress(dishes.filter((d) => d.titleId === t.id)) }))
  return (
    <>
      <TopBar title="Progress" large />
      <main className="space-y-3 px-4 pt-1 pb-8">
        <BackupReminder />
        <section aria-label="Overall" className="grid grid-cols-2 gap-3">
          <div className="card p-4 pt-3.5"><p className="head text-done!"><CircleCheck size={18} strokeWidth={2.4} className="text-done!" />Cooked</p><div className="pt-3"><Count n={all.cooked} unit={`of ${all.total}`} /></div></div>
          <div className="card p-4 pt-3.5"><p className="head text-gold!"><Award size={18} strokeWidth={2.4} className="text-gold!" />Mastered</p><div className="pt-3"><Count n={all.mastered} unit={`of ${all.total}`} /></div></div>
        </section>
        {groups.map((g) => {
          const rows = inGroup(g.id)
          const sum = (k: 'cooked' | 'total') => rows.reduce((n, r) => n + r[k], 0)
          return (
            <section key={g.id} data-group={g.id} className="card pt-3.5 pb-1.5">
              <h2 className="px-4"><Head icon={<GroupIcon id={g.id} />}>{g.name}</Head></h2>
              <p className="px-4 pt-2 pb-1.5"><Count n={sum('cooked')} unit={`of ${sum('total')} cooked`} /></p>
              {rows.map((t) => (
                <button key={t.id} type="button" className="row block! py-2!" onClick={() => navigate(`/title/${t.id}`)}>
                  <span className="flex justify-between gap-3 pb-1.5 text-sub"><span>{t.name}</span>
                    <span className="text-muted tabular-nums">{t.cooked} of {t.total}{t.mastered > 0 && <>, <span className="font-medium text-gold">{t.mastered} mastered</span></>}</span></span>
                  <Meter value={t.cooked} total={t.total} />
                </button>
              ))}
            </section>
          )
        })}
      </main>
    </>
  )
}
