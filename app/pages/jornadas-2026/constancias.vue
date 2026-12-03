<!-- Descarga de constancias de las Jornadas 2026: búsqueda por correo o folio, sin cuenta.
     La consulta queda en la URL (?q=) para poder compartir o volver a los resultados. -->
<template>
  <div>
    <section class="relative isolate overflow-hidden bg-marca-950 text-white">
      <div class="cartel-fondo absolute inset-0 -z-10 opacity-90" />
      <svg class="pointer-events-none absolute -right-10 bottom-0 -z-10 h-48 w-[34rem] text-white/15" viewBox="0 0 520 180" fill="none" aria-hidden="true">
        <path v-for="k in 10" :key="k" :d="`M0 ${20 + k * 15} C 120 ${-10 + k * 15}, 230 ${60 + k * 15}, 350 ${20 + k * 15} S 500 ${k * 15}, 540 ${20 + k * 15}`" stroke="currentColor" stroke-width="1.2" />
      </svg>
      <UContainer class="py-10 sm:py-16">
        <NuxtLink to="/jornadas-2026" class="inline-flex items-center gap-1 text-sm text-white/75 hover:text-white">
          <UIcon name="i-lucide-arrow-left" class="size-4" /> Jornadas 2026
        </NuxtLink>
        <p class="mt-6 font-display text-xs font-bold uppercase tracking-[0.22em] text-acento-200 sm:text-sm">
          {{ EVENTO }}
        </p>
        <h1 class="mt-2 font-display text-4xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
          Constancias
        </h1>
        <p class="mt-3 max-w-xl text-base text-white/85 sm:text-lg">
          Consulte y descargue en PDF sus constancias de asistencia, talleres, carteles científicos y ponencias.
        </p>
        <ul class="mt-5 flex flex-wrap gap-2 text-xs sm:text-sm">
          <li v-for="d in datosEvento" :key="d.texto" class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 ring-1 ring-white/15 backdrop-blur">
            <UIcon :name="d.icono" class="size-3.5 text-acento-200" />{{ d.texto }}
          </li>
        </ul>

        <!-- Buscador -->
        <form class="mt-8 max-w-2xl rounded-xl bg-white p-2 text-marca-950 shadow-flotante sm:flex sm:items-center sm:gap-2" @submit.prevent="buscar()">
          <UInput
            v-model="consulta"
            :icon="modo === 'folio' ? 'i-lucide-hash' : modo === 'correo' ? 'i-lucide-mail' : 'i-lucide-search'"
            size="xl"
            variant="none"
            placeholder="Correo de registro o folio"
            class="w-full sm:flex-1"
            type="text"
            inputmode="email"
            enterkeyhint="search"
            autocomplete="email"
            autocapitalize="off"
            spellcheck="false"
            aria-label="Correo de registro o folio"
            :ui="{
              root: 'w-full',
              base: 'min-w-0 bg-transparent text-base text-marca-950 placeholder:text-marca-900/45 dark:text-marca-950',
              leadingIcon: 'text-marca-700',
              trailing: 'pe-1',
            }"
          >
            <template v-if="consulta" #trailing>
              <UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" aria-label="Borrar" class="text-marca-700 hover:text-marca-950" @click="limpiar" />
            </template>
          </UInput>
          <UButton type="submit" label="Buscar" icon="i-lucide-search" size="xl" :loading="cargando" :disabled="!consulta.trim()" class="mt-2 w-full justify-center bg-acento-500 px-6 text-white hover:bg-acento-600 disabled:bg-acento-500/60 sm:mt-0 sm:w-auto" />
        </form>
        <p class="mt-3 flex min-h-5 items-center gap-1.5 text-sm text-white/75" aria-live="polite">
          <template v-if="modo === 'correo'">
            <UIcon name="i-lucide-mail-check" class="size-4 text-acento-200" />Buscaremos todas las constancias registradas con este correo.
          </template>
          <template v-else-if="modo === 'folio'">
            <UIcon name="i-lucide-badge-check" class="size-4 text-acento-200" />Buscaremos la constancia con este folio.
          </template>
          <template v-else-if="consulta.trim()">
            <UIcon name="i-lucide-info" class="size-4" />Escriba el correo completo o un folio como JAA-26-0001.
          </template>
          <template v-else>
            Use el correo con el que se inscribió. Por su privacidad, sólo se aceptan el correo o el folio completos.
          </template>
        </p>
      </UContainer>
    </section>

    <UContainer class="py-10 sm:py-14">
      <!-- Cargando -->
      <div v-if="cargando" class="mx-auto max-w-3xl space-y-4" aria-busy="true">
        <USkeleton class="h-5 w-64" />
        <div v-for="k in 2" :key="k" class="flex gap-4 rounded-xl bg-default p-4 ring-1 ring-default">
          <USkeleton class="aspect-[11/8.5] w-28 shrink-0 rounded-md sm:w-36" />
          <div class="flex-1 space-y-2 py-1">
            <USkeleton class="h-3 w-24" />
            <USkeleton class="h-5 w-3/4" />
            <USkeleton class="h-3 w-32" />
          </div>
        </div>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="mx-auto max-w-3xl">
        <UAlert color="error" variant="subtle" icon="i-lucide-circle-alert" :title="error" />
      </div>

      <!-- Resultados -->
      <div v-else-if="resultados" class="mx-auto max-w-3xl">
        <template v-if="resultados.length">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p class="text-sm text-muted">
                {{ resultados.length === 1 ? '1 constancia' : `${resultados.length} constancias` }} para <strong class="break-all text-highlighted">{{ ultimaConsulta }}</strong>
              </p>
              <h2 class="mt-1 font-display text-2xl font-bold text-highlighted">
                {{ resultados[0]!.nombre }}
              </h2>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <UBadge v-for="t in resumenTipos" :key="t.etiqueta" :label="t.etiqueta" :icon="t.icono" color="neutral" variant="subtle" class="rounded-full" />
            </div>
          </div>

          <ul class="mt-6 space-y-3">
            <li
              v-for="(r, i) in resultados"
              :key="r.codigo"
              v-revelar="i * 70"
              class="group relative grid grid-cols-[6.5rem_1fr] items-center gap-x-4 gap-y-3 rounded-xl bg-default p-3.5 ring-1 ring-default transition-shadow hover:shadow-tarjeta sm:flex sm:p-4"
              :class="{ 'opacity-70': r.revocada }"
            >
              <!-- Vista previa -->
              <NuxtLink :to="enlace(r)" class="relative block aspect-[11/8.5] w-full shrink-0 overflow-hidden rounded-md bg-muted ring-1 ring-default sm:w-36" :aria-label="`Ver constancia ${r.folio}`" tabindex="-1">
                <img src="/jornadas/constancia-miniatura.webp" alt="" width="480" height="371" loading="lazy" class="size-full object-cover transition-transform duration-500 group-hover:scale-105">
                <span class="absolute inset-x-[18%] top-[47%] truncate text-center font-display text-[5px] font-black uppercase leading-none text-[#2a4294] sm:text-[6.5px]">{{ r.nombre }}</span>
                <span class="absolute bottom-1 left-1 flex size-6 items-center justify-center rounded text-white shadow sm:bottom-1.5 sm:left-1.5 sm:size-7 sm:rounded-md" :class="destacado(r.tipo) ? 'bg-acento-500' : 'bg-marca-800'">
                  <UIcon :name="PARTICIPACION[r.tipo].icono" class="size-3.5 sm:size-4" />
                </span>
              </NuxtLink>

              <div class="min-w-0 flex-1">
                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-acento-700 dark:text-acento-300">
                  {{ PARTICIPACION[r.tipo].etiqueta }}
                </p>
                <p class="mt-0.5 font-display text-base font-bold leading-snug text-highlighted sm:text-lg">
                  {{ r.detalle ?? EVENTO }}
                </p>
                <button type="button" class="mt-1 inline-flex items-center gap-1.5 rounded text-xs text-dimmed transition-colors hover:text-marca-700 dark:hover:text-white" :aria-label="`Copiar folio ${r.folio}`" @click="copiar(r.folio)">
                  Folio <span class="font-mono font-semibold tracking-wide">{{ r.folio }}</span>
                  <UIcon :name="copiado === r.folio ? 'i-lucide-check' : 'i-lucide-copy'" class="size-3.5" :class="{ 'text-emerald-600': copiado === r.folio }" />
                </button>
              </div>

              <UBadge v-if="r.revocada" label="Revocada" icon="i-lucide-ban" color="error" variant="subtle" class="col-span-2 justify-self-start sm:col-span-1" />
              <div v-else class="col-span-2 grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-col">
                <UButton :to="`${enlace(r)}?descargar=1`" icon="i-lucide-download" label="Descargar PDF" class="justify-center" />
                <UButton :to="enlace(r)" icon="i-lucide-eye" label="Ver" color="neutral" variant="outline" class="justify-center" />
              </div>
            </li>
          </ul>

          <p class="mt-5 flex items-start gap-2 text-xs text-muted">
            <UIcon name="i-lucide-shield-check" class="mt-px size-4 shrink-0 text-emerald-600" />
            Cada constancia lleva un código QR que abre su página de validación en este sitio: cualquier institución puede comprobar que es auténtica.
          </p>
        </template>

        <div v-else class="rounded-xl bg-muted px-6 py-10 text-center">
          <span class="mx-auto flex size-14 items-center justify-center rounded-full bg-default ring-1 ring-default">
            <UIcon name="i-lucide-file-search" class="size-7 text-dimmed" />
          </span>
          <p class="mt-4 font-display text-lg font-bold text-highlighted">
            No encontramos constancias para «<span class="break-all">{{ ultimaConsulta }}</span>»
          </p>
          <ul class="mx-auto mt-3 max-w-md space-y-1 text-left text-sm text-muted">
            <li class="flex gap-2"><UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-marca-600" />Revise que el correo esté bien escrito y sea el mismo del registro.</li>
            <li class="flex gap-2"><UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-marca-600" />Si se registró con otro correo, pruebe con ése o con el folio.</li>
            <li class="flex gap-2"><UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-marca-600" />La constancia de asistencia requiere haber registrado su ingreso en sede.</li>
          </ul>
          <p class="mt-4 text-sm text-muted">
            ¿Asistió y no aparece? Escríbanos y lo revisamos.
          </p>
          <div class="mt-3 flex flex-wrap justify-center gap-2">
            <UButton :to="whatsapp(telSoporte, `Hola, busqué mi constancia de las Jornadas 2026 con «${ultimaConsulta}» y no aparece; creo que mis datos se registraron con un error.`)" target="_blank" icon="i-lucide-user-pen" label="Mis datos tienen un error" color="neutral" variant="outline" />
            <UButton :to="whatsapp(TEL_FEACOMECH, `Hola, asistí a las Jornadas 2026 y no aparece mi constancia (busqué con «${ultimaConsulta}»). Mi folio de pago es: `)" target="_blank" icon="i-lucide-receipt" label="Aclarar mi asistencia" color="neutral" variant="outline" />
          </div>
        </div>
      </div>

      <!-- Cómo funciona -->
      <ol v-else class="relative grid gap-4 md:grid-cols-3 md:gap-6">
        <li v-for="(p, i) in pasos" :key="p.t" v-revelar="i * 80" class="flex gap-4 rounded-xl bg-muted p-5 md:flex-col md:p-6">
          <span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-marca-800 text-white">
            <UIcon :name="p.icono" class="size-5" />
          </span>
          <div>
            <p class="text-xs font-semibold uppercase tracking-[0.16em] text-acento-700 dark:text-acento-300">Paso {{ i + 1 }}</p>
            <p class="mt-0.5 font-display text-lg font-bold text-highlighted">{{ p.t }}</p>
            <p class="mt-1 text-sm text-muted">{{ p.d }}</p>
          </div>
        </li>
      </ol>
    </UContainer>

    <!-- Ayuda: preguntas frecuentes y contacto -->
    <section class="border-t border-default bg-muted/50">
      <UContainer class="grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <p class="font-display text-xs font-semibold uppercase tracking-[0.2em] text-acento-700 dark:text-acento-300">Ayuda</p>
          <h2 class="mt-1 font-display text-2xl font-bold text-highlighted">Preguntas frecuentes</h2>
          <UAccordion :items="preguntas" class="mt-4" :ui="{ trigger: 'text-base font-semibold', body: 'text-sm text-muted leading-relaxed' }" />
        </div>

        <div>
          <p class="font-display text-xs font-semibold uppercase tracking-[0.2em] text-acento-700 dark:text-acento-300">Contacto</p>
          <h2 class="mt-1 font-display text-2xl font-bold text-highlighted">¿Necesita ayuda?</h2>
          <div class="mt-4 space-y-3">
            <article v-for="s in soporte" :key="s.titulo" class="rounded-xl bg-default p-5 ring-1 ring-default">
              <div class="flex items-start gap-3">
                <span class="flex size-10 shrink-0 items-center justify-center rounded-lg" :class="s.clase">
                  <UIcon :name="s.icono" class="size-5" />
                </span>
                <div class="min-w-0">
                  <p class="font-display font-bold text-highlighted">{{ s.titulo }}</p>
                  <p class="text-xs text-dimmed">{{ s.quien }}</p>
                  <p class="mt-1.5 text-sm text-muted">{{ s.para }}</p>
                </div>
              </div>
              <div class="mt-4 flex flex-wrap items-center gap-2 sm:pl-[3.25rem]">
                <UButton :to="s.whatsapp" target="_blank" icon="i-lucide-message-circle" label="WhatsApp" size="sm" class="bg-emerald-600 text-white hover:bg-emerald-700" />
                <UButton :to="s.llamar" icon="i-lucide-phone" :label="s.telefono" size="sm" color="neutral" variant="outline" />
              </div>
            </article>
          </div>
        </div>
      </UContainer>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { AccordionItem } from '@nuxt/ui'
