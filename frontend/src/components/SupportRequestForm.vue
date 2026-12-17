<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import { api, errorText } from '../api'
import type { SupportTopic } from '../types'

export default defineComponent({
  props: {
    initialEmail: { type: String, default: '' },
    initialTopic: { type: String as PropType<SupportTopic>, default: 'recovery' },
  },
  emits: ['back'],
  data() {
    return {
      email: this.initialEmail,
      topic: this.initialTopic,
      message: '',
      busy: false,
      sent: false,
      error: '',
    }
  },
  methods: {
    async submit() {
      if (this.busy) return
      this.busy = true
      this.error = ''
      try {
        await api('/support/requests', 'POST', {
          email: this.email.trim(),
          topic: this.topic,
          message: this.message.trim(),
        })
        this.sent = true
      } catch (error) { this.error = errorText(error) }
      finally { this.busy = false }
    },
  },
})
</script>

<template>
  <h1>Связаться с администратором</h1>
  <p v-if="sent" class="success" role="status">Обращение отправлено. Администратор сможет ответить на указанную почту.</p>
  <form v-else @submit.prevent="submit">
    <label>Почта для ответа<input v-model.trim="email" type="email" required maxlength="254" autocomplete="email"></label>
    <label>Тема
      <select v-model="topic" aria-label="Тема обращения">
        <option value="recovery">Восстановить пароль</option>
        <option value="login">Проблема со входом</option>
        <option value="registration">Проблема с регистрацией</option>
      </select>
    </label>
    <label>Комментарий<textarea v-model.trim="message" rows="3" maxlength="1000"></textarea></label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="primary full-width" :disabled="busy">Отправить обращение</button>
  </form>
  <button type="button" class="link-button" :disabled="busy" @click="$emit('back')">Назад</button>
</template>
