import { useEffect, useMemo, useState } from 'react'
import { Compass, Edit3, ImagePlus, MapPin, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { createSite, deleteSite, listSites, updateSite } from './api'
import type { SiteInput, TravelSite } from './types'

const emptySite: SiteInput = { title: '', location: '', description: '', visitedAt: new Date().toISOString().slice(0, 10), photos: [] }
const starPositions = [
  { left: '18%', top: '24%' }, { left: '35%', top: '68%' }, { left: '54%', top: '31%' }, { left: '69%', top: '57%' }, { left: '82%', top: '22%' }, { left: '76%', top: '80%' }, { left: '27%', top: '46%' }
]

function formatDate(date: string) {
  if (!date) return '未记录日期'
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(date))
}

export default function App() {
  const [sites, setSites] = useState<TravelSite[]>([])
  const [selected, setSelected] = useState<TravelSite | null>(null)
  const [editing, setEditing] = useState<TravelSite | 'new' | null>(null)
  const [offline, setOffline] = useState(false)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listSites().then(result => { setSites(result.sites); setOffline(result.offline); setLoading(false) })
  }, [])

  const filteredSites = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return needle ? sites.filter(site => `${site.title} ${site.location} ${site.description}`.toLowerCase().includes(needle)) : sites
  }, [sites, query])

  async function handleSave(input: SiteInput) {
    if (editing === 'new') {
      const saved = await createSite(input)
      setSites(previous => [saved, ...previous])
      setSelected(saved)
    } else if (editing) {
      const saved = await updateSite(editing.id, input)
      setSites(previous => previous.map(site => site.id === saved.id ? saved : site))
      setSelected(saved)
    }
    setEditing(null)
  }

  async function handleDelete(site: TravelSite) {
    if (!window.confirm(`确定删除“${site.title}”吗？`)) return
    await deleteSite(site.id)
    setSites(previous => previous.filter(item => item.id !== site.id))
    setSelected(null)
  }

  return (
    <main className="app-shell">
      <div className="noise" />
      <header className="topbar">
        <div className="brand"><span className="brand-mark"><Sparkles size={16} /></span><span>我们去过的地方</span></div>
        <div className="top-actions">
          <div className="search-box"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索目的地" /></div>
          <button className="primary-button compact" onClick={() => setEditing('new')}><Plus size={17} /> 添加站点</button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> 旅行记忆 · {offline ? '本地模式' : '云端同步'}</div>
          <h1>把走过的路，<em>连成星河</em></h1>
          <p>每一次出发，都会在我们的宇宙里留下一颗星。</p>
        </div>
        <div className="stats"><div><strong>{sites.length.toString().padStart(2, '0')}</strong><span>个目的地</span></div><div><strong>{sites.reduce((total, site) => total + site.photos.length, 0)}</strong><span>张照片</span></div><div><strong>∞</strong><span>个故事</span></div></div>
      </section>

      <section className="map-layout">
        <div className="star-map">
          <div className="map-glow glow-one" /><div className="map-glow glow-two" />
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="map-label label-top">OUR LITTLE UNIVERSE <span>✦</span></div>
          {loading && <div className="map-loading">正在读取旅行星图…</div>}
          {!loading && filteredSites.length === 0 && <div className="map-loading">没有找到匹配的目的地</div>}
          {filteredSites.map((site, index) => {
            const position = starPositions[index % starPositions.length]
            return <button key={site.id} className={`star-node ${selected?.id === site.id ? 'active' : ''}`} style={position} onClick={() => setSelected(site)} aria-label={`查看${site.title}`}>
              <span className="star-core" /><span className="star-halo" /><span className="star-tooltip"><b>{site.title}</b><small>{site.location}</small></span>
            </button>
          })}
          <div className="map-legend"><span className="legend-star" /> 已记录的旅程 <span className="legend-line" /> 记忆轨迹</div>
        </div>

        <aside className={`detail-panel ${selected ? 'visible' : ''}`}>
          {selected ? <DetailCard site={selected} onClose={() => setSelected(null)} onEdit={() => setEditing(selected)} onDelete={() => handleDelete(selected)} /> : <EmptyState onAdd={() => setEditing('new')} />}
        </aside>
      </section>

      <section className="timeline">
        <div className="section-heading"><div><span className="eyebrow">THE JOURNAL</span><h2>我们的旅行足迹</h2></div><span className="count-label">{sites.length} 个站点</span></div>
        <div className="site-grid">
          {sites.map(site => <button className={`site-card ${selected?.id === site.id ? 'selected' : ''}`} key={site.id} onClick={() => setSelected(site)}>
            <div className="card-image"><img src={site.photos[0]} alt={site.title} /><span className="card-count">{site.photos.length} <ImagePlus size={13} /></span></div>
            <div className="card-copy"><span className="card-date">{formatDate(site.visitedAt)}</span><h3>{site.title}</h3><span className="card-location"><MapPin size={14} /> {site.location}</span></div>
          </button>)}
        </div>
      </section>

      {editing && <SiteEditor value={editing === 'new' ? null : editing} onCancel={() => setEditing(null)} onSave={handleSave} />}
    </main>
  )
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return <div className="empty-state"><div className="empty-icon"><Compass size={25} /></div><h3>选择一颗星星</h3><p>点击星图中的闪烁星点，<br />打开一段属于你们的旅程。</p><button className="text-button" onClick={onAdd}><Plus size={16} /> 添加第一段记忆</button></div>
}

