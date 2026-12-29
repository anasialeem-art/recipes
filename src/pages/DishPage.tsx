import { ArrowLeft, ChefHat, Clock, ExternalLink, Heart, NotebookPen, Pencil, Play, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Picture } from '../components/Picture'
import { IngredientList, LinkedRecipe, ServingsControl, StepText } from '../components/Recipe'
import { Confirm } from '../components/Sheet'
import { Stars } from '../components/Stars'
import { StepTimer } from '../components/Timers'
import { Bdi, Button, Chip, IconButton, NotFound } from '../components/ui'
import { currentStep, useSessions } from '../lib/cooking'
import { useData } from '../lib/data'
import { db } from '../lib/db'
import { updateDish } from '../lib/dishes'
import { label } from '../lib/filters'
import { hasRecipe, usedIn } from '../lib/links'
import { back, navigate } from '../lib/router'
import { factorFor } from '../lib/scaling'
import { STATUSES, type CookLogEntry, type Dish } from '../lib/types'
import { formatDate, plural } from '../lib/util'

// Chosen servings stay while the app is open.
const chosen = new Map<string, number>()

export function DishPage({ id, servings }: { id: string; servings?: number }) {
  const { dishMap, dishes } = useData()
  const dish = dishMap.get(id)
  const [chosenServings, setServings] = useState<number | null>(servings ?? chosen.get(id) ?? null)
  const session = useSessions()?.find((s) => s.dishId === id)
  if (!dish) return <NotFound />
  const now = chosenServings ?? session?.servings ?? dish.baseServings
  const setNow = (n: number) => { chosen.set(id, n); setServings(n) }
  const factor = factorFor(dish, now)
  const recipe = hasRecipe(dish)
  const log = [...dish.cookLog].sort((a, b) => b.date.localeCompare(a.date))
  const nextTime = log.find((e) => e.note.trim())
  const parents = usedIn(dishes, id)

  return (
    <>
      <div className="relative h-72 bg-surface-2">
        <Picture photo={dish.photo} look={dish.titleId} size="full" plate="52%" />
        <div className="pt-safe absolute inset-x-0 top-0">
          <div className="flex gap-2 p-2">
            <IconButton label="Back" className="bg-surface shadow-card" onClick={() => back(`/title/${dish.titleId}`)}><ArrowLeft /></IconButton>
            <span className="flex-1" />
            <IconButton label={dish.favorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={dish.favorite}
              className={`bg-surface shadow-card ${dish.favorite ? 'text-danger' : ''}`} onClick={() => updateDish(id, { favorite: !dish.favorite })}>
              <Heart fill={dish.favorite ? 'currentColor' : 'none'} />
            </IconButton>
            <IconButton label="Edit dish" className="bg-surface shadow-card" onClick={() => navigate(`/edit/${id}`)}><Pencil size={21} /></IconButton>
          </div>
        </div>
      </div>

      <main className="relative -mt-6 space-y-6 rounded-t-3xl bg-bg px-4 pt-6 pb-6">
        <div>
          <h1 className="text-left text-[27px] leading-tight font-bold"><Bdi>{dish.name}</Bdi></h1>
          <p className="flex items-start gap-1.5 pt-2 text-muted">
            <Clock size={17} className="mt-1 shrink-0" />{[label(dish.time), label(dish.cuisine), ...dish.proteins.map(label), ...dish.carbs.map(label)].join(' · ')}
          </p>
        </div>

        <div className="flex gap-2" role="group" aria-label="Status">
          {STATUSES.map((s) => <Chip key={s} on={dish.status === s} className="flex-1 justify-center px-2!" onClick={() => updateDish(id, { status: s })}>{label(s)}</Chip>)}
        </div>

        {nextTime && (
          <div className="flex gap-3 rounded-2xl bg-gold-soft p-4">
            <NotebookPen className="shrink-0 text-gold" size={21} />
            <div><p className="font-semibold">For next time</p><p className="whitespace-pre-line"><Bdi>{nextTime.note}</Bdi></p></div>
          </div>
        )}

        {recipe ? (
          <>
            <ServingsControl base={dish.baseServings} value={now} onChange={setNow} />
            {dish.ingredients.length > 0 && (
              <Section title="Ingredients"><div className="rounded-2xl bg-surface px-4 py-2 shadow-card"><IngredientList dishId={id} ingredients={dish.ingredients} factor={factor} /></div></Section>
            )}
          </>
        ) : (
          <div className="rounded-3xl bg-surface p-6 text-center shadow-card">
            <p className="text-lg font-bold">No recipe yet</p>
            <p className="pt-1 pb-5 text-muted">Add the ingredients and steps when you cook it.</p>
            <Button className="w-full" onClick={() => navigate(`/edit/${id}?recipe`)}><Pencil size={20} />Add recipe</Button>
            <Button kind="plain" className="mt-3 w-full" onClick={() => navigate(`/finish/${id}`)}>I cooked this</Button>
          </div>
        )}

        {dish.components.length > 0 && (
          <Section title="Linked recipes">
            <div className="space-y-3">{dish.components.map((c) => <LinkedRecipe key={c.dishId} link={c} parent={dish} parentServings={now} />)}</div>
          </Section>
        )}

        {dish.steps.length > 0 && (
          <Section title="Steps">
            <ol className="space-y-3">
              {dish.steps.map((s, i) => (
                <li key={s.id} className="flex gap-3 rounded-2xl bg-surface p-4 shadow-card" data-step={i + 1}>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft font-bold text-accent">{i + 1}</span>
                  <div className="min-w-0 flex-1 space-y-3 text-[17px] leading-relaxed">
                    <p><StepText text={s.text} ingredients={dish.ingredients} factor={factor} /></p>
                    <StepTimer dish={dish} step={s} index={i} />
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {dish.notes.trim() && <Section title="Notes"><p className="rounded-2xl bg-surface p-4 whitespace-pre-line shadow-card"><Bdi>{dish.notes}</Bdi></p></Section>}

        {dish.source && (
          <p className="text-muted">Source: {dish.source.url
            ? <a className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent underline" href={dish.source.url} target="_blank" rel="noreferrer"><Bdi>{dish.source.name || dish.source.url}</Bdi><ExternalLink size={16} /></a>
            : <Bdi>{dish.source.name}</Bdi>}</p>
        )}

        {log.length > 0 && (
          <Section title={`Cooked ${plural(log.length, 'time')}`}>
            <ul className="space-y-3">{log.map((e) => <LogItem key={e.id} dish={dish} entry={e} />)}</ul>
          </Section>
        )}

        {parents.length > 0 && (
          <Section title="Used in">
            <div className="flex flex-wrap gap-2">{parents.map((p) => <Chip key={p.id} on={false} onClick={() => navigate(`/dish/${p.id}`)}><Bdi>{p.name}</Bdi></Chip>)}</div>
          </Section>
        )}

        {recipe && (
          <div className="sticky bottom-[calc(var(--bar-h,64px)+12px)] z-20 flex gap-2">
            {session && dish.steps.length > 0 && <Button kind="plain" className="shadow-lg" onClick={() => db.cookSessions.delete(id)}>Start over</Button>}
            {dish.steps.length > 0
              ? <Button className="flex-1 px-3! shadow-lg" onClick={() => navigate(`/cook/${id}?servings=${now}`)}><Play size={20} fill="currentColor" />{session ? `Continue step ${currentStep(session, dish) + 1}` : 'Start cooking'}</Button>
              : <Button className="flex-1 shadow-lg" onClick={() => navigate(`/finish/${id}`)}><ChefHat size={21} />I cooked this</Button>}
          </div>
        )}
      </main>
    </>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="pb-3 text-xl font-bold">{title}</h2>{children}</section>
}

function LogItem({ dish, entry }: { dish: Dish; entry: CookLogEntry }) {
  const [asking, setAsking] = useState(false)
  return (
    <li className="overflow-hidden rounded-2xl bg-surface shadow-card">
      {entry.photo && <div className="aspect-[16/9]"><Picture photo={entry.photo} look={dish.titleId} size="full" /></div>}
      <div className="flex items-center gap-2 py-2 pr-1 pl-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-3 font-semibold">{formatDate(entry.date)}{entry.rating && <Stars value={entry.rating} />}</p>
          {entry.note && <p className="whitespace-pre-line"><Bdi>{entry.note}</Bdi></p>}
        </div>
        <IconButton label="Delete this entry" className="text-muted" onClick={() => setAsking(true)}><Trash2 size={20} /></IconButton>
      </div>
      <Confirm open={asking} onClose={() => setAsking(false)} title="Delete this entry?" action="Delete" danger
        onConfirm={() => updateDish(dish.id, (d) => { d.cookLog = d.cookLog.filter((e) => e.id !== entry.id) })}>
        The cook log entry from {formatDate(entry.date)}, with its rating, note and photo, will be deleted.
      </Confirm>
    </li>
  )
}
