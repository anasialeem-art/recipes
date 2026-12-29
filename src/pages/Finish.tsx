import { useEffect, useMemo, useState } from 'react'
import { PhotoPicker } from '../components/PhotoPicker'
import { StarPicker } from '../components/Stars'
import { Bdi, Button, NotFound, TopBar } from '../components/ui'
import { finishCooking } from '../lib/cooking'
import { useData } from '../lib/data'
import { db } from '../lib/db'
import { useDraft } from '../lib/drafts'
import { back } from '../lib/router'
import type { Dish } from '../lib/types'
import { localDate, uid } from '../lib/util'
import { Labeled } from './Editor'

interface FinishForm { rating: number | null; note: string; photo: string | null; date: string; asDishPhoto: boolean }

/** Kept as a draft, because Android can close the app while the camera is open. */
export function FinishPage({ id }: { id: string }) {
  const dish = useData().dishMap.get(id)
  const [initial, setInitial] = useState<FinishForm | null>(null)
  useEffect(() => {
    db.drafts.get(`finish:${id}`).then((d) => setInitial((d?.data as FinishForm) ?? { rating: null, note: '', photo: null, date: localDate(), asDishPhoto: !dish?.photo }))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!dish) return <NotFound />
  return initial && <FinishFormView dish={dish} initial={initial} />
}

function FinishFormView({ dish, initial }: { dish: Dish; initial: FinishForm }) {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (c: Partial<FinishForm>) => setForm((f) => ({ ...f, ...c }))
  const empty = !form.rating && !form.note.trim() && !form.photo
  const { finish } = useDraft(`finish:${dish.id}`, useMemo(() => (empty ? null : form), [form, empty]))

  const save = async () => {
    setSaving(true)
    try {
      await finishCooking(dish.id, { id: uid(), date: form.date || localDate(), rating: form.rating, note: form.note.trim(), photo: form.photo }, form.asDishPhoto)
      await finish()
      back(`/dish/${dish.id}`)
    } catch (e) {
      setSaving(false)
      setError(`Saving failed: ${e instanceof Error ? e.message : e}`)
    }
  }

  return (
    <>
      <TopBar title="Finish cooking" backTo={`/dish/${dish.id}`} />
      <main className="space-y-7 px-4 pt-2 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <p className="text-2xl font-bold"><Bdi>{dish.name}</Bdi></p>
        <section><h2 className="pb-1 text-lg font-bold">How was it?</h2><StarPicker value={form.rating} onChange={(rating) => set({ rating })} /></section>
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Photo</h2>
          <PhotoPicker photo={form.photo} look={dish.titleId} onChange={(photo) => set({ photo })} />
          {form.photo && (
            <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="size-6 accent-[var(--accent)]" checked={form.asDishPhoto} onChange={(e) => set({ asDishPhoto: e.target.checked })} />Use as the photo of this dish</label>
          )}
        </section>
        <Labeled text="Note for next time"><textarea dir="auto" className="field field-sizing-content min-h-28" value={form.note} onChange={(e) => set({ note: e.target.value })} /></Labeled>
        <Labeled text="Date"><input type="date" className="field" max={localDate()} value={form.date} onChange={(e) => set({ date: e.target.value })} /></Labeled>
        {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
        <Button className="min-h-15! w-full" disabled={saving} onClick={save}>Save to cook log</Button>
      </main>
    </>
  )
}