function DetailCard({ site, onClose, onEdit, onDelete }: { site: TravelSite; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  return <div className="detail-content"><button className="close-detail" onClick={onClose}><X size={18} /></button><div className="detail-kicker"><span className="active-dot" /> 记忆档案</div><h2>{site.title}</h2><div className="detail-location"><MapPin size={15} /> {site.location}<span>·</span>{formatDate(site.visitedAt)}</div><p>{site.description}</p><div className="detail-actions"><button className="primary-button" onClick={onEdit}><Edit3 size={15} /> 编辑故事</button><button className="icon-button danger" onClick={onDelete} aria-label="删除站点"><Trash2 size={17} /></button></div><div className="photo-strip">{site.photos.slice(0, 6).map((photo, index) => <img key={`${photo}-${index}`} src={photo} alt={`${site.title} ${index + 1}`} />)}</div></div>
}

function SiteEditor({ value, onCancel, onSave }: { value: TravelSite | null; onCancel: () => void; onSave: (input: SiteInput) => Promise<void> }) {
  const [form, setForm] = useState<SiteInput>(value ? { title: value.title, location: value.location, description: value.description, visitedAt: value.visitedAt, photos: value.photos } : emptySite)
  const [photoUrl, setPhotoUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const canSave = form.title.trim() && form.location.trim() && form.photos.length >= 6 && form.photos.length <= 9
  const update = <K extends keyof SiteInput>(key: K, next: SiteInput[K]) => setForm(previous => ({ ...previous, [key]: next }))
  const addPhoto = () => { if (photoUrl.trim() && form.photos.length < 9) { update('photos', [...form.photos, photoUrl.trim()]); setPhotoUrl('') } }
  const onFiles = (files: FileList | null) => {
    if (!files) return
    Array.from(files).slice(0, 9 - form.photos.length).forEach(file => { const reader = new FileReader(); reader.onload = () => update('photos', [...form.photos, String(reader.result)]); reader.readAsDataURL(file) })
  }
  return <div className="modal-backdrop"><form className="editor-modal" onSubmit={async event => { event.preventDefault(); if (!canSave) return; setSaving(true); await onSave({ ...form, title: form.title.trim(), location: form.location.trim() }); setSaving(false) }}><div className="modal-heading"><div><span className="eyebrow">{value ? 'EDIT MEMORY' : 'NEW MEMORY'}</span><h2>{value ? '编辑旅行站点' : '记录一段新旅程'}</h2></div><button type="button" className="close-detail" onClick={onCancel}><X size={19} /></button></div><div className="form-grid"><label>标题<input value={form.title} onChange={event => update('title', event.target.value)} placeholder="例如：京都的秋日" /></label><label>地点<input value={form.location} onChange={event => update('location', event.target.value)} placeholder="例如：日本 · 京都" /></label><label>日期<input type="date" value={form.visitedAt} onChange={event => update('visitedAt', event.target.value)} /></label><label className="full">一句话介绍<textarea value={form.description} onChange={event => update('description', event.target.value)} rows={3} placeholder="写下你们最想记住的片段…" /></label></div><div className="photo-field"><div className="photo-field-heading"><label>旅行照片 <span>（需要 6–9 张）</span></label><small>{form.photos.length}/9</small></div><div className="photo-grid">{form.photos.map((photo, index) => <div className="photo-thumb" key={`${photo}-${index}`}><img src={photo} alt={`预览 ${index + 1}`} /><button type="button" onClick={() => update('photos', form.photos.filter((_, photoIndex) => photoIndex !== index))}><X size={13} /></button></div>)}{form.photos.length < 9 && <label className="upload-tile"><ImagePlus size={19} /><span>上传图片</span><input type="file" accept="image/*" multiple onChange={event => onFiles(event.target.files)} /></label>}</div><div className="url-add"><input value={photoUrl} onChange={event => setPhotoUrl(event.target.value)} placeholder="或粘贴图片 URL" /><button type="button" onClick={addPhoto} disabled={!photoUrl.trim() || form.photos.length >= 9}><Plus size={16} /> 添加</button></div></div><div className="modal-footer"><span className={form.photos.length >= 6 ? 'valid' : 'invalid'}>{form.photos.length >= 6 ? '✓ 可以保存' : `还需要 ${6 - form.photos.length} 张照片`}</span><div><button type="button" className="secondary-button" onClick={onCancel}>取消</button><button type="submit" className="primary-button" disabled={!canSave || saving}>{saving ? '保存中…' : '保存站点'}</button></div></div></form></div>
}
