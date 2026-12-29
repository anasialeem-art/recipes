import { usePhoto } from '../lib/photos'

/** A photo the owner added. Dishes without one simply show nothing here. */
export function Photo({ id, className = '' }: { id: string; className?: string }) {
  const url = usePhoto(id)
  return <div className={`overflow-hidden bg-fill ${className}`}>{url && <img src={url} alt="" className="size-full object-cover" />}</div>
}
