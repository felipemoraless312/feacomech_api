<!-- Escaparate del inicio con las mejores fotografías de las Jornadas 2026: mosaico editorial
     (una foto grande, una vertical y piezas menores) que lleva a la memoria fotográfica, cada
     foto a su momento. En el celular se muestran las cinco primeras. -->
<template>
  <section class="relative isolate overflow-hidden bg-marca-950 py-12 text-white sm:py-16">
    <div class="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[30%] bg-marca-900 [clip-path:polygon(30%_0,100%_0,100%_100%,0_100%)] lg:block" />
    <UContainer>
      <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p v-revelar class="font-display text-xs font-semibold uppercase tracking-[0.28em] text-acento-300 sm:text-sm">Memoria fotográfica</p>
          <h2 v-revelar="60" class="mt-2 font-display text-3xl font-bold uppercase leading-[0.95] tracking-[0.03em] sm:text-5xl">
            Así vivimos las {{ J.edicion }} Jornadas
          </h2>
          <p v-revelar="120" class="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            {{ J.titulo }} &amp; {{ J.subtitulo }} · {{ J.fechas }} · {{ J.sede.nombre }}
          </p>
        </div>
        <UButton v-revelar="160" to="/jornadas-2026/memoria" :label="`Ver las ${FOTOS_MEMORIA.length} fotografías`" trailing-icon="i-lucide-arrow-right" size="lg" class="shrink-0 self-start bg-white text-marca-900 hover:bg-marca-50 sm:self-auto" />
      </div>

      <div class="mt-8 grid auto-rows-[8.5rem] grid-cols-2 gap-2 sm:mt-10 sm:auto-rows-[10rem] sm:gap-3 lg:auto-rows-[12rem] lg:grid-cols-4">
        <NuxtLink
          v-for="(f, i) in fotos"
          :key="f.archivo"
          v-revelar.escala="i * 70"
          :to="`/jornadas-2026/memoria#${f.capituloId}`"
          class="pieza group relative overflow-hidden"
          :class="f.clase"
          :aria-label="`${f.capitulo}: ${f.alt}`"
        >
          <img
            :src="fotoChica(f)"
            :srcset="srcsetFoto(f)"
            :sizes="i === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'"
            :width="f.w"
            :height="f.h"
            alt=""
            loading="lazy"
            decoding="async"
            class="size-full object-cover"
            :class="f.encuadre"
            :style="{ backgroundColor: f.color }"
          >
          <span class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-marca-950/85 to-transparent px-3 pt-8 pb-2.5 sm:px-4 sm:pb-3">
            <span class="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-white sm:text-xs">
              <span class="h-0.5 w-4 bg-acento-400" aria-hidden="true" />{{ f.capitulo }}
            </span>
          </span>
        </NuxtLink>
      </div>
    </UContainer>
  </section>
</template>

<script setup lang="ts">
import { JORNADAS_2026 as J } from '#shared/jornadas2026'
import { CAPITULOS_MEMORIA, FOTOS_MEMORIA, fotoChica, srcsetFoto } from '#shared/jornadas2026-memoria'

// Selección y lugar de cada foto en el mosaico (4 columnas × 3 renglones en escritorio).
const SELECCION: { archivo: string, clase: string, encuadre?: string }[] = [
  { archivo: 'j26-097', clase: 'col-span-2 row-span-2' }, // auditorio lleno
  { archivo: 'j26-095', clase: 'row-span-2' }, // vestíbulo desde lo alto
  { archivo: 'j26-093', clase: '' }, // mesa de honor
  { archivo: 'j26-011', clase: '' }, // carteles científicos
  { archivo: 'j26-092', clase: 'hidden lg:block', encuadre: 'object-[50%_25%]' }, // mensaje desde el atril
  { archivo: 'j26-062', clase: 'hidden lg:block' }, // reconocimiento
  { archivo: 'j26-065', clase: 'hidden lg:block lg:col-span-2' }, // fotografía de grupo
]

const fotos = SELECCION.map(({ archivo, clase, encuadre }) => {
  const c = CAPITULOS_MEMORIA.find(c => c.fotos.some(f => f.archivo === archivo))!
  const f = c.fotos.find(f => f.archivo === archivo)!
  return { ...f, clase, encuadre, capitulo: c.titulo, capituloId: c.id }
})
</script>

<style scoped>
.pieza img { transition: transform 900ms var(--curva-salida), filter 300ms ease; }
.pieza:focus-visible { outline: 3px solid var(--color-acento-400); outline-offset: 2px; }
@media (hover: hover) {
  .pieza:hover img { transform: scale(1.04); filter: brightness(1.06); }
}
@media (prefers-reduced-motion: reduce) {
  .pieza img { transition: none; }
  .pieza:hover img { transform: none; }
}
</style>
