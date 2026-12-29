export type TravelSite = {
  id: string
  title: string
  location: string
  description: string
  visitedAt: string
  photos: string[]
  coverIndex?: number
  createdAt?: string
  updatedAt?: string
}

export type SiteInput = Omit<TravelSite, 'id' | 'createdAt' | 'updatedAt'>
