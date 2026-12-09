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
        <UButton icon="i-lucide-download" :label="generando ? 'Generando PDF…' : 'Descargar PDF'" :loading="generando" size="sm" @click="descargar" />
      </div>
      <p v-if="errorPdf" class="mt-2 text-sm text-red-700">
        {{ errorPdf }}
      </p>
      <p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <NuxtLink to="/jornadas-2026/constancias" class="inline-flex items-center gap-1 hover:text-highlighted">
          <UIcon name="i-lucide-files" class="size-3.5" />Mis constancias
        </NuxtLink>
        <span>¿Problemas para descargar?
          <a v-if="soporteWhatsapp" :href="soporteWhatsapp" target="_blank" rel="noopener" class="font-semibold text-marca-700 hover:underline dark:text-marca-200">Soporte técnico por WhatsApp</a>
        </span>
      </p>
    </div>

    <!-- Escala para que la hoja quepa en pantallas pequeñas -->
    <div ref="contenedor" class="mx-auto overflow-hidden print:overflow-visible" :style="{ height: `${altoEscalado}px`, maxWidth: '11in' }">
      <article ref="hoja" class="hoja relative origin-top-left overflow-hidden bg-white shadow-flotante print:shadow-none" :style="{ transform: `scale(${escala})` }">
        <img src="/jornadas/constancia-fondo.jpg" alt="" class="absolute inset-0 size-full select-none" draggable="false">

        <!-- Nombre, sobre la línea negra del diseño (x 141.6–650.4 pt, y 332.5 pt) -->
        <div class="absolute flex items-end justify-center text-center" style="left: 141.6pt; width: 508.8pt; top: 284pt; height: 46pt">
          <!-- Varios nombres (presentadores de un cartel): sólo se parte el renglón entre nombres. -->
          <h1 class="nombre leading-[1.02]" :style="{ fontSize: `${tamanoNombre}pt` }">
            <template v-for="(n, i) in nombres" :key="i"><span class="whitespace-nowrap">{{ n }}{{ i < nombres.length - 1 ? ',' : '' }}</span>{{ ' ' }}</template>
          </h1>
        </div>

        <!-- Párrafo según el tipo de participación (y 347–429 pt en el diseño) -->
        <div class="parrafo absolute text-center" style="left: 130pt; width: 520pt; top: 347pt" :style="tamanoParrafo">
          <p v-for="(r, i) in renglones" :key="i">{{ r }}</p>
        </div>

        <!-- Los QR son SVG generados en el servidor por la librería qrcode (sólo trazos). -->
        <template v-if="c.qrIesch">
          <!-- QR del IESCH del diseño oficial, en su lugar; el de la FEACOMECH, debajo y en la
               misma columna (centrado bajo el del IESCH), con su leyenda y folio. -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="qr absolute bg-white" style="left: 662pt; top: 175pt; width: 108pt; height: 108pt; padding: 3pt" v-html="c.qrIesch" />
          <p class="folio absolute text-center" style="left: 662pt; width: 108pt; top: 283pt">
            Validación académica IESCH
          </p>
          <div class="absolute text-center" style="left: 662pt; top: 302pt; width: 108pt">
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div class="qr mx-auto bg-white" style="width: 82pt; height: 82pt; padding: 3pt" v-html="c.qr" />
            <p class="folio">Validación FEACOMECH</p>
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
import { nombresConstancia, PARTICIPACION, type TipoParticipacion } from '#shared/constancias-jornadas'
import { DESARROLLADOR } from '#shared/desarrollo'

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
// Los de varias personas (hasta ~5 autores de un cartel) bajan más para caber en 2–3 renglones.
const nombres = computed(() => c.value!.tipo === 'PRESENTADOR' ? nombresConstancia(c.value!.nombre) : [c.value!.nombre])
const tamanoNombre = computed(() => {
  const n = c.value?.nombre.length ?? 0
  return n <= 28 ? 26 : n <= 36 ? 22 : n <= 46 ? 18 : n <= 60 ? 16 : n <= 90 ? 14 : n <= 130 ? 12.5 : 11
})

// Los títulos de cartel muy largos ocupan varios renglones: se reduce la letra para que el
// párrafo no llegue a las firmas. Los párrafos habituales (≤ 130 caracteres el primero) no cambian.
const renglones = computed(() => texto.value.renglones(c.value!.detalle))
const tamanoParrafo = computed(() => {
  const n = renglones.value[0]?.length ?? 0
  const pt = n <= 130 ? 16 : n <= 180 ? 14.5 : 13
  return { fontSize: `${pt}pt`, lineHeight: `${pt}pt` }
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
  // Desde la lista de constancias («Descargar PDF»): se genera al abrir la página.
  if (route.query.descargar && !c.value?.revocadaEn) {
    router.replace({ query: {} })
    descargar()
  }
})

// Soporte técnico: el número se arma sólo en el navegador (no va completo en el HTML).
const router = useRouter()
const listo = ref(false)
onMounted(() => (listo.value = true))
const soporteWhatsapp = computed(() => listo.value
  ? `https://wa.me/52${DESARROLLADOR.contacto.telefono.join('')}?text=${encodeURIComponent(`Hola, necesito soporte técnico con mi constancia de las Jornadas 2026 (folio ${c.value?.folio ?? ''}).`)}`
  : '')
onBeforeUnmount(() => window.removeEventListener('resize', ajustar))

// "Descargar PDF": archivo PDF carta horizontal (792 × 612 pt) generado en el navegador.
// No usa el diálogo de impresión: en el celular ése ignora @page y sale en A4 o vertical.
// La hoja se captura sin la escala de pantalla a 2.5×, la resolución del fondo (2640 × 2040 px).
const hoja = ref<HTMLElement>()
const generando = ref(false)
const errorPdf = ref('')
async function descargar() {
  if (!hoja.value || generando.value) return
  generando.value = true
  errorPdf.value = ''
  try {
    const [{ domToJpeg }, { jsPDF }] = await Promise.all([import('modern-screenshot'), import('jspdf')])
    await document.fonts.ready
    const opciones = { width: 1056, height: 816, scale: 2.5, quality: 0.92, backgroundColor: '#ffffff', style: { transform: 'none', boxShadow: 'none' } }
    // Safari a veces omite imágenes y fuentes en la primera captura: se descarta la primera.
    if (/iP(hone|ad|od)|Safari/.test(navigator.userAgent) && !/Chrome|Android/.test(navigator.userAgent)) await domToJpeg(hoja.value, opciones)
    const imagen = await domToJpeg(hoja.value, opciones)
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter', compress: true })
    pdf.setProperties({ title: `Constancia ${c.value!.folio} · ${c.value!.nombre}`, author: 'FEACOMECH' })
    pdf.addImage(imagen, 'JPEG', 0, 0, 792, 612)
    pdf.save(`Constancia FEACOMECH ${c.value!.folio}.pdf`)
  }
  catch {
    errorPdf.value = 'No se pudo generar el PDF en este dispositivo. Intente de nuevo o use «Imprimir o guardar como PDF».'
  }
  finally {
    generando.value = false
  }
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
