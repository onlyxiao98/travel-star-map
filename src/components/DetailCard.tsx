import { Edit3, Images, MapPin, Trash2, X } from 'lucide-react'
import type { TravelSite } from '../types'
import { formatDate } from '../utils/date'

export function DetailCard({
  site,
  onClose,
  onEdit,
  onDelete,
  onPreview,
}: {
  site: TravelSite
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onPreview: (index: number) => void
}) {
  const cover = site.coverIndex ?? 0
  return (
    <div className="detail-content">
      <button className="detail-cover photo-preview-trigger" onClick={() => onPreview(cover)} aria-label={`查看${site.title}封面`}>
        <img src={site.photos[cover]} alt={site.title} />
        <span className="card-count"><Images size={14} /> {site.photos.length}</span>
      </button>
      <button className="close-detail" aria-label="关闭记忆档案" onClick={onClose}>
        <X size={18} />
      </button>
      <div className="detail-kicker">
        <span className="active-dot" /> 记忆档案
      </div>
      <h2>{site.title}</h2>
      <div className="detail-location">
        <MapPin size={15} /> {site.location}
        <span>·</span>
        {formatDate(site.visitedAt)}
      </div>
      <p>{site.description}</p>
      {site.photos.length > 1 && (
        <div className="photo-strip">
          {site.photos.map((photo, index) => index !== cover && (
            <button
              type="button"
              className="photo-preview-trigger"
              key={index}
              onClick={() => onPreview(index)}
              aria-label={`查看${site.title}第 ${index + 1} 张照片`}
            >
              <img src={photo} alt={`${site.title} ${index + 1}`} />
            </button>
          ))}
        </div>
      )}
      <div className="detail-actions">
        <button className="primary-button" onClick={onEdit}>
          <Edit3 size={15} /> 编辑故事
        </button>
        <button
          className="icon-button danger"
          onClick={onDelete}
          aria-label="删除站点"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  )
}
