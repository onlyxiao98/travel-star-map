import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Camera, ImagePlus, LayoutGrid, List, MapPin, Plus, Search, X } from 'lucide-react'
import { createSite, deleteSite, listSites, updateSite } from './api'
import { BackgroundMusic } from './components/BackgroundMusic'
import { DetailCard } from './components/DetailCard'
import { EmptyState } from './components/EmptyState'
import { SiteGlobe } from './components/SiteGlobe'
import { PhotoPreview } from './components/PhotoPreview'
import type { SiteInput, TravelSite } from './types'
import { formatDate } from './utils/date'
import { deleteDraft } from './utils/draft'

const SiteEditor = lazy(() => import('./components/SiteEditor').then(({ SiteEditor }) => ({ default: SiteEditor })))

export default function App() {
  const [sites, setSites] = useState<TravelSite[]>([])
  const [selected, setSelected] = useState<TravelSite | null>(null)
  const [editing, setEditing] = useState<TravelSite | 'new' | null>(null)
  const detail = useRef<HTMLElement>(null)
  const [listView, setListView] = useState(false)
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState<{ site: TravelSite; index: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    const intro = document.getElementById('intro')
    const root = document.getElementById('root')
    if (!intro || !root?.hasAttribute('inert')) return

    // Count bundle download time towards the intro; don't block the UI on a slow API.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const deadline = loading ? 4000 : reducedMotion ? 0 : 1200
    const timer = window.setTimeout(() => {
      root.removeAttribute('inert')
      intro.style.pointerEvents = 'none'
      intro.animate(
        [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.06)' }],
        { duration: reducedMotion ? 0 : 440, easing: 'ease-in-out' },
      ).finished.then(() => intro.remove())
    }, Math.max(0, deadline - performance.now()))

    return () => window.clearTimeout(timer)
  }, [loading])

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
        setQuery('')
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
        setQuery('')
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

  function showSite(site: TravelSite) {
    setSelected(site)
    // The selected card can be taller than the illustration on small screens.
    requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      detail.current?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' })
    })
  }

  const photoCount = sites.reduce((total, site) => total + site.photos.length, 0)

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" />我们去过的地方
        </div>
        <div className="top-actions">
          <div className="search-box">
            <label htmlFor="site-search"><Search size={16} /></label>
            <input id="site-search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setSelected(null)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') { setQuery(''); event.currentTarget.blur() }
              }}
              placeholder="搜索目的地"
              aria-label="搜索目的地"
            />
            {query && <button type="button" aria-label="清空搜索" onClick={() => setQuery('')}><X size={15} /></button>}
          </div>
          <BackgroundMusic />
          <button className="primary-button compact" onClick={() => setEditing('new')}>
            <Plus size={17} /> 添加站点
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className={`eyebrow sync ${apiError ? 'offline' : ''}`} title={apiError}>
            <span className="status-dot" /> 旅行记忆 · {apiError ? '同步失败' : loading ? '正在同步' : '云端同步'}
          </div>
          <h1>把走过的路，<em>连成星河</em></h1>
          <p>每一次出发，都会在我们的宇宙里留下一颗星。</p>
        </div>
        <div className="stats">
          <div>
            <strong><MapPin />{String(sites.length).padStart(2, '0')}</strong>
            <span>个目的地</span>
          </div>
          <div>
            <strong><Camera />{String(photoCount).padStart(2, '0')}</strong>
            <span>张照片</span>
          </div>
          <div>
            <strong><BookOpen />∞</strong>
            <span>个故事</span>
          </div>
        </div>
      </section>

      <section className="map-layout">
        <SiteGlobe
          sites={filteredSites}
          selectedId={selected?.id}
          onSelect={showSite}
          message={loading ? '正在读取旅行星图…' : apiError ? '旅行记忆同步失败' :
            query.trim() && !filteredSites.length ? '没有找到匹配的目的地' : ''}
        />
        <aside ref={detail} className={`detail-panel ${selected ? 'visible' : ''}`}>
          {selected ? (
            <DetailCard
              key={selected.id}
              site={selected}
              onClose={() => setSelected(null)}
              onEdit={() => setEditing(selected)}
              onDelete={() => handleDelete(selected)}
              onPreview={(index) => setPreview({ site: selected, index })}
            />
          ) : (
            <EmptyState hasSites={sites.length > 0} onAdd={() => setEditing('new')} />
          )}
        </aside>
      </section>

      <section className="timeline">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE JOURNAL</span>
            <h2>我们的旅行足迹</h2>
          </div>
          <div className="view-switch">
            <span className="count-label">{filteredSites.length} 个站点</span>
            <button aria-label="网格视图" aria-pressed={!listView} onClick={() => setListView(false)}><LayoutGrid size={17} /></button>
            <button aria-label="列表视图" aria-pressed={listView} onClick={() => setListView(true)}><List size={18} /></button>
          </div>
        </div>
        {!loading && !filteredSites.length && (
          <p className="timeline-message" role="status">
            {apiError ? `同步失败：${apiError}` : query.trim() ? '没有找到匹配的目的地' : '添加站点后，旅行足迹会显示在这里。'}
          </p>
        )}
        <div className={`site-grid ${listView ? 'list-view' : ''}`}>
          {filteredSites.map((site) => (
            <div
              className={`site-card ${selected?.id === site.id ? 'selected' : ''}`}
              key={site.id}
            >
              <button className="card-image" type="button" onClick={() => setPreview({ site, index: site.coverIndex ?? 0 })} aria-label={`查看${site.title}的照片`}>
                <img src={site.photos[site.coverIndex ?? 0]} alt={site.title} />
                <span className="card-count">
                  {site.photos.length} <ImagePlus size={13} />
                </span>
              </button>
              <button className="card-copy" type="button" onClick={() => showSite(site)}>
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
        <Suspense fallback={<div className="modal-backdrop" role="status">正在打开旅行记录…</div>}>
          <SiteEditor
            value={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSave={handleSave}
          />
        </Suspense>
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
