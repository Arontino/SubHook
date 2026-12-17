<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import ServiceLogo from './ServiceLogo.vue'
import BaseCard from './BaseCard.vue'
import { api, errorText } from '../api'
import { currencies, isLogoFile, localDay, periods, validAmount } from '../format'
import type { Category, Currency, Period, Service, Subscription } from '../types'

export default defineComponent({
  components: { BaseCard, ServiceLogo },
  props: {
    subscription: { type: Object as PropType<Subscription | null>, default: null },
    today: { type: String, default: '' },
  },
  emits: ['saved', 'cancel'],
  data() {
    const row = this.subscription
    return {
      services: [] as Service[],
      categories: [] as Category[],
      serviceChoice: (row?.serviceId ?? '') as number | '' | 'new',
      categoryChoice: '' as number | '' | 'new',
      serviceName: '',
      categoryName: '',
      website: '',
      file: null as File | null,
      currencies,
      periods,
      form: {
        amount: row?.amount ?? '',
        currency: (row?.currency ?? 'RUB') as Currency,
        billingPeriod: (row?.billingPeriod ?? 'monthly') as Period,
        firstChargeOn: row?.firstChargeOn ?? (this.today || localDay()),
      },
      loading: true,
      ready: false,
      busy: false,
      error: '',
    }
  },
  computed: {
    selectableServices() { return this.services.filter(row => !row.archivedAt || row.id === this.subscription?.serviceId) },
    activeCategories() { return this.categories.filter(row => !row.archivedAt || row.id === this.selectedService?.categoryId) },
    creatingService() { return !this.subscription && this.serviceChoice === 'new' },
    selectedService() { return this.services.find(row => row.id === this.serviceChoice) },
  },
  watch: {
    serviceChoice() {
      this.fillDetails()
      this.file = null
    },
  },
  mounted() { void this.load() },
  methods: {
    fillDetails() {
      this.website = this.selectedService?.website ?? ''
      this.serviceName = this.selectedService?.name ?? ''
      this.categoryChoice = this.selectedService?.categoryId ?? (this.activeCategories.length ? '' : 'new')
    },
    async load() {
      this.loading = true
      this.error = ''
      try {
        const [services, categories] = await Promise.all([
          api<Service[]>('/services'),
          api<Category[]>('/categories'),
        ])
        this.services = services
        this.categories = categories
        this.fillDetails()
        if (!this.subscription && !this.selectableServices.length) this.serviceChoice = 'new'
        this.ready = true
      } catch (error) { this.error = errorText(error) }
      finally { this.loading = false }
    },
    chooseLogo(event: Event) {
      const input = event.target as HTMLInputElement
      const file = input.files?.[0]
      this.error = ''
      if (file && !isLogoFile(file)) {
        input.value = ''
        this.file = null
        this.error = 'Выберите PNG, JPEG или WebP до 2 МБ.'
        return
      }
      this.file = file ?? null
    },
    async save() {
      if (this.busy || !this.ready) return
      const amount = this.form.amount.trim().replace(',', '.')
      if (!this.form.firstChargeOn || !validAmount(amount)) {
        this.error = 'Выберите дату и укажите положительную сумму до трёх знаков после запятой.'
        return
      }

      let catalogFields: { serviceId: number } | { serviceName: string; categoryId: number } | { serviceName: string; categoryName: string }
      if (this.creatingService) {
        const serviceName = this.serviceName.trim()
        const categoryName = this.categoryName.trim()
        const category = this.categoryChoice
        if (!serviceName || !category || (category === 'new' && !categoryName)) {
          this.error = 'Введите название сервиса и выберите категорию или укажите название новой.'
          return
        }
        catalogFields = category === 'new' ? { serviceName, categoryName } : { serviceName, categoryId: category }
      } else {
        if (typeof this.serviceChoice !== 'number') {
          this.error = 'Выберите сервис.'
          return
        }
        catalogFields = { serviceId: this.serviceChoice }
      }

      const website = this.website.trim() || null
      const details = (website !== (this.selectedService?.website ?? null))
        ? { website } : {}
      const fields = { ...this.form, amount, ...catalogFields, ...details }
      if (this.subscription && this.selectedService) {
        if (this.serviceName.trim() !== this.selectedService.name) Object.assign(fields, { serviceName: this.serviceName.trim() })
        if (this.categoryChoice === 'new') Object.assign(fields, { categoryName: this.categoryName.trim() })
        else if (this.categoryChoice !== this.selectedService.categoryId) Object.assign(fields, { categoryId: this.categoryChoice })
      }
      const path = this.subscription ? '/subscriptions/' + this.subscription.id
        : this.creatingService ? '/subscriptions/with-service' : '/subscriptions'
      const method = this.subscription ? 'PATCH' : 'POST'

      this.busy = true
      this.error = ''
      try {
        let payload: object = fields
        if (this.file) {
          const formData = new FormData()
          for (const [key, value] of Object.entries(fields)) formData.append(key, value === null ? '' : String(value))
          formData.append('file', this.file)
          payload = formData
        }

        await api(path, method, payload)
        this.$emit('saved', Boolean(this.subscription))
      } catch (error) { this.error = errorText(error) }
      finally { this.busy = false }
    },
  },
})
</script>

