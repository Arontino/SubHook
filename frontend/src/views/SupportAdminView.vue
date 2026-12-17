<script lang="ts">
import { defineComponent } from 'vue'
import BaseCard from '../components/BaseCard.vue'
import PageControls from '../components/PageControls.vue'
import { api, errorText, resetLinkFor } from '../api'
import type { Page, SupportRequest } from '../types'

const topics = { recovery: 'Восстановить пароль', login: 'Проблема со входом', registration: 'Проблема с регистрацией' }

function mailDraft(email: string, subject: string, body = '') {
  const at = email.lastIndexOf('@')
  const address = encodeURIComponent(email.slice(0, at)) + '@' + encodeURIComponent(email.slice(at + 1))
  return 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
}

export default defineComponent({
  components: { BaseCard, PageControls },
  data() {
    return {
      rows: [] as SupportRequest[],
      status: 'open' as 'open' | 'closed',
      page: 1, limit: 10, total: 0, topics,
      reset: null as { email: string; link: string; expiry: string } | null,
      message: '', error: '', loading: false, busy: false,
    }
  },
  mounted() { void this.load(1) },
  methods: {
    mailDraft,
    date(value: string) { return new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) },
    async load(page: number): Promise<void> {
      this.loading = true
      this.error = ''
      const query = new URLSearchParams({ status: this.status, page: String(page), limit: String(this.limit) })
      try {
        const data = await api<Page<SupportRequest>>('/admin/support?' + query)
        if (page > 1 && !data.items.length) return await this.load(Math.max(1, Math.ceil(data.total / this.limit)))
        this.rows = data.items
        this.total = data.total
        this.page = data.page
      } catch (error) { this.error = errorText(error) }
      finally { this.loading = false }
    },
    async act(row: SupportRequest, action: 'close' | 'password-reset') {
      if (this.busy) return
      this.busy = true
      this.message = this.error = ''
      this.reset = null
      try {
        const path = '/admin/support/' + row.id + '/' + action
        if (action === 'password-reset') {
          const { token, expiresAt } = await api<{ token: string; expiresAt: string }>(path, 'POST')
          this.reset = { email: row.email, link: resetLinkFor(token), expiry: expiresAt }
        } else {
          await api(path, 'PATCH')
          this.message = 'Обращение закрыто.'
          await this.load(this.page)
        }
      } catch (error) { this.error = errorText(error) }
      finally { this.busy = false }
    },
  },
})
</script>

<template>
  <div class="page-header"><h1>Поддержка</h1></div>
  <p v-if="message" class="success" role="status">{{ message }}</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <BaseCard v-if="reset" title="Ссылка восстановления">
    <p>Получатель {{ reset.email }}. Ссылка действует до {{ date(reset.expiry) }}.</p>
    <label>Одноразовая ссылка<input readonly :value="reset.link" @focus="($event.target as HTMLInputElement).select()"></label>
    <div class="actions">
      <a :href="mailDraft(reset.email, 'SubHook. Восстановление доступа', 'Для смены пароля откройте одноразовую ссылку.\n\n' + reset.link)">Открыть письмо со ссылкой</a>
      <button type="button" @click="reset = null">Закрыть</button>
    </div>
  </BaseCard>
  <BaseCard>
    <label>Статус
      <select v-model="status" aria-label="Статус обращения" :disabled="busy || loading" @change="reset = null; message = ''; load(1)">
        <option value="open">Открытые</option>
        <option value="closed">Закрытые</option>
      </select>
    </label>
    <p v-if="loading" role="status">Загрузка обращений…</p>
    <p v-else-if="!rows.length" class="muted">Обращений с таким статусом нет.</p>
    <div v-else class="table-shell">
      <table>
        <thead><tr><th>Почта</th><th>Тема</th><th>Получено</th><th>Комментарий</th><th>Действия</th></tr></thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <td>{{ row.email }}</td><td>{{ topics[row.topic] }}</td><td>{{ date(row.createdAt) }}</td>
            <td class="support-message">{{ row.message || '—' }}</td>
            <td><div v-if="!row.closedAt" class="actions">
              <a :href="mailDraft(row.email, 'SubHook. Ответ на обращение №' + row.id)">Ответить</a>
              <button v-if="row.topic !== 'registration'" :disabled="busy" @click="act(row, 'password-reset')">Ссылка восстановления</button>
              <button :disabled="busy" @click="act(row, 'close')">Закрыть обращение</button>
            </div></td>
          </tr>
        </tbody>
      </table>
    </div>
    <PageControls :page="page" :limit="limit" :total="total" @change="load" />
  </BaseCard>
</template>

<style scoped>
.support-message { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 12rem; }
</style>
