<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import BaseCard from '../components/BaseCard.vue'
import PaymentForm from '../components/PaymentForm.vue'
import SubscriptionEditor from '../components/SubscriptionEditor.vue'
import ServiceLogo from '../components/ServiceLogo.vue'
import { api, allRows, errorText } from '../api'
import { currencies, dateLabel, money, periods, statuses } from '../format'
import type { Overview, PaymentData, SubscriptionListItem } from '../types'

const props = defineProps<{ subscriptionId: number }>()
type Group = 'upcoming' | 'overdue'
const groups: { key: Group; label: string }[] = [
  { key: 'upcoming', label: 'Ближайшие списания' },
  { key: 'overdue', label: 'Просрочено' },
]
const rows = ref<SubscriptionListItem[]>([])
const report = ref<Overview>()
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const message = ref('')
const adding = ref(false)
const opened = ref<number>()
const panel = ref<'edit' | 'pay'>()
const query = ref('')
const status = ref('')
const category = ref('')
const currency = ref('')
const sort = ref('due')
const selectedGroup = ref<Group>()
const version = ref(0)
const categories = computed(() => new Map(rows.value.map(row => [String(row.service?.categoryId), row.service?.category?.name])))
const byId = computed(() => new Map(rows.value.map(row => [row.id, row])))
const dates = computed(() => {
  const result = new Map<number, string>()
  if (selectedGroup.value && report.value) {
    for (const charge of report.value[selectedGroup.value]) {
      if (!result.has(charge.subscriptionId)) result.set(charge.subscriptionId, charge.scheduledOn)
    }
  }
  return result
})
function overdue(row: SubscriptionListItem) {
  return !!row.nextChargeOn && row.nextChargeOn < (report.value?.today ?? '')
}
const visible = computed(() => {
  const search = query.value.trim().toLowerCase()
  const matches = rows.value.filter(row =>
    (!selectedGroup.value || dates.value.has(row.id)) &&
    (!search || row.service?.name.toLowerCase().includes(search)) &&
    (!category.value || String(row.service?.categoryId) === category.value) &&
    (!currency.value || row.currency === currency.value) &&
    (!status.value || row.status === status.value))
  return matches.sort((a, b) => {
    if (sort.value === 'name') return (a.service?.name ?? '').localeCompare(b.service?.name ?? '', 'ru')
    if (selectedGroup.value) return dates.value.get(a.id)!.localeCompare(dates.value.get(b.id)!)
    return 0
  })
})
function filterGroup(key: Group) {
  if (selectedGroup.value === key) {
    selectedGroup.value = undefined
    return
  }
  reset()
  selectedGroup.value = key
}
function reset() {
  query.value = category.value = currency.value = status.value = ''
  selectedGroup.value = undefined
  sort.value = 'due'
}
async function load() {
  error.value = ''
  try {
    const [data, summary] = await Promise.all([
      allRows<SubscriptionListItem>('/subscriptions?sort=due'), api<Overview>('/reports/overview'),
    ])
    rows.value = data
    report.value = summary
    if (!categories.value.has(category.value)) category.value = ''
  } catch (err) { error.value = errorText(err) }
  finally { loading.value = false }
}
async function openLinkedSubscription() {
  if (loading.value || !props.subscriptionId) return
  reset()
  if (!byId.value.has(props.subscriptionId)) {
    if (!error.value) error.value = 'Подписка из истории недоступна.'
    return
  }
  opened.value = props.subscriptionId
  panel.value = undefined
  adding.value = false
  await nextTick()
  const button = document.getElementById('subscription-' + props.subscriptionId)
  button?.focus({ preventScroll: true })
  button?.scrollIntoView({ block: 'center' })
}
onMounted(async () => {
  await load()
  await openLinkedSubscription()
})
watch(() => props.subscriptionId, openLinkedSubscription)
function toggle(id?: number) {
  opened.value = opened.value === id ? undefined : id
  panel.value = undefined
  adding.value = false
  error.value = message.value = ''
}
async function saved(updated: boolean) {
  toggle()
  version.value++
  if (!updated) reset()
  message.value = updated ? 'Подписка обновлена.' : 'Подписка добавлена.'
  await load()
}
async function change(row: SubscriptionListItem, action: 'active' | 'paused' | 'cancelled' | 'delete' | 'pay', data?: PaymentData) {
  if (busy.value) return
  if (action === 'delete' && !confirm('Удалить подписку?')) return
  if (action === 'cancelled' && !confirm('Отменить подписку? История оплат сохранится.')) return
  busy.value = true
  error.value = ''
  const path = '/subscriptions/' + row.id
  try {
    if (action === 'pay') await api(path + '/payments', 'POST', data)
    else if (action === 'delete') await api(path, 'DELETE')
    else await api(path + '/status', 'PATCH', { status: action })
    toggle()
    message.value = action === 'pay' ? 'Платёж записан.' : 'Изменения сохранены.'
    await load()
  } catch (err) { error.value = errorText(err) }
  finally { busy.value = false }
}
</script>

