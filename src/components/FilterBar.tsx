import { ChevronDown, X } from 'lucide-react'
import { useState } from 'react'
import { activeCount, availableFilters, FACET_LABELS, label, matches, toggleFilter, type Filters } from '../lib/filters'
import type { Dish } from '../lib/types'
import { plural } from '../lib/util'
import { Sheet } from './Sheet'
import { Button, Chip } from './ui'

/** One chip per filter. Tapping any of them opens a sheet with all options. */
export function FilterBar({ dishes, filters, onChange }: { dishes: Dish[]; filters: Filters; onChange: (f: Filters) => void }) {
  const [open, setOpen] = useState(false)
  const facets = availableFilters(dishes, filters)
  if (!facets.length) return null
  const count = dishes.filter((d) => matches(d, filters)).length
  const active = activeCount(filters)
  return (
    <>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-1">
        {active > 0 && <Chip aria-label="Clear filters" className="min-w-11 justify-center px-0!" onClick={() => onChange({})}><X size={18} /></Chip>}
        {facets.map(({ facet }) => {
          const on = filters[facet] ?? []
          return (
            <Chip key={facet} on={on.length > 0} onClick={() => setOpen(true)}>
              {on.length ? on.map(label).join(', ') : FACET_LABELS[facet]}<ChevronDown size={15} strokeWidth={2.4} className="-mr-1 opacity-60" />
            </Chip>
          )
        })}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Filters" footer={
        <>
          <Button kind="soft" disabled={!active} onClick={() => onChange({})}>Clear</Button>
          <Button className="flex-1" onClick={() => setOpen(false)}>Show {plural(count, 'dish', 'dishes')}</Button>
        </>
      }>
        {facets.map(({ facet, values }) => (
          <section key={facet} className="pb-6">
            <h3 className="pb-2.5 font-semibold">{FACET_LABELS[facet]}</h3>
            <div className="flex flex-wrap gap-x-2 gap-y-2.5">
              {values.map((v) => (
                <Chip key={v} on={!!filters[facet]?.includes(v)} onClick={() => onChange(toggleFilter(filters, facet, v))}>{label(v)}</Chip>
              ))}
            </div>
          </section>
        ))}
      </Sheet>
    </>
  )
}
