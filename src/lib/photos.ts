import { useEffect, useState } from 'react'
import { db } from './db'
import { uid } from './util'

const FULL_PX = 1600
const THUMB_PX = 480

async function resize(img: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * k)
  canvas.height = Math.round(img.height * k)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not compress the photo.'))), 'image/webp', quality))
}

/** Compresses a picked photo, stores it and returns its id. The original is not kept. */
export async function addPhoto(file: Blob): Promise<string> {
  let img: ImageBitmap
  try {
    img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('This file could not be read as a photo.')
  }
  const [full, thumb] = [await resize(img, FULL_PX, 0.8), await resize(img, THUMB_PX, 0.75)]
  img.close()
  const id = uid()
  await db.photos.add({ id, full, thumb, createdAt: Date.now() })
  return id
}

/** Every photo id mentioned anywhere in some plain data. */
function collectPhotoIds(value: unknown, out: Set<string>) {
  if (Array.isArray(value)) value.forEach((v) => collectPhotoIds(v, out))
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) k === 'photo' && typeof v === 'string' ? out.add(v) : collectPhotoIds(v, out)
}

/** Deletes photos that no dish, log entry or draft refers to. Runs at startup only, when no form is open. */
export async function removeUnusedPhotos(): Promise<void> {
  await db.transaction('rw', db.photos, db.dishes, db.drafts, async () => {
    const used = new Set<string>()
    collectPhotoIds(await db.dishes.toArray(), used)
    collectPhotoIds(await db.drafts.toArray(), used)
    // Fresh photos are skipped: a form in another window may not have saved its draft yet.
    const before = Date.now() - 3600_000
    await db.photos.filter((p) => !used.has(p.id) && p.createdAt < before).delete()
  })
}

// A photo never changes once stored, so thumbnail URLs can be kept for the session.
const thumbs = new Map<string, string>()
export const forgetThumbs = () => { thumbs.forEach((u) => URL.revokeObjectURL(u)); thumbs.clear() }

export function usePhoto(id: string | null, size: 'full' | 'thumb'): string | null {
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null)
  useEffect(() => {
    if (!id || (size === 'thumb' && thumbs.has(id))) return
    let url: string | undefined
    let gone = false
    db.photos.get(id).then((p) => {
      if (!p || gone) return
      url = URL.createObjectURL(p[size])
      if (size === 'thumb') thumbs.set(id, url)
      setLoaded({ id, url })
    })
    return () => {
      gone = true
      if (url && size === 'full') URL.revokeObjectURL(url)
    }
  }, [id, size])
  if (!id) return null
  if (size === 'thumb' && thumbs.has(id)) return thumbs.get(id)!
  return loaded?.id === id ? loaded.url : null
}
