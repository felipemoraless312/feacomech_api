<!-- Directorio médico público. Pensado primero para el celular:
     - Barra fija con la búsqueda, el botón de ubicación y especialidades en un toque; el resto de
       filtros (especialidad completa y municipio) en una hoja que sube desde abajo.
     - Lista en filas, como una agenda: toda la fila abre la ficha; WhatsApp y Llamar son botones
       redondos a la derecha. «Cerca de mí» es el primer filtro.
     - Se entra al mapa (ocupa la pantalla); un botón flotante cambia a la lista.
     En pantallas anchas: formulario en una fila y lista junto al mapa; tocar una tarjeta la
     señala en el mapa. -->
<template>
  <div>
    <!-- Pantallas anchas: banda morada (como en el inicio) con el título y la búsqueda en una fila -->
    <section class="relative isolate hidden overflow-hidden bg-marca-700 text-white lg:block dark:bg-marca-800">
      <div class="trama-calles pointer-events-none absolute inset-0 -z-10 [--trama-foco:85%_40%]" aria-hidden="true" />
      <UContainer class="max-w-none py-7 lg:px-10 2xl:px-14">
        <nav class="flex items-center gap-1.5 text-[13px] text-white/70" aria-label="Ruta">
          <NuxtLink to="/" class="transition-colors hover:text-white">
            Inicio
          </NuxtLink>
          <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          <span class="font-medium text-white">Directorio médico</span>
        </nav>
        <div class="mt-3 flex items-end justify-between gap-8">
          <h1 class="font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance">
            Encuentre a su médico cerca de usted
          </h1>
          <p class="max-w-md pb-1 text-right text-[15px] leading-snug text-white/75">
            Comparta su ubicación o toque el mapa, elija la especialidad y vea quién atiende más cerca.
          </p>
        </div>
        <form class="mt-5 grid grid-cols-[minmax(0,1fr)_15rem_13rem_auto] gap-2 rounded-2xl bg-default p-2 text-default shadow-[0_18px_40px_-16px_rgb(20_8_40/0.6)]" role="search" @submit.prevent>
          <UInput v-model="busqueda" icon="i-lucide-search" size="xl" variant="soft" placeholder="Nombre del médico o especialidad" aria-label="Buscar por nombre o especialidad" class="w-full" />
          <USelectMenu v-model="especialidad" :items="opcionesEspecialidad" value-key="value" size="xl" variant="soft" icon="i-lucide-stethoscope" :search-input="{ placeholder: 'Buscar especialidad…' }" aria-label="Especialidad" class="w-full" />
          <USelectMenu v-model="municipio" :items="opcionesMunicipio" value-key="value" size="xl" variant="soft" icon="i-lucide-map-pin" :search-input="{ placeholder: 'Buscar municipio…' }" aria-label="Municipio" class="w-full" />
          <UButton :label="yo ? 'Actualizar ubicación' : 'Cerca de mí'" icon="i-lucide-locate-fixed" size="xl" :loading="localizando" class="justify-center" @click="usarMiUbicacion" />
        </form>
      </UContainer>
    </section>
    <!-- En el celular la página abre directo en el mapa: sin encabezado grande -->
    <h1 class="sr-only lg:hidden">
      Directorio médico: encuentre a su médico cerca de usted
    </h1>

    <!-- Celular: barra fija de búsqueda -->
    <div class="sticky top-[var(--ui-header-height)] z-20 bg-marca-700 shadow-[0_8px_20px_-12px_rgb(20_8_40/0.6)] lg:hidden dark:bg-marca-800">
      <UContainer class="space-y-2.5 py-3">
        <UInput v-model="busqueda" icon="i-lucide-search" size="lg" variant="none" placeholder="Buscar médico o especialidad" aria-label="Buscar por nombre o especialidad" class="w-full" :ui="{ base: 'rounded-full bg-default text-default' }">
          <template v-if="busqueda" #trailing>
            <UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" aria-label="Borrar búsqueda" @click="busqueda = ''" />
          </template>
        </UInput>
        <div class="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          <button type="button" class="chip-filtro shrink-0" :class="yo ? 'chip-filtro-cerca' : 'chip-filtro-destacado'" :aria-pressed="!!yo" @click="yo ? (yo = null) : usarMiUbicacion()">
            <UIcon :name="localizando ? 'i-lucide-loader-circle' : 'i-lucide-locate-fixed'" class="size-4" :class="{ 'animate-spin': localizando }" />
            {{ yo ? (origen === 'gps' ? 'Cerca de mí' : 'Zona marcada') : 'Cerca de mí' }}
            <UIcon v-if="yo" name="i-lucide-x" class="size-3.5" />
          </button>
          <button type="button" class="chip-filtro shrink-0" :class="filtrosActivos ? 'chip-filtro-activo' : ''" @click="abiertoFiltros = true">
            <UIcon name="i-lucide-sliders-horizontal" class="size-4" />Filtros<span v-if="filtrosActivos" class="rounded-full bg-white/25 px-1.5 text-xs tabular-nums">{{ filtrosActivos }}</span>
          </button>
          <button
            v-for="e in especialidadesFrecuentes"
            :key="e.id"
            type="button"
            class="chip-filtro shrink-0"
            :class="especialidad === e.id ? 'chip-filtro-activo' : ''"
            :aria-pressed="especialidad === e.id"
            @click="especialidad = especialidad === e.id ? TODOS : e.id"
          >
            {{ e.nombre }}
          </button>
        </div>
      </UContainer>
    </div>

    <UContainer class="max-w-none space-y-4 pt-4 pb-24 lg:px-10 lg:py-6 2xl:px-14">
      <!-- Estado de la búsqueda -->
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <p class="text-muted" aria-live="polite">
          <template v-if="status === 'pending' && !resultado">
            Buscando…
          </template>
          <template v-else>
            <strong class="font-semibold text-highlighted">{{ resultado?.total === 1 ? '1 médico' : `${resultado?.total ?? 0} médicos` }}</strong>{{ yo ? ', del más cercano al más lejano' : hayFiltros ? ' coinciden' : ' en el directorio' }}
          </template>
        </p>
        <UBadge v-if="yo" color="info" variant="soft" icon="i-lucide-navigation" class="hidden gap-1.5 lg:inline-flex">
          {{ origen === 'gps' ? 'Cerca de usted' : 'Cerca del punto marcado' }}
          <button type="button" class="ml-0.5 rounded hover:bg-info/20" aria-label="Quitar ubicación" @click="yo = null">
            <UIcon name="i-lucide-x" class="size-3.5" />
          </button>
        </UBadge>
        <UButton v-if="hayFiltros" label="Quitar filtros" icon="i-lucide-x" color="neutral" variant="ghost" size="xs" @click="limpiar" />
      </div>

      <div ref="zona" class="grid grid-cols-1 scroll-mt-[calc(var(--ui-header-height)+7rem)] gap-4 lg:grid-cols-[minmax(0,29rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] xl:gap-5 2xl:grid-cols-[minmax(0,38rem)_minmax(0,1fr)]">
        <!-- Lista -->
        <div :class="vista === 'mapa' ? 'hidden lg:block' : ''" class="lg:h-[calc(100vh-9rem)] lg:min-h-[32rem] lg:overflow-y-auto lg:pr-1">
          <!-- Invitación a usar la ubicación (pantallas anchas; en el celular es el primer filtro) -->
          <button v-if="!yo" type="button" class="group mb-3 hidden w-full items-center gap-3 rounded-xl border-l-[3px] border-acento-500 bg-marca-50 px-4 py-3 text-left transition-colors hover:bg-marca-100 lg:flex dark:bg-white/5 dark:hover:bg-white/10" @click="usarMiUbicacion">
            <UIcon name="i-lucide-locate-fixed" class="size-5 shrink-0 text-marca-700 dark:text-marca-300" />
            <span class="min-w-0 flex-1 text-sm">
              <span class="block font-semibold text-highlighted">¿Quién atiende cerca de usted?</span>
              <span class="block text-toned">Use su ubicación o toque el mapa en su zona. No se guarda.</span>
            </span>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-marca-500 transition-transform group-hover:translate-x-0.5" />
          </button>

          <EstadoVacio
            v-if="status !== 'pending' && !resultado?.datos.length"
            icono="i-lucide-stethoscope"
            :titulo="hayFiltros ? 'Ningún médico coincide con la búsqueda' : 'El directorio médico se está integrando'"
            :descripcion="hayFiltros ? 'Pruebe con otra especialidad, otro municipio o menos palabras.' : 'Los médicos afiliados se suman al publicar su ficha desde la plataforma.'"
          />

          <ul v-else class="-mx-4 divide-y divide-default border-y border-default bg-default sm:mx-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-tarjeta">
            <li
              v-for="m in resultado?.datos"
              :key="m.slug"
              class="fila relative flex items-center gap-3 px-4 py-3 transition-colors lg:cursor-pointer"
              :class="seleccionado === m.slug ? 'bg-marca-50 dark:bg-white/5' : 'lg:hover:bg-elevated/60'"
              @click="seleccionarEnMapa(m.slug)"
            >
              <FotoPerfil :foto-id="m.fotoId" :nombre="m.nombre" tamano="3xl" class="size-12 shrink-0 text-sm" />
              <div class="min-w-0 flex-1">
                <h2 class="flex items-center gap-1 font-semibold leading-tight text-highlighted">
                  <!-- En el celular el enlace cubre toda la fila -->
                  <NuxtLink :to="`/medicos/${m.slug}`" class="truncate hover:underline max-lg:after:absolute max-lg:after:inset-0" @click.stop>
                    {{ m.nombre }}
                  </NuxtLink>
                  <UIcon name="i-lucide-badge-check" class="size-4 shrink-0 text-success" aria-label="Cédula verificada" />
                </h2>
                <p class="truncate text-[13px] font-medium text-primary">
                  {{ [m.especialidad, m.subespecialidad].filter(Boolean).join(' · ') || m.profesion || 'Medicina' }}
                </p>
                <p class="flex items-center gap-1 text-xs text-muted">
                  <span v-if="m.cercano" class="shrink-0 font-semibold text-info">{{ textoDistancia(m.cercano.distanciaKm) }} ·</span>
                  <span class="truncate">{{ m.cercano ? [m.cercano.nombre, m.cercano.municipio].filter(Boolean).join(', ') : m.municipios.join(' · ') || 'Sin consultorio registrado' }}</span>
                </p>
                <p v-if="m.servicios.length" class="mt-1 hidden truncate text-xs text-toned sm:block">
                  Atiende: {{ m.servicios.join(', ') }}
                </p>
              </div>
              <!-- Contacto directo -->
              <div class="relative z-10 flex shrink-0 gap-1.5" @click.stop>
                <a v-if="m.whatsapp" :href="enlaceWhatsapp(m.whatsapp, MENSAJE)" target="_blank" rel="noopener" class="boton-redondo bg-[#25d366]/15 text-[#128c4a] dark:text-[#4ade80]" :aria-label="`WhatsApp a ${m.nombre}`">
                  <UIcon name="i-lucide-message-circle" class="size-5" />
                </a>
                <a v-if="m.telefono" :href="enlaceTelefono(m.telefono)" class="boton-redondo bg-elevated text-highlighted" :aria-label="`Llamar a ${m.nombre}`">
                  <UIcon name="i-lucide-phone" class="size-5" />
                </a>
                <a v-if="m.sitioWeb" :href="m.sitioWeb" target="_blank" rel="noopener" class="boton-redondo bg-marca-50 text-marca-700 dark:bg-white/10 dark:text-marca-300" :aria-label="`Sitio web de ${m.nombre}`" :title="m.sitioWeb.replace(/^https?:\/\/(www\.)?/i, '')">
                  <UIcon name="i-lucide-globe" class="size-5" />
                </a>
                <UIcon name="i-lucide-chevron-right" class="hidden size-5 self-center text-dimmed max-lg:block" aria-hidden="true" />
              </div>
            </li>
          </ul>

          <div v-if="(resultado?.total ?? 0) > POR_PAGINA" class="flex justify-center pt-4">
            <UPagination v-model:page="numeroPagina" :total="resultado?.total ?? 0" :items-per-page="POR_PAGINA" size="sm" />
          </div>

          <p v-if="sinUbicacion" class="pt-3 text-xs text-dimmed">
            {{ sinUbicacion === 1 ? 'Un médico aún no marca' : `${sinUbicacion} médicos aún no marcan` }} su consultorio en el mapa; aparecen al final de la lista.
          </p>
        </div>

        <!-- Mapa: en el celular ocupa casi toda la pantalla -->
        <div :class="vista === 'lista' ? 'hidden lg:block' : ''" class="relative -mx-4 h-[calc(100svh-var(--ui-header-height)-9.5rem)] min-h-[24rem] overflow-hidden border-y border-marca-200 sm:mx-0 sm:rounded-2xl sm:border sm:shadow-flotante dark:border-white/10 lg:sticky lg:top-24 lg:h-[calc(100vh-9rem)] lg:min-h-[32rem]">
          <ClientOnly>
            <MapaMedicos
              :puntos="resultado?.puntos ?? []"
              :yo="yo"
              :seleccionado="seleccionado"
              permitir-zona
              class="permitir-zona"
              @zona="marcarZona"
              @seleccionar="slug => (seleccionado = slug)"
            />
            <template #fallback>
              <div class="flex size-full items-center justify-center bg-elevated text-muted">
                <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin" />
              </div>
            </template>
          </ClientOnly>
          <p class="pointer-events-none absolute inset-x-0 top-3 z-[500] mx-auto w-fit rounded-full bg-default/90 px-3 py-1.5 text-xs text-toned shadow ring-1 ring-default lg:top-auto lg:bottom-3">
            Toque el mapa para buscar en esa zona
          </p>
        </div>
      </div>

      <p class="mx-auto max-w-3xl pt-4 text-center text-xs text-dimmed">
        La Federación verifica la cédula profesional y la afiliación de cada médico; consultorios, horarios y servicios los captura el propio médico.
        Este directorio no sustituye una valoración médica. En caso de urgencia llame al 911.
      </p>
    </UContainer>

    <!-- Celular: cambiar entre lista y mapa -->
    <div class="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center lg:hidden">
      <button type="button" class="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-marca-900 px-5 py-3 text-sm font-semibold text-white shadow-flotante transition-transform active:scale-95 dark:bg-white dark:text-marca-900" @click="alternarVista">
        <UIcon :name="vista === 'lista' ? 'i-lucide-map' : 'i-lucide-list'" class="size-4" />
        {{ vista === 'lista' ? 'Ver mapa' : 'Ver lista' }}
      </button>
    </div>

    <!-- Celular: filtros en hoja inferior -->
    <UDrawer v-model:open="abiertoFiltros" title="Filtros" description="Especialidad y municipio" :ui="{ body: 'space-y-4' }">
      <template #body>
        <UFormField label="Especialidad">
          <USelectMenu v-model="especialidad" :items="opcionesEspecialidad" value-key="value" size="xl" icon="i-lucide-stethoscope" :search-input="{ placeholder: 'Buscar especialidad…' }" class="w-full" />
        </UFormField>
        <UFormField label="Municipio">
          <USelectMenu v-model="municipio" :items="opcionesMunicipio" value-key="value" size="xl" icon="i-lucide-map-pin" :search-input="{ placeholder: 'Buscar municipio…' }" class="w-full" />
        </UFormField>
        <div class="grid grid-cols-2 gap-2 pt-2">
          <UButton label="Quitar filtros" color="neutral" variant="outline" size="lg" block :disabled="!filtrosActivos" @click="especialidad = TODOS; municipio = TODOS" />
          <UButton :label="`Ver ${resultado?.total ?? 0} médicos`" size="lg" block @click="abiertoFiltros = false" />
        </div>
      </template>
    </UDrawer>
  </div>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { enlaceTelefono, enlaceWhatsapp, textoDistancia } from '#shared/schemas/directorio-medico'
