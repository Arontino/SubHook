<script lang="ts">
import { defineComponent } from 'vue'
import BaseCard from '../components/BaseCard.vue'
import ExpenseChart from '../components/ExpenseChart.vue'
import ServiceLogo from '../components/ServiceLogo.vue'
import PaymentsView from './PaymentsView.vue'
import { api, allRows, errorText } from '../api'
import { currencies, money } from '../format'
import type { Analytics, Currency, Payment } from '../types'

const monthShort = new Intl.DateTimeFormat('ru-RU', { month: 'short', year: '2-digit', timeZone: 'UTC' })
const monthLong = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' })

function monthDate(month: string) {
  return new Date(month + '-01T00:00:00Z')
}

export default defineComponent({
  components: { BaseCard, ExpenseChart, PaymentsView, ServiceLogo },
  data() {
    return {
      currencies,
      currency: 'RUB' as Currency,
      month: '',
      year: '',
      category: 0,
      payments: [] as Payment[],
      request: 0,
      report: null as Analytics | null,
      loading: false,
      error: '',
    }
  },
  computed: {
    years() {
      const last = Number(this.report?.currentMonth.slice(0, 4))
      return Array.from({ length: last - 1899 }, (_, index) => String(last - index))
    },
    months() {
      return Array.from({ length: 12 }, (_, i) => {
        const value = this.year + '-' + String(i + 1).padStart(2, '0')
        return { value, label: monthDate(value).toLocaleString('ru-RU', { month: 'long', timeZone: 'UTC' }) }
      }).filter(item => item.value <= (this.report?.currentMonth ?? ''))
    },
    services() {
      const totals = new Map<number, { id: number; name: string; mime: string; value: bigint }>()
      for (const payment of this.payments) {
        const service = payment.subscription?.service
        if (!service || service.categoryId !== this.category || payment.currency !== this.report?.currency ||
            payment.paidOn.slice(0, 7) !== this.report.month) continue
        const entry = totals.get(service.id) ?? { id: service.id, name: service.name, mime: service.logoMime || '', value: 0n }
        const [units, fraction = ''] = payment.amount.split('.')
        entry.value += BigInt(units + fraction.padEnd(3, '0'))
        totals.set(service.id, entry)
      }
      const entries = Array.from(totals.values()).sort((a, b) => Number(b.value - a.value))
      const max = Number(entries[0]?.value || 1)
      return entries.map(entry => ({
        ...entry,
        amount: String(entry.value / 1000n) + '.' + String(entry.value % 1000n).padStart(3, '0'),
        width: Number(entry.value) / max * 100,
      }))
    },
    serviceBySubscription() {
      return new Map(this.payments.map(row => [row.subscriptionId, row.subscription?.service]))
    },
    monthlyEntries() {
      return this.report?.months.map(row => ({
        label: monthShort.format(monthDate(row.month)),
        amount: row.amount,
      })) ?? []
    },
    categoryEntries() {
      return this.report?.categories.map(row => ({
        label: row.name,
        amount: row.amount,
        percent: row.percent,
      })) ?? []
    },
    selectedMonth() {
      return this.report ? monthLong.format(monthDate(this.report.month)) : ''
    },
  },
  mounted() { void this.load(true) },
  methods: {
    money,
    changeYear() {
      const target = this.year + this.month.slice(4)
      this.month = target > this.report!.currentMonth ? this.report!.currentMonth : target
      void this.load()
    },
    async load(refreshPayments = false) {
      const id = ++this.request
      this.loading = true
      this.error = ''
      const params = new URLSearchParams({ currency: this.currency })
      if (this.month) params.set('month', this.month)
      try {
        const [report, payments] = await Promise.all([
          api<Analytics>('/reports/analytics?' + params),
          refreshPayments || !this.report ? allRows<Payment>('/payments') : this.payments,
        ])
        if (id !== this.request) return
        this.payments = payments
        this.report = report
        this.month = report.month
        this.year = report.month.slice(0, 4)
        if (!report.categories.some(item => item.id === this.category)) this.category = report.categories[0]?.id ?? 0
      } catch (error) {
        if (id === this.request) this.error = errorText(error)
      } finally {
        if (id === this.request) this.loading = false
      }
    },
  },
})
</script>

