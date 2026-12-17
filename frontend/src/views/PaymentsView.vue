<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseCard from '../components/BaseCard.vue'
import PaymentForm from '../components/PaymentForm.vue'
import ServiceLogo from '../components/ServiceLogo.vue'
import { api, errorText } from '../api'
import { currencies, money, dateLabel } from '../format'
import type { Payment, PaymentData, Currency } from '../types'

const props = defineProps<{ rows: Payment[]; month: string; currency: Currency; today: string }>()
const emit = defineEmits(['changed'])
const query = ref('')
const category = ref('')
const currency = ref<string>(props.currency)
const from = ref('')
const until = ref('')
const opened = ref<number>()
const busy = ref(false)
const error = ref('')
function setMonth(month: string) {
  from.value = month + '-01'
  const [year, number] = month.split('-').map(Number)
  until.value = new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10)
}
watch(() => props.month, setMonth, { immediate: true })
watch(() => props.currency, code => { currency.value = code })
const categories = computed(() => {
  const options = new Map<number, string>()
  for (const row of props.rows) {
    const item = row.subscription?.service?.category
    if (item) options.set(item.id, item.name)
  }
  return options
})
const groups = computed(() => {
  const days = new Map<string, Payment[]>()
  const search = query.value.trim().toLowerCase()
  for (const row of props.rows) {
    const service = row.subscription?.service
    if (from.value && row.paidOn < from.value || until.value && row.paidOn > until.value) continue
    if (currency.value && row.currency !== currency.value) continue
    if (category.value && String(service?.categoryId) !== category.value) continue
    if (search && !service?.name.toLowerCase().includes(search)) continue
    if (!days.has(row.paidOn)) days.set(row.paidOn, [])
    days.get(row.paidOn)?.push(row)
  }
  return days
})
function reset() {
  query.value = currency.value = category.value = from.value = until.value = ''
}
async function change(row: Payment, data?: PaymentData) {
  if (busy.value || (!data && !confirm('Удалить платёж и вернуть списание в график?'))) return
  busy.value = true
  error.value = ''
  try {
    if (data) await api('/payments/' + row.id, 'PATCH', { paidOn: data.paidOn, amount: data.amount })
    else await api('/payments/' + row.id, 'DELETE')
    opened.value = undefined
    emit('changed')
  } catch (err) { error.value = errorText(err) }
  finally { busy.value = false }
}
</script>

<template>
  <BaseCard title="История платежей">
    <div class="feed-filters">
      <label>С даты<input v-model="from" type="date" :max="today"></label>
      <label>По дату<input v-model="until" type="date"></label>
      <label>Сервис<input v-model="query" type="search" placeholder="Название сервиса"></label>
      <label>Категория<select v-model="category" aria-label="Категория платежа"><option value="">Все категории</option><option v-for="[id,name] in categories" :value="String(id)" :key="id">{{ name }}</option></select></label>
      <label>Валюта<select v-model="currency" aria-label="Валюта платежа"><option value="">Все валюты</option><option v-for="code in currencies" :key="code">{{ code }}</option></select></label>
      <button @click="reset">Сбросить</button>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="until && from > until" class="error">Начальная дата позже конечной.</p>
    <p v-else-if="!groups.size" class="muted">Платежей по этим условиям нет.</p>
    <section v-for="[day, payments] in groups" :key="day" class="day">
      <h3>{{ dateLabel(day) }}</h3>
      <article v-for="row in payments" :key="row.id" class="entry">
        <button class="entry-head" :aria-expanded="opened === row.id" :disabled="busy" @click="opened = opened === row.id ? undefined : row.id">
          <ServiceLogo v-if="row.subscription" :id="row.subscription.serviceId" :name="row.subscription?.service?.name || ''" :mime="row.subscription?.service?.logoMime || ''" />
          <span class="row-main">{{ row.subscription?.service?.name }}<small>{{ row.subscription?.service?.category?.name }}</small></span>
          <strong>−{{ money(row.amount, row.currency) }}</strong>
        </button>
        <div v-if="opened === row.id" class="expanded">
          <div class="actions">
            <a class="subscription-link" :href="'#subscriptions/' + row.subscriptionId">Перейти к подписке</a>
            <button class="danger-text" :disabled="busy" @click="change(row)">Удалить платёж</button>
          </div>
          <PaymentForm title="Изменить платёж" fixed :planned="row.scheduledOn" :paid="row.paidOn" :amount="row.amount"
            :max-date="today" :busy="busy" :server-error="error" @save="change(row, $event)" @cancel="opened = undefined" />
        </div>
      </article>
    </section>
  </BaseCard>
</template>

<style scoped>
.subscription-link { padding: 10px 14px; background: var(--accent); color: white; font-size: .86rem; font-weight: 650; border-radius: 9px; }
.subscription-link:hover { background: #4326a2; }
.day h3 { background: #f5f5f7; padding: 10px 14px; border-radius: 10px; margin: 18px 0 10px; font-size: .93rem; }
.entry-head { grid-template-columns: auto minmax(0,1fr) auto; }
.entry-head strong { color: #bd3741; text-align: right; overflow-wrap: anywhere; }
@media(max-width:520px) {
  .entry-head { grid-template-columns: auto minmax(0,1fr); }
  .entry-head strong { grid-column: 2; text-align: left; }
}
</style>
