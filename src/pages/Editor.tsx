import { Minus } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { DishPicker } from '../components/DishPicker'
import { PhotoPicker } from '../components/PhotoPicker'
import { StepText } from '../components/Recipe'
import { Confirm } from '../components/Sheet'
import { Sortable } from '../components/Sortable'
import { ActionRow, Bdi, Button, Chip, Field, Group, NotFound, Segmented, Switch, TextButton, TopBar } from '../components/ui'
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
        {dirty && <TextButton onClick={() => setAsk('discard')} className="text-danger!">Discard</TextButton>}
      </TopBar>
      <main className="px-4 pt-3">
        <div className="space-y-7 pb-8">
          {restored && <p role="status" className="px-4 text-sub text-muted">Your unsaved draft is back. Save it or discard it.</p>}

          <Group>
            <Field stack text="Name"><input dir="auto" className="input" value={dish.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            {isNew && arabic && (
              <Field stack text="Name in Latin letters, only used for search">
                <input className="input" autoCapitalize="none" placeholder="koshari" value={form.latin} onChange={(e) => { const latin = e.target.value; setForm((f) => ({ ...f, latin })) }} />
              </Field>
            )}
            <Field text="Belongs to">
              <select className="input max-w-46" value={dish.titleId} onChange={(e) => set({ titleId: e.target.value })}>
                <option value="" disabled>Choose</option>
                {groups.map((g) => <optgroup key={g.id} label={g.name}>{titles.filter((t) => t.groupId === g.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}
              </select>
            </Field>
            <Field text="Cuisine">
              <select className="input max-w-46" value={dish.cuisine} onChange={(e) => set({ cuisine: e.target.value })}>
                {cuisines.map((c) => <option key={c} value={c}>{label(c)}</option>)}
              </select>
            </Field>
            <div className="row"><span className="flex-1">Favorite</span><Switch label="Favorite" on={dish.favorite} onChange={(favorite) => set({ favorite })} /></div>
          </Group>

          <Group>
            <div className="space-y-2 px-4 pt-3 pb-4"><p className="text-note text-muted">Time</p>
              <Segmented label="Time" options={TIMES.map((t) => ({ value: t, text: label(t) }))} value={dish.time} onChange={(time) => set({ time })} /></div>
            <div className="space-y-2 px-4 pt-3 pb-4"><p className="text-note text-muted">Status</p>
              <Segmented label="Status" options={STATUSES.map((t) => ({ value: t, text: label(t) }))} value={dish.status} onChange={(status) => set({ status })} /></div>
            <Choices text="Protein" values={[...new Set([...VALUES.proteins, ...dish.proteins])]} on={dish.proteins} onTap={(v) => set({ proteins: toggle(dish.proteins, v) })} />
            <Choices text="Carb" values={[...new Set([...VALUES.carbs, ...dish.carbs])]} on={dish.carbs} onTap={(v) => set({ carbs: toggle(dish.carbs, v) })} />
          </Group>

          <Group title="Ingredients" id="ingredients">
            <Field text="Servings the recipe is written for"><NumberField className="w-14! flex-none text-right! text-accent" value={dish.baseServings || null} onChange={(n) => set({ baseServings: n ?? 0 })} /></Field>
            <Sortable items={rows} keyOf={(r) => r.key} onChange={(next) => setRows(() => next)} label="ingredient row" render={(r, handle) => (
              <div className="flex items-center py-1 pr-1" data-row={r.kind === 'item' ? r.id : undefined}>
                <RemoveButton label={r.kind === 'section' ? 'Remove section heading' : 'Remove ingredient'} onClick={() => setForm((f) => removeRow(f, r.key))} />
                {r.kind === 'section'
                  ? <input dir="auto" className="input min-h-11! flex-1 font-semibold" placeholder="Section, like Sauce" aria-label="Section name" value={r.name} onChange={(e) => editRow(r.key, { name: e.target.value })} />
                  : (
                    <div className="min-w-0 flex-1">
                      <input dir="auto" className="input min-h-11!" placeholder="Ingredient" aria-label="Ingredient name" value={r.name} onChange={(e) => editRow(r.key, { name: e.target.value })} />
                      <div className="-mt-2 flex gap-3 text-muted">
                        <input className="input w-20! min-h-11!" inputMode="decimal" placeholder="Amount" aria-label="Amount" value={r.amount} onChange={(e) => editRow(r.key, { amount: e.target.value })} />
                        <select className="input min-h-11! min-w-16" aria-label="Unit" value={r.unit ?? ''} onChange={(e) => editRow(r.key, { unit: e.target.value || null })}>
                          {UNITS.map((u) => <option key={u.one} value={u.value ?? ''}>{u.one}</option>)}
                          {r.unit && !UNITS.some((u) => u.value === r.unit) && <option value={r.unit}>{r.unit}</option>}
                        </select>
                      </div>
                    </div>
                  )}
                {handle}
              </div>
            )} />
            <ActionRow onClick={() => addRow('item')}>Add ingredient</ActionRow>
            <ActionRow onClick={() => addRow('section')}>Add section</ActionRow>
          </Group>

          <section>
            <h2 className="px-1 pb-2 text-section font-bold">Steps</h2>
            <div className="space-y-3">
              <Sortable items={dish.steps} keyOf={(s) => s.id} onChange={(steps) => set({ steps })} label="step" render={(s, handle, i) => (
                <StepEditor step={s} number={i + 1} handle={handle} ingredients={ingredients} onChange={(c) => editStep(s.id, c)} onRemove={() => set({ steps: dish.steps.filter((x) => x.id !== s.id) })} />
              )} />
              <div className="card rows"><ActionRow onClick={() => set({ steps: [...dish.steps, { id: uid(), text: '', timerMinutes: null }] })}>Add step</ActionRow></div>
            </div>
          </section>

          <Group title="Linked recipes" note="Dishes used inside this one, like a sauce. They always show their current recipe.">
            {dish.components.map((c) => {
              const d = dishMap.get(c.dishId)
              const sections = d ? sectionsOf(d) : []
              return (
                <div key={c.dishId}>
                  <div className="flex items-center py-1 pr-4"><RemoveButton label="Remove link" onClick={() => set({ components: dish.components.filter((x) => x !== c) })} /><p className="min-w-0 flex-1">{d ? <Bdi>{d.name}</Bdi> : 'Deleted dish'}</p></div>
                  <div className="pl-9"><Field text="Servings needed. Leave empty for the same as this dish."><NumberField className="w-14! flex-none text-right! text-accent" placeholder="same" value={c.servings ?? null} onChange={(n) => editLink(c.dishId, { servings: n ?? undefined })} /></Field></div>
                  {(sections.length > 1 || !!c.sections?.length) && (
                    <div className="pr-4 pb-4 pl-13"><p className="pb-2.5 text-note text-muted">Use only these sections, or none for all</p>
                      <div className="flex flex-wrap gap-x-2 gap-y-2.5">{[...new Set([...sections, ...(c.sections ?? [])])].map((s) => (
                        <Chip key={s} on={!!c.sections?.includes(s)} onClick={() => { const n = toggle(c.sections ?? [], s); editLink(c.dishId, { sections: n.length ? n : undefined }) }}><Bdi>{s || 'Main part'}</Bdi></Chip>
                      ))}</div></div>
                  )}
                </div>
              )
            })}
            <ActionRow onClick={() => setPicking(true)}>Link a recipe</ActionRow>
          </Group>
          <DishPicker open={picking} onClose={() => setPicking(false)} dish={dish} onPick={(dishId) => set({ components: [...dish.components, { dishId }] })} />

          <Group title="Notes and source">
            <Field stack text="Notes"><textarea dir="auto" className="input min-h-18" value={dish.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
            <Field stack text="Source"><input dir="auto" className="input" placeholder="Name of the cook, book or site" value={dish.source?.name ?? ''} onChange={(e) => set({ source: { name: e.target.value, url: dish.source?.url ?? null } })} /></Field>
            <Field stack text="Link to the source"><input className="input" type="url" inputMode="url" placeholder="https://" value={dish.source?.url ?? ''} onChange={(e) => set({ source: { name: dish.source?.name ?? '', url: e.target.value || null } })} /></Field>
          </Group>

          <Group title="Photo"><PhotoPicker photo={dish.photo} onChange={(photo) => set({ photo })} /></Group>

          {!isNew && <Group><ActionRow danger onClick={() => setAsk('delete')}>Delete dish</ActionRow></Group>}
        </div>

        {(error || dirty) && (
          <div className="bg-surface sticky bottom-(--bar-h) z-20 -mx-4 space-y-2 px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] shadow-[0_-0.5px_0_var(--line)]">
            {error && <p role="alert" className="text-sub font-medium text-danger">{error}</p>}
            {dirty && <Button className="w-full" onClick={save}>Save</Button>}
          </div>
        )}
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

function Choices({ text, values, on, onTap }: { text: string; values: string[]; on: string[]; onTap: (v: string) => void }) {
  return (
    <div role="group" aria-label={text} className="px-4 pt-3 pb-4">
      <p className="pb-2.5 text-note text-muted">{text}</p>
      <div className="flex flex-wrap gap-x-2 gap-y-2.5">{values.map((v) => <Chip key={v} on={on.includes(v)} onClick={() => onTap(v)}>{label(v)}</Chip>)}</div>
    </div>
  )
}

/** The red minus in front of a row that can be removed. */
function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="tap-text grid h-12 w-13 shrink-0 place-items-center">
      <span className="grid size-5.5 place-items-center rounded-full bg-danger-fill text-white"><Minus size={15} strokeWidth={3.4} /></span>
    </button>
  )
}

/** Number input that keeps what is typed ("1." or an empty field) while editing. */
function NumberField({ value, onChange, ...p }: { value: number | null; onChange: (n: number | null) => void; placeholder?: string; 'aria-label'?: string; className?: string }) {
  const [text, setText] = useState(value === null ? '' : String(value))
  return (
    <input {...p} className={`input ${p.className ?? ''}`} inputMode="decimal" value={text} onChange={(e) => {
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
    <div className="rounded-2xl bg-surface pb-1" data-step-editor={number}>
      <div className="flex items-center pr-1"><RemoveButton label={`Remove step ${number}`} onClick={onRemove} /><p className="flex-1 font-semibold">Step {number}</p>{handle}</div>
      <textarea ref={area} dir="auto" className="input min-h-12 px-4 pb-3" aria-label={`Step ${number} text`} placeholder="What to do. Tap an ingredient below to insert it." value={step.text} onChange={type} />
      {ingredients.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label={`Insert ingredient into step ${number}`}>
          {ingredients.map((i) => (
            // Keeps the keyboard open and the cursor where it is.
            <Chip key={i.id} className="text-accent" onPointerDown={(e) => e.preventDefault()} onClick={() => insert(i.id)}><Bdi>{i.name}</Bdi></Chip>
          ))}
        </div>
      )}
      {/\{i\d+\}/.test(step.text) && <p className="px-4 pt-3 pb-1 text-sub text-muted">Shows as: <StepText text={step.text} ingredients={ingredients} factor={1} /></p>}
      <label className="row"><span className="flex-1">Timer</span>
        <NumberField className="w-16! flex-none text-right! text-accent" aria-label={`Timer for step ${number} in minutes`} placeholder="none" value={step.timerMinutes} onChange={(n) => onChange({ timerMinutes: n })} /><span className="text-muted">minutes</span></label>
    </div>
  )
}
