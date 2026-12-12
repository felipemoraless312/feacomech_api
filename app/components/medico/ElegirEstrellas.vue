<!-- Elegir de 1 a 5 estrellas. Se comporta como un grupo de opciones (flechas del teclado,
     Tab entra a la elegida) y al pasar el cursor anticipa la calificación con su significado. -->
<template>
  <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
    <div role="radiogroup" :aria-label="etiqueta" class="flex" :class="grande ? 'gap-1' : 'gap-0.5'" @mouseleave="encima = 0">
      <button
        v-for="n in 5"
        :key="n"
        ref="botones"
        type="button"
        role="radio"
        :aria-checked="modelo === n"
        :aria-label="`${n} ${n === 1 ? 'estrella' : 'estrellas'}: ${SIGNIFICADO[n - 1]}`"
        :tabindex="(modelo ?? 1) === n ? 0 : -1"
        class="estrella rounded-md p-0.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
        :class="n <= (encima || modelo || 0) ? 'text-acento-500' : 'text-gris-200 dark:text-white/15'"
        @mouseenter="encima = n"
        @click="modelo = n"
        @keydown="tecla($event, n)"
      >
        <svg viewBox="0 0 20 20" :class="grande ? 'size-9' : 'size-6'" fill="currentColor" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" /></svg>
      </button>
    </div>
    <span v-if="encima || modelo" class="text-sm font-medium text-toned" aria-hidden="true">{{ SIGNIFICADO[(encima || modelo || 1) - 1] }}</span>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ etiqueta: string, grande?: boolean }>(), { grande: false })
const modelo = defineModel<number | null>({ default: null })

const SIGNIFICADO = ['Mala', 'Regular', 'Buena', 'Muy buena', 'Excelente']
const encima = ref(0)
const botones = useTemplateRef<HTMLButtonElement[]>('botones')

function tecla(e: KeyboardEvent, n: number) {
  const siguiente = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(5, n + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(1, n - 1) : 0
  if (!siguiente) return
  e.preventDefault()
  modelo.value = siguiente
  botones.value?.[siguiente - 1]?.focus()
}
</script>

<style scoped>
.estrella { transition: transform 120ms ease, color 120ms ease; }
.estrella:hover { transform: scale(1.12); }
.estrella:active { transform: scale(0.94); }
@media (prefers-reduced-motion: reduce) {
  .estrella, .estrella:hover, .estrella:active { transition: none; transform: none; }
}
</style>
