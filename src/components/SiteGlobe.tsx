import { memo, useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, Mouse, Pause, Plane, Play, RotateCcw } from 'lucide-react'
import type { TravelSite } from '../types'
import { Earth } from './Earth'

const radiansPerSecond = 1 / 30
const goldenAngle = Math.PI * (3 - Math.sqrt(5))
const colors = ['#ffd384', '#83fff3', '#ffa4cc', '#cfb3ff', '#97ceff']

const FlightPath = memo(function FlightPath({ front }: { front: boolean }) {
  return (
    <svg className="flight-path" viewBox="-200 -200 400 400" fill="none" aria-hidden="true">
      <g transform="rotate(-22)">
        {front ? <>
          <path d="M-306 0a306 94 0 0 0 612 0" stroke="#b0cdff" strokeOpacity=".56" strokeWidth=".85" />
          <path d="M183 82Q299 55 308 8" stroke="#f8faff" strokeWidth="1.4" strokeDasharray="4 5" />
          <Plane x="292" y="-15" size="28" strokeWidth="1" color="#e5ecff" fill="#cfdaff" className="flight-plane" />
          <circle cx="-238" cy="59" r="3" fill="#edeeff" />
        </> : <>
          <ellipse rx="262" ry="131" transform="rotate(52)" stroke="#afbaff" strokeOpacity=".28" strokeWidth=".8" />
          <path d="M-306 0a306 94 0 0 1 612 0" stroke="#b9cfff" strokeOpacity=".45" strokeWidth="1" strokeDasharray="3 5" />
          <circle cx="-267" cy="-46" r="2.5" fill="#a9b6ff" />
        </>}
      </g>
    </svg>
  )
})

export function SiteGlobe({ sites, selectedId, message, onSelect }: {
  sites: TravelSite[]
  selectedId?: string
  message: string
  onSelect: (site: TravelSite) => void
}) {
  const map = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; start: number; angle: number }>()
  const [angle, setAngle] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(map.current!)
    const onFullscreen = () => setExpanded(document.fullscreenElement === map.current)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      observer.disconnect()
      document.removeEventListener('fullscreenchange', onFullscreen)
    }
  }, [])

  useEffect(() => {
    if (!playing || hovered || focused || !visible) return
    let previous = performance.now()
    let frame: number
    const rotate = (now: number) => {
      // Don't catch up with a large jump after a background tab resumes.
      const elapsed = Math.min(50, Math.max(0, now - previous))
      previous = now
      if (!document.hidden && !drag.current) {
        setAngle((current) => current + radiansPerSecond * elapsed / 1000)
      }
      frame = requestAnimationFrame(rotate)
    }
    frame = requestAnimationFrame(rotate)
    return () => cancelAnimationFrame(frame)
  }, [playing, hovered, focused, visible])

  const fullscreenLabel = expanded ? '退出全屏' : '全屏查看星图'
  const playLabel = playing ? '暂停旋转' : '自动旋转'

  return (
    <div className="star-map" ref={map}>
      <div className="map-label"><span>✦</span> OUR LITTLE UNIVERSE</div>
      <div className="globe-scene"
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button')) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { id: event.pointerId, start: event.clientX, angle }
        }}
        onPointerMove={(event) => {
          const origin = drag.current
          if (origin?.id !== event.pointerId) return
          setAngle(origin.angle + (event.clientX - origin.start) * 5 / event.currentTarget.clientWidth)
        }}
        onLostPointerCapture={() => { drag.current = undefined }}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
        <div className="globe-ball">
          <FlightPath front={false} />
          <div className="globe-surface"><Earth angle={angle} /></div>
          <FlightPath front />
          {sites.map((site, index) => {
            // TravelSite stores names rather than geographic coordinates. Spread
            // the memory stars evenly across the sphere, not as geocoded pins.
            const y = sites.length === 1 ? .16 : .86 * (1 - (2 * index + 1) / sites.length)
            const ring = Math.sqrt(1 - y*y)
            const longitude = index * goldenAngle + .28 + angle
            const x = Math.sin(longitude) * ring
            const depth = Math.cos(longitude) * ring
            const active = selectedId === site.id
            return (
              <button key={site.id} type="button"
                className={`globe-site ${sites.length > 10 && depth < 0 ? 'distant' : ''}`}
                style={{
                  top: `${50 - y * 49}%`,
                  // Move the star and label together, preserving fractional pixels.
                  transform: `translate3d(calc(${x * 49}cqw - 50%), -50%, 0)`,
                  opacity: active ? 1 : .82 + depth * .18,
                  zIndex: active ? 105 : Math.round((depth + 1) * 50) + 1,
                  color: colors[index % colors.length],
                }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onClick={() => {
                  if (expanded) void document.exitFullscreen()
                  onSelect(site)
                }}
                aria-label={`查看${site.title}，${site.location}`} aria-pressed={active}>
                <span className="globe-dot" aria-hidden="true">
                  <svg viewBox="-12 -12 24 24" fill="currentColor">
                    <path d="M0-12Q1-1 11 0Q1 1 0 12Q-1 1-11 0Q-1-1 0-12Z" />
                    <circle r="2.5" fill="white" />
                  </svg>
                </span>
                <span className="globe-site-name">{site.title}</span>
              </button>
            )
          })}
        </div>
      </div>
      {message && <div className="map-loading" role="status">{message}</div>}
      {document.fullscreenEnabled && (
        <button className="map-tool fullscreen" aria-label={fullscreenLabel} title={fullscreenLabel}
          onClick={() => expanded ? document.exitFullscreen() : map.current?.requestFullscreen()}>
          {expanded ? <Minimize /> : <Maximize />}
        </button>
      )}
      <div className="map-legend"><Mouse size={15} />拖动旋转{sites.length > 0 && <><span />点击星点查看记忆</>}</div>
      <div className="map-controls">
        <button className="map-tool" onClick={() => setPlaying(!playing)} aria-label={playLabel} title={playLabel}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button className="map-tool" aria-label="重置视角" title="重置视角" onClick={() => setAngle(0)}><RotateCcw /></button>
      </div>
    </div>
  )
}
