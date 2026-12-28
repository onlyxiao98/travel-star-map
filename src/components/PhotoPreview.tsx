import { Dialog } from '@mui/material'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { TravelSite } from '../types'

export function PhotoPreview({ site, index, onChange, onClose }: {
  site: TravelSite
  index: number
  onChange: (index: number) => void
  onClose: () => void
}) {
  const count = site.photos.length
  const move = (offset: number) => onChange((index + offset + count) % count)

  return (
    <Dialog
      open
      onClose={onClose}
      aria-label={`${site.title}照片预览`}
      maxWidth={false}
      className="photo-dialog"
      onKeyDown={(event) => {
        if (count < 2) return
        if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
        if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
      }}
    >
      <div className="photo-viewer">
        <button className="photo-viewer-close" onClick={onClose} aria-label="关闭图片预览"><X size={22} /></button>
        {count > 1 && <button className="photo-viewer-arrow previous" onClick={() => move(-1)} aria-label="上一张照片"><ChevronLeft size={28} /></button>}
        <img src={site.photos[index]} alt={`${site.title} 第 ${index + 1} 张照片`} />
        {count > 1 && <button className="photo-viewer-arrow next" onClick={() => move(1)} aria-label="下一张照片"><ChevronRight size={28} /></button>}
        <div className="photo-viewer-caption">{site.title} · {index + 1} / {count}</div>
      </div>
    </Dialog>
  )
}