import { JORNADAS_2026 as J } from '#shared/jornadas2026'
import { PARTICIPACION, type TipoParticipacion } from '#shared/constancias-jornadas'
import { DESARROLLADOR } from '#shared/desarrollo'

const EVENTO = 'Jornadas Médicas FEACOMECH 2026 & Simposio de Dermatología'

useSeoMeta({
  title: 'Constancias · Jornadas 2026',
  description: `Consulte y descargue en PDF su constancia de participación en las ${EVENTO}.`,
})

const datosEvento = [
  { icono: 'i-lucide-calendar', texto: '26, 27 y 28 de noviembre de 2026' },
  { icono: 'i-lucide-map-pin', texto: 'Centro de Convenciones Polyforum, Chiapas' },
  { icono: 'i-lucide-qr-code', texto: 'Verificables con código QR' },
]

interface Resultado { codigo: string, folio: string, tipo: TipoParticipacion, nombre: string, detalle: string | null, revocada: boolean }

const route = useRoute()
const router = useRouter()
const consulta = ref(String(route.query.q ?? ''))
const ultimaConsulta = ref('')
const resultados = ref<Resultado[] | null>(null)
const error = ref('')
const cargando = ref(false)

const FOLIO = /^[A-Z0-9]{2,8}-\d{2}-\d{4}$/i
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const modo = computed(() => {
  const q = consulta.value.trim()
  return FOLIO.test(q) ? 'folio' : CORREO.test(q) ? 'correo' : null
})

