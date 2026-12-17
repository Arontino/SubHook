import type { Currency, Period, Status } from './types'

export const currencies: Currency[] = ['RUB', 'USD', 'EUR', 'KZT']
export const periods: Record<Period, string> = {
  weekly: 'Еженедельно', monthly: 'Ежемесячно', quarterly: 'Ежеквартально', yearly: 'Ежегодно',
}
export const statuses: Record<Status, string> = { active: 'Активна', paused: 'На паузе', cancelled: 'Отменена' }
const symbols: Record<Currency, string> = { RUB: '₽', USD: '$', EUR: '€', KZT: '₸' }

export function money(value: string, currency: Currency) {
  const [integer, fraction = ''] = value.split('.')
  const cents = fraction.replace(/0+$/, '').padEnd(2, '0')
  return integer?.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + cents + ' ' + symbols[currency]
}

export function dateLabel(date: string) {
  return date.split('-').reverse().join('.')
}

export function localDay() {
  const n = new Date()
  const two = (v: number) => String(v).padStart(2, '0')
  return [n.getFullYear(), two(n.getMonth() + 1), two(n.getDate())].join('-')
}

export function isLogoFile(file: File) {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(file.type) && file.size <= 2 * 1024 * 1024
}

export function validAmount(amount: string) {
  return /^(?!0+(?:\.0+)?$)\d{1,13}(?:\.\d{1,3})?$/.test(amount)
}

