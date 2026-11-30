<!-- Constancia de participación en las Jornadas Académicas FEACOMECH 2026.
     Diseño oficial (CONSTANCIAS.ai): el fondo es la hoja de Illustrator sin el párrafo ni el
     QR de muestra; encima van el nombre, el párrafo según el tipo, el QR real y el folio.
     Las medidas están en puntos (pt) del archivo original: la hoja mide 792 × 612 pt (carta).
     Se imprime o guarda como PDF; el QR lleva a esta misma página, que confirma su autenticidad. -->
<template>
  <div v-if="c">
    <!-- Sello de verificación (sólo en pantalla) -->
    <div class="mx-auto mb-5 max-w-[11in] px-4 print:hidden">
      <div v-if="c.revocadaEn" class="flex items-start gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-900 ring-1 ring-red-200">
        <UIcon name="i-lucide-shield-x" class="size-5 shrink-0" />
        <p><strong>Constancia revocada.</strong> {{ c.motivoRevocacion ?? 'Este documento ya no es válido.' }}</p>
      </div>
      <div v-else class="flex flex-wrap items-center gap-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
        <UIcon name="i-lucide-shield-check" class="size-5 shrink-0 text-emerald-600" />
        <p class="flex-1"><strong>Documento auténtico</strong> emitido por la FEACOMECH · Folio {{ c.folio }}</p>
        <UButton icon="i-lucide-download" label="Descargar PDF" size="sm" @click="descargar" />
      </div>
    </div>

    <!-- Escala para que la hoja quepa en pantallas pequeñas -->
    <div ref="contenedor" class="mx-auto overflow-hidden print:overflow-visible" :style="{ height: `${altoEscalado}px`, maxWidth: '11in' }">
      <article class="hoja relative origin-top-left overflow-hidden bg-white shadow-flotante print:shadow-none" :style="{ transform: `scale(${escala})` }">
        <img src="/jornadas/constancia-fondo.jpg" alt="" class="absolute inset-0 size-full select-none" draggable="false">

        <!-- Nombre, sobre la línea negra del diseño (x 141.6–650.4 pt, y 332.5 pt) -->
        <div class="absolute flex items-end justify-center text-center" style="left: 141.6pt; width: 508.8pt; top: 284pt; height: 46pt">
          <h1 class="nombre leading-[1.02]" :style="{ fontSize: `${tamanoNombre}pt` }">{{ c.nombre }}</h1>
        </div>

        <!-- Párrafo según el tipo de participación (y 347–429 pt en el diseño) -->
        <div class="parrafo absolute text-center" :style="c.qrIesch ? 'left: 152pt; width: 488pt; top: 347pt' : 'left: 130pt; width: 532pt; top: 347pt'">
          <p v-for="(r, i) in texto.renglones(c.detalle)" :key="i">{{ r }}</p>
        </div>

        <!-- Los QR son SVG generados en el servidor por la librería qrcode (sólo trazos). -->
        <template v-if="c.qrIesch">
          <!-- QR del IESCH del diseño oficial, en su lugar; el de la FEACOMECH, a la izquierda -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="qr absolute bg-white" style="left: 662pt; top: 175pt; width: 108pt; height: 108pt; padding: 3pt" v-html="c.qrIesch" />
          <div class="absolute text-center" style="left: 58pt; top: 352pt; width: 82pt">
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div class="qr mx-auto bg-white" style="width: 74pt; height: 74pt; padding: 2pt" v-html="c.qr" />
            <p class="folio mt-[2pt]">Validación FEACOMECH</p>
            <p class="folio">Folio {{ c.folio }}</p>
          </div>
        </template>
        <template v-else>
          <!-- QR de verificación de la FEACOMECH, en el lugar del QR del diseño -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="qr absolute bg-white" style="left: 662pt; top: 175pt; width: 108pt; height: 108pt; padding: 3pt" v-html="c.qr" />
          <p class="folio absolute text-center" style="left: 662pt; width: 108pt; top: 283pt">
            Folio {{ c.folio }}
          </p>
        </template>

        <div v-if="c.revocadaEn" class="absolute inset-0 flex items-center justify-center">
          <p class="-rotate-12 rounded-lg border-4 border-red-600 bg-white/70 px-8 py-3 text-5xl font-bold uppercase text-red-600">Revocada</p>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { PARTICIPACION, type TipoParticipacion } from '#shared/constancias-jornadas'

definePageMeta({ layout: 'impresion' })

interface Constancia {
  codigo: string, folio: string, tipo: TipoParticipacion, nombre: string, detalle: string | null, horas: number | null
  emitidaEn: string, revocadaEn: string | null, motivoRevocacion: string | null, url: string, qr: string, qrIesch: string | null
}
const route = useRoute()
const { data: c, error } = await useFetch<Constancia>(`/api/publico/jornadas/constancia/${route.params.codigo}`)
if (error.value) throw createError({ statusCode: 404, statusMessage: 'Constancia no encontrada', fatal: true })

const texto = computed(() => PARTICIPACION[c.value!.tipo])
useSeoMeta({ title: () => `${texto.value.documento} · ${c.value?.nombre ?? ''}`, robots: 'noindex' })

// El nombre ocupa una línea sobre la línea negra; los nombres largos se reducen (o pasan a dos líneas).
const tamanoNombre = computed(() => {
  const n = c.value?.nombre.length ?? 0
  return n <= 28 ? 26 : n <= 36 ? 22 : n <= 46 ? 18 : 16
})

// La hoja mide 11in (1056 px); en pantallas angostas se reduce para verse completa.
const contenedor = ref<HTMLElement>()
const escala = ref(1)
const altoEscalado = computed(() => 816 * escala.value)
function ajustar() {
  const ancho = contenedor.value?.parentElement?.clientWidth ?? 1056
  escala.value = Math.min(1, (ancho - 16) / 1056)
}
onMounted(() => {
  ajustar()
  window.addEventListener('resize', ajustar)
})
onBeforeUnmount(() => window.removeEventListener('resize', ajustar))

// "Descargar PDF": el diálogo de impresión del navegador con la hoja ya en tamaño carta.
function descargar() {
  window.print()
}
</script>

<style scoped>
.hoja { width: 11in; height: 8.5in; }
.nombre {
  font-family: 'Overpass', 'Barlow', sans-serif;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.01em;
  color: #2a4294;
  text-wrap: balance;
}
.parrafo {
  font-family: 'Overpass', 'Barlow', sans-serif;
  font-weight: 700;
  font-size: 16pt;
  line-height: 16pt;
  color: #1d1d1b;
  text-wrap: balance;
}
.qr :deep(svg) { width: 100%; height: 100%; display: block; }
.folio {
  font-family: 'Overpass', 'Barlow', sans-serif;
  font-weight: 700;
  font-size: 7pt;
  letter-spacing: 0.04em;
  color: #2a4294;
  background: #fff;
  padding: 1pt 0 2pt;
}
@media print {
  @page { size: letter landscape; margin: 0; }
  .hoja { transform: none !important; box-shadow: none; }
}
</style>
