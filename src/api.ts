import type { SiteInput, TravelSite } from './types'

class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) }
  })
  if (!response.ok) {
    const text = await response.text()
    let message = text || '请求失败'
    try {
      const payload = JSON.parse(text) as { error?: string }
      message = payload.error || message
    } catch {
      // Keep the plain response text when the server did not return JSON.
    }
    throw new ApiError(message, response.status)
  }
  return response.json() as Promise<T>
}

export async function listSites(): Promise<TravelSite[]> {
  return request<TravelSite[]>('/api/sites')
}

export async function createSite(input: SiteInput): Promise<TravelSite> {
  return request<TravelSite>('/api/sites', {
    method: 'POST',
    body: JSON.stringify(input)
  })
}

export async function updateSite(id: string, input: SiteInput): Promise<TravelSite> {
  return request<TravelSite>('/api/sites/' + id, {
    method: 'PUT',
    body: JSON.stringify(input)
  })
}

export async function deleteSite(id: string): Promise<void> {
  await request('/api/sites/' + id, { method: 'DELETE' })
}
