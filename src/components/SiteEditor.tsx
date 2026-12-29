import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ImagePlus, Plus, X } from 'lucide-react'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import { format, isValid } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import type { SiteInput, TravelSite } from '../types'
import { PhotoGrid } from './PhotoGrid'
import { parseVisitedDate } from '../utils/date'
import { fileToDataUrl } from '../utils/photo'
import { deleteDraft, readDraft, writeDraft } from '../utils/draft'

const emptySite: SiteInput = {
  title: '',
  location: '',
  description: '',
  visitedAt: new Date().toISOString().slice(0, 10),
  photos: [],
}
const MIN_PHOTOS = 1
const MAX_PHOTOS = 10

export function SiteEditor({
  value,
  onCancel,
  onSave,
}: {
  value: TravelSite | null
  onCancel: () => void
  onSave: (input: SiteInput) => Promise<void>
}) {
  const [form, setForm] = useState<SiteInput>(
    value
      ? {
          title: value.title,
          location: value.location,
          description: value.description,
          visitedAt: value.visitedAt,
          photos: value.photos,
          coverIndex: value.coverIndex,
        }
      : emptySite,
  )
  const [photoUrl, setPhotoUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [loadingDraft, setLoadingDraft] = useState(!value)
  const [hasDraft, setHasDraft] = useState(false)
  const [draftStatus, setDraftStatus] = useState('')
  const [readingPhotos, setReadingPhotos] = useState(false)
  const draftQueue = useRef<Promise<unknown>>(Promise.resolve())
  const draftEnabled = useRef(true)
  const [error, setError] = useState('')
  useEffect(() => {
    if (value) return
    let active = true
    readDraft().then((draft) => {
      if (!active) return
      if (draft) {
        setForm(draft.form)
        setPhotoUrl(draft.photoUrl || '')
        setHasDraft(true)
        setDraftStatus('已恢复本机草稿')
      }
    }).catch(() => {
      if (active) {
        draftEnabled.current = false
        setDraftStatus('草稿读取失败，自动保存不可用，请检查浏览器存储设置')
      }
    }).finally(() => {
      if (active) setLoadingDraft(false)
    })
    return () => { active = false }
  }, [value])

  useEffect(() => {
    if (value || loadingDraft || !draftEnabled.current) return
    if (!hasDraft && !form.title && !form.location && !form.description && !form.photos.length && !photoUrl) return
    setDraftStatus('正在保存草稿…')
    draftQueue.current = draftQueue.current.catch(() => {}).then(() => writeDraft({ form, photoUrl }))
    draftQueue.current.then(() => {
      if (draftEnabled.current) { setHasDraft(true); setDraftStatus('草稿已保存到本机') }
    }).catch(() => {
      if (draftEnabled.current) setDraftStatus('草稿保存失败，请检查浏览器存储空间或设置')
    })
  }, [form, photoUrl, value, loadingDraft, hasDraft])

  async function discardDraft() {
    if (!window.confirm('确定删除这份草稿吗？')) return
    draftEnabled.current = false
    try {
      await draftQueue.current.catch(() => {})
      await deleteDraft()
      onCancel()
    } catch {
      draftEnabled.current = true
      setDraftStatus('草稿删除失败，请重试')
    }
  }

  const canSave =
    form.title.trim() &&
    form.location.trim() &&
    form.photos.length >= MIN_PHOTOS &&
    form.photos.length <= MAX_PHOTOS
  const update = <K extends keyof SiteInput>(key: K, next: SiteInput[K]) =>
    setForm((previous) => ({ ...previous, [key]: next }))
  const coverIndex = form.coverIndex ?? 0
  const removePhoto = (index: number) => {
    let nextCover = coverIndex
    if (index === coverIndex) nextCover = 0
    if (index < coverIndex) nextCover--
    setForm({
      ...form,
      photos: form.photos.filter((_, photoIndex) => photoIndex !== index),
      coverIndex: nextCover,
    })
  }
  const addPhoto = () => {
    if (photoUrl.trim() && form.photos.length < MAX_PHOTOS) {
      update('photos', [...form.photos, photoUrl.trim()])
      setPhotoUrl('')
    }
  }
  const onFiles = async (files: FileList | null) => {
    if (!files) return
    const remaining = MAX_PHOTOS - form.photos.length
    setReadingPhotos(true)
    try {
      const photos = await Promise.all(
        Array.from(files).slice(0, remaining).map(fileToDataUrl),
      )
      setForm((previous) => ({
        ...previous,
        photos: [...previous.photos, ...photos].slice(0, MAX_PHOTOS),
      }))
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : '图片读取失败',
      )
    } finally {
      setReadingPhotos(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || saving || readingPhotos || loadingDraft) return

    setError('')
    setSaving(true)
    try {
      draftEnabled.current = false
      await draftQueue.current.catch(() => {})
      await onSave({
        ...form,
        title: form.title.trim(),
        location: form.location.trim(),
      })
    } catch (saveError) {
      draftEnabled.current = true
      setError(saveError instanceof Error ? saveError.message : '保存站点失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop">
      <form className="editor-modal" onSubmit={handleSubmit}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">
              {value ? 'EDIT MEMORY' : 'NEW MEMORY'}
            </span>
            <h2>{value ? '编辑旅行站点' : '记录一段新旅程'}</h2>
          </div>
          <button type="button" className="close-detail" onClick={onCancel} disabled={saving || readingPhotos || loadingDraft} aria-label="关闭">
            <X size={19} />
          </button>
        </div>
        {!value && <p className="draft-status" role="status">{loadingDraft ? '正在读取草稿…' : draftStatus || '填写内容会自动保存为本机草稿'}</p>}
        <fieldset className="editor-fields" disabled={loadingDraft || saving || readingPhotos}>
        <div className="form-grid">
          <label>
            标题
            <input
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder="例如：京都的秋日"
            />
          </label>
          <label>
            地点
            <input
              value={form.location}
              onChange={(event) => update('location', event.target.value)}
              placeholder="例如：日本 · 京都"
            />
          </label>
          <label>
            日期
            <LocalizationProvider
              dateAdapter={AdapterDateFns}
              adapterLocale={zhCN}
            >
              <DatePicker
                value={parseVisitedDate(form.visitedAt)}
                onChange={(next) =>
                  update(
                    'visitedAt',
                    next && isValid(next) ? format(next, 'yyyy-MM-dd') : '',
                  )
                }
                format="yyyy-MM-dd"
                slotProps={{ textField: { size: 'small' } }}
                sx={{
                  '& .MuiPickersInputBase-root': {
                    background: '#0b1029',
                    color: '#f1f2ff',
                    borderRadius: '4px',
                    fontFamily: 'inherit',
                    fontSize: '13px',
                  },
                  '& .MuiPickersOutlinedInput-notchedOutline': {
                    borderColor: '#303961',
                  },
                  '& .MuiPickersInputBase-root:hover .MuiPickersOutlinedInput-notchedOutline': {
                    borderColor: '#303961',
                  },
                  '& .MuiPickersInputBase-root.Mui-focused .MuiPickersOutlinedInput-notchedOutline': {
                    borderColor: '#7f8bef',
                    borderWidth: '1px',
                  },
                  '& .MuiPickersInputBase-sectionsContainer': {
                    padding: '11px 12px',
                  },
                  '& .MuiSvgIcon-root': { color: '#9ba5cc' },
                }}
              />
            </LocalizationProvider>
          </label>
          <label className="full">
            一句话介绍
            <textarea
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              rows={3}
              placeholder="写下你们最想记住的片段…"
            />
          </label>
        </div>
        <div className="photo-field">
          <div className="photo-field-heading">
            <label>
              旅行照片 <span>（1–10 张）</span>
            </label>
            <small>
              {form.photos.length}/{MAX_PHOTOS}
            </small>
          </div>
          {form.photos.length > 1 && (
            <p className="photo-grid-hint">拖动左上角手柄排序，点击照片设为封面</p>
          )}
          <PhotoGrid
            photos={form.photos}
            coverIndex={coverIndex}
            onCover={index => update('coverIndex', index)}
            onRemove={removePhoto}
            onReorder={(photos, coverIndex) => setForm(previous => ({ ...previous, photos, coverIndex }))}
          >
            {form.photos.length < MAX_PHOTOS && (
              <label className="upload-tile">
                <ImagePlus size={19} />
                <span>批量上传</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => onFiles(event.target.files)}
                />
              </label>
            )}
          </PhotoGrid>
          <div className="url-add">
            <input
              value={photoUrl}
              onChange={(event) => setPhotoUrl(event.target.value)}
              placeholder="或粘贴图片 URL"
            />
            <button
              type="button"
              onClick={addPhoto}
              disabled={!photoUrl.trim() || form.photos.length >= MAX_PHOTOS}
            >
              <Plus size={16} /> 添加
            </button>
          </div>
        </div>
        </fieldset>
        <div className="modal-footer">
          <span
            className={form.photos.length >= MIN_PHOTOS ? 'valid' : 'invalid'}
          >
            {form.photos.length >= MIN_PHOTOS
              ? '✓ 可以保存'
              : '至少添加 1 张照片'}
          </span>
          {error && <span className="invalid save-error">{error}</span>}
          <div>
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
              disabled={saving || readingPhotos || loadingDraft}
            >
              取消
            </button>
            {!value && hasDraft && <button type="button" className="secondary-button" onClick={discardDraft} disabled={saving || readingPhotos || loadingDraft}>删除草稿</button>}
            <button
              type="submit"
              className="primary-button"
              disabled={!canSave || saving || loadingDraft || readingPhotos}
            >
              {saving ? '保存中…' : '保存站点'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