<template>
  <div class="page-header">
    <h1>Подписки</h1>
    <button class="primary" :disabled="busy" @click="toggle(); adding = true">Добавить подписку</button>
  </div>
  <div v-if="report" class="metrics">
    <section class="metric featured">
      <h2>Оплачено в этом месяце</h2>
      <div class="amounts">
        <strong v-if="!report.spent.length">0</strong>
        <strong v-for="item in report.spent" :key="item.currency">{{ money(item.amount, item.currency) }}</strong>
      </div>
    </section>
    <section v-for="group in groups" :key="group.key" class="metric summary" :class="{ chosen: selectedGroup === group.key }">
      <button :aria-pressed="selectedGroup === group.key" @click="filterGroup(group.key)">
        {{ group.label }} <b>{{ report[group.key].length }}</b>
      </button>
      <div class="charges" @click="filterGroup(group.key)">
        <div v-for="charge in report[group.key]" :key="charge.subscriptionId + charge.scheduledOn" class="charge">
          <ServiceLogo :key="version" :id="byId.get(charge.subscriptionId)?.serviceId ?? 0" :name="charge.service"
            :mime="byId.get(charge.subscriptionId)?.service?.logoMime || ''" />
          <span>{{ charge.service }}</span><time>{{ dateLabel(charge.scheduledOn) }}</time>
        </div>
        <span v-if="!report[group.key].length">Нет списаний</span>
      </div>
    </section>
  </div>
  <SubscriptionEditor v-if="adding" :today="report?.today" @saved="saved" @cancel="adding = false" />
  <p v-if="message" role="status" class="success">{{ message }}</p>
  <p v-if="error && panel !== 'pay'" role="alert" class="error">{{ error }}</p>
  <BaseCard>
    <div class="feed-filters">
      <label>Поиск<input v-model="query" type="search" placeholder="Название сервиса"></label>
      <label>Статус<select v-model="status"><option value="">Все статусы</option><option v-for="(label, key) in statuses" :key="key" :value="key">{{ label }}</option></select></label>
      <label>Категория<select v-model="category"><option value="">Все категории</option><option v-for="[id, name] in categories" :key="id" :value="id">{{ name }}</option></select></label>
      <label>Валюта<select v-model="currency"><option value="">Все валюты</option><option v-for="code in currencies" :key="code">{{ code }}</option></select></label>
      <label>Сортировка<select v-model="sort"><option value="due">По дате списания</option><option value="name">По алфавиту</option></select></label>
      <button @click="reset">Сбросить</button>
    </div>
    <p v-if="loading">Загрузка…</p>
    <p v-else-if="!visible.length">Подписок по выбранным условиям нет.</p>
    <article v-for="row in visible" :key="row.id" class="entry" :class="{ late: overdue(row) }">
      <div class="entry-head" :class="{ open: opened === row.id }">
        <ServiceLogo :key="version" :id="row.serviceId" :name="row.service?.name || ''" :mime="row.service?.logoMime || ''" />
        <div class="row-main">
          <button :id="'subscription-' + row.id" class="row-toggle" :disabled="busy"
            :aria-expanded="opened === row.id" @click="toggle(row.id)">{{ row.service?.name }}</button>
          <small>{{ row.service?.category?.name }} · {{ periods[row.billingPeriod] }}</small>
          <a v-if="row.service?.website" :href="row.service.website" target="_blank"
            rel="noopener noreferrer" class="site">{{ row.service.website }}</a>
        </div>
        <span class="badge" :class="overdue(row) ? 'cancelled' : row.status">{{ overdue(row) ? 'Просрочено' : statuses[row.status] }}</span>
        <span class="row-main right">{{ money(row.amount, row.currency) }}<small v-if="row.nextChargeOn">К оплате · {{ dateLabel(row.nextChargeOn) }}</small></span>
        <span aria-hidden="true">{{ opened === row.id ? '−' : '+' }}</span>
      </div>
      <div v-if="opened === row.id" class="expanded">
        <div class="actions">
          <button v-if="row.nextChargeOn" class="primary" :disabled="busy" @click="panel = 'pay'">Оплатить</button>
          <button :disabled="busy" @click="panel = 'edit'">Изменить</button>
          <button v-if="row.status !== 'cancelled'" :disabled="busy" @click="change(row, row.status === 'active' ? 'paused' : 'active')">{{ row.status === 'active' ? 'Поставить на паузу' : 'Возобновить' }}</button>
          <button v-if="row.status !== 'cancelled'" :disabled="busy" @click="change(row, 'cancelled')">Отменить подписку</button>
          <button class="danger-text" :disabled="busy" @click="change(row, 'delete')">Удалить</button>
        </div>
        <SubscriptionEditor v-if="panel === 'edit'" :subscription="row" :today="report?.today" @saved="saved" @cancel="panel = undefined" />
        <PaymentForm v-if="panel === 'pay' && row.nextChargeOn && report" fixed :planned="row.nextChargeOn"
          :title="'Оплата · ' + row.service?.name" :paid="report.today" :max-date="report.today" :amount="row.amount"
          :busy="busy" :server-error="error" @save="change(row, 'pay', $event)" @cancel="panel = undefined" />
      </div>
    </article>
  </BaseCard>