<template>
  <div class="page-header"><h1>Аналитика</h1></div>
  <BaseCard>
    <div v-if="report" class="analytics-controls">
      <label>Месяц<select v-model="month" aria-label="Месяц" @change="load()"><option v-for="item in months" :key="item.value" :value="item.value">{{ item.label }}</option></select></label>
      <label>Год<select v-model="year" aria-label="Год" @change="changeYear"><option v-for="item in years" :key="item">{{ item }}</option></select></label>
      <label>Валюта<select v-model="currency" aria-label="Валюта" @change="load()"><option v-for="code in currencies" :key="code">{{ code }}</option></select></label>
    </div>
    <p v-if="loading" role="status">Загружаем расходы…</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </BaseCard>
  <template v-if="report">
    <BaseCard :title="'Оплачено за ' + selectedMonth">
      <strong class="spending-total">{{ money(report.total, report.currency) }}</strong>
    </BaseCard>
    <div class="analytics-charts">
    <BaseCard title="Расходы за 6 месяцев">
      <ExpenseChart title="Расходы за 6 месяцев" :currency="report.currency" :entries="monthlyEntries" />
    </BaseCard>
    <BaseCard title="Расходы по категориям">
      <ExpenseChart v-if="categoryEntries.length" horizontal title="Расходы по категориям" :currency="report.currency" :entries="categoryEntries" />
      <p v-else class="muted">За выбранный месяц нет оплат в этой валюте.</p>
    </BaseCard>
    </div>
    <BaseCard title="Расходы по сервисам">
      <label v-if="report.categories.length">Категория
        <select v-model="category" aria-label="Категория графика">
          <option v-for="item in report.categories" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
      <p v-else class="muted">За этот месяц нет расходов в выбранной валюте.</p>
      <div v-for="item in services" :key="item.id" class="service-bar">
        <ServiceLogo :id="item.id" :name="item.name" :mime="item.mime" />
        <div><strong>{{ item.name }}</strong><div class="track"><div :style="{ width: item.width + '%' }"></div></div></div>
        <span>{{ money(item.amount, report.currency) }}</span>
      </div>
    </BaseCard>
    <BaseCard title="Топ-5 подписок по расходам">
      <ol v-if="report.subscriptions.length" class="spending-ranking">
        <li v-for="row in report.subscriptions" :key="row.id">
          <ServiceLogo v-if="serviceBySubscription.get(row.id)" :key="serviceBySubscription.get(row.id)?.id"
            :id="serviceBySubscription.get(row.id)!.id" :name="row.name" :mime="serviceBySubscription.get(row.id)?.logoMime || ''" />
          <span>{{ row.name }}</span>
          <strong>{{ money(row.amount, report.currency) }}</strong>
        </li>
      </ol>
      <p v-else class="muted">За выбранный месяц нет оплат в этой валюте.</p>
    </BaseCard>
    <PaymentsView :rows="payments" :month="report.month" :currency="report.currency"
      :today="report.today" @changed="load(true)" />
  </template>
</template>

<style scoped>
.analytics-controls { display: flex; align-items: end; flex-wrap: wrap; gap: 12px; }
.spending-total { font-size: 1.7rem; }
.analytics-charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 410px), 1fr)); gap: 0 16px; align-items: start; }
.spending-ranking { margin: 0; padding-inline-start: 1.5rem; }
.spending-ranking li, .service-bar { display: grid; align-items: center; grid-template-columns: auto minmax(0,1fr) auto; gap: 12px; padding: 10px 0; overflow-wrap: anywhere; }
.track { margin-top: 6px; background: #f1eef8; border-radius: 8px; }
.track > div { height: 12px; border-radius: 8px; background: #6745b2; }
.service-bar:nth-child(3n) .track > div { background: #16788a; }
.service-bar:nth-child(3n+1) .track > div { background: #b35c12; }
.spending-ranking strong { margin-inline-start: 12px; white-space: nowrap; }
</style>
