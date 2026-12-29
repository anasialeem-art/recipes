import { Heading, Link2, Plus, Timer, Trash2, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { DishPicker } from '../components/DishPicker'
import { PhotoPicker } from '../components/PhotoPicker'
import { StepText } from '../components/Recipe'
import { Confirm } from '../components/Sheet'
import { Sortable } from '../components/Sortable'
import { Bdi, Button, Chip, IconButton, NotFound, TopBar } from '../components/ui'
import { useData } from '../lib/data'
import { db } from '../lib/db'
import { deleteDish, updateDish } from '../lib/dishes'
import { useDraft } from '../lib/drafts'
import { changes, deleteWholeToken, emptyDish, insertToken, isDirty, newId, nextIngredientId, problem, removeRow, rowsToIngredients, toDish, toForm, type Form, type Row } from '../lib/editor'
import { label, VALUES } from '../lib/filters'
import { sectionsOf, usedIn } from '../lib/links'
import { back, navigate } from '../lib/router'
import { UNITS } from '../lib/scaling'
import { STATUSES, TIMES, type Component, type Dish, type Ingredient, type Step } from '../lib/types'
import { uid } from '../lib/util'

/** Loads the draft if there is one, then shows the form. */
export function EditorPage({ id, titleId, name, toRecipe }: { id: string | null; titleId?: string; name?: string; toRecipe?: boolean }) {
  const { dishMap, titles } = useData()
  const key = id ? `dish:${id}` : 'new'
  const [start, setStart] = useState<{ form: Form; restored: boolean } | null>(null)
  const [round, setRound] = useState(0)
  const dish = id ? dishMap.get(id) : undefined
  useEffect(() => {
    let gone = false
    db.drafts.get(key).then((draft) => {
      if (gone) return
      const fresh = () => toForm(dish ?? emptyDish(titleId && titles.some((t) => t.id === titleId) ? titleId : '', name), !id)
      setStart(draft ? { form: draft.data as Form, restored: true } : { form: fresh(), restored: false })
    })
    return () => { gone = true }
  }, [key, round]) // eslint-disable-line react-hooks/exhaustive-deps
  if (id && !dish) return <NotFound />
  if (!start) return null
  return <Editor key={round} draftKey={key} initial={start.form} restored={start.restored} toRecipe={toRecipe} onDiscard={() => { setStart(null); setRound((r) => r + 1) }} />
}

function Editor({ draftKey, initial, restored, toRecipe, onDiscard }: { draftKey: string; initial: Form; restored: boolean; toRecipe?: boolean; onDiscard: () => void }) {
  const { dishMap, dishes, groups, titles } = useData()
  const [form, setForm] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [ask, setAsk] = useState<'discard' | 'delete' | null>(null)
  const [picking, setPicking] = useState(false)
  const dirty = isDirty(form)
  const { finish } = useDraft(draftKey, dirty ? form : null)
  const { dish, rows, isNew } = form

  // "Add recipe" skips the fields that are already filled in.
  useLayoutEffect(() => { if (toRecipe) document.getElementById('ingredients')?.scrollIntoView() }, [toRecipe])

  const set = (change: Partial<Dish>) => { setError(null); setForm((f) => ({ ...f, dish: { ...f.dish, ...change } })) }
  const setRows = (next: (rows: Row[]) => Row[]) => { setError(null); setForm((f) => ({ ...f, rows: next(f.rows) })) }
  const editRow = (key: string, change: object) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...change } as Row : r)))
  const editStep = (id: string, change: Partial<Step>) => setForm((f) => ({ ...f, dish: { ...f.dish, steps: f.dish.steps.map((s) => (s.id === id ? { ...s, ...change } : s)) } }))
  const editLink = (id: string, change: Partial<Component>) => set({ components: dish.components.map((c) => (c.dishId === id ? JSON.parse(JSON.stringify({ ...c, ...change })) : c)) })
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const addRow = (kind: Row['kind']) => setForm((f) => {
    const id = nextIngredientId(f)
    return { ...f, rows: [...f.rows, kind === 'section' ? { key: uid(), kind, name: '' } : { key: uid(), kind, id, name: '', amount: '', unit: 'g' }] }
  })

  const save = async () => {
    const p = problem(form, dishMap)
    if (p) return setError(p)
    const next = toDish(form)
    try {
      if (isNew) {
        const id = newId(form, (x) => dishMap.has(x))
        await db.dishes.add({ ...next, id, updatedAt: Date.now() })
        await finish()
        navigate(`/dish/${id}`, { replace: true })
      } else {
        // Only the edited fields, so a status or cook log entry added meanwhile is kept.
        await updateDish(dish.id, changes(form.base, next))
        await finish()
        back(`/dish/${dish.id}`)
      }
    } catch (e) {
      setError(`Saving failed: ${e instanceof Error ? e.message : e}. Your draft is kept.`)
    }
  }

  const ingredients = rowsToIngredients(rows).filter((i) => i.name)
  const cuisines = [...new Set([...VALUES.cuisine, ...dishes.map((d) => d.cuisine)])]
  const parents = isNew ? [] : usedIn(dishes, dish.id)
  const arabic = /[\u0600-\u06ff]/.test(dish.name)

  return (
    <>
      <TopBar title={isNew ? 'New dish' : 'Edit dish'} backTo={isNew ? '/' : `/dish/${dish.id}`}>
        {dirty && <button type="button" onClick={() => setAsk('discard')} className="press min-h-12 px-3 font-semibold text-danger">Discard</button>}
      </TopBar>
      <main className="space-y-8 px-4 pt-2 pb-8">
        {restored && <p role="status" className="rounded-2xl bg-gold-soft p-4 font-semibold">Your unsaved draft is back. Save it or discard it.</p>}

        <Block title="Photo"><PhotoPicker photo={dish.photo} look={dish.titleId} onChange={(photo) => set({ photo })} /></Block>

        <Block title="About">
          <Labeled text="Name"><input dir="auto" className="field" value={dish.name} onChange={(e) => set({ name: e.target.value })} /></Labeled>
          {isNew && arabic && (
            <Labeled text="Name in Latin letters, only used for search">
              <input className="field" autoCapitalize="none" placeholder="koshari" value={form.latin} onChange={(e) => { const latin = e.target.value; setForm((f) => ({ ...f, latin })) }} />
            </Labeled>
          )}
          <Labeled text="Belongs to">
            <select className="field" value={dish.titleId} onChange={(e) => set({ titleId: e.target.value })}>
              <option value="" disabled>Choose</option>
              {groups.map((g) => <optgroup key={g.id} label={g.name}>{titles.filter((t) => t.groupId === g.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}
            </select>
          </Labeled>
          <Choices text="Time" values={[...TIMES]} on={[dish.time]} onTap={(v) => set({ time: v as Dish['time'] })} />
          <Choices text="Cuisine" values={cuisines} on={[dish.cuisine]} onTap={(v) => set({ cuisine: v })} />
          <Choices text="Protein" values={[...new Set([...VALUES.proteins, ...dish.proteins])]} on={dish.proteins} onTap={(v) => set({ proteins: toggle(dish.proteins, v) })} />
          <Choices text="Carb" values={[...new Set([...VALUES.carbs, ...dish.carbs])]} on={dish.carbs} onTap={(v) => set({ carbs: toggle(dish.carbs, v) })} />
          <Choices text="Status" values={[...STATUSES]} on={[dish.status]} onTap={(v) => set({ status: v as Dish['status'] })} />
          <Choices text="Favorite" values={['yes', 'no']} on={[dish.favorite ? 'yes' : 'no']} onTap={(v) => set({ favorite: v === 'yes' })} />
          <Labeled text="Servings the recipe is written for"><NumberField value={dish.baseServings || null} onChange={(n) => set({ baseServings: n ?? 0 })} /></Labeled>
        </Block>

        <Block title="Ingredients" id="ingredients">
          <div className="space-y-2">
            <Sortable items={rows} keyOf={(r) => r.key} onChange={(next) => setRows(() => next)} label="ingredient row" render={(r, handle) => (
              r.kind === 'section' ? (
                <div className="flex items-center gap-1 rounded-2xl bg-accent-soft p-2 pl-0">
                  {handle}
                  <input dir="auto" className="field font-bold" placeholder="Section, like Sauce" aria-label="Section name" value={r.name} onChange={(e) => editRow(r.key, { name: e.target.value })} />
                  <IconButton label="Remove section heading" className="text-muted" onClick={() => setForm((f) => removeRow(f, r.key))}><X size={20} /></IconButton>
                </div>
              ) : (
                <div className="flex items-center gap-1 rounded-2xl bg-surface p-2 pl-0 shadow-card" data-row={r.id}>
                  {handle}
                  <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                    <input dir="auto" className="field col-span-2" placeholder="Ingredient" aria-label="Ingredient name" value={r.name} onChange={(e) => editRow(r.key, { name: e.target.value })} />
                    <input className="field" inputMode="decimal" placeholder="Amount" aria-label="Amount" value={r.amount} onChange={(e) => editRow(r.key, { amount: e.target.value })} />
                    <select className="field" aria-label="Unit" value={r.unit ?? ''} onChange={(e) => editRow(r.key, { unit: e.target.value || null })}>
                      {UNITS.map((u) => <option key={u.one} value={u.value ?? ''}>{u.one}</option>)}
                      {r.unit && !UNITS.some((u) => u.value === r.unit) && <option value={r.unit}>{r.unit}</option>}
                    </select>
                  </div>
                  <IconButton label="Remove ingredient" className="text-muted" onClick={() => setForm((f) => removeRow(f, r.key))}><X size={20} /></IconButton>
                </div>
              )
            )} />
          </div>
          <div className="flex gap-3">
            <Button kind="soft" className="flex-1 px-3!" onClick={() => addRow('item')}><Plus size={20} />Ingredient</Button>
            <Button kind="plain" className="flex-1 px-3!" onClick={() => addRow('section')}><Heading size={19} />Section</Button>
          </div>
        </Block>

        <Block title="Steps">
          <div className="space-y-3">
            <Sortable items={dish.steps} keyOf={(s) => s.id} onChange={(steps) => set({ steps })} label="step" render={(s, handle, i) => (
              <StepEditor step={s} number={i + 1} handle={handle} ingredients={ingredients} onChange={(c) => editStep(s.id, c)} onRemove={() => set({ steps: dish.steps.filter((x) => x.id !== s.id) })} />
            )} />
          </div>
          <Button kind="soft" className="w-full" onClick={() => set({ steps: [...dish.steps, { id: uid(), text: '', timerMinutes: null }] })}><Plus size={20} />Step</Button>
        </Block>

        <Block title="Linked recipes">
          <p className="text-muted">Dishes used inside this one, like a sauce. They always show their current recipe.</p>
          {dish.components.map((c) => {
            const d = dishMap.get(c.dishId)
            const sections = d ? sectionsOf(d) : []
            return (
              <div key={c.dishId} className="space-y-3 rounded-2xl bg-surface p-4 shadow-card">
                <div className="flex items-center"><p className="min-w-0 flex-1 text-lg font-semibold">{d ? <Bdi>{d.name}</Bdi> : 'Deleted dish'}</p>
                  <IconButton label="Remove link" className="-my-2 -mr-2 text-muted" onClick={() => set({ components: dish.components.filter((x) => x !== c) })}><X size={20} /></IconButton></div>
                <Labeled text="Servings needed. Leave empty for the same as this dish."><NumberField value={c.servings ?? null} onChange={(n) => editLink(c.dishId, { servings: n ?? undefined })} /></Labeled>
                {(sections.length > 1 || c.sections?.length) && (
                  <div><p className="pb-2 text-muted">Use only these sections, or none for all</p>
                    <div className="flex flex-wrap gap-2">{[...new Set([...sections, ...(c.sections ?? [])])].map((s) => (
                      <Chip key={s} on={!!c.sections?.includes(s)} onClick={() => { const n = toggle(c.sections ?? [], s); editLink(c.dishId, { sections: n.length ? n : undefined }) }}><Bdi>{s || 'Main part'}</Bdi></Chip>
                    ))}</div></div>
                )}
              </div>
            )
          })}
          <Button kind="soft" className="w-full" onClick={() => setPicking(true)}><Link2 size={20} />Link a recipe</Button>
          <DishPicker open={picking} onClose={() => setPicking(false)} dish={dish} onPick={(dishId) => set({ components: [...dish.components, { dishId }] })} />
        </Block>

        <Block title="Notes and source">
          <Labeled text="Notes"><textarea dir="auto" className="field field-sizing-content min-h-28" value={dish.notes} onChange={(e) => set({ notes: e.target.value })} /></Labeled>
          <Labeled text="Source"><input dir="auto" className="field" placeholder="Name of the cook, book or site" value={dish.source?.name ?? ''} onChange={(e) => set({ source: { name: e.target.value, url: dish.source?.url ?? null } })} /></Labeled>
          <Labeled text="Link to the source"><input className="field" type="url" inputMode="url" placeholder="https://" value={dish.source?.url ?? ''} onChange={(e) => set({ source: { name: dish.source?.name ?? '', url: e.target.value || null } })} /></Labeled>
        </Block>

        {!isNew && <Button kind="danger" className="w-full" onClick={() => setAsk('delete')}><Trash2 size={20} />Delete dish</Button>}

        <div className="sticky bottom-[calc(var(--bar-h,0px)+12px)] z-20 space-y-2 pb-[env(safe-area-inset-bottom)]">
          {error && <p role="alert" className="rounded-2xl bg-danger-soft p-4 font-semibold text-danger shadow-lg">{error}</p>}
          {dirty && <Button className="w-full shadow-lg" onClick={save}>Save</Button>}
        </div>
      </main>

      <Confirm open={ask === 'discard'} onClose={() => setAsk(null)} title="Discard your changes?" action="Discard" danger onConfirm={async () => { await finish(); onDiscard() }}>
        {isNew ? 'This new dish has not been saved yet.' : 'The dish goes back to how it was last saved.'}
      </Confirm>
      <Confirm open={ask === 'delete'} onClose={() => setAsk(null)} title="Delete this dish?" action="Delete" danger
        onConfirm={async () => { await finish(); await deleteDish(dish.id); navigate(`/title/${form.base.titleId}`, { replace: true }) }}>
        <p>The recipe, photos and cook log of <Bdi>{form.base.name}</Bdi> will be gone for good.</p>
        {parents.length > 0 && <p className="pt-2">It is linked in {parents.map((p, i) => <span key={p.id}>{i > 0 && ', '}<Bdi>{p.name}</Bdi></span>)}. Those links will be removed.</p>}
      </Confirm>
    </>
  )
}

function Block({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return <section id={id} className="scroll-mt-16 space-y-4"><h2 className="text-xl font-bold">{title}</h2>{children}</section>
}

export function Labeled({ text, children }: { text: string; children: ReactNode }) {
  return <label className="block"><span className="block pb-1.5 text-muted">{text}</span>{children}</label>
}

function Choices({ text, values, on, onTap }: { text: string; values: string[]; on: string[]; onTap: (v: string) => void }) {
  return (
    <div role="group" aria-label={text}>
      <p className="pb-1.5 text-muted">{text}</p>
      <div className="flex flex-wrap gap-2">{values.map((v) => <Chip key={v} on={on.includes(v)} onClick={() => onTap(v)}>{label(v)}</Chip>)}</div>
    </div>
  )
}

/** Number input that keeps what is typed ("1." or an empty field) while editing. */
function NumberField({ value, onChange, ...p }: { value: number | null; onChange: (n: number | null) => void; placeholder?: string; 'aria-label'?: string; className?: string }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  return (
    <input {...p} className={`field ${p.className ?? ''}`} inputMode="decimal" value={text} onChange={(e) => {
      const t = e.target.value.replace(',', '.')
      if (!/^\d*\.?\d*$/.test(t)) return
      setText(t)
      onChange(t === '' || t === '.' ? null : Number(t))
    }} />
  )
}

function StepEditor({ step, number, handle, ingredients, onChange, onRemove }: {
  step: Step; number: number; handle: ReactNode; ingredients: Ingredient[]; onChange: (c: Partial<Step>) => void; onRemove: () => void
}) {
  const area = useRef<HTMLTextAreaElement>(null)
  const cursor = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (cursor.current === null || !area.current) return
    area.current.setSelectionRange(cursor.current, cursor.current)
    cursor.current = null
  })
  const type = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const whole = deleteWholeToken(step.text, e.target.value, e.target.selectionStart)
    if (whole) cursor.current = whole.cursor
    onChange({ text: whole?.text ?? e.target.value })
  }
  const insert = (id: string) => {
    const el = area.current!
    const r = insertToken(step.text, el.selectionStart, id)
    cursor.current = r.cursor
    onChange({ text: r.text })
    el.focus()
  }
  return (
    <div className="space-y-3 rounded-2xl bg-surface p-3 pl-0 shadow-card" data-step-editor={number}>
      <div className="flex items-center gap-1">{handle}<p className="flex-1 font-bold">Step {number}</p><IconButton label={`Remove step ${number}`} className="text-muted" onClick={onRemove}><X size={20} /></IconButton></div>
      <div className="space-y-3 pl-3">
        <textarea ref={area} dir="auto" className="field field-sizing-content min-h-24" aria-label={`Step ${number} text`} placeholder="What to do. Tap an ingredient below to insert it." value={step.text} onChange={type} />
        {ingredients.length > 0 && (
          <div className="no-scrollbar -mr-3 flex gap-2 overflow-x-auto pr-3" role="group" aria-label={`Insert ingredient into step ${number}`}>
            {ingredients.map((i) => (
              // Keeps the keyboard open and the cursor where it is.
              <Chip key={i.id} on={false} className="bg-accent-soft! text-accent!" onPointerDown={(e) => e.preventDefault()} onClick={() => insert(i.id)}><Plus size={16} /><Bdi>{i.name}</Bdi></Chip>
            ))}
          </div>
        )}
        {/\{i\d+\}/.test(step.text) && <p className="rounded-xl bg-surface-2 px-3 py-2"><span className="text-sm text-muted">Shows as: </span><StepText text={step.text} ingredients={ingredients} factor={1} /></p>}
        <div className="flex items-center gap-3 text-muted"><Timer size={21} className="shrink-0" />Timer
          <NumberField className="w-24!" aria-label={`Timer for step ${number} in minutes`} placeholder="none" value={step.timerMinutes} onChange={(n) => onChange({ timerMinutes: n })} />minutes</div>
      </div>
    </div>
  )
}