import type { BusquedaMedicosDto } from '~~/server/services/directorio-medico'

useSeoMeta({
  title: 'Directorio médico',
  description: 'Encuentre en el mapa médicos cercanos de los colegios afiliados a la FEACOMECH en Chiapas, por especialidad, con cédula verificada, consultorio, horarios y contacto.',
})

const POR_PAGINA = 20
const TODOS = '__todos__'
const MENSAJE = 'Hola, vi su ficha en el directorio médico de la FEACOMECH y quisiera solicitar una cita.'
const route = useRoute()
const router = useRouter()
const toast = useToast()
const texto = (v: unknown) => (typeof v === 'string' ? v : '')

// Especialidad, texto y municipio viven en la URL (se pueden compartir); la ubicación del
// paciente no: sólo se usa para esta búsqueda y no se guarda.
const busqueda = ref(texto(route.query.q))
const q = refDebounced(busqueda, 350)
const especialidad = ref(texto(route.query.especialidad) || TODOS)
const municipio = ref(texto(route.query.municipio) || TODOS)
const numeroPagina = ref(1)
const yo = ref<[number, number] | null>(null)
const origen = ref<'gps' | 'mapa'>('gps')
const seleccionado = ref<string | null>(null)
// En el celular se entra al mapa; en pantallas anchas lista y mapa se ven juntos.
const vista = ref<'lista' | 'mapa'>('mapa')
const abiertoFiltros = ref(false)

