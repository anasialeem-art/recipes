import { ChevronDown, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { useData } from '../lib/data'
import { groupBySection, linkedIngredients, linkedServings } from '../lib/links'
import { navigate } from '../lib/router'
import { factorFor, formatAmount, formatIngredient, formatServings, MULTIPLIERS, parseStep } from '../lib/scaling'
import type { Component, Dish, Ingredient } from '../lib/types'
import { Picture } from './Picture'
import { Bdi, Button, Chip, IconButton } from './ui'

const servingsText = (n: number) => `${formatServings(n)} ${n === 1 ? 'serving' : 'servings'}`

export function ServingsControl({ base, value, onChange }: { base: number; value: number; onChange: (n: number) => void }) {
  return (
    <div className="space-y-3 rounded-2xl bg-surface p-3 shadow-card">
      <div className="flex items-center">
        <p className="flex-1 pl-1 font-semibold">Servings</p>
        <IconButton label="Fewer servings" className="bg-surface-2" disabled={value <= 1} onClick={() => onChange(Math.max(1, Math.ceil(value) - 1))}><Minus size={22} /></IconButton>
        <output aria-label="Servings" className="w-14 text-center text-xl font-bold tabular-nums">{formatServings(value)}</output>
        <IconButton label="More servings" className="bg-surface-2" onClick={() => onChange(Math.floor(value) + 1)}><Plus size={22} /></IconButton>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {MULTIPLIERS.map((m) => (
          <Chip key={m} on={Math.abs(value - base * m) < 1e-9} className="justify-center px-0!" onClick={() => onChange(base * m)}>{m}x</Chip>
        ))}
      </div>
    </div>
  )
}

export const checkKey = (dishId: string, i: Ingredient) => `${dishId}/${i.id}`

/** Ingredients by section. With `checked` they can be ticked off. */
export function IngredientList({ dishId, ingredients, factor, checked, onToggle }: {
  dishId: string; ingredients: Ingredient[]; factor: number; checked?: string[]; onToggle?: (key: string) => void
}) {
  return (
    <div className="space-y-4">
      {groupBySection(ingredients).map(({ section, items }, n) => (
        <div key={n}>
          {section && <h3 className="pb-1 font-bold text-accent"><Bdi>{section}</Bdi></h3>}
          <ul>
            {items.map((i) => {
              const key = checkKey(dishId, i)
              const done = checked?.includes(key)
              const row = (
                <>
                  <span className={`w-20 shrink-0 font-bold tabular-nums ${done ? 'line-through' : ''}`}>{formatAmount(i.amount, i.unit, factor)}</span>
                  <span className={`min-w-0 flex-1 break-words ${done ? 'line-through' : ''}`}><Bdi>{i.name}</Bdi></span>
                </>
              )
              return (
                <li key={i.id} className="border-b border-line last:border-0">
                  {onToggle ? (
                    <label className={`flex min-h-12 items-center gap-3 py-2 ${done ? 'text-muted' : ''}`}>
                      <input type="checkbox" checked={!!done} onChange={() => onToggle(key)} className="size-6 shrink-0 accent-[var(--accent)]" />{row}
                    </label>
                  ) : <div className="flex min-h-11 items-center gap-3 py-2">{row}</div>}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Step text with the scaled ingredients filled in. */
export function StepText({ text, ingredients, factor }: { text: string; ingredients: Ingredient[]; factor: number }) {
  return (
    <bdi className="break-words whitespace-pre-line">
      {parseStep(text, ingredients).map((p, i) =>
        'text' in p ? p.text
          : 'ingredient' in p ? <bdi key={i} className="font-bold text-accent">{formatIngredient(p.ingredient, factor)}</bdi>
            : <span key={i} className="text-danger">(removed ingredient)</span>)}
    </bdi>
  )
}

/** A dish used inside this one. Shows its live recipe, scaled to what is needed here. */
export function LinkedRecipe({ link, parent, parentServings, checked, onToggle, startOpen = false }: {
  link: Component; parent: Dish; parentServings: number; checked?: string[]; onToggle?: (key: string) => void; startOpen?: boolean
}) {
  const { dishMap } = useData()
  const [open, setOpen] = useState(startOpen)
  const dish = dishMap.get(link.dishId)
  if (!dish) return null
  const servings = linkedServings(link, parent, parentServings)
  const items = linkedIngredients(link, dish)
  const openDish = () => navigate(`/dish/${dish.id}?servings=${servings}`)
  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-card" data-linked={dish.id}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="press flex w-full items-center gap-3 text-left">
        <div className="size-18 shrink-0 self-stretch"><Picture photo={dish.photo} look={dish.titleId} /></div>
        <div className="min-w-0 flex-1 py-2">
          <p className="font-semibold"><Bdi>{dish.name}</Bdi></p>
          <p className="text-sm text-muted">{servingsText(servings)}{link.sections?.length ? <>, only <Bdi>{link.sections.map((s) => s || 'main part').join(', ')}</Bdi></> : null}</p>
        </div>
        <ChevronDown className={`mr-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          {items.length ? <IngredientList dishId={dish.id} ingredients={items} factor={factorFor(dish, servings)} checked={checked} onToggle={onToggle} />
            : <p className="text-muted">{dish.ingredients.length ? 'The chosen sections no longer exist in this recipe.' : 'This dish has no recipe yet.'}</p>}
          {!link.sections?.length && dish.components.map((c) => (
            <LinkedRecipe key={c.dishId} link={c} parent={dish} parentServings={servings} checked={checked} onToggle={onToggle} />
          ))}
          <Button kind="soft" className="w-full" onClick={openDish}>Open recipe</Button>
        </div>
      )}
    </div>
  )
}