<template>
  <BaseCard :title="subscription ? 'Изменить подписку' : 'Новая подписка'">
    <p v-if="loading" role="status">Загрузка каталога…</p>
    <form v-else-if="ready" @submit.prevent="save">
      <p v-if="subscription" class="muted">Название, сайт, иконка и категория сервиса общие для всех его подписок.</p>
      <fieldset class="editor-fields" :disabled="busy">
        <div class="form-grid">
          <div>
            <label v-if="creatingService">Название сервиса
              <input v-model.trim="serviceName" required maxlength="100">
            </label>
            <label v-else>Сервис
              <select v-model="serviceChoice" aria-label="Сервис" required>
                <option value="" disabled>Выберите сервис</option>
                <option v-for="row in selectableServices" :key="row.id" :value="row.id">{{ row.name }}</option>
              </select>
            </label>
            <button v-if="!subscription && (!creatingService || selectableServices.length)"
              class="link-button" type="button" @click="serviceChoice = creatingService ? '' : 'new'">
              {{ creatingService ? 'Выбрать существующий сервис' : 'Создать сервис' }}
            </button>
          </div>
          <label v-if="subscription">Название сервиса<input v-model.trim="serviceName" required maxlength="100"></label>
          <div v-if="creatingService || subscription">
            <label v-if="categoryChoice === 'new'">Название категории
              <input v-model.trim="categoryName" required maxlength="60">
            </label>
            <label v-else>Категория сервиса
              <select v-model="categoryChoice" aria-label="Категория сервиса" required>
                <option value="" disabled>Выберите категорию</option>
                <option v-for="row in activeCategories" :key="row.id" :value="row.id">{{ row.name }}</option>
              </select>
            </label>
            <button v-if="categoryChoice !== 'new' || activeCategories.length" class="link-button" type="button"
              @click="categoryChoice = categoryChoice === 'new' ? '' : 'new'">
              {{ categoryChoice === 'new' ? 'Выбрать существующую категорию' : 'Создать категорию' }}
            </button>
          </div>
          <template v-if="serviceChoice !== ''">
            <label>Сайт сервиса<input v-model.trim="website" type="url" maxlength="2048" placeholder="https://example.com"></label>
            <label>Иконка сервиса
              <ServiceLogo v-if="selectedService" :key="selectedService.id" :id="selectedService.id" :name="selectedService.name" :mime="selectedService.logoMime || ''" />
              <input :key="serviceChoice" type="file" aria-label="Иконка сервиса" accept="image/png,image/jpeg,image/webp" @change="chooseLogo">
            </label>
          </template>
          <label>Сумма<input v-model="form.amount" inputmode="decimal" type="text" required maxlength="17" placeholder="499,00"></label>
          <label>Валюта<select v-model="form.currency" aria-label="Валюта"><option v-for="code in currencies" :key="code">{{ code }}</option></select></label>
          <label>Период<select v-model="form.billingPeriod" aria-label="Период"><option v-for="(label, value) in periods" :key="value" :value="value">{{ label }}</option></select></label>
          <label>Первое списание<input v-model="form.firstChargeOn" type="date" required min="1900-01-01" max="9999-12-31"></label>
        </div>
      </fieldset>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button class="primary" :disabled="busy">Сохранить подписку</button>
        <button type="button" :disabled="busy" @click="$emit('cancel')">Закрыть</button>
      </div>
    </form>
    <template v-else>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" @click="load">Повторить загрузку</button>
        <button type="button" @click="$emit('cancel')">Закрыть</button>
      </div>
    </template>
  </BaseCard>
</template>

<style scoped>
.editor-fields { border: 0; margin: 0; min-width: 0; padding: 0; }
</style>
