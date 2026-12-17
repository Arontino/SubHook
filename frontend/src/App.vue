<script lang="ts">
import { defineAsyncComponent, defineComponent } from 'vue'
import SubscriptionsView from './views/SubscriptionsView.vue'
import AdminView from './views/AdminView.vue'
import ResetPasswordView from './views/ResetPasswordView.vue'
import SupportAdminView from './views/SupportAdminView.vue'
import SupportRequestForm from './components/SupportRequestForm.vue'
import { api, errorText, tokenKey } from './api'
import type { Session, User } from './types'

type View = 'subscriptions' | 'analytics' | 'admin' | 'support'
const navigation: { view: View; label: string }[] = [
  { view: 'subscriptions', label: 'Подписки' },
  { view: 'analytics', label: 'Аналитика' },
  { view: 'admin', label: 'Пользователи' },
  { view: 'support', label: 'Поддержка' },
]
const views = { subscriptions: SubscriptionsView, admin: AdminView, support: SupportAdminView, analytics: defineAsyncComponent(() => import('./views/AnalyticsView.vue')) }

export default defineComponent({
  components: { ResetPasswordView, SupportRequestForm },
  data() {
    return { user: null as User | null, page: 'subscriptions' as View, mode: 'login', email: '', password: '',
      subscriptionId: 0, starting: true, busy: false, error: '', notice: '', resetToken: '', supportOpen: false }
  },
  computed: {
    links() { return navigation.filter(item => !['admin', 'support'].includes(item.view) || this.user?.role === 'admin') },
    component() { return views[this.page] },
  },
  async mounted() {
    window.addEventListener('session-ended', this.endSession)
    window.addEventListener('hashchange', this.readHash)
    this.readHash()
    try {
      if (!this.resetToken && sessionStorage.getItem(tokenKey)) {
        this.user = await api<User>('/auth/me')
        this.readHash()
      }
    } catch (error) { this.logout(); this.error = errorText(error) }
    finally { this.starting = false }
  },
  beforeUnmount() {
    window.removeEventListener('session-ended', this.endSession)
    window.removeEventListener('hashchange', this.readHash)
  },
  methods: {
    readHash() {
      const hash = window.location.hash.slice(1)
      this.resetToken = /^reset\/([a-f0-9]{64})$/.exec(hash)?.[1] ?? ''
      if (this.resetToken) return
      this.subscriptionId = Number(/^subscriptions\/([1-9]\d*)$/.exec(hash)?.[1] ?? 0)
      const target = this.subscriptionId ? 'subscriptions' : hash === 'payments' ? 'analytics' : hash
      const allowed = this.links.find(item => item.view === target)
      this.page = allowed?.view ?? 'subscriptions'
    },
    finishReset(changed: boolean) {
      this.resetToken = ''
      this.logout()
      this.notice = changed ? 'Пароль сохранён. Войди с новым паролем.' : ''
    },
    endSession(event: Event) {
      this.logout()
      this.error = (event as CustomEvent<string>).detail || 'Войдите снова.'
    },
    logout() {
      sessionStorage.removeItem(tokenKey)
      this.user = null
      this.page = 'subscriptions'
      this.mode = 'login'
      this.password = this.error = ''
      this.supportOpen = false
      window.location.hash = ''
    },
    openSupport() {
      this.error = this.password = ''
      this.supportOpen = true
    },
    swapMode() {
      this.mode = this.mode === 'login' ? 'register' : 'login'
      this.error = ''
    },
    async submit() {
      if (this.password.length < 8 || new TextEncoder().encode(this.password).length > 72) {
        this.error = 'Введите пароль от 8 символов и до 72 байтов.'
        return
      }
      this.busy = true
      this.error = ''
      try {
        const session = await api<Session>('/auth/' + this.mode, 'POST', { email: this.email.trim(), password: this.password })
        sessionStorage.setItem(tokenKey, session.access_token)
        this.user = session.user
        this.password = ''
        this.page = session.user.role === 'admin' ? 'admin' : 'subscriptions'
        window.location.hash = this.page
      } catch (error) { this.error = errorText(error) }
      finally { this.busy = false }
    },
  },
})
</script>

<template>
  <ResetPasswordView v-if="resetToken" :token="resetToken" @done="finishReset(true)" @cancel="finishReset(false)" />
  <div v-else-if="starting" class="auth-layout"><p role="status">Загрузка…</p></div>
  <div v-else-if="!user" class="auth-layout">
    <main class="auth-card">
      <div class="brand"><strong>SubHook</strong></div>
      <SupportRequestForm v-if="supportOpen" :initial-email="email" :initial-topic="mode === 'register' ? 'registration' : 'recovery'" @back="supportOpen = false" />
      <template v-else>
      <h1>{{ mode === 'login' ? 'Вход в аккаунт' : 'Регистрация' }}</h1>
      <p class="muted">Ваши подписки, расходы и ближайшие списания</p>
      <p v-if="notice" class="success" role="status">{{ notice }}</p>
      <form @submit.prevent="submit">
        <label>Email<input v-model.trim="email" type="email" required maxlength="254" autocomplete="username"></label>
        <label>Пароль<input v-model="password" type="password" required minlength="8" maxlength="72" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"></label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="primary full-width" :disabled="busy">{{ mode === 'login' ? 'Войти' : 'Создать аккаунт' }}</button>
      </form>
      <div class="actions">
        <button type="button" class="link-button" :disabled="busy" @click="swapMode">{{ mode === 'login' ? 'Зарегистрироваться' : 'Вернуться ко входу' }}</button>
        <button type="button" class="link-button" :disabled="busy" @click="openSupport">Связаться с администратором</button>
      </div>
      </template>
    </main>
  </div>
  <template v-else>
    <header class="topbar"><div class="topbar-inner">
      <a href="#subscriptions" class="brand"><strong>SubHook</strong></a>
      <nav aria-label="Разделы">
        <a v-for="item in links" :key="item.view" :href="'#' + item.view"
          :aria-current="page === item.view ? 'page' : undefined">{{ item.label }}</a>
      </nav>
      <div class="account"><small>{{ user.email }}</small><button type="button" @click="logout">Выйти</button></div>
    </div></header>
    <main class="workspace"><component :is="component" :key="page" v-bind="page === 'admin' ? { account: user } : page === 'subscriptions' ? { subscriptionId } : {}" /></main>
  </template>
</template>

