import { useEffect, useMemo, useState } from 'react'
import { ImagePlus, MapPin, Plus, Search, Sparkles } from 'lucide-react'
import { createSite, deleteSite, listSites, updateSite } from './api'
import { BackgroundMusic } from './components/BackgroundMusic'
import { DetailCard } from './components/DetailCard'
import { EmptyState } from './components/EmptyState'
import { SiteEditor } from './components/SiteEditor'
import { SiteGlobe } from './components/SiteGlobe'
import { PhotoPreview } from './components/PhotoPreview'
import type { SiteInput, TravelSite } from './types'
import { formatDate } from './utils/date'
import { deleteDraft } from './utils/draft'

export default function App() {
  const [sites, setSites] = useState<TravelSite[]>([])
  const [selected, setSelected] = useState<TravelSite | null>(null)
  const [editing, setEditing] = useState<TravelSite | 'new' | null>(null)
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState<{ site: TravelSite; index: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    listSites()
      .then((result) => {
        setSites(result)
        setLoading(false)
      })
      .catch((error) => {
        setApiError(
          error instanceof Error ? error.message : '无法连接 MongoDB API',
        )
        setLoading(false)
      })
  }, [])

  const filteredSites = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return needle
      ? sites.filter((site) =>
          `${site.title} ${site.location} ${site.description}`
            .toLowerCase()
            .includes(needle),
        )
      : sites
  }, [sites, query])

  async function handleSave(input: SiteInput) {
    try {
      if (editing === 'new') {
        const saved = await createSite(input)
        setSites((previous) => [saved, ...previous])
        setSelected(saved)
        try {
          await deleteDraft()
        } catch {
          window.alert('站点已保存，但本机草稿删除失败；下次添加站点时请手动删除草稿。')
        }
      } else if (editing) {
        const saved = await updateSite(editing.id, input)
        setSites((previous) =>
          previous.map((site) => (site.id === saved.id ? saved : site)),
        )
        setSelected(saved)
      }
      setEditing(null)
    } catch (error) {
      throw error instanceof Error ? error : new Error('保存站点失败')
    }
  }

  async function handleDelete(site: TravelSite) {
    if (!window.confirm(`确定删除“${site.title}”吗？`)) return
    try {
      await deleteSite(site.id)
      setSites((previous) => previous.filter((item) => item.id !== site.id))
      setSelected(null)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '删除站点失败')
    }
  }

  return (
    <main className="app-shell">
      <div className="noise" />
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Sparkles size={16} />
          </span>
          <span>我们去过的地方</span>
        </div>
        <div className="top-actions">
          <BackgroundMusic />
          <div className="search-box">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索目的地"
            />
          </div>
          <button
            className="primary-button compact"
            onClick={() => setEditing('new')}
          >
            <Plus size={17} /> 添加站点
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="status-dot" /> 旅行记忆 ·{' '}
            {apiError ? 'MongoDB 连接失败' : '云端同步'}
          </div>
          <h1>
            把走过的路，<em>连成星河</em>
          </h1>
          <p>每一次出发，都会在我们的宇宙里留下一颗星。</p>
        </div>
        <div className="stats">
          <div>
            <strong>{sites.length.toString().padStart(2, '0')}</strong>
            <span>个目的地</span>
          </div>
          <div>
            <strong>
              {sites.reduce((total, site) => total + site.photos.length, 0)}
            </strong>
            <span>张照片</span>
          </div>
          <div>
            <strong>∞</strong>
            <span>个故事</span>
          </div>
        </div>
      </section>

      <section className="map-layout">
        <div className="star-map">
          <div className="star-dust dust-one" />
          <div className="star-dust dust-two" />
          <div className="shooting-star shooting-star-one" />
          <div className="shooting-star shooting-star-two" />
          <div className="shooting-star shooting-star-three" />
          <div className="shooting-star shooting-star-four" />
          <div className="shooting-star shooting-star-five" />
          <div className="shooting-star shooting-star-six" />
          <div className="map-label label-top">
            OUR LITTLE UNIVERSE <span>✦</span>
          </div>
          {loading && <div className="map-loading">正在读取旅行星图…</div>}
          {!loading && apiError && (
            <div className="map-loading map-error">
              MongoDB API 连接失败：{apiError}
            </div>
          )}
          {!loading && !apiError && filteredSites.length === 0 && (
            <div className="map-loading">没有找到匹配的目的地</div>
          )}
          <SiteGlobe sites={filteredSites} selectedId={selected?.id} onSelect={setSelected} />
          <div className="map-legend">
            <span className="legend-star" /> 每颗星都是一段旅程
          </div>
        </div>

        <aside className={`detail-panel ${selected ? 'visible' : ''}`}>
          {selected ? (
            <DetailCard
              site={selected}
              onClose={() => setSelected(null)}
              onEdit={() => setEditing(selected)}
              onDelete={() => handleDelete(selected)}
              onPreview={(index) => setPreview({ site: selected, index })}
            />
          ) : (
            <EmptyState onAdd={() => setEditing('new')} />
          )}
        </aside>
      </section>

      <section className="timeline">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE JOURNAL</span>
            <h2>我们的旅行足迹</h2>
          </div>
          <span className="count-label">{sites.length} 个站点</span>
        </div>
        <div className="site-grid">
          {sites.map((site) => (
            <div
              className={`site-card ${selected?.id === site.id ? 'selected' : ''}`}
              key={site.id}
            >
              <button className="card-image" type="button" onClick={() => setPreview({ site, index: 0 })} aria-label={`查看${site.title}的照片`}>
                <img src={site.photos[0]} alt={site.title} />
                <span className="card-count">
                  {site.photos.length} <ImagePlus size={13} />
                </span>
              </button>
              <button className="card-copy" type="button" onClick={() => setSelected(site)}>
                <span className="card-date">{formatDate(site.visitedAt)}</span>
                <h3>{site.title}</h3>
                <span className="card-location">
                  <MapPin size={14} /> {site.location}
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {editing && (
        <SiteEditor
          value={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
      {preview && (
        <PhotoPreview
          site={preview.site}
          index={preview.index}
          onChange={(index) => setPreview((current) => current && { ...current, index })}
          onClose={() => setPreview(null)}
        />
      )}
    </main>
  )
}
