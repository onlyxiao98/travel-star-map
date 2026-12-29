import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { Check, GripVertical, X } from 'lucide-react'

type PhotoGridProps = {
  photos: string[]
  coverIndex: number
  onCover: (index: number) => void
  onRemove: (index: number) => void
  onReorder: (photos: string[], coverIndex: number) => void
  children: ReactNode
}

// Track original positions, not URLs: two photos can have identical contents.
function movePhoto(count: number, from: number, to: number) {
  const order = Array.from({ length: count }, (_, i) => i)
  order.splice(from, 1)
  order.splice(to, 0, from)
  return order
}

export function PhotoGrid({ photos, coverIndex, onCover, onRemove, onReorder, children }: PhotoGridProps) {
  const grid = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; from: number; x: number; y: number } | null>(null)
  const [preview, setPreview] = useState<{ order: number[]; to: number; x: number; y: number } | null>(null)

  function startDrag(event: PointerEvent<HTMLElement>, from: number) {
    if (drag.current || !event.isPrimary || event.button !== 0 || photos.length < 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, from, x: event.clientX, y: event.clientY }
  }

  function destination(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    if (x < 0 || x > bounds.width || y < 0 || y > bounds.height) return null
    // Include the gaps between tiles and the empty space at the end of the last row.
    const first = event.currentTarget.children[0].getBoundingClientRect()
    const second = event.currentTarget.children[1].getBoundingClientRect()
    const step = second.left - first.left
    const gap = step - first.width
    const columns = Math.round((bounds.width + gap) / step)
    const col = Math.floor((x + gap / 2) / step)
    const row = Math.floor((y + gap / 2) / step)
    return { x, y, to: Math.min(row * columns + col, photos.length - 1) }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || start.id !== event.pointerId) return
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) return
      // Transfer capture to the grid so releasing a drag won't click the cover radio.
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const target = destination(event)
    setPreview(target && { ...target, order: movePhoto(photos.length, start.from, target.to) })
  }

  function commit(from: number, to: number) {
    if (from === to || to < 0 || to >= photos.length) return
    const order = movePhoto(photos.length, from, to)
    onReorder(order.map(index => photos[index]), order.indexOf(coverIndex))
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || start.id !== event.pointerId) return
    drag.current = null
    setPreview(null)
    if (event.type === 'pointerup' && event.currentTarget.hasPointerCapture(event.pointerId)) {
      const target = destination(event)
      if (target) commit(start.from, target.to)
    }
  }

  function moveWithKeyboard(event: KeyboardEvent, from: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const to = from + (event.key === 'ArrowLeft' ? -1 : 1)
    commit(from, to)
    grid.current?.children[to]?.querySelector<HTMLButtonElement>('.photo-grip')?.focus()
  }

  return (
    <div
      ref={grid}
      className="photo-grid"
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) endDrag(event)
      }}
    >
      {photos.map((_, slot) => {
        const index = preview?.order[slot] ?? slot
        return (
          <div className={`photo-thumb${preview?.to === slot ? ' drop-target' : ''}`} key={slot}>
            <img src={photos[index]} alt={`预览 ${slot + 1}`} draggable={false} />
            <input
              className="cover-choice"
              type="radio"
              name="coverIndex"
              aria-label={`将第 ${slot + 1} 张照片设为封面`}
              checked={index === coverIndex}
              onChange={() => onCover(slot)}
              onPointerDown={event => {
                if (event.pointerType === 'mouse') startDrag(event, slot)
              }}
            />
            <span className="cover-badge" aria-hidden="true">
              {index === coverIndex ? <><Check size={12} />封面</> : '设为封面'}
            </span>
            {photos.length > 1 && (
              <button
                className="photo-grip"
                type="button"
                aria-label={`移动第 ${slot + 1} 张照片，可使用左右方向键`}
                title="拖动排序，或用左右方向键移动"
                onPointerDown={event => startDrag(event, slot)}
                onKeyDown={event => moveWithKeyboard(event, slot)}
              >
                <GripVertical size={16} />
              </button>
            )}
            <button type="button" aria-label={`删除第 ${slot + 1} 张照片`} onClick={() => onRemove(slot)}>
              <X size={13} />
            </button>
          </div>
        )
      })}
      {children}
      {preview && (
        <img
          className="photo-drag-preview"
          style={{ left: preview.x, top: preview.y }}
          src={photos[preview.order[preview.to]]}
          alt=""
        />
      )}
    </div>
  )
}
