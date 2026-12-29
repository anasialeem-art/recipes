import { Award, Check } from 'lucide-react'
import { BackupReminder } from '../components/BackupReminder'
import { TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { navigate } from '../lib/router'
import type { Dish } from '../lib/types'

/** Mastered dishes count as cooked too. */
export function progress(dishes: Dish[]) {
  const mastered = dishes.filter((d) => d.status === 'mastered').length
  return { total: dishes.length, mastered, cooked: mastered + dishes.filter((d) => d.status === 'cooked').length }
}

function Bar({ p, tall }: { p: ReturnType<typeof progress>; tall?: boolean }) {
  const pct = (n: number) => (p.total ? (n / p.total) * 100 : 0)
  return (
    <div className={`flex overflow-hidden rounded-full bg-surface-2 ${tall ? 'h-4' : 'h-2.5'}`}>
      <div className="bg-gold" style={{ width: `${pct(p.mastered)}%` }} />
      <div className="bg-accent" style={{ width: `${pct(p.cooked - p.mastered)}%` }} />
    </div>
  )
}

export function ProgressPage() {
  const { groups, titles, dishes } = useData()
  const all = progress(dishes)
  return (
    <>
      <TopBar title="Progress" />
      <main className="space-y-6 px-4 pt-1 pb-6">
        <BackupReminder />
        <section className="space-y-4 rounded-3xl bg-surface p-5 shadow-card" aria-label="Overall">
          <p><span className="text-5xl font-bold tabular-nums">{all.cooked}</span><span className="text-xl text-muted"> of {all.total} dishes cooked</span></p>
          <Bar p={all} tall />
          <div className="flex gap-6 font-semibold">
            <span className="flex items-center gap-1.5 text-accent"><Check size={19} strokeWidth={3} />{all.cooked} cooked</span>
            <span className="flex items-center gap-1.5 text-gold"><Award size={19} />{all.mastered} mastered</span>
          </div>
        </section>
        {groups.map((g) => (
          <section key={g.id}>
            <h2 className="pb-2 text-lg font-bold">{g.name}</h2>
            <div className="divide-y divide-line rounded-2xl bg-surface shadow-card">
              {titles.filter((t) => t.groupId === g.id).map((t) => {
                const p = progress(dishes.filter((d) => d.titleId === t.id))
                return (
                  <button key={t.id} type="button" onClick={() => navigate(`/title/${t.id}`)} className="press block w-full px-4 py-3 text-left">
                    <span className="flex items-baseline justify-between gap-3 pb-2"><span className="font-semibold">{t.name}</span>
                      <span className="text-sm text-muted tabular-nums">{p.cooked} of {p.total}{p.mastered > 0 && <span className="font-semibold text-gold">, {p.mastered} mastered</span>}</span></span>
                    <Bar p={p} />
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </main>
    </>
  )
}
