import { useState, type ChangeEvent } from 'react'
import { addPhoto } from '../lib/photos'
import { Photo } from './Photo'
import { ActionRow } from './ui'

/** Rows for a group: the photo if there is one, and the ways to add or remove it. */
export function PhotoPicker({ photo, onChange }: { photo: string | null; onChange: (id: string | null) => void }) {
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
  const option = 'row tap relative cursor-pointer text-accent focus-within:outline-3 focus-within:-outline-offset-3 focus-within:outline-accent'
  return (
    <>
      {photo && <Photo id={photo} className="aspect-[16/10]" />}
      <label className={option}>{photo ? 'Take another photo' : 'Take a photo'}<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} /></label>
      <label className={option}>Choose from gallery<input type="file" accept="image/*" className="sr-only" data-testid="gallery" onChange={pick} /></label>
      {photo && <ActionRow danger onClick={() => onChange(null)}>Remove photo</ActionRow>}
      {state.busy && <p role="status" className="row text-muted">Compressing the photo</p>}
      {state.error && <p role="alert" className="row text-danger">{state.error}</p>}
    </>
  )
}
