<script lang="ts">
import { defineComponent } from 'vue'
import { api, errorText } from '../api'

export default defineComponent({
  props: { token: { type: String, required: true } },
  emits: ['done', 'cancel'],
  data() { return { password: '', repeat: '', error: '', busy: false } },
  methods: {
    async submit() {
      if (this.password !== this.repeat) {
        this.error = 'Пароли должны совпадать.'
        return
      }
      this.busy = true
      this.error = ''
      try {
        await api('/auth/reset-password', 'POST', { token: this.token, password: this.password })
        this.$emit('done')
      } catch (error) { this.error = errorText(error) }
      finally { this.busy = false }
    },
  },
})
</script>

<template>
  <div class="auth-layout">
    <main class="auth-card">
      <h1>Новый пароль</h1>
      <form @submit.prevent="submit">
        <label>Пароль<input v-model="password" required minlength="8" maxlength="72" type="password" autocomplete="new-password"></label>
        <label>Повторите пароль<input v-model="repeat" required minlength="8" maxlength="72" type="password" autocomplete="new-password"></label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="actions"><button class="primary" :disabled="busy">Сохранить пароль</button><button type="button" :disabled="busy" @click="$emit('cancel')">Ко входу</button></div>
      </form>
    </main>
  </div>
</template>
