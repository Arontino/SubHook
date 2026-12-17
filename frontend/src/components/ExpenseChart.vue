<script setup lang="ts">
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { money } from '../format'
import type { Currency } from '../types'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

const props = defineProps<{
  title: string
  currency: Currency
  entries: { label: string; amount: string; percent?: number }[]
  horizontal?: boolean
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
const height = computed(() => props.horizontal ? Math.max(180, Math.min(6000, 48 + 34 * props.entries.length)) : 265)
let chart: Chart<'bar', number[], string> | undefined

const palette = ['#6045ae', '#16788a', '#b35c12', '#a43967', '#26774e', '#315cae', '#a83f3a', '#786023']
const colorFor = (index: number) => palette[index % palette.length]

function draw() {
  chart?.destroy()
  if (!canvas.value) return
  const { currency, entries, horizontal } = props
  chart = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels: entries.map(entry => entry.label),
      datasets: [{
        data: entries.map(entry => Number(entry.amount)),
        backgroundColor: entries.map((_, index) => colorFor(index)),
        borderRadius: 4,
        maxBarThickness: horizontal ? 22 : 45,
      }],
    },
    options: {
      indexAxis: horizontal ? 'y' : 'x',
      maintainAspectRatio: false,
      scales: horizontal ? {
        x: { beginAtZero: true, ticks: { maxTicksLimit: 6 } },
        y: { grid: { display: false }, ticks: {
          autoSkip: false,
          callback: (_value, index) => {
            const label = entries[index]?.label ?? ''
            return label.length > 20 ? label.slice(0, 19) + '…' : label
          },
        } },
      } : {
        x: { grid: { display: false }, ticks: { maxRotation: 0 } },
        y: { beginAtZero: true, ticks: { maxTicksLimit: 6 } },
      },
      plugins: {
        tooltip: { callbacks: {
          label: context => {
            const item = entries[context.dataIndex]
            if (!item) return ''
            const amount = money(item.amount, currency)
            return item.percent === undefined ? amount : amount + ' · ' + item.percent.toLocaleString('ru-RU') + '%'
          },
        } },
      },
    },
  })
}

onMounted(draw)
watch(() => [props.entries, props.currency, props.horizontal], draw, { flush: 'post' })
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div class="chart-scroll">
    <div class="chart-canvas" :style="{ height: height + 'px' }">
      <canvas ref="canvas" role="img" :aria-label="title"></canvas>
    </div>
  </div>
  <details class="chart-data">
    <summary>Данные графика</summary>
    <div class="table-shell">
      <table :aria-label="title">
        <thead><tr><th>{{ horizontal ? 'Категория' : 'Месяц' }}</th><th>Сумма</th><th v-if="horizontal">Доля</th></tr></thead>
        <tbody>
          <tr v-for="(row, index) in entries" :key="index">
            <td><span class="chart-swatch" aria-hidden="true" :style="{ backgroundColor: colorFor(index) }"></span>{{ row.label }}</td>
            <td>{{ money(row.amount, currency) }}</td>
            <td v-if="horizontal">{{ row.percent?.toLocaleString('ru-RU') }}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  </details>
</template>

<style scoped>
.chart-scroll { max-height: 380px; overflow-y: auto; }
.chart-canvas { width: 100%; position: relative; }
.chart-data { margin-top: 12px; }
.chart-swatch { display: inline-block; width: .7rem; height: .7rem; border-radius: .15rem; margin-right: .5rem; }
.chart-data .table-shell { margin-top: 8px; }
</style>
