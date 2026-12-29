import { Beef, Clock, Globe, Heart, NotebookPen, Trash2, Wheat } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Fact, Head } from '../components/Blocks'
import { Photo } from '../components/Photo'
import { IngredientList, LinkedRecipe, ServingsControl, StepText } from '../components/Recipe'
import { Confirm } from '../components/Sheet'
import { Stars } from '../components/Stars'
import { StepTimer } from '../components/Timers'
import { Bdi, Button, Group, IconButton, LinkRow, NotFound, Segmented, TextButton, TopBar } from '../components/ui'
import { currentStep, useSessions } from '../lib/cooking'
import { useData } from '../lib/data'
import { db } from '../lib/db'
import { updateDish } from '../lib/dishes'
import { label } from '../lib/filters'
import { hasRecipe, usedIn } from '../lib/links'
import { navigate } from '../lib/router'
import { factorFor } from '../lib/scaling'
import { STATUSES, type CookLogEntry, type Dish } from '../lib/types'
import { formatDate, plural } from '../lib/util'

const ICON = { size: 17, strokeWidth: 2.4, 'aria-hidden': true } as const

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
      <TopBar title={<Bdi>{dish.name}</Bdi>} backTo={`/title/${dish.titleId}`} large>
        <IconButton label={dish.favorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={dish.favorite} onClick={() => updateDish(id, { favorite: !dish.favorite })}>
          <Heart size={23} fill={dish.favorite ? 'currentColor' : 'none'} />
        </IconButton>
        <TextButton aria-label="Edit dish" onClick={() => navigate(`/edit/${id}`)}>Edit</TextButton>
      </TopBar>
      <main className="px-4">
        <div className="space-y-3 pt-0.5 pb-8 [&>section]:pt-4">
          {dish.photo && <Photo id={dish.photo} className="aspect-[16/10] rounded-2xl" />}
          <div className="flex flex-wrap gap-3">
            <Fact icon={<Clock {...ICON} />} name="Time">{label(dish.time)}</Fact>
            <Fact icon={<Globe {...ICON} />} name="Cuisine">{label(dish.cuisine)}</Fact>
            {dish.proteins.length > 0 && <Fact icon={<Beef {...ICON} />} name="Protein">{dish.proteins.map(label).join(', ')}</Fact>}
            {dish.carbs.length > 0 && <Fact icon={<Wheat {...ICON} />} name="Carb">{dish.carbs.map(label).join(', ')}</Fact>}
          </div>
          <Segmented label="Status" options={STATUSES.map((s) => ({ value: s, text: label(s) }))} value={dish.status} onChange={(status) => updateDish(id, { status })} />

          {nextTime && (
            <div className="rounded-2xl bg-surface px-4 py-3">
              <Head icon={<NotebookPen {...ICON} />}>For next time</Head>
              <p className="pt-0.5 whitespace-pre-line"><Bdi>{nextTime.note}</Bdi></p>
            </div>
          )}

          {!recipe && (
            <div className="rounded-2xl bg-surface p-4 pt-5">
              <p className="text-title font-semibold">No recipe yet</p>
              <p className="pt-1 pb-5 text-muted">Add the ingredients and steps when you cook it.</p>
              <Button className="w-full" onClick={() => navigate(`/edit/${id}?recipe`)}>Add recipe</Button>
              <Button kind="soft" className="mt-2.5 w-full" onClick={() => navigate(`/finish/${id}`)}>I cooked this</Button>
            </div>
          )}

          {recipe && <ServingsControl base={dish.baseServings} value={now} onChange={setNow} />}
          {dish.ingredients.length > 0 && <Section title="Ingredients"><IngredientList dishId={id} ingredients={dish.ingredients} factor={factor} /></Section>}

          {dish.components.length > 0 && (
            <Section title="Linked recipes">
              <div className="space-y-3">{dish.components.map((c) => <LinkedRecipe key={c.dishId} link={c} parent={dish} parentServings={now} />)}</div>
            </Section>
          )}

          {dish.steps.length > 0 && (
            <Section title="Steps">
              <ol className="space-y-3">
                {dish.steps.map((s, i) => (
                  <li key={s.id} className="card px-4 pt-3 pb-4" data-step={i + 1}>
                    <Head>Step {i + 1}</Head>
                    <p className="pt-1"><StepText text={s.text} ingredients={dish.ingredients} factor={factor} /></p>
                    {s.timerMinutes && <div className="pt-3"><StepTimer dish={dish} step={s} index={i} /></div>}
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {(dish.notes.trim() || dish.source) && (
            <Group title="Notes">
              {dish.notes.trim() && <p className="px-4 py-3 whitespace-pre-line"><Bdi>{dish.notes}</Bdi></p>}
              {dish.source && (dish.source.url
                ? <a className="row" href={dish.source.url} target="_blank" rel="noreferrer"><span>Source</span><span className="min-w-0 flex-1 truncate text-right text-accent"><Bdi>{dish.source.name || dish.source.url}</Bdi></span></a>
                : <p className="row"><span className="flex-1">Source</span><span className="text-muted"><Bdi>{dish.source.name}</Bdi></span></p>)}
            </Group>
          )}

          {log.length > 0 && <Group title={`Cooked ${plural(log.length, 'time')}`}>{log.map((e) => <LogItem key={e.id} dish={dish} entry={e} />)}</Group>}

          {parents.length > 0 && <Group title="Used in">{parents.map((p) => <LinkRow key={p.id} onClick={() => navigate(`/dish/${p.id}`)}><Bdi>{p.name}</Bdi></LinkRow>)}</Group>}
        </div>

        {recipe && (
          <div className="bg-surface sticky bottom-(--bar-h) z-20 -mx-4 flex gap-2.5 px-4 py-2.5 shadow-[0_-0.5px_0_var(--line)]">
            {session && dish.steps.length > 0 && <Button kind="soft" onClick={() => db.cookSessions.delete(id)}>Start over</Button>}
            {dish.steps.length > 0
              ? <Button className="flex-1 px-3!" onClick={() => navigate(`/cook/${id}?servings=${now}`)}>{session ? `Continue step ${currentStep(session, dish) + 1}` : 'Start cooking'}</Button>
              : <Button className="flex-1" onClick={() => navigate(`/finish/${id}`)}>I cooked this</Button>}
          </div>
        )}
      </main>
    </>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="px-1 pb-2 text-section font-bold">{title}</h2>{children}</section>

function LogItem({ dish, entry }: { dish: Dish; entry: CookLogEntry }) {
  const [asking, setAsking] = useState(false)
  return (
    <div>
      {entry.photo && <Photo id={entry.photo} className="aspect-[16/10]" />}
      <div className="flex items-center py-1.5 pr-1 pl-4">
        <div className="min-w-0 flex-1 py-1.5">
          <p className="flex flex-wrap items-center gap-x-3">{formatDate(entry.date)}{entry.rating && <Stars value={entry.rating} />}</p>
          {entry.note && <p className="text-sub whitespace-pre-line text-muted"><Bdi>{entry.note}</Bdi></p>}
        </div>
        <IconButton label="Delete this entry" className="text-muted!" onClick={() => setAsking(true)}><Trash2 size={19} /></IconButton>
      </div>
      <Confirm open={asking} onClose={() => setAsking(false)} title="Delete this entry?" action="Delete" danger
        onConfirm={() => updateDish(dish.id, (d) => { d.cookLog = d.cookLog.filter((e) => e.id !== entry.id) })}>
        The cook log entry from {formatDate(entry.date)}, with its rating, note and photo, will be deleted.
      </Confirm>
    </div>
  )
}
