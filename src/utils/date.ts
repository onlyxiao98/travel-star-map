import { isValid, parseISO } from 'date-fns'

export function formatDate(date: string) {
  if (!date) return '未记录日期'
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date))
}

export function parseVisitedDate(date: string) {
  if (!date) return null
  const parsed = parseISO(date)
  return isValid(parsed) ? parsed : null
}