watch([q, especialidad, municipio, yo], () => (numeroPagina.value = 1))
watch([q, especialidad, municipio], () => {
  router.replace({
    query: {
      q: q.value || undefined,
      especialidad: especialidad.value === TODOS ? undefined : especialidad.value,
      municipio: municipio.value === TODOS ? undefined : municipio.value,
    },
  })
})

const hayFiltros = computed(() => !!q.value || especialidad.value !== TODOS || municipio.value !== TODOS)
const filtrosActivos = computed(() => Number(especialidad.value !== TODOS) + Number(municipio.value !== TODOS))
function limpiar() {
  busqueda.value = ''
  especialidad.value = TODOS
  municipio.value = TODOS
}

interface Opcion { id: string, nombre: string, total: number }
const { data: filtros } = await useFetch<{ total: number, especialidades: Opcion[], municipios: Opcion[] }>('/api/publico/medicos/filtros')
const opcionesEspecialidad = computed(() => [
  { label: 'Todas las especialidades', value: TODOS },
  ...(filtros.value?.especialidades ?? []).map(e => ({ label: e.nombre, value: e.id, suffix: String(e.total) })),
])
const opcionesMunicipio = computed(() => [
  { label: 'Todos los municipios', value: TODOS },
  ...(filtros.value?.municipios ?? []).map(m => ({ label: m.nombre, value: m.id, suffix: String(m.total) })),
])
// Las especialidades con más médicos, a un toque en el celular.
const especialidadesFrecuentes = computed(() => [...(filtros.value?.especialidades ?? [])].sort((a, b) => b.total - a.total).slice(0, 8))

