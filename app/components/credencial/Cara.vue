<!-- Una cara de la credencial digital (tarjeta CR80: 85.6 × 54 mm). Lenguaje de documento oficial:
     banda institucional morada, filete cobre con microimpresión y una roseta de seguridad de
     líneas finas (como en los billetes) detrás de los datos.
     Frente: nombre en un renglón, especialidad, colegio, folio del colegio y folio de validación.
     Reverso: QR de verificación, folio de validación (a todo lo ancho), cédula, fecha de afiliación
     y demás colegios.
     Todo está en `em`: la tarjeta escala con su ancho en pantalla y mide lo real al imprimir. -->
<template>
  <div class="cara relative isolate flex size-full flex-col overflow-hidden rounded-[0.84em] bg-[#f7f4fb] text-marca-950 ring-1 ring-marca-200/80">
    <!-- Sello de fondo: roseta de seguridad con el escudo de la FEACOMECH como marca de agua al centro -->
    <div class="sello pointer-events-none absolute -z-10" :class="cara === 'frente' ? 'sello-frente' : 'sello-reverso'" aria-hidden="true">
      <svg class="roseta" viewBox="-330 -330 660 660">
        <path v-for="(d, i) in ROSETA" :key="i" :d="d" />
      </svg>
      <img src="/img/marca/escudo-512.png" alt="" class="marca-agua" width="443" height="512">
    </div>

    <!-- Frente -->
    <template v-if="cara === 'frente'">
      <header class="banda flex items-center gap-[0.6em] px-[5%] pt-[0.75em] pb-[0.65em] text-white">
        <span class="flex size-[2.35em] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_0.15em_0.4em_rgb(0_0_0/0.25)]">
          <img src="/img/marca/escudo-160.png" alt="" class="h-[1.75em] w-auto" width="138" height="160">
        </span>
        <div class="min-w-0 flex-1">
          <p class="font-display text-[1em] font-bold leading-none tracking-[0.06em]">FEACOMECH</p>
          <p class="mt-[0.3em] text-[0.45em] font-medium leading-[1.3] text-white/80">Federación de Asociaciones y Colegios Médicos del Estado de Chiapas</p>
        </div>
        <Estado />
      </header>
      <Microtexto />

      <div class="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-[0.55em] px-[5%] pt-[0.7em] pb-[0.6em]">
        <div class="flex min-h-0 items-center gap-[0.85em]">
          <div class="shrink-0 rounded-[0.45em] bg-white p-[0.14em] shadow-[0_0.25em_0.6em_-0.2em_rgb(50_31_70/0.45)] ring-1 ring-marca-200">
            <img v-if="c.fotoId" :src="`/api/archivos/${c.fotoId}`" :alt="c.nombre" class="aspect-[4/5] w-[4.2em] rounded-[0.35em] bg-marca-100 object-cover">
            <span v-else class="flex aspect-[4/5] w-[4.2em] items-center justify-center rounded-[0.35em] bg-marca-100 font-display text-[1.35em] font-bold text-marca-600">{{ iniciales }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <!-- Nombre en un solo renglón: la letra se ajusta a lo largo del nombre -->
            <div class="nombre-caja">
              <p class="nombre font-display font-bold leading-[1.1] text-marca-900" :style="{ '--letras': c.nombre.length }" :title="c.nombre">{{ c.nombre }}</p>
            </div>
            <p class="mt-[0.25em] truncate text-[0.74em] font-semibold text-acento-600">
              {{ especialidad }}
            </p>
            <p class="mt-[0.35em] line-clamp-2 text-[0.58em] leading-[1.35] text-gris-700">
              {{ colegio?.organizacion || 'Sin colegio registrado' }}
            </p>
          </div>
        </div>

        <dl class="grid grid-cols-2 border-t border-marca-200/90 pt-[0.45em]">
          <Dato :etiqueta="colegio?.siglas ? `Folio del colegio (${colegio.siglas})` : 'Folio del colegio'" :valor="colegio?.numeroSocio || 'En trámite'" :tenue="!colegio?.numeroSocio" />
          <Dato etiqueta="Folio de validación FEACOMECH" :valor="c.folio" class="border-l border-marca-200/90 pl-[0.8em]" />
        </dl>
      </div>
    </template>

    <!-- Reverso -->
    <template v-else>
      <div class="flex min-h-0 flex-1 items-center gap-[0.9em] px-[5%] pt-[0.9em] pb-[0.7em]">
        <div class="shrink-0 rounded-[0.55em] bg-white p-[0.45em] shadow-[0_0.3em_0.8em_-0.3em_rgb(50_31_70/0.4)] ring-1 ring-marca-200">
          <!-- SVG generado en el servidor a partir del código de verificación -->
          <div class="qr size-[6.6em]" v-html="c.qr" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="font-display text-[0.95em] font-bold leading-tight text-marca-900">
            Verifique esta credencial
          </p>
          <p class="mt-[0.25em] text-[0.55em] leading-[1.4] text-gris-700">
            Escanee el código con la cámara de su celular para comprobar en línea que está vigente.
          </p>
          <dl class="mt-[0.55em] space-y-[0.45em] border-t border-marca-200/90 pt-[0.5em]">
            <Dato etiqueta="Folio de validación FEACOMECH" :valor="c.folio" grande />
            <div class="grid grid-cols-2 gap-x-[0.8em]">
              <Dato etiqueta="Cédula profesional" :valor="c.cedulaProfesional || 'Sin registrar'" :tenue="!c.cedulaProfesional" />
              <Dato etiqueta="Afiliado desde" :valor="desde || 'En trámite'" :tenue="!desde" />
            </div>
          </dl>
          <p v-if="c.membresias.length > 1" class="mt-[0.45em] line-clamp-2 text-[0.5em] leading-[1.35] text-gris-600">
            También afiliado a {{ c.membresias.slice(1).map(m => m.siglas || m.organizacion).join(', ') }}
          </p>
        </div>
      </div>
      <Microtexto />
      <footer class="banda flex items-center justify-between gap-[1em] px-[5%] py-[0.5em] text-[0.48em] text-white/85">
        <span>Documento personal e intransferible</span>
        <span class="font-semibold tracking-[0.04em] text-white">feacomech.com</span>
      </footer>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { MiCredencialDto } from '~~/server/services/credencial'

const props = defineProps<{ c: MiCredencialDto & { qr: string }, cara: 'frente' | 'reverso' }>()

/** Colegio principal (la membresía más antigua): su nombre y su folio de socio van al frente. */
const colegio = computed(() => props.c.membresias[0] ?? null)
const fmtDesde = new Intl.DateTimeFormat('es-MX', { month: 'short', year: 'numeric', timeZone: 'UTC' })
/** Fecha de afiliación al colegio principal: «may 2024». */
const desde = computed(() => (colegio.value?.desde ? fmtDesde.format(new Date(colegio.value.desde)).replace('.', '') : null))
const especialidad = computed(() => [props.c.especialidad || props.c.profesion || 'Medicina general', props.c.subespecialidad].filter(Boolean).join(', '))
const iniciales = computed(() => props.c.nombre.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase())

/**
 * Roseta de seguridad: curvas cerradas r(θ) = R + a·sin(nθ + fase), cada una un poco girada y
 * más grande que la anterior; al cruzarse forman el moiré de los documentos oficiales.
 * Determinista (igual en servidor y navegador).
 */
const ROSETA = Array.from({ length: 22 }, (_, k) => {
  const R = 120 + k * 7
  const a = 26 + (k % 4) * 3
  const fase = k * 0.16
  const puntos: string[] = []
  for (let i = 0; i <= 360; i++) {
    const t = (i / 360) * Math.PI * 2
    const r = R + a * Math.sin(12 * t + fase) + 9 * Math.sin(5 * t - fase * 2)
    puntos.push(`${(r * Math.cos(t)).toFixed(1)},${(r * Math.sin(t)).toFixed(1)}`)
  }
  return `M${puntos.join('L')}Z`
})

/**
 * Sello de estado sobre la banda: «Vigente 2026» (sello blanco con palomita), «Vencida el
 * 15 mar 2026» (blanco tenue con círculo tachado) o «En trámite» (reloj, tono apagado).
 */
const ICONO = {
  // Trazos de 24×24, para no depender de la librería de íconos dentro de h().
  VIGENTE: 'M20 6 9 17l-5-5',
  VENCIDA: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM5.6 5.6l12.8 12.8',
  EN_TRAMITE: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
}
const fmtVencida = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const textoEstado = computed(() => {
  if (props.c.estado === 'VIGENTE') return `Vigente ${props.c.vigenciaAnio}`
  if (props.c.estado === 'VENCIDA') return props.c.vencidaEl ? `Vencida el ${fmtVencida.format(new Date(props.c.vencidaEl)).replace('.', '')}` : 'Vencida'
  return 'En trámite'
})
const Estado = () => {
  const e = props.c.estado
  return h('span', {
    class: [
      'ms-auto inline-flex shrink-0 items-center gap-[0.35em] self-start whitespace-nowrap rounded-full px-[0.7em] py-[0.32em] text-[0.5em] font-semibold tracking-[0.02em] tabular-nums',
      e === 'VIGENTE' && 'bg-white text-marca-900 shadow-[0_0.15em_0.4em_rgb(0_0_0/0.2)]',
      e === 'VENCIDA' && 'bg-white/85 text-gris-700',
      e === 'EN_TRAMITE' && 'bg-white/10 text-white/75 ring-1 ring-white/25',
    ],
  }, [
    h('svg', { 'viewBox': '0 0 24 24', 'fill': 'none', 'stroke': 'currentColor', 'stroke-width': e === 'VIGENTE' ? 3 : 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'class': ['size-[1.15em]', e === 'VIGENTE' && 'text-emerald-600', e === 'VENCIDA' && 'text-acento-600'], 'aria-hidden': 'true' }, [
      h('path', { d: ICONO[e] }),
    ]),
    textoEstado.value,
  ])
}

/** Filete cobre con microimpresión (el nombre de la Federación repetido, como en los documentos oficiales). */
const MICRO = 'FEDERACIÓN DE ASOCIACIONES Y COLEGIOS MÉDICOS DEL ESTADO DE CHIAPAS · FEACOMECH · '
const Microtexto = () => h('div', { 'class': 'microtexto', 'aria-hidden': 'true' }, MICRO.repeat(4))

/** Dato con su etiqueta: etiqueta pequeña arriba, valor con cifras de ancho fijo abajo. */
const Dato = (p: { etiqueta: string, valor: string, tenue?: boolean, grande?: boolean }) => h('div', { class: 'min-w-0' }, [
  h('dt', { class: 'truncate text-[0.5em] font-medium text-gris-600' }, p.etiqueta),
  h('dd', {
    class: [
      'mt-[0.08em] truncate font-bold leading-tight tracking-[0.03em] tabular-nums',
      p.grande ? 'text-[1em]' : 'text-[0.8em]',
      p.tenue ? 'font-semibold text-gris-500' : 'text-marca-900',
    ],
  }, p.valor),
])
</script>

<style scoped>
.banda {
  background:
    repeating-linear-gradient(135deg, rgb(255 255 255 / 0.045) 0 0.06em, transparent 0.06em 0.3em),
    radial-gradient(120% 140% at 100% 0%, rgb(125 91 166 / 0.55), transparent 60%),
    var(--color-marca-900);
}
.microtexto {
  height: 1.3em;
  overflow: hidden;
  white-space: nowrap;
  background: linear-gradient(90deg, var(--color-acento-600), var(--color-acento-400) 50%, var(--color-acento-600));
  color: rgb(50 31 70 / 0.55);
  font-size: 0.3em;
  line-height: 1.3em;
  font-weight: 700;
  letter-spacing: 0.08em;
}
.sello {
  width: 12.5em;
  aspect-ratio: 1;
}
.sello-frente {
  /* Centrado sobre la parte clara (debajo de la banda), hacia la derecha de los datos */
  right: -1.6em;
  top: 3.2em;
}
.sello-reverso {
  right: -1.2em;
  top: -0.6em;
}
.roseta {
  position: absolute;
  inset: 0;
  fill: none;
  stroke: var(--color-marca-300);
  stroke-width: 0.7;
  opacity: 0.42;
}
/* Escudo como marca de agua: en morado muy tenue, sin competir con el texto. */
.marca-agua {
  position: absolute;
  left: 50%;
  top: 50%;
  height: 4.6em;
  width: auto;
  transform: translate(-50%, -50%);
  opacity: 0.09;
  filter: grayscale(1) sepia(1) hue-rotate(225deg) saturate(2.2);
}
/* El nombre va en un renglón: la letra es la menor entre 1.28em y la que cabe según el número
   de letras (≈0.58em de ancho promedio en Barlow negrita). Con CSS, así funciona igual en
   pantalla y al imprimir. */
.nombre-caja {
  container-type: inline-size;
}
.nombre {
  font-size: min(1.28em, calc(100cqw / (var(--letras) * 0.58)));
  letter-spacing: -0.005em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.qr :deep(svg) {
  width: 100%;
  height: 100%;
}
</style>
