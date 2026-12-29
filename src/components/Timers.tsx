import { AlarmClock, Check, Plus, Timer as TimerIcon, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '../lib/router'
import { addMinute, clock, formatAgo, formatLeft, formatMinutes, LONG_MINUTES, removeTimer, startTimer, timerId, useNow, useTimers } from '../lib/timers'
import type { Dish, Step } from '../lib/types'
import { plural } from '../lib/util'
import { Sheet } from './Sheet'
import { Bdi, Button, IconButton } from './ui'

/** All running timers. Sits above the bottom bar, or at the top in cook mode. */
export function TimerStrip({ safe }: { safe?: boolean }) {
  const timers = useTimers()
  const now = useNow(timers.length > 0)
  const [open, setOpen] = useState(false)
  if (!timers.length) return null
  return (
    <>
      <div role="region" aria-label="Timers" className={`no-scrollbar flex gap-2 overflow-x-auto border-t border-line bg-surface px-3 py-2 ${safe ? 'pb-[calc(8px+env(safe-area-inset-bottom))]' : ''}`}>
        {timers.map((t) => {
          const left = t.endAt - now
          const done = left <= 0
          return (
            <div key={t.id} data-timer={t.id} className={`flex shrink-0 items-center rounded-full ${done ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent'}`}>
              <button type="button" onClick={() => setOpen(true)} className="press flex min-h-12 items-center gap-2 pr-3 pl-4">
                {done ? <AlarmClock size={20} /> : <TimerIcon size={20} />}
                <span className="text-lg font-bold tabular-nums">{done ? formatAgo(-left) : formatLeft(left)}</span>
                <span className="max-w-32 truncate text-sm">{t.label}, <Bdi>{t.dishName}</Bdi></span>
              </button>
              {done && <IconButton label="Dismiss timer" className="bg-danger text-surface" onClick={() => removeTimer(t.id)}><Check size={22} strokeWidth={3} /></IconButton>}
            </div>
          )
        })}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={plural(timers.length, 'timer')}>
        <ul className="space-y-3">
          {timers.map((t) => {
            const left = t.endAt - now
            return (
              <li key={t.id} className="rounded-2xl bg-surface-2 p-4">
                <button type="button" className="press block w-full text-left" onClick={() => navigate(`/dish/${t.dishId}`)}>
                  <span className="font-semibold">{t.label}, <Bdi>{t.dishName}</Bdi></span>
                  <span className={`block text-3xl font-bold tabular-nums ${left <= 0 ? 'text-danger' : ''}`}>{left <= 0 ? formatAgo(-left) : formatLeft(left)}</span>
                  <span className="text-muted">{left <= 0 ? 'Ended' : 'Ends'} at {clock(t.endAt)}</span>
                </button>
                <div className="flex gap-3 pt-3">
                  <Button kind="soft" className="flex-1" onClick={() => addMinute(t)}><Plus size={19} />1 min</Button>
                  <Button kind={left <= 0 ? 'primary' : 'danger'} className="flex-1" onClick={() => removeTimer(t.id)}>{left <= 0 ? <><Check size={19} />OK</> : <><Trash2 size={19} />Stop</>}</Button>
                </div>
              </li>
            )
          })}
        </ul>
      </Sheet>
    </>
  )
}

/** Start button of a step, or its countdown while it runs. */
export function StepTimer({ dish, step, index }: { dish: Dish; step: Step; index: number }) {
  const timer = useTimers().find((t) => t.id === timerId(dish.id, step.id))
  const now = useNow(!!timer)
  if (!step.timerMinutes) return null
  if (!timer) {
    return <Button kind="soft" onClick={() => startTimer(dish, step, index)}><TimerIcon size={21} />Start {formatMinutes(step.timerMinutes)} timer</Button>
  }
  const left = timer.endAt - now
  return (
    <div className="space-y-2">
      <div className={`flex items-center gap-2 rounded-2xl py-1 pr-1 pl-4 ${left <= 0 ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent'}`}>
        <TimerIcon size={21} />
        <span className="flex-1 text-2xl font-bold tabular-nums">{left <= 0 ? formatAgo(-left) : formatLeft(left)}</span>
        <button type="button" className="press min-h-12 px-3 text-base font-semibold" onClick={() => addMinute(timer)}>+1 min</button>
        <button type="button" className="press min-h-12 px-3 text-base font-semibold" onClick={() => removeTimer(timer.id)}>{left <= 0 ? 'OK' : 'Stop'}</button>
      </div>
      {left > 0 && step.timerMinutes >= LONG_MINUTES && (
        <p className="text-base text-muted">Ends at {clock(timer.endAt)}. This app cannot ring while the screen is off, so set an alarm on your phone too.</p>
      )}
    </div>
  )
}
