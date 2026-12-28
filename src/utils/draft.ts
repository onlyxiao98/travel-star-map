import type { SiteInput } from '../types'

export type SiteDraft = { form: SiteInput; photoUrl: string }

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('travel-site-drafts', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('drafts')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('无法打开草稿存储'))
  })
}

async function accessDraft<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDraftDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('drafts', mode)
    const request = action(transaction.objectStore('drafts'))
    transaction.oncomplete = () => { db.close(); resolve(request.result) }
    transaction.onerror = () => { db.close(); reject(transaction.error) }
    transaction.onabort = () => { db.close(); reject(transaction.error) }
  })
}

export const readDraft = () => accessDraft<SiteDraft | undefined>('readonly', (store) => store.get('new'))
export const writeDraft = (draft: SiteDraft) => accessDraft<IDBValidKey>('readwrite', (store) => store.put(draft, 'new'))
export const deleteDraft = () => accessDraft<undefined>('readwrite', (store) => store.delete('new'))