async function buscar(q = consulta.value.trim()) {
  if (!q) return
  cargando.value = true
  error.value = ''
  try {
    resultados.value = await $fetch<Resultado[]>('/api/publico/jornadas/constancias', { query: { q } })
    ultimaConsulta.value = q
    if (route.query.q !== q) router.replace({ query: { q } })
  }
  catch (e: unknown) {
    resultados.value = null
    error.value = (e as { data?: { message?: string } }).data?.message ?? 'No fue posible buscar en este momento. Intente de nuevo.'
  }
  finally {
    cargando.value = false
  }
}
function limpiar() {
  consulta.value = ''
  resultados.value = null
  error.value = ''
  router.replace({ query: {} })
}
onMounted(() => { if (consulta.value) buscar() })

const enlace = (r: Resultado) => `/jornadas-2026/constancia/${r.codigo}`
const destacado = (t: TipoParticipacion) => t === 'PONENTE' || t === 'COORDINADOR' || t === 'ORGANIZADOR'

// Resumen por tipo: «Asistente», «2 talleres»…
const resumenTipos = computed(() => {
  const cuenta = new Map<TipoParticipacion, number>()
  for (const r of resultados.value ?? []) cuenta.set(r.tipo, (cuenta.get(r.tipo) ?? 0) + 1)
  return [...cuenta].map(([t, n]) => ({ etiqueta: n > 1 ? `${n} × ${PARTICIPACION[t].etiqueta}` : PARTICIPACION[t].etiqueta, icono: PARTICIPACION[t].icono }))
})

