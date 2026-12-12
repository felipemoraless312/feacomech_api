<!-- Calificación de 1 a 5 en estrellas (sólo lectura). Admite fracciones: 4.6 llena cuatro
     estrellas y el 60 % de la quinta. En cobre, el acento del sitio. -->
<template>
  <span class="relative inline-flex shrink-0 align-middle" role="img" :aria-label="`${texto} de 5 estrellas`">
    <span class="flex text-gris-200 dark:text-white/15" :class="espacio" aria-hidden="true">
      <svg v-for="i in 5" :key="i" viewBox="0 0 20 20" :class="tamano" fill="currentColor"><path :d="ESTRELLA" /></svg>
    </span>
    <span class="absolute inset-y-0 left-0 flex overflow-hidden text-acento-500" :class="espacio" :style="{ width: `${Math.max(0, Math.min(5, valor)) / 5 * 100}%` }" aria-hidden="true">
      <svg v-for="i in 5" :key="i" viewBox="0 0 20 20" :class="tamano" class="shrink-0" fill="currentColor"><path :d="ESTRELLA" /></svg>
    </span>
  </span>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{ valor: number, tamano?: string, espacio?: string }>(), { tamano: 'size-4', espacio: 'gap-0.5' })

const ESTRELLA = 'M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z'
const texto = computed(() => props.valor.toLocaleString('es-MX', { maximumFractionDigits: 1 }))
</script>
