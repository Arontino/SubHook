<script lang="ts">
import { defineComponent } from 'vue'
import { validAmount } from '../format'
import type { PaymentData } from '../types'

export default defineComponent({
  props: {
    title: { type: String, required: true },
    planned: { type: String, default: '' },
    paid: { type: String, required: true },
    maxDate: { type: String, required: true },
    amount: { type: String, required: true },
    fixed: Boolean,
    busy: Boolean,
    serverError: { type: String, default: '' },
  },
  emits: { save: (_data: PaymentData) => true, cancel: () => true },
  data() {
    return { scheduledOn: this.planned, paidOn: this.paid, newAmount: this.amount, error: '' }
  },
  methods: {
    submit() {
      const amount = this.newAmount.trim().replace(',', '.')
      if (!validAmount(amount) || !this.scheduledOn || !this.paidOn || this.paidOn > this.maxDate) {
        this.error = 'Проверьте дату списания, дату оплаты и положительную сумму до трёх знаков после запятой.'
        return
      }
      this.error = ''
      this.$emit('save', { scheduledOn: this.scheduledOn, paidOn: this.paidOn, amount })
    },
  },
})
</script>

<template>
  <section class="card editor" aria-label="Форма платежа">
    <h2>{{ title }}</h2>
    <form @submit.prevent="submit">
      <div class="form-grid">
        <label>Плановая дата<input v-model="scheduledOn" type="date" :readonly="fixed" required min="1900-01-01" max="9999-12-31"></label>
        <label>Дата оплаты<input v-model="paidOn" type="date" required min="1900-01-01" :max="maxDate"></label>
        <label>Сумма<input v-model="newAmount" inputmode="decimal" required maxlength="17"></label>
      </div>
      <p v-if="error || serverError" class="error" role="alert">{{ error || serverError }}</p>
      <div class="actions">
        <button class="primary" :disabled="busy">Сохранить платёж</button>
        <button type="button" :disabled="busy" @click="$emit('cancel')">Закрыть</button>
      </div>
    </form>
  </section>
</template>

