<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import BaseCard from '../components/BaseCard.vue'
import PageControls from '../components/PageControls.vue'
import { api, errorText, resetLinkFor } from '../api'
import type { Page, Role, User } from '../types'

const roles = { user: 'Пользователь', admin: 'Администратор' }
export default defineComponent({
  components: { BaseCard, PageControls },
  props: { account: { type: Object as PropType<User>, required: true } },
  data() {
    return { rows: [] as User[], roles, page: 1, limit: 10, total: 0, search: '', requestId: 0,
      loading: true, busy: false, error: '', message: '', resetLink: '', resetEmail: '' }
  },
  watch: { search() { void this.load(1) } },
  mounted() { void this.load() },
  methods: {
    async load(requestedPage?: number): Promise<void> {
      const request = ++this.requestId
      const page = requestedPage ?? this.page
      this.loading = true
      this.error = ''
      const query = new URLSearchParams({ page: String(page), limit: String(this.limit), q: this.search.trim() })
      try {
        const result = await api<Page<User>>('/admin/users?' + query)
        if (request !== this.requestId) return
        this.rows = result.items
        this.total = result.total
        this.page = result.page
      } catch (error) { if (request === this.requestId) this.error = errorText(error) }
      finally { if (request === this.requestId) this.loading = false }
    },
    date(value?: string | null) { return value ? new Date(value).toLocaleDateString('ru-RU') : 'Нет записи' },
    async perform(row: User, action: string, method: string, body?: object) {
      if (this.busy) return
      this.busy = true
      this.error = this.message = this.resetLink = this.resetEmail = ''
      try {
        const result = await api<{ token: string }>('/admin/users/' + row.id + '/' + action, method, body)
        if (action === 'password-reset') {
          this.resetLink = resetLinkFor(result.token)
          this.resetEmail = row.email
        } else {
          this.message = 'Изменения сохранены.'
          await this.load()
        }
      } catch (error) { this.error = errorText(error); await this.load(); this.error = errorText(error) }
      finally { this.busy = false }
    },
    changeRole(row: User, event: Event) {
      const select = event.target as HTMLSelectElement
      const role = select.value as Role
      select.value = row.role
      if (role !== row.role && window.confirm('Изменить роль для ' + row.email + '?')) {
        void this.perform(row, 'role', 'PATCH', { role })
      }
    },
    block(row: User) {
      if (window.confirm((row.blockedAt ? 'Разблокировать ' : 'Заблокировать ') + row.email + '?')) {
        void this.perform(row, 'block', 'PATCH', { blocked: !row.blockedAt })
      }
    },
    revoke(row: User) {
      if (window.confirm('Завершить все сеансы для ' + row.email + '?')) {
        void this.perform(row, 'revoke-sessions', 'POST')
      }
    },
  },
})
</script>

<template>
  <div class="page-header"><h1>Пользователи</h1></div>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-if="message" class="success" role="status">{{ message }}</p>
  <BaseCard v-if="resetLink" title="Ссылка восстановления">
    <p>Передай ссылку пользователю {{ resetEmail }}. Она действует 30 минут и используется один раз.</p>
    <label>Ссылка<input readonly :value="resetLink" @focus="($event.target as HTMLInputElement).select()"></label>
    <div class="actions"><button type="button" @click="resetLink = ''">Скрыть ссылку</button></div>
  </BaseCard>
  <BaseCard>
    <div class="actions">
      <label>Поиск по email или ID<input v-model="search" maxlength="254"></label>
    </div>
    <p v-if="loading" role="status">Загрузка аккаунтов…</p>
    <p v-else-if="!rows.length">Пользователи не найдены.</p>
    <div v-else class="table-shell">
      <table>
        <thead><tr><th>ID</th><th>Email</th><th>Регистрация</th><th>Роль</th><th>Статус</th><th>Действия</th></tr></thead>
        <tbody><tr v-for="row in rows" :key="row.id">
          <td>{{ row.id }}</td><td>{{ row.email }}</td><td>{{ date(row.createdAt) }}</td>
          <td><select :aria-label="'Роль ' + row.email" :value="row.role" :disabled="busy || row.id === account.id" @change="changeRole(row, $event)"><option v-for="(label, role) in roles" :key="role" :value="role">{{ label }}</option></select></td>
          <td><span class="badge" :class="row.blockedAt ? 'cancelled' : 'active'">{{ row.blockedAt ? 'Заблокирован' : 'Активен' }}</span></td>
          <td><div v-if="row.role !== 'admin'" class="actions">
            <button :disabled="busy" @click="block(row)">{{ row.blockedAt ? 'Разблокировать' : 'Заблокировать' }}</button>
            <button :disabled="busy" @click="revoke(row)">Завершить сеансы</button>
            <button :disabled="busy || Boolean(row.blockedAt)" @click="perform(row, 'password-reset', 'POST')">Ссылка восстановления</button>
          </div></td>
        </tr></tbody>
      </table>
    </div>
    <PageControls :page="page" :limit="limit" :total="total" @change="load" />
  </BaseCard>
</template>
