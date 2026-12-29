import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { IngredientList, LinkedRecipe, StepText } from '../components/Recipe'
import { Sheet } from '../components/Sheet'
import { StepTimer, TimerStrip } from '../components/Timers'
import { Bdi, NotFound } from '../components/ui'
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
    <div className="flex h-dvh flex-col overflow-hidden bg-[linear-gradient(var(--wash),var(--surface)_300px)] dark:bg-[linear-gradient(var(--wash),var(--bg)_300px)]">
      <header className="pt-safe">
        <div className="relative flex min-h-13 items-center px-1">
          <button type="button" aria-label="Leave cook mode" onClick={() => back(`/dish/${id}`)} className="tap-text grid size-13 place-items-center">
            <span className="grid size-8 place-items-center rounded-full bg-fill text-muted"><X size={18} strokeWidth={2.6} /></span>
          </button>
          <p className="min-w-0 flex-1 truncate text-center font-semibold"><Bdi>{dish!.name}</Bdi></p>
          <p className="min-w-13 pr-3 text-right text-sub text-muted tabular-nums">{index + 1} of {total}</p>
        </div>
        <div className="mx-4 h-2 overflow-hidden rounded-full bg-soft"><div className="bar-fill h-full rounded-full bg-tint" style={{ transform: `translateX(${((index + 1) / total - 1) * 100}%)` }} /></div>
        <TimerStrip />
        {!awake && <p className="px-4 pt-2 text-note text-muted">The screen may turn off. Battery saver can prevent this app from keeping it on.</p>}
      </header>

      <main ref={text} className="flex-1 overflow-y-auto px-4 pt-6 pb-4" aria-live="polite">
        <h1 className="pb-2 font-semibold text-accent">Step {index + 1}</h1>
        <p className="text-cook"><StepText text={step.text} ingredients={dish!.ingredients} factor={factor} /></p>
        <div className="pt-6"><StepTimer key={step.id} dish={dish!} step={step} index={index} /></div>
      </main>

      <div className="space-y-2.5 px-4 pt-2 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => setList(true)} className="btn min-h-13 w-full bg-fill font-medium">Ingredients for {formatServings(session.servings)}</button>
        <div className="flex gap-2.5">
          <button type="button" disabled={index === 0} onClick={() => moveStep(dish!, -1)} className="btn min-h-26 flex-1 rounded-[20px] bg-fill text-title disabled:opacity-35">Back</button>
          {last
            ? <button type="button" onClick={() => navigate(`/finish/${id}`, { replace: true })} className="btn min-h-26 flex-2 rounded-[20px] bg-accent-fill text-title text-on-accent">Finish</button>
            : <button type="button" onClick={() => moveStep(dish!, 1)} className="btn min-h-26 flex-2 rounded-[20px] bg-accent-fill text-title text-on-accent">Next</button>}
        </div>
      </div>

      <Sheet open={list} onClose={() => setList(false)} title="Ingredients">
        <div className="space-y-5">
          {dish!.ingredients.length ? <IngredientList dishId={id} ingredients={dish!.ingredients} factor={factor} checked={session.checked} onToggle={toggle} /> : <p className="px-4 text-muted">No ingredients listed.</p>}
          {dish!.components.map((c) => <LinkedRecipe key={c.dishId} link={c} parent={dish!} parentServings={session.servings} checked={session.checked} onToggle={toggle} />)}
        </div>
      </Sheet>
    </div>
  )
}