const copiado = ref('')
let temporizador: ReturnType<typeof setTimeout> | undefined
async function copiar(folio: string) {
  try {
    await navigator.clipboard.writeText(folio)
    copiado.value = folio
    clearTimeout(temporizador)
    temporizador = setTimeout(() => (copiado.value = ''), 1800)
  }
  catch { /* sin permiso de portapapeles: no pasa nada */ }
}
onBeforeUnmount(() => clearTimeout(temporizador))

const pasos = [
  { icono: 'i-lucide-mail', t: 'Escriba su correo', d: 'El mismo con el que se inscribió a las Jornadas, o el folio impreso en su constancia.' },
  { icono: 'i-lucide-files', t: 'Elija su constancia', d: 'Aparecen todas las que le corresponden: asistencia, talleres, cartel o ponencia.' },
  { icono: 'i-lucide-file-down', t: 'Descárguela en PDF', d: 'En tamaño carta horizontal, lista para imprimir, con código QR verificable.' },
]

// --- Contacto ------------------------------------------------------------------------------
// El teléfono del desarrollador se arma sólo en el navegador (como en /desarrollo): no va
// completo en el HTML del servidor, para que los robots que recolectan teléfonos no lo lean.
const TEL_FEACOMECH = J.contacto.telefono.replace(/\D/g, '')
const listo = ref(false)
onMounted(() => (listo.value = true))
const telSoporte = computed(() => (listo.value ? DESARROLLADOR.contacto.telefono.join('') : ''))

