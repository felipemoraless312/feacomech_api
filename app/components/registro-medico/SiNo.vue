<!-- Pregunta de sí o no con dos botones (para el formulario de registro de médicos). -->
<template>
  <div class="inline-flex rounded-full bg-elevated p-1" role="radiogroup" :aria-label="etiqueta">
    <button
      v-for="o in OPCIONES"
      :key="o.label"
      type="button"
      role="radio"
      :aria-checked="modelo === o.valor"
      class="rounded-full px-5 py-1.5 text-sm font-semibold transition"
      :class="modelo === o.valor ? 'bg-default text-marca-800 shadow-sm dark:text-white' : 'text-muted hover:text-highlighted'"
      @click="modelo = o.valor"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ etiqueta: string }>()
const modelo = defineModel<boolean>({ required: true })
const OPCIONES = [{ label: 'Sí', valor: true }, { label: 'No', valor: false }] as const
</script>