</template>

<style scoped>
.amounts { display: grid; gap: 8px; }
.metrics { grid-template-columns: repeat(auto-fit,minmax(min(100%,270px),1fr)); }
.metric { justify-content: start; }
.summary { position: relative; }
.summary.chosen { border-color: var(--accent); background: #f5f1ff; }
.summary button { justify-content: space-between; width: 100%; padding: 0; border: none; background: transparent; font-size: 1rem; }
.summary button::after { content: ""; position: absolute; inset: 0; border-radius: 16px; }
.summary b { font-size: 1.35rem; }
.charges { position: relative; cursor: pointer; width: 100%; max-height: 110px; overflow: auto; }
.charge { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; padding: 4px 0; }
.charge span { overflow-wrap: anywhere; }
.charge time { font-size: .78rem; }
.charge .service-mark { width: 26px; height: 26px; }
.entry-head { position: relative; align-items: center; cursor: pointer; font-weight: 650; grid-template-columns: auto minmax(0,1fr) auto minmax(145px,auto) auto; }
.entry-head.open { background: #7356d209; }
.row-toggle { min-height: 0; min-width: 0; justify-content: start; text-align: left; font: inherit; color: inherit; background: transparent; border: 0; padding: 0; }
.row-toggle::after { content: ''; position: absolute; inset: 0; }
.site { position: relative; width: fit-content; max-width: 100%; font-size: .82rem; color: var(--accent); font-weight: 400; }
.site:hover { text-decoration: underline; }
.late { border-color: #ecc2c7; background: #fff5f5; box-shadow: inset 3px 0 #c44956; }
.late small { color: #9c3246; }
@media(max-width:680px) {
  .entry-head { grid-template-columns: auto minmax(0,1fr) auto; }
  .entry-head .badge { grid-column: 2; grid-row: 2; }
  .entry-head .right { grid-column: 2; text-align: left; }
  .entry-head > :last-child { grid-column: 3; grid-row: 1; }
}
</style>
