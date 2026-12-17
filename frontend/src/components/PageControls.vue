<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  props: { page: { type: Number, required: true }, total: { type: Number, required: true }, limit: { type: Number, required: true } },
  emits: { change: (page: number) => page >= 1 },
  computed: {
    pages() { return Math.max(1, Math.ceil(this.total / this.limit)) },
  },
})
</script>

<template>
  <div v-if="pages > 1" class="pager">
    <button type="button" :disabled="page <= 1" @click="$emit('change', page - 1)">Назад</button>
    <span>Страница {{ page }} из {{ pages }}</span>
    <button type="button" :disabled="page >= pages" @click="$emit('change', page + 1)">Далее</button>
  </div>
</template>

