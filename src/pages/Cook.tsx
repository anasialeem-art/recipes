import { Check, ChevronLeft, ChevronRight, ListChecks, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IngredientList, LinkedRecipe, StepText } from '../components/Recipe'
import { Sheet } from '../components/Sheet'
import { StepTimer, TimerStrip } from '../components/Timers'
import { Bdi, IconButton, NotFound } from '../components/ui'
import { currentStep, moveStep, openSession, toggleChecked, useSessions } from '../lib/cooking'
import { useData } from '../lib/data'
import { back, navigate } from '../lib/router'
import { factorFor, formatServings } from '../lib/scaling'
import { useWakeLock } from '../lib/wakeLock'

export function CookPage({ id, servings }: { id: string; servings?: number }) {
  const { dishMap } = useData()
  const dish = dishMap.get(id)
  const session = useSessions()?.find((s) => s.dishId === id)
  const [list, setList] = useState(false)
  const awake = useWakeLock()
  const text = useRef<HTMLDivElement>(null)
  const canCook = !!dish?.steps.length
  useEffect(() => {
    if (canCook) void openSession(dish!, servings ?? session?.servings ?? dish!.baseServings)
  }, [id, canCook]) // eslint-disable-line react-hooks/exhaustive-deps
  const index = dish && session ? currentStep(session, dish) : 0
  useEffect(() => { text.current?.scrollTo(0, 0) }, [index])

  if (!canCook) return <NotFound />
  if (!session) return null
  const step = dish!.steps[index]
  const total = dish!.steps.length
  const last = index === total - 1
  const factor = factorFor(dish!, session.servings)
  const toggle = (key: string) => toggleChecked(id, key)

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="pt-safe">
        <div className="flex min-h-14 items-center gap-1 px-2">
          <IconButton label="Leave cook mode" onClick={() => back(`/dish/${id}`)}><X /></IconButton>
          <p className="min-w-0 flex-1 truncate font-semibold"><Bdi>{dish!.name}</Bdi></p>
          <p className="pr-3 text-muted tabular-nums">{index + 1} of {total}</p>
        </div>
        <div className="h-1.5 bg-surface-2"><div className="h-full bg-accent transition-[width]" style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
        <TimerStrip />
        {!awake && <p className="bg-gold-soft px-4 py-2 text-sm">The screen may turn off. Battery saver can prevent this app from keeping it on.</p>}
      </header>

      <main ref={text} className="flex-1 overflow-y-auto px-5 py-6" aria-live="polite">
        <h1 className="pb-3 text-lg font-bold text-muted">Step {index + 1}</h1>
        <p className="text-[27px] leading-[1.45]"><StepText text={step.text} ingredients={dish!.ingredients} factor={factor} /></p>
        <div className="pt-6"><StepTimer key={step.id} dish={dish!} step={step} index={index} /></div>
      </main>

      <div className="space-y-3 px-3 pt-2 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => setList(true)} className="btn press min-h-14 w-full bg-surface-2"><ListChecks size={22} />Ingredients for {formatServings(session.servings)}</button>
        <div className="flex gap-3">
          <button type="button" disabled={index === 0} onClick={() => moveStep(dish!, -1)} className="btn press min-h-28 flex-1 rounded-3xl bg-surface-2 text-xl disabled:opacity-35"><ChevronLeft size={30} />Back</button>
          {last
            ? <button type="button" onClick={() => navigate(`/finish/${id}`, { replace: true })} className="btn press min-h-28 flex-2 rounded-3xl bg-accent text-xl text-on-accent"><Check size={30} />Finish</button>
            : <button type="button" onClick={() => moveStep(dish!, 1)} className="btn press min-h-28 flex-2 rounded-3xl bg-accent text-xl text-on-accent">Next<ChevronRight size={30} /></button>}
        </div>
      </div>

      <Sheet open={list} onClose={() => setList(false)} title="Ingredients">
        <div className="space-y-4 text-lg">
          {dish!.ingredients.length ? <IngredientList dishId={id} ingredients={dish!.ingredients} factor={factor} checked={session.checked} onToggle={toggle} /> : <p className="text-muted">No ingredients listed.</p>}
          {dish!.components.map((c) => <LinkedRecipe key={c.dishId} link={c} parent={dish!} parentServings={session.servings} checked={session.checked} onToggle={toggle} />)}
        </div>
      </Sheet>
    </div>
  )
}
