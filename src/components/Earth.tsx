import { useEffect, useRef } from 'react'

const textureUrl = new URL('../assets/earth.webp', import.meta.url).href

// Inverse orthographic projection, with the camera tilted towards the northern
// hemisphere. Only the longitude offset changes as the globe turns.
function project(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const { width, height } = image
  const source = document.createElement('canvas')
  source.width = width
  source.height = height
  const context = source.getContext('2d')!
  context.drawImage(image, 0, 0)
  const pixels = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer)
  const size = canvas.width
  const screen = canvas.getContext('2d')!
  const frame = screen.createImageData(size, size)
  const output = new Uint32Array(frame.data.buffer)
  const lookup = new Int32Array(size * size)
  const tilt = 23 * Math.PI / 180
  const sin = Math.sin(tilt)
  const cos = Math.cos(tilt)
  const scale = width / (2 * Math.PI)
  for (let i = 0; i < lookup.length; i++) {
    const x = (i % size + 0.5) * 2 / size - 1
    const y = 1 - (Math.floor(i / size) + 0.5) * 2 / size
    const z = Math.sqrt(1 - x*x - y*y)
    if (Number.isNaN(z)) { lookup[i] = -1; continue }
    const lat = Math.asin(y * cos + z * sin)
    const lon = Math.atan2(x, z * cos - y * sin)
    lookup[i] = Math.floor(height / 2 - lat * scale) * width + Math.floor(width / 2 + lon * scale)
  }

  let previous = -1
  return (angle: number) => {
    const offset = (Math.round(width * 108 / 360 - angle * scale) % width + width) % width
    if (offset === previous) return
    previous = offset
    for (let i = 0; i < lookup.length; i++) {
      const index = lookup[i]
      if (index < 0) continue
      const wrap = index % width + offset >= width
      output[i] = pixels[index + offset - (wrap ? width : 0)]
    }
    screen.putImageData(frame, 0, 0)
  }
}

export function Earth({ angle }: { angle: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const draw = useRef<(angle: number) => void>()
  const current = useRef(angle)
  useEffect(() => {
    const image = new Image()
    image.onload = () => {
      if (!canvas.current) return
      draw.current = project(canvas.current, image)
      draw.current(current.current)
    }
    image.src = textureUrl
    return () => { image.onload = null }
  }, [])

  useEffect(() => {
    current.current = angle
    draw.current?.(angle)
  }, [angle])

  return <canvas width="800" height="800" ref={canvas} aria-hidden="true" />
}