const { data: resultado, status } = await useFetch<BusquedaMedicosDto>('/api/publico/medicos', {
  query: computed(() => ({
    q: q.value || undefined,
    especialidadId: especialidad.value === TODOS ? undefined : especialidad.value,
    municipioId: municipio.value === TODOS ? undefined : municipio.value,
    lat: yo.value?.[0].toFixed(5),
    lng: yo.value?.[1].toFixed(5),
    pagina: numeroPagina.value,
    porPagina: POR_PAGINA,
  })),
})
const sinUbicacion = computed(() => {
  const r = resultado.value
  if (!r || !yo.value) return 0
  return r.datos.filter(m => !m.cercano).length
})

// -- Ubicación ------------------------------------------------------------------------------
// El navegador sólo entrega la ubicación en conexiones seguras (https, o localhost en la misma
// computadora); por eso se distingue cada caso para decirle al visitante qué hacer.
const localizando = ref(false)
const avisoUbicacion = (title: string, description: string) =>
  toast.add({ title, description, color: 'warning', icon: 'i-lucide-map-pin-off', duration: 8000 })

function usarMiUbicacion() {
  if (!window.isSecureContext) {
    avisoUbicacion('La ubicación necesita una conexión segura', 'Su navegador sólo comparte la ubicación en sitios con https. Mientras tanto, toque el mapa en la zona que le interesa.')
    vista.value = 'mapa'
    irAResultados()
    return
  }
  if (!navigator.geolocation) {
    avisoUbicacion('Su navegador no permite obtener la ubicación', 'Toque el mapa en la zona que le interesa.')
    vista.value = 'mapa'
    return
  }
  localizando.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      localizando.value = false
      origen.value = 'gps'
      yo.value = [pos.coords.latitude, pos.coords.longitude]
    },
    (error) => {
      localizando.value = false
      if (error.code === error.PERMISSION_DENIED) {
        avisoUbicacion('Permiso de ubicación desactivado', 'Actívelo para este sitio en la configuración del navegador (el candado junto a la dirección) o toque el mapa en su zona.')
      }
      else if (error.code === error.TIMEOUT) {
        avisoUbicacion('La ubicación tardó demasiado', 'Inténtelo de nuevo con el GPS encendido o toque el mapa en su zona.')
      }
      else {
        avisoUbicacion('No se pudo determinar su ubicación', 'Revise que el GPS del teléfono esté encendido o toque el mapa en su zona.')
      }
    },
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
  )
}
// Desde el inicio («Cerca de mí»): se pide la ubicación al llegar y se limpia el parámetro.
onMounted(() => {
  if (route.query.cerca === undefined) return
  router.replace({ query: { ...route.query, cerca: undefined } })
  usarMiUbicacion()
})
function marcarZona(p: [number, number]) {
  origen.value = 'mapa'
  yo.value = p
}

