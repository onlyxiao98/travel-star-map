import type { SiteInput, TravelSite } from './types'

const STORAGE_KEY = 'travel-star-map-sites'
const demoSites: TravelSite[] = [
  {
    id: 'demo-kyoto',
    title: '京都的秋日',
    location: '日本 · 京都',
    description: '在红叶铺满小路的季节，我们沿着鸭川散步，喝了一杯热乎乎的抹茶。',
    visitedAt: '2024-11-08',
    photos: [
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1493780474015-ba834fd0ce2f?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?auto=format&fit=crop&w=1200&q=85'
    ]
  },
  {
    id: 'demo-santorini',
    title: '爱琴海的蓝',
    location: '希腊 · 圣托里尼',
    description: '白色房屋和蓝顶教堂延伸到海边，日落时的风把我们的笑声带得很远。',
    visitedAt: '2023-06-17',
    photos: [
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1601581875309-fafbf2d3ed3a?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=85&sat=-20',
      'https://images.unsplash.com/photo-1530841377377-3ff06c0ca713?auto=format&fit=crop&w=1200&q=85'
    ]
  },
  {
    id: 'demo-queenstown',
    title: '南半球的星空',
    location: '新西兰 · 皇后镇',
    description: '雪山、湖水和一整片没有光污染的夜空，让这趟旅程像一场慢放的电影。',
    visitedAt: '2022-02-25',
    photos: [
      'https://images.unsplash.com/photo-1469521669194-babb45599def?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85'
    ]
  }
]

function localSites(): TravelSite[] {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) {
    try { return JSON.parse(saved) as TravelSite[] } catch { /* reset malformed local data */ }
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(demoSites))
  return demoSites
}

function saveLocal(sites: TravelSite[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sites))
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } })
  if (!response.ok) throw new Error(await response.text() || '请求失败')
  return response.json() as Promise<T>
}

export async function listSites(): Promise<{ sites: TravelSite[]; offline: boolean }> {
  try { return { sites: await request<TravelSite[]>('/api/sites'), offline: false } }
  catch { return { sites: localSites(), offline: true } }
}

export async function createSite(input: SiteInput): Promise<TravelSite> {
  try { return await request<TravelSite>('/api/sites', { method: 'POST', body: JSON.stringify(input) }) }
  catch {
    const site = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    const sites = [site, ...localSites()]
    saveLocal(sites)
    return site
  }
}

export async function updateSite(id: string, input: SiteInput): Promise<TravelSite> {
  try { return await request<TravelSite>(`/api/sites/${id}`, { method: 'PUT', body: JSON.stringify(input) }) }
  catch {
    const sites = localSites().map(site => site.id === id ? { ...site, ...input, updatedAt: new Date().toISOString() } : site)
    saveLocal(sites)
    return sites.find(site => site.id === id)!
  }
}

export async function deleteSite(id: string): Promise<void> {
  try { await request(`/api/sites/${id}`, { method: 'DELETE' }) }
  catch { saveLocal(localSites().filter(site => site.id !== id)) }
}
