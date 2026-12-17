<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  props: { title: { type: String, default: '' } },
})
</script>

<template>
  <section class="card">
    <header v-if="title || $slots.header" class="card-header">
      <slot name="header"><h2>{{ title }}</h2></slot>
    </header>
    <slot />
  </section>
</template>

