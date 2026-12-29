import { useEffect, useRef, useState } from 'react'
import { Music2, Pause, Play, Upload, Trash2 } from 'lucide-react'

type Track = { slot: number; name: string }

async function musicRequest(path: string, init?: RequestInit) {
  const response = await fetch(path, init)
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string }
    throw new Error(result.error || '音乐请求失败')
  }
  return response.json()
}

export function BackgroundMusic() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [slot, setSlot] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const menu = useRef<HTMLDetailsElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const resumeRef = useRef(false)
  const track = tracks.find((item) => item.slot === slot)

  useEffect(() => {
    let active = true
    musicRequest('/api/music').then((data: Track[]) => {
      if (active) { setTracks(data); if (data.length) setSlot(data[0].slot) }
    }).catch((err: Error) => { if (active) setError(err.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (resumeRef.current && track && audioRef.current) {
      resumeRef.current = false
      audioRef.current.play().catch(() => setError('无法播放此音频，请尝试其他格式'))
    }
  }, [slot, version, track])

  useEffect(() => {
    const closeMenu = (event: Event) => {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false
    }
    document.addEventListener('pointerdown', closeMenu)
    document.addEventListener('focusin', closeMenu)
    return () => {
      document.removeEventListener('pointerdown', closeMenu)
      document.removeEventListener('focusin', closeMenu)
    }
  }, [])

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.type && !file.type.startsWith('audio/')) { setError('请选择音频文件'); return }
    if (file.size > 10 * 1024 * 1024 || !file.size) { setError('音频大小须在 1 字节至 10 MB 之间'); return }
    setLoading(true)
    try {
      const saved: Track = await musicRequest(`/api/music/${slot}`, { method: 'PUT', headers: { 'Content-Type': file.type || 'audio/mpeg', 'X-Music-Name': encodeURIComponent(file.name) }, body: file })
      audioRef.current?.pause()
      setTracks((old) => [...old.filter((item) => item.slot !== slot), saved].sort((a, b) => a.slot - b.slot))
      setVersion((old) => old + 1)
      setError('')
    } catch (err) { setError(err instanceof Error ? err.message : '上传失败') }
    finally { setLoading(false) }
  }

  async function remove() {
    if (!track || !window.confirm(`确定删除“${track.name}”吗？`)) return
    setLoading(true)
    try {
      await musicRequest(`/api/music/${slot}`, { method: 'DELETE' })
      audioRef.current?.pause()
      setTracks((old) => old.filter((item) => item.slot !== slot))
      setError('')
    } catch (err) { setError(err instanceof Error ? err.message : '删除失败') }
    finally { setLoading(false) }
  }

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) { audio.pause(); return }
    try { await audio.play(); setError('') }
    catch { setError('无法播放此音频，请尝试其他格式') }
  }

  function changeSlot(next: number) {
    resumeRef.current = !!audioRef.current && !audioRef.current.paused && tracks.some((item) => item.slot === next)
    setSlot(next)
  }

  function nextTrack() {
    if (!tracks.length) return
    const index = tracks.findIndex((item) => item.slot === slot)
    const next = tracks[(index + 1) % tracks.length].slot
    if (next === slot) { audioRef.current?.play().catch(() => setError('无法播放此音频')) }
    else { resumeRef.current = true; setSlot(next) }
  }

  return (
    <details className="music-menu" ref={menu} onKeyDown={(event) => {
      if (event.key === 'Escape') {
        event.currentTarget.open = false
        event.currentTarget.querySelector('summary')?.focus()
      }
    }}>
      <summary aria-label="背景音乐" title="背景音乐" className={playing ? 'playing' : ''}>
        <Music2 size={18} />
      </summary>
      <div className="music-control">
        <audio ref={audioRef} src={track ? `/api/music/${slot}/audio?v=${version}` : undefined} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={nextTrack} onError={() => { if (track) setError('无法加载此音频，请尝试其他格式') }} />
        <div className="music-info">
          <select aria-label="选择背景音乐" value={slot} onChange={(event) => changeSlot(Number(event.target.value))} disabled={loading}>
            {[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>{tracks.find((item) => item.slot === number)?.name || `空位 ${number}`}</option>)}
          </select>
          <small title={error}>{error || (loading ? '正在处理…' : '云端音乐 · 最多 5 首')}</small>
        </div>
        <button type="button" className="music-button" onClick={togglePlayback} disabled={!track || loading} aria-label={playing ? '暂停背景音乐' : '播放背景音乐'} title={playing ? '暂停' : '播放'}>{playing ? <Pause size={15} /> : <Play size={15} />}</button>
        <label className={`music-button music-upload ${loading ? 'disabled' : ''}`} title="上传或替换当前歌曲（最大 10 MB）">
          <Upload size={15} aria-hidden="true" /><span className="sr-only">上传或替换当前歌曲</span>
          <input type="file" accept="audio/*" onChange={upload} disabled={loading} />
        </label>
        <button type="button" className="music-button" onClick={remove} disabled={!track || loading} aria-label="删除当前歌曲" title="删除当前歌曲"><Trash2 size={14} /></button>
        <span className="sr-only" role="status">{error}</span>
      </div>
    </details>
  )
}
