import { useEffect, useState } from 'react'
import type { TravelSite } from '../types'

const colors = ['#76d7d3', '#f2abaf', '#f0d17f', '#a99bd8', '#8bb8e8']
const goldenAngle = Math.PI * (3 - Math.sqrt(5))

export function SiteGlobe({ sites, selectedId, onSelect }: {
  sites: TravelSite[]
  selectedId?: string
  onSelect: (site: TravelSite) => void
}) {
  const [angle, setAngle] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let previous = 0
    const animate = (time: number) => {
      if (previous && !paused && !reducedMotion.matches && !document.hidden) {
        const delta = Math.min(time - previous, 50)
        setAngle((current) => (current + delta * 0.00013) % (2 * Math.PI))
      }
      previous = time
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [paused])

  // Project a spherical grid with the same rotation used by the site markers.
  const gridPaths = (back: boolean) => {
    const paths: string[] = []
    const addLine = (point: (step: number) => [number, number, number]) => {
      let path = ''
      for (let step = 0; step <= 120; step++) {
        const [x, y, depth] = point(step / 120)
        if (back ? depth < 0 : depth >= 0) {
          path += `${path && path[path.length - 1] !== ' ' ? ' L' : 'M'}${50 + x * 46},${50 - y * 46}`
        } else if (path && path[path.length - 1] !== ' ') {
          path += ' '
        }
      }
      paths.push(path)
    }
    for (let longitude = 0; longitude < Math.PI * 2; longitude += Math.PI / 6) {
      addLine((step) => {
        const latitude = -Math.PI / 2 + step * Math.PI
        return [Math.sin(longitude + angle) * Math.cos(latitude), Math.sin(latitude), Math.cos(longitude + angle) * Math.cos(latitude)]
      })
    }
    for (let latitude = -Math.PI / 3; latitude <= Math.PI / 3 + 0.01; latitude += Math.PI / 6) {
      addLine((step) => {
        const longitude = step * Math.PI * 2 + angle
        return [Math.sin(longitude) * Math.cos(latitude), Math.sin(latitude), Math.cos(longitude) * Math.cos(latitude)]
      })
    }
    return paths
  }

  return (
    <div className="globe-scene" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
      <div className="globe-ball">
      <div className="globe-surface" aria-hidden="true" />
      <svg className="globe-grid" viewBox="0 0 100 100" aria-hidden="true">
        <g className="globe-grid-back">{gridPaths(true).map((path, index) => <path key={index} d={path} />)}</g>
        <g className="globe-grid-front">{gridPaths(false).map((path, index) => <path key={index} d={path} />)}</g>
      </svg>
      {sites.map((site, index) => {
        // Distribute points over a sphere and project its rotating surface onto the screen.
        const y = 1 - (2 * (index + 0.5)) / sites.length
        const ring = Math.sqrt(1 - y * y)
        const longitude = index * goldenAngle + angle
        const x = Math.sin(longitude) * ring
        const depth = Math.cos(longitude) * ring
        const scale = 0.76 + (depth + 1) * 0.17
        return (
          <button
            key={site.id}
            type="button"
            className={`globe-site ${selectedId === site.id ? 'active' : ''}`}
            style={{
              left: `${50 + x * 46}%`,
              top: `${50 - y * 46}%`,
              opacity: 0.48 + (depth + 1) * 0.26,
              transform: `translate(-50%, -50%) scale(${scale})`,
              zIndex: Math.round((depth + 1) * 50) + 1,
              color: colors[index % colors.length],
            }}
            onClick={() => onSelect(site)}
            aria-label={`查看${site.title}，${site.location}`}
            aria-pressed={selectedId === site.id}
          >
            <span className="globe-dot" />
            <span className="globe-site-name">{site.title}</span>
          </button>
        )
      })}
      </div>
    </div>
  )
}
