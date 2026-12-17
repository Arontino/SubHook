export type Role = 'user' | 'admin'
export type SupportTopic = 'recovery' | 'login' | 'registration'
export interface SupportRequest { id: number; email: string; topic: SupportTopic; message: string | null; createdAt: string; closedAt: string | null }
export type Status = 'active' | 'paused' | 'cancelled'
export type Period = 'weekly' | 'monthly' | 'quarterly' | 'yearly'
export type Currency = 'RUB' | 'USD' | 'EUR' | 'KZT'

export interface User { id: number; email: string; role: Role; blockedAt: string | null; createdAt?: string | null }
export interface Analytics {
  month: string
  currentMonth: string
  today: string
  currency: Currency
  total: string
  months: { month: string; amount: string }[]
  categories: { id: number; name: string; amount: string; percent: number }[]
  subscriptions: { id: number; name: string; amount: string }[]
}
export interface Session { access_token: string; user: User }
export interface Category { id: number; name: string; archivedAt: string | null }
export interface Service {
  id: number
  name: string
  categoryId: number
  category?: Category
  archivedAt: string | null
  logoMime: string | null
  website: string | null
}
export interface SubscriptionFormData {
  serviceId: number
  amount: string
  currency: Currency
  billingPeriod: Period
  firstChargeOn: string
}
export interface Subscription extends SubscriptionFormData {
  id: number
  status: Status
  service?: Service
}
export interface SubscriptionListItem extends Subscription { nextChargeOn: string | null }
export interface Payment {
  id: number
  subscriptionId: number
  subscription?: Subscription
  scheduledOn: string
  paidOn: string
  amount: string
  currency: Currency
}
export interface Page<T> { items: T[]; total: number; page: number; limit: number }
export interface Charge {
  subscriptionId: number
  service: string
  scheduledOn: string
  amount: string
  currency: Currency
}
export interface Overview {
  today: string
  through: string
  month: string
  spent: { amount: string; currency: Currency }[]
  upcoming: Charge[]
  overdue: Charge[]
}
export interface PaymentData { scheduledOn: string; paidOn: string; amount: string }

