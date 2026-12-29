import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './db'
import type { Dish, Step, Timer } from './types'
import { isolate } from './util'

// A timer is only a stored end time. The countdown is always "end minus now",
// so it is right after the phone slept, the app was closed or the page reloaded.
// Timers never scale with the servings.

export const LONG_MINUTES = 30
export const timerId = (dishId: string, stepId: string) => `${dishId}/${stepId}`

export async function startTimer(dish: Dish, step: Step, index: number): Promise<void> {
  const durationMs = step.timerMinutes! * 60_000
  await db.timers.put({ id: timerId(dish.id, step.id), dishId: dish.id, dishName: dish.name, label: `Step ${index + 1}`, stepId: step.id, durationMs, endAt: Date.now() + durationMs })
  // Lets a finished timer show up while another app is open. The timer works without it too.
  if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
}

/** Adds a minute. A timer that already ended runs one more minute from now. */
export const addMinute = (t: Timer) => db.timers.update(t.id, { endAt: Math.max(t.endAt, Date.now()) + 60_000 })
export const removeTimer = (id: string) => db.timers.delete(id)

export function useTimers(): Timer[] {
  return useLiveQuery(() => db.timers.orderBy('endAt').toArray()) ?? []
}

/** The current time, refreshed about twice a second while `active`, and at once when the app returns. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    const tick = () => setNow(Date.now())
    tick()
    const t = setInterval(tick, 500)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [active])
  return now
}

export function formatLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
  const two = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`
}

export function formatAgo(ms: number): string {
  const min = Math.floor(ms / 60_000)
  if (min < 1) return 'Done now'
  if (min < 60) return `Done ${min} min ago`
  const h = Math.floor(min / 60)
  return h < 24 ? `Done ${h} h ago` : `Done ${Math.floor(h / 24)} d ago`
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`
  const rest = Math.round((min % 60) * 10) / 10
  return `${Math.floor(min / 60)} h${rest ? ` ${rest} min` : ''}`
}

export const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

// ---- Alarm ----

const RING_MS = 60_000
let audio: AudioContext | null = null

// Browsers only allow sound after a touch, also after a reload with timers running.
window.addEventListener('pointerdown', () => {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}, { capture: true })

function beep() {
  navigator.vibrate?.([400, 150, 400])
  if (audio?.state !== 'running') return
  for (const [at, hz] of [[0, 880], [0.25, 1175], [0.5, 880]]) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    const t = audio.currentTime + at
    osc.frequency.value = hz
    osc.type = 'triangle'
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.24)
  }
}

async function notify(t: Timer) {
  if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker?.getRegistration()
  await reg?.showNotification('Timer finished', { body: `${t.label}, ${isolate(t.dishName)}`, tag: t.id, icon: 'pwa-192x192.png', requireInteraction: true })
}

/** Rings for up to a minute after a timer ends, until it is dismissed. Mounted once. */
export function useAlarm(timers: Timer[]) {
  useEffect(() => {
    if (!timers.length) return
    const check = () => {
      const now = Date.now()
      let ring = false
      for (const t of timers) {
        const over = now - t.endAt
        if (over < 0) continue
        const key = `${t.id}@${t.endAt}`
        if (!alarmed.has(key)) {
          alarmed.add(key)
          ring = true // also once for a timer that ended while the app could not run
          void notify(t).catch(() => {})
        }
        if (over < RING_MS) ring = true
      }
      if (ring) beep()
    }
    check()
    const i = setInterval(check, 2000)
    document.addEventListener('visibilitychange', check)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', check) }
  }, [timers])
}
const alarmed = new Set<string>()
