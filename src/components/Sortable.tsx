import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { ReactNode } from 'react'

/** Vertical list that is reordered by dragging the handle of a row. */
export function Sortable<T>({ items, keyOf, onChange, render, label }: {
  items: T[]; keyOf: (t: T) => string; onChange: (items: T[]) => void; render: (item: T, handle: ReactNode, index: number) => ReactNode; label: string
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const keys = items.map(keyOf)
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onChange(arrayMove(items, keys.indexOf(String(active.id)), keys.indexOf(String(over.id))))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={keys} strategy={verticalListSortingStrategy}>
        {items.map((it, i) => <Item key={keys[i]} id={keys[i]} label={`${label} ${i + 1}`}>{(h) => render(it, h, i)}</Item>)}
      </SortableContext>
    </DndContext>
  )
}

function Item({ id, label, children }: { id: string; label: string; children: (handle: ReactNode) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const handle = (
    <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move ${label}`} className="grid h-12 w-9 shrink-0 cursor-grab touch-none place-items-center text-muted"><GripVertical size={22} /></button>
  )
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={isDragging ? 'relative z-10 opacity-90' : ''}>{children(handle)}</div>
  )
}
