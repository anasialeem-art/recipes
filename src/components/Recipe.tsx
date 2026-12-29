import { ChevronDown, Minus, Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { useData } from '../lib/data'
import { groupBySection, linkedIngredients, linkedServings } from '../lib/links'
import { navigate } from '../lib/router'
import { factorFor, formatAmount, formatServings, MULTIPLIERS, parseStep } from '../lib/scaling'
import type { Component, Dish, Ingredient } from '../lib/types'
import { Head } from './Blocks'
import { ActionRow, Bdi, Segmented } from './ui'

const servingsText = (n: number) => `${formatServings(n)} ${n === 1 ? 'serving' : 'servings'}`

export function ServingsControl({ base, value, onChange }: { base: number; value: number; onChange: (n: number) => void }) {
  const step = 'tap-text grid h-11 w-13 place-items-center disabled:opacity-30'
  return (
    <div className="space-y-1 rounded-2xl bg-surface p-3">
      <div className="flex items-end pl-1">
        <div className="flex-1"><Head icon={<Users size={17} strokeWidth={2.4} aria-hidden />}>Servings</Head>
        <output aria-label="Servings" className="block pt-1 text-number font-bold tabular-nums">{formatServings(value)}</output></div>
        <div className="flex items-center rounded-[10px] bg-soft text-accent">
          <button type="button" aria-label="Fewer servings" className={step} disabled={value <= 1} onClick={() => onChange(Math.max(1, Math.ceil(value) - 1))}><Minus size={20} /></button>
          <span className="h-5 w-px bg-current opacity-25" />
          <button type="button" aria-label="More servings" className={step} onClick={() => onChange(Math.floor(value) + 1)}><Plus size={20} /></button>
        </div>
      </div>
      <div className="pt-2">
        <Segmented label="Scale" options={MULTIPLIERS.map((m) => ({ value: m, text: `${m}x` }))} value={MULTIPLIERS.find((m) => Math.abs(value - base * m) < 1e-9) ?? null} onChange={(m) => onChange(base * m)} />
      </div>
    </div>
  )
}

export const checkKey = (dishId: string, i: Ingredient) => `${dishId}/${i.id}`

/** Ingredients, one group per section. With `checked` they can be ticked off. */
export function IngredientList({ dishId, ingredients, factor, checked, onToggle }: {
  dishId: string; ingredients: Ingredient[]; factor: number; checked?: string[]; onToggle?: (key: string) => void
}) {
  return (
    <div className="space-y-3">
      {groupBySection(ingredients).map(({ section, items }, n) => (
        <div key={n} className="card">
          {section && <h3 className="head px-4 pt-3"><Bdi>{section}</Bdi></h3>}
          <ul className="rows">
            {items.map((i) => {
              const key = checkKey(dishId, i)
              const done = checked?.includes(key)
              const row = (
                <>
                  <span className="w-20 shrink-0 font-semibold tabular-nums">{formatAmount(i.amount, i.unit, factor)}</span>
                  <span className="min-w-0 flex-1 break-words"><Bdi>{i.name}</Bdi></span>
                </>
              )
              return (
                <li key={i.id}>
                  {onToggle ? (
                    <label className={`row tap ${done ? 'text-muted line-through' : ''}`}>
                      <input type="checkbox" checked={!!done} onChange={() => onToggle(key)} className="check" />{row}
                    </label>
                  ) : <div className="row min-h-12!">{row}</div>}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Step text with the scaled ingredients filled in. An amount never breaks away from its unit. */
export function StepText({ text, ingredients, factor }: { text: string; ingredients: Ingredient[]; factor: number }) {
  return (
    <bdi className="break-words whitespace-pre-line">
      {parseStep(text, ingredients).map((p, i) => {
        if ('text' in p) return p.text
        if (!('ingredient' in p)) return <span key={i} className="text-danger">(removed ingredient)</span>
        const amount = formatAmount(p.ingredient.amount, p.ingredient.unit, factor)
        return <bdi key={i} className="font-semibold text-accent">{amount && <><span className="whitespace-nowrap">{amount}</span> </>}{p.ingredient.name}</bdi>
      })}
    </bdi>
  )
}

/** A dish used inside this one. Shows its live recipe, scaled to what is needed here. */
export function LinkedRecipe({ link, parent, parentServings, checked, onToggle }: {
  link: Component; parent: Dish; parentServings: number; checked?: string[]; onToggle?: (key: string) => void
}) {
  const { dishMap } = useData()
  const [open, setOpen] = useState(false)
  const dish = dishMap.get(link.dishId)
  if (!dish) return null
  const servings = linkedServings(link, parent, parentServings)
  const items = linkedIngredients(link, dish)
  return (
    <div className="space-y-4" data-linked={dish.id}>
      <div className="card rows">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="row">
          <span className="min-w-0 flex-1">
            <span className="block break-words"><Bdi>{dish.name}</Bdi></span>
            <span className="block text-sub text-muted">{servingsText(servings)}{link.sections?.length ? <>, only <Bdi>{link.sections.map((s) => s || 'main part').join(', ')}</Bdi></> : null}</span>
          </span>
          <ChevronDown size={20} strokeWidth={2.2} className={`shrink-0 text-faint transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && !items.length && <p className="row text-muted">{dish.ingredients.length ? 'The chosen sections no longer exist in this recipe.' : 'This dish has no recipe yet.'}</p>}
        {open && <ActionRow onClick={() => navigate(`/dish/${dish.id}?servings=${servings}`)}>Open recipe</ActionRow>}
      </div>
      {open && (
        <>
          {items.length > 0 && <IngredientList dishId={dish.id} ingredients={items} factor={factorFor(dish, servings)} checked={checked} onToggle={onToggle} />}
          {!link.sections?.length && dish.components.map((c) => <LinkedRecipe key={c.dishId} link={c} parent={dish} parentServings={servings} checked={checked} onToggle={onToggle} />)}
        </>
      )}
    </div>
  )
}