// -- Lista y mapa ---------------------------------------------------------------------------
const esCelular = () => import.meta.client && window.matchMedia('(max-width: 1023px)').matches
/** En pantallas anchas, tocar la tarjeta la señala en el mapa de al lado (en el celular abre la ficha). */
function seleccionarEnMapa(slug: string) {
  if (!esCelular()) seleccionado.value = slug
}
// Al cambiar de vista se sube al inicio de los resultados (el mapa queda bajo la barra fija).
const zona = ref<HTMLElement>()
async function irAResultados() {
  await nextTick()
  if (zona.value && zona.value.getBoundingClientRect().top < 0) zona.value.scrollIntoView({ behavior: 'smooth' })
}
function alternarVista() {
  vista.value = vista.value === 'lista' ? 'mapa' : 'lista'
  irAResultados()
}
</script>

<style scoped>
/* Chips sobre la barra morada del celular */
.chip-filtro {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  border-radius: 9999px;
  padding: 0.4rem 0.875rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: white;
  background: rgb(255 255 255 / 0.12);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.22);
  white-space: nowrap;
  transition: background-color 150ms ease, color 150ms ease, transform 150ms ease;
}
.chip-filtro:active { transform: scale(0.96); }
.chip-filtro-activo { background: white; color: var(--color-marca-800); box-shadow: none; }
.chip-filtro-destacado { background: var(--color-acento-500); color: white; box-shadow: none; }
.chip-filtro-cerca { background: var(--ui-info); color: white; box-shadow: none; }
.chip-filtro-activo .bg-white\/25 { background: var(--color-marca-100); }

.boton-redondo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  transition: transform 150ms ease, filter 150ms ease;
}
.boton-redondo:active { transform: scale(0.92); }
.boton-redondo:hover { filter: brightness(0.95); }
.fila:active { background: var(--ui-bg-elevated); }
</style>
