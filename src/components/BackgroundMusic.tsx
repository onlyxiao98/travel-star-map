import { useEffect, useRef, useState } from 'react'
import { Music2, Pause, Play, Upload } from 'lucide-react'

function openMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('travel-background-music', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('music')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('无法打开音乐存储'))
  })
}

async function accessMusic(mode: IDBTransactionMode, file?: File): Promise<File | undefined> {
  const db = await openMusicDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('music', mode)
    const store = transaction.objectStore('music')
    const request = file ? store.put(file, 'current') : store.get('current')
    transaction.oncomplete = () => { db.close(); resolve(file || request.result as File | undefined) }
    transaction.onerror = () => { db.close(); reject(transaction.error) }
    transaction.onabort = () => { db.close(); reject(transaction.error) }
  })
}

export function BackgroundMusic() {
  const [file, setFile] = useState<File>()
  const [url, setUrl] = useState('')
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    let active = true
    accessMusic('readonly').then((saved) => {
      if (active) setFile(saved)
    }).catch(() => {
      if (active) setError('无法读取本机音乐')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!file) return
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return
    if (selected.type && !selected.type.startsWith('audio/')) {
      setError('请选择音频文件')
      return
    }
    try {
      await accessMusic('readwrite', selected)
      audioRef.current?.pause()
      setPlaying(false)
      setFile(selected)
      setError('')
    } catch {
      setError('音乐保存失败，请检查浏览器存储空间或权限')
    }
  }

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    try {
      await audio.play()
      setError('')
    } catch {
      setError('无法播放此音频，请尝试其他格式')
    }
  }

  return (
    <div className="music-control">
      <audio ref={audioRef} src={url || undefined} loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setError('无法加载此音频，请尝试其他格式')} />
      <Music2 size={16} aria-hidden="true" />
      <div className="music-info">
        <span title={file?.name}>{file?.name || '背景音乐'}</span>
        <small>{error || (loading ? '正在读取音乐…' : '仅保存在当前浏览器')}</small>
      </div>
      <button type="button" className="music-button" onClick={togglePlayback} disabled={!url || loading} aria-label={playing ? '暂停背景音乐' : '播放背景音乐'} title={playing ? '暂停' : '播放'}>
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </button>
      <label className={`music-button music-upload ${loading ? 'disabled' : ''}`} title="上传背景音乐">
        <Upload size={15} aria-hidden="true" />
        <span className="sr-only">上传背景音乐</span>
        <input type="file" accept="audio/*" onChange={upload} disabled={loading} />
      </label>
      <span className="sr-only" role="status">{error}</span>
    </div>
  )
}
