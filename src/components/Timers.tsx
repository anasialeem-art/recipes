import { X } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '../lib/router'
import { addMinute, clock, formatAgo, formatLeft, formatMinutes, LONG_MINUTES, removeTimer, startTimer, timerId, useNow, useTimers } from '../lib/timers'
import type { Dish, Step } from '../lib/types'
import { plural } from '../lib/util'
import { Sheet } from './Sheet'
import { Bdi, Button, TextButton } from './ui'

/** All running timers. Sits above the bottom bar, or at the top in cook mode. */
export function TimerStrip({ safe }: { safe?: boolean }) {
  const timers = useTimers()
  const now = useNow(timers.length > 0)
  const [open, setOpen] = useState(false)
  if (!timers.length) return null
  return (
    <>
      <div role="region" aria-label="Timers" className={`no-scrollbar flex gap-2 overflow-x-auto px-4 py-2 ${safe ? 'pb-[calc(8px+env(safe-area-inset-bottom))]' : ''}`}>
        {timers.map((t) => {
          const left = t.endAt - now
          const done = left <= 0
          return (
            <div key={t.id} data-timer={t.id} className={`flex min-w-38 flex-1 items-center rounded-xl ${done ? 'bg-danger-fill text-white' : 'bg-fill'}`}>
              <button type="button" onClick={() => setOpen(true)} className="tap-text min-h-12 min-w-0 flex-1 px-3 py-1 text-left">
                <span className="block font-semibold whitespace-nowrap tabular-nums">{done ? formatAgo(-left) : formatLeft(left)}</span>
                <span className={`block truncate text-caption ${done ? '' : 'text-muted'}`}>{t.label}, <Bdi>{t.dishName}</Bdi></span>
              </button>
              {done && <button type="button" aria-label="Dismiss timer" className="tap-text grid size-12 shrink-0 place-items-center" onClick={() => removeTimer(t.id)}><X size={20} strokeWidth={2.6} /></button>}
            </div>
          )
        })}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={plural(timers.length, 'timer')}>
        <div className="space-y-3">
          {timers.map((t) => {
            const left = t.endAt - now
            return (
              <div key={t.id} className="rounded-xl bg-surface pb-1">
                <button type="button" className="tap-text block w-full px-4 pt-3 text-left" onClick={() => navigate(`/dish/${t.dishId}`)}>
                  <span className={`block text-large font-semibold tabular-nums ${left <= 0 ? 'text-danger' : ''}`}>{left <= 0 ? formatAgo(-left) : formatLeft(left)}</span>
                  <span className="block">{t.label}, <Bdi>{t.dishName}</Bdi></span>
                  <span className="block text-sub text-muted">{left <= 0 ? 'Ended' : 'Ends'} at {clock(t.endAt)}</span>
                </button>
                <div className="flex px-1">
                  <TextButton onClick={() => addMinute(t)}>Add 1 min</TextButton>
                  <TextButton className={left <= 0 ? 'font-semibold' : 'text-danger!'} onClick={() => removeTimer(t.id)}>{left <= 0 ? 'OK' : 'Stop'}</TextButton>
                </div>
              </div>
            )
          })}
        </div>
      </Sheet>
    </>
  )
}

/** Start button of a step, or its countdown while it runs. */
export function StepTimer({ dish, step, index }: { dish: Dish; step: Step; index: number }) {
  const timer = useTimers().find((t) => t.id === timerId(dish.id, step.id))
  const now = useNow(!!timer)
  if (!step.timerMinutes) return null
  if (!timer) return <Button kind="gray" className="min-h-11! rounded-full! px-4! text-sub" onClick={() => startTimer(dish, step, index)}>Start {formatMinutes(step.timerMinutes)} timer</Button>
  const left = timer.endAt - now
  return (
    <div className="space-y-2">
      <div className="flex items-center rounded-xl bg-fill pl-4">
        <span className={`flex-1 text-title font-semibold tabular-nums ${left <= 0 ? 'text-danger' : ''}`}>{left <= 0 ? formatAgo(-left) : formatLeft(left)}</span>
        <TextButton onClick={() => addMinute(timer)}>+1 min</TextButton>
        <TextButton onClick={() => removeTimer(timer.id)}>{left <= 0 ? 'OK' : 'Stop'}</TextButton>
      </div>
      {left > 0 && step.timerMinutes >= LONG_MINUTES && (
        <p className="text-sub text-muted">Ends at {clock(timer.endAt)}. This app cannot ring while the screen is off, so set an alarm on your phone too.</p>
      )}
    </div>
  )
}