function whatsapp(tel: string, texto: string) {
  return tel ? `https://wa.me/52${tel}?text=${encodeURIComponent(texto)}` : undefined
}
const referencia = computed(() => (ultimaConsulta.value ? ` (busqué con: ${ultimaConsulta.value})` : ''))

const soporte = computed(() => [
  {
    titulo: 'Aclaraciones administrativas',
    quien: 'FEACOMECH · Comité organizador',
    para: 'Asistencia que no aparece, talleres, ponencias o tipo de participación por verificar. Se corrobora con su folio de pago o su registro: téngalo a la mano.',
    icono: 'i-lucide-landmark',
    clase: 'bg-marca-100 text-marca-800 dark:bg-marca-900 dark:text-marca-100',
    telefono: J.contacto.telefono,
    whatsapp: whatsapp(TEL_FEACOMECH, `Hola, necesito una aclaración sobre mi constancia de las Jornadas 2026${referencia.value}. Mi folio de pago es: `),
    llamar: `tel:+52${TEL_FEACOMECH}`,
  },
  {
    titulo: 'Soporte técnico y correcciones',
    quien: `${DESARROLLADOR.nombre.replace(' Gutiérrez', '')} · Desarrollo de la plataforma`,
    para: 'Nombre o correo mal escritos al registrarse, la página no carga, el PDF no se descarga o el código QR no valida.',
    icono: 'i-lucide-wrench',
    clase: 'bg-acento-100 text-acento-700 dark:bg-acento-900/40 dark:text-acento-200',
    telefono: listo.value ? DESARROLLADOR.contacto.telefono.join(' ') : 'Llamar',
    whatsapp: whatsapp(telSoporte.value, `Hola, necesito soporte con mi constancia de las Jornadas 2026${referencia.value}.`),
    llamar: telSoporte.value ? `tel:+52${telSoporte.value}` : undefined,
  },
])

const preguntas: AccordionItem[] = [
  { label: '¿Qué correo debo usar?', content: 'El que escribió al inscribirse o al registrar su ingreso en la sede. Si no lo recuerda o cree que lo escribió mal, busque con el folio impreso en su constancia o escriba a soporte técnico.' },
  { label: 'Mi nombre aparece con un error', content: 'El nombre se toma tal como se registró. Escriba a soporte técnico con su folio y el nombre correcto (como aparece en su identificación) y lo corregimos.' },
  { label: 'No aparece mi constancia', content: 'Si cree que su correo quedó mal escrito, escriba a soporte técnico. Si asistió pero no registró su ingreso en la sede, o le falta un taller, cartel o ponencia, escriba a la FEACOMECH con su folio de pago para verificar su participación.' },
  { label: 'El PDF no se descarga en mi celular', content: 'Pulse «Descargar PDF» y espere unos segundos mientras se genera. En iPhone se abre una vista previa: use «Compartir → Guardar en Archivos». Si aun así falla, contacte a soporte técnico.' },
  { label: '¿Cómo se verifica que es auténtica?', content: 'El código QR de la constancia abre su página en este sitio, donde se confirma que fue emitida por la FEACOMECH y si sigue vigente.' },
]
</script>

<style scoped>
.cartel-fondo {
  background: linear-gradient(120deg, #1f2a6b 0%, #2b3a8f 35%, #6b4f7a 70%, #d96a22 115%);
}
</style>
