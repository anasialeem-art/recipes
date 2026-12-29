import { Camera, Images, Trash2 } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { addPhoto } from '../lib/photos'
import { Picture } from './Picture'
import { Button, IconButton } from './ui'

export function PhotoPicker({ photo, look, onChange }: { photo: string | null; look: string; onChange: (id: string | null) => void }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({})
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setState({ busy: true })
    try {
      onChange(await addPhoto(file))
      setState({})
    } catch (err) {
      setState({ error: err instanceof Error ? err.message : 'The photo could not be saved.' })
    }
  }
  const option = 'btn press flex-1 cursor-pointer bg-surface-2 px-3! focus-within:outline-3 focus-within:outline-accent'
  return (
    <div className="space-y-3">
      {photo && (
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl">
          <Picture photo={photo} look={look} size="full" />
          <IconButton label="Remove photo" className="absolute! top-2 right-2 bg-surface text-danger" onClick={() => onChange(null)}><Trash2 size={20} /></IconButton>
        </div>
      )}
      <div className="flex gap-3">
        <label className={option}><Camera size={21} />Camera<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} /></label>
        <label className={option}><Images size={21} />Gallery<input type="file" accept="image/*" className="sr-only" data-testid="gallery" onChange={pick} /></label>
      </div>
      {state.busy && <p role="status" className="text-muted">Compressing the photo</p>}
      {state.error && <p role="alert" className="font-semibold text-danger">{state.error}</p>}
      {state.error && <Button kind="plain" onClick={() => setState({})}>OK</Button>}
    </div>
  )
}
