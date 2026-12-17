<script lang="ts">
import { defineComponent } from 'vue'
import { logo } from '../api'

export default defineComponent({
  props: { id: { type: Number, required: true }, name: { type: String, required: true }, mime: { type: String, default: '' } },
  data() { return { preview: '', disposed: false } },
  async mounted() {
    if (!this.mime) return
    try {
      const url = await logo(this.id)
      if (this.disposed) URL.revokeObjectURL(url)
      else this.preview = url
    } catch { this.preview = '' }
  },
  beforeUnmount() {
    this.disposed = true
    if (this.preview) URL.revokeObjectURL(this.preview)
  },
})
</script>

<template>
  <div class="service-mark" aria-hidden="true">
    <img v-if="preview" :src="preview" alt="">
    <span v-else>{{ name.slice(0, 1).toUpperCase() }}</span>
  </div>
</template>

