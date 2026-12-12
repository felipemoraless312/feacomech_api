<!-- Portal público. Separado de la plataforma privada (layout "plataforma"). -->
<template>
  <div :class="{ 'con-intro': conIntro }">
    <SitioIntro v-if="intro" @fin="intro = false" />

    <!-- Franja superior: aviso vigente a la izquierda; lema (y acceso a la plataforma) a la derecha -->
    <div class="border-b border-marca-100 bg-gradient-to-r from-marca-100 via-marca-50 to-acento-50 text-marca-900 dark:border-marca-900 dark:from-marca-950 dark:via-marca-950 dark:to-marca-900 dark:text-marca-100">
      <div class="flex h-9 items-center justify-between gap-4 px-4 text-[12.5px] sm:px-6 lg:px-10 2xl:px-14">
        <NuxtLink v-if="avisoJornadas" to="/jornadas-2026" class="group flex min-w-0 items-center gap-2 transition-colors hover:text-acento-700 dark:hover:text-acento-300">
          <span class="boton-brillo shrink-0 rounded-sm bg-acento-500 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-white">26–28 nov</span>
          <span class="truncate"><strong class="font-semibold">VII Jornadas Académicas 2026</strong><span class="hidden md:inline"> · Inscripciones abiertas</span></span>
          <UIcon name="i-lucide-arrow-right" class="hidden size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" />
        </NuxtLink>
        <NuxtLink v-else-if="avisoConstancias" to="/constancias" class="group flex min-w-0 items-center gap-2 transition-colors hover:text-acento-700 dark:hover:text-acento-300">
          <span class="shrink-0 rounded-sm bg-acento-500 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-white">Nuevo</span>
          <span class="truncate"><strong class="font-semibold">Constancias de las Jornadas 2026</strong><span class="hidden md:inline"> · Descárguelas con su correo o folio</span></span>
          <UIcon name="i-lucide-arrow-right" class="hidden size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 sm:block" />
        </NuxtLink>
        <p v-else class="truncate font-display font-semibold uppercase tracking-[0.18em] text-marca-700/80 dark:text-marca-200/80">
          Por la dignificación y unión profesional
        </p>
        <div class="flex shrink-0 items-center gap-4">
          <p v-if="avisoJornadas || avisoConstancias" class="hidden font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-marca-700/70 lg:block dark:text-marca-200/70">
            Por la dignificación y unión profesional
          </p>
          <NuxtLink v-if="enlacePlataforma" to="/plataforma" class="flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 font-semibold text-marca-800 shadow-sm ring-1 ring-marca-200 transition-all hover:bg-white hover:shadow-md dark:bg-white/10 dark:text-white dark:ring-white/15">
            <UIcon name="i-lucide-lock" class="size-3.5" />Plataforma
          </NuxtLink>
        </div>
      </div>
    </div>

    <UHeader to="/" :ui="{ root: desplazado ? 'bg-default/80 backdrop-blur-xl backdrop-saturate-150 border-b-0 transition-shadow duration-300 shadow-[0_8px_30px_-12px_rgb(64_40_88/0.2),0_1px_0_var(--ui-border)]' : 'bg-default/80 backdrop-blur-xl backdrop-saturate-150 border-b-0 transition-shadow duration-300 shadow-[0_1px_0_var(--ui-border)]', container: 'max-w-none px-4 sm:px-6 lg:px-10 2xl:px-14', left: 'lg:flex-none', center: 'hidden min-w-0 flex-1 px-4 lg:hidden xl:flex min-[1440px]:px-8 min-[1700px]:px-16', right: 'flex-none gap-2.5 lg:flex-none', toggle: 'lg:inline-flex xl:hidden', content: 'lg:flex xl:hidden', overlay: 'lg:block xl:hidden' }">
      <template #left>
        <NuxtLink to="/" aria-label="FEACOMECH, inicio" class="flex items-center gap-3">
          <img src="/img/marca/escudo-160.png" alt="" class="h-12 w-auto transition-transform duration-500 hover:-rotate-3 hover:scale-105" width="138" height="160">
          <span class="flex flex-col leading-none">
            <span class="font-display text-xl font-bold tracking-[0.06em] text-marca-800 dark:text-white">FEACOMECH</span>
            <span class="mt-1 hidden max-w-[15rem] text-[10.5px] font-medium uppercase leading-tight tracking-[0.08em] text-muted sm:block xl:max-[1699px]:hidden">Federación de Asociaciones y Colegios Médicos de Chiapas</span>
          </span>
        </NuxtLink>
      </template>

      <UNavigationMenu
        :items="enlacesBarra"
        variant="link"
        color="neutral"
        content-orientation="vertical"
        :ui="{
          root: 'w-full [&>div]:w-full',
          list: 'mx-auto w-full max-w-[56rem] justify-between gap-1 min-[1700px]:max-w-[66rem]',
          item: 'shrink-0',
          linkLabel: 'overflow-visible whitespace-nowrap',
          link: 'px-2 py-2 text-[13px] font-semibold text-default before:inset-0 before:rounded-full hover:text-marca-800 hover:before:bg-marca-50 data-[state=open]:text-marca-800 data-[state=open]:before:bg-marca-50 min-[1440px]:px-3 min-[1440px]:text-[14px] min-[1700px]:px-4 min-[1700px]:text-[15px] dark:hover:text-white dark:hover:before:bg-white/5',
          viewport: 'rounded-xl shadow-flotante ring-1 ring-default',
          content: 'w-[22rem] max-h-none overflow-visible',
          childList: 'p-2 gap-0.5',
          // El cuadro de color del icono es el ::after del enlace (el icono es una máscara CSS:
          // un fondo sobre él lo repinta del color del fondo).
          childLink: 'items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:before:bg-marca-50 data-active:before:bg-marca-50 dark:hover:before:bg-white/5 after:absolute after:start-3 after:top-1/2 after:-z-[1] after:size-9 after:-translate-y-1/2 after:rounded-lg after:bg-marca-100 after:transition-colors after:duration-200 hover:after:bg-acento-500 dark:after:bg-marca-900',
          childLinkIcon: 'mx-2 size-5 shrink-0 text-marca-700! transition-colors duration-200 group-hover:text-white! dark:text-marca-200!',
          childLinkLabel: 'overflow-visible whitespace-normal font-semibold text-highlighted',
          childLinkDescription: 'mt-0.5 text-[13px] leading-snug text-muted',
        }"
      />

      <template #right>
        <!-- «Constancias» se oculta mientras el menú completo no deja espacio (xl hasta 1839 px):
             sigue en la franja superior, en el menú del celular y en el pie. -->
        <UButton to="/constancias" label="Constancias" icon="i-lucide-award" color="neutral" variant="outline" class="hidden rounded-full px-4 font-semibold text-marca-800 ring-marca-200 hover:bg-marca-50 md:inline-flex xl:hidden min-[1840px]:inline-flex dark:text-white dark:ring-white/15 dark:hover:bg-white/5" />
        <UButton to="/admision" label="Afíliese" icon="i-lucide-user-plus" class="boton-brillo hidden rounded-full bg-gradient-to-r from-acento-500 to-acento-400 px-4 text-white shadow-[0_6px_18px_-6px_rgb(217_106_34/0.6)] transition-[transform,box-shadow] hover:-translate-y-px hover:from-acento-600 hover:to-acento-500 hover:shadow-[0_10px_24px_-8px_rgb(217_106_34/0.7)] sm:inline-flex" />
      </template>

      <template #body>
        <UNavigationMenu :items="enlaces" orientation="vertical" color="neutral" class="-mx-2.5" />
        <div class="mt-6 grid gap-3">
          <UButton to="/admision" icon="i-lucide-user-plus" label="Afíliese a la Federación" block class="bg-acento-500 text-white hover:bg-acento-600" />
          <UButton to="/constancias" icon="i-lucide-award" label="Descargar mi constancia" block color="neutral" variant="outline" />
          <UButton v-if="enlacePlataforma" to="/plataforma" icon="i-lucide-lock" label="Acceso a la plataforma" block />
        </div>
      </template>
    </UHeader>
    <div class="filete-marca filete-resplandor relative z-10" />

    <UMain>
      <slot />
    </UMain>

    <footer class="relative isolate overflow-hidden bg-marca-50/80 dark:bg-marca-950/50">
      <div class="aurora [--aurora-opacidad:0.7]" />
      <div class="puntos pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]" />
      <img src="/img/marca/escudo-512.png" alt="" aria-hidden="true" class="pointer-events-none absolute -right-24 bottom-0 -z-10 w-[26rem] opacity-[0.06]">

      <!-- Llamado a la afiliación -->
      <UContainer class="pt-8 sm:pt-16">
        <div v-revelar.escala class="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-marca-600 via-marca-500 to-acento-500 p-5 text-white shadow-flotante sm:p-10">
          <MarcaRed class="girar-lento pointer-events-none absolute -right-28 -top-36 -z-10 size-[26rem] text-white/15" />
          <div class="flex flex-col gap-4 sm:gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p class="hidden font-display text-sm font-semibold uppercase tracking-[0.22em] text-white/80 sm:block">
                Por la dignificación y unión profesional
              </p>
              <p class="max-w-xl font-display text-lg font-semibold leading-snug sm:mt-2 sm:text-3xl">
                Sume a su colegio a la red médica de Chiapas.
              </p>
            </div>
            <div class="flex flex-wrap gap-2 sm:gap-3">
              <UButton to="/admision" label="Proceso de admisión" trailing-icon="i-lucide-arrow-right" size="lg" class="boton-brillo rounded-full bg-white px-5 text-marca-700 shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-white max-sm:px-4 max-sm:py-2 max-sm:text-sm" />
              <UButton to="/beneficios" label="Beneficios" size="lg" class="rounded-full bg-white/15 px-5 text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/25 max-sm:px-4 max-sm:py-2 max-sm:text-sm" />
            </div>
          </div>
        </div>
      </UContainer>

      <UContainer class="grid py-6 sm:grid-cols-2 sm:gap-10 sm:py-14 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div class="mb-4 space-y-3 sm:mb-0 sm:space-y-4">
          <div class="flex items-center gap-3">
            <span class="rounded-xl bg-white p-1 shadow-tarjeta ring-1 ring-marca-100 sm:p-1.5"><img src="/img/marca/escudo-160.png" alt="" class="h-10 w-auto sm:h-14" width="138" height="160"></span>
            <span class="flex flex-col">
              <span class="font-display text-xl font-bold tracking-[0.06em] text-marca-800 sm:text-2xl dark:text-white">FEACOMECH</span>
              <a v-if="institucion?.facebook" :href="institucion.facebook" target="_blank" rel="noopener" class="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-marca-700 hover:underline sm:hidden dark:text-white">
                <UIcon name="i-lucide-facebook" class="size-3.5" /> Síganos en Facebook
              </a>
            </span>
          </div>
          <p class="max-w-xs text-xs leading-relaxed text-muted sm:text-sm">
            {{ institucion?.nombre ?? 'Federación de Asociaciones y Colegios Médicos del Estado de Chiapas' }}
          </p>
          <a v-if="institucion?.facebook" :href="institucion.facebook" target="_blank" rel="noopener" class="hidden items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-marca-700 shadow-sm ring-1 ring-marca-100 transition-all hover:-translate-y-0.5 hover:shadow-tarjeta sm:inline-flex dark:bg-white/10 dark:text-white dark:ring-white/10">
            <UIcon name="i-lucide-facebook" class="size-4" /> Síganos en Facebook
          </a>
        </div>
        <!-- En el celular cada grupo se pliega; desde sm se muestran todos abiertos -->
        <nav v-for="g in gruposPie" :key="g.titulo" class="border-t border-default text-sm sm:space-y-3 sm:border-0" :aria-label="g.titulo">
          <button type="button" class="flex w-full items-center justify-between py-3 sm:hidden" :aria-expanded="grupoAbierto === g.titulo" @click="grupoAbierto = grupoAbierto === g.titulo ? null : g.titulo">
            <span class="font-display text-xs font-semibold uppercase tracking-[0.18em] text-acento-600 dark:text-acento-300">{{ g.titulo }}</span>
            <UIcon name="i-lucide-chevron-down" class="size-4 text-muted transition-transform" :class="{ 'rotate-180': grupoAbierto === g.titulo }" />
          </button>
          <p class="hidden font-display text-xs font-semibold uppercase tracking-[0.18em] text-acento-600 sm:block dark:text-acento-300">
            {{ g.titulo }}
          </p>
          <div :class="grupoAbierto === g.titulo ? 'grid' : 'hidden'" class="grid-cols-2 gap-x-4 gap-y-2.5 pb-4 sm:block sm:space-y-3 sm:pb-0">
            <NuxtLink v-for="e in g.enlaces" :key="e.to" :to="e.to" class="block w-fit text-muted transition-colors hover:text-marca-700 dark:hover:text-white">
              <span class="subrayado">{{ e.label }}</span>
            </NuxtLink>
          </div>
        </nav>
      </UContainer>

      <UContainer class="flex flex-col gap-2 border-t border-default py-4 text-[11px] leading-relaxed text-dimmed sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:py-5 sm:text-xs">
        <span>© {{ new Date().getFullYear() }} {{ institucion?.siglas ?? 'FEACOMECH' }}<template v-if="contacto"> · {{ contacto }}</template></span>
        <span class="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-4">
          <NuxtLink to="/desarrollo" class="group inline-flex items-center gap-1 hover:text-muted">
            <UIcon name="i-lucide-code-xml" class="size-3.5 transition-colors group-hover:text-acento-500" />
            Desarrollo y soporte: Ing. Luis Felipe Morales · Numma
          </NuxtLink>
          <NuxtLink to="/aviso-de-privacidad" class="hover:text-muted">
            Aviso de privacidad
          </NuxtLink>
          <NuxtLink to="/politica-de-cookies" class="hover:text-muted">
            Política de cookies
          </NuxtLink>
        </span>
      </UContainer>
    </footer>

    <!-- Volver arriba -->
    <UButton
      icon="i-lucide-arrow-up"
      aria-label="Volver arriba"
      size="lg"
      class="volver-arriba fixed bottom-5 right-5 z-40 rounded-full bg-white text-marca-700 shadow-flotante ring-1 ring-marca-100 hover:bg-marca-50 dark:bg-marca-900 dark:text-white dark:ring-white/10"
      :data-visible="String(lejos)"
      :tabindex="lejos ? 0 : -1"
      @click="subir"
    />
  </div>
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

// La plataforma no se anuncia: el enlace sólo aparece a quien ya entró desde este navegador.
const enlacePlataforma = useEnlacePlataforma()

const { data: institucion } = await useInstitucion()

const contacto = computed(() => [
  institucion.value?.direccion,
  institucion.value?.ciudad,
  institucion.value?.telefono && `Tel. ${institucion.value.telefono}`,
  institucion.value?.email,
].filter(Boolean).join(' · '))

// Imagen y URL al compartir cualquier página del portal (cada página puede afinarlas).
useCompartir()

// Entrada animada: sólo cuando la visita comienza en el inicio. `conIntro` retrasa las
// animaciones de la portada para que ocurran al subir la cortina; se apaga al salir del inicio.
const route = useRoute()
const intro = useState('fea-intro', () => route.path === '/')
const conIntro = useState('fea-con-intro', () => route.path === '/')
watch(() => route.path, (ruta) => {
  if (ruta !== '/') conIntro.value = false
})

// Encabezado con sombra al desplazarse y botón «volver arriba» tras bajar una pantalla.
const desplazado = ref(false)
const lejos = ref(false)
function alDesplazar() {
  desplazado.value = window.scrollY > 8
  lejos.value = window.scrollY > window.innerHeight
}
function subir() {
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
onMounted(() => {
  alDesplazar()
  window.addEventListener('scroll', alDesplazar, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', alDesplazar))

// El aviso superior se muestra hasta que concluyen las Jornadas.
const avisoJornadas = new Date() < new Date('2026-11-28T16:00:00-06:00')
// Después, el de las constancias de las Jornadas, durante el primer trimestre.
const avisoConstancias = new Date() < new Date('2027-03-01T00:00:00-06:00')

// Estructura del documento «Página web de la FEACOMECH».
const enlaces: NavigationMenuItem[] = [
  { label: 'Inicio', to: '/' },
  {
    label: 'Organización',
    to: '/organizacion',
    children: [
      { label: 'Mesa directiva', description: 'Integrantes y reseña curricular.', icon: 'i-lucide-users-round', to: '/organizacion' },
      { label: 'La Federación', description: 'Bienvenida, objetivo, misión, visión e historia.', icon: 'i-lucide-landmark', to: '/federacion' },
      { label: 'Consejo consultivo', description: 'Expresidentes que acompañan a la mesa.', icon: 'i-lucide-scale', to: '/expresidentes#consejo-consultivo' },
      { label: 'Expresidentes', description: 'Presidencias en orden cronológico.', icon: 'i-lucide-history', to: '/expresidentes' },
    ],
  },
  {
    label: 'Admisión',
    to: '/admision',
    children: [
      { label: 'Incorporar mi colegio', description: 'Requisitos y pasos para colegios y asociaciones.', icon: 'i-lucide-landmark', to: '/admision#colegio' },
      { label: 'Afiliación individual', description: 'Para profesionales de la salud.', icon: 'i-lucide-stethoscope', to: '/admision#individual' },
      { label: 'Aparecer en el directorio médico', description: 'Para médicos colegiados: publique su consultorio.', icon: 'i-lucide-map-pinned', to: '/admision#directorio-medico' },
      { label: 'Beneficios', description: 'Asesoría legal, eventos, cursos y convenios.', icon: 'i-lucide-gift', to: '/beneficios' },
    ],
  },
  { label: 'Directorio médico', to: '/medicos' },
  { label: 'Colegios agremiados', to: '/directorio' },
  { label: 'Vinculación', to: '/vinculacion' },
  {
    label: 'Noticias y eventos',
    to: '/noticias',
    children: [
      { label: 'Noticias', description: 'Comunicados y pronunciamientos.', icon: 'i-lucide-newspaper', to: '/noticias' },
      { label: 'Eventos', description: 'Calendario académico.', icon: 'i-lucide-calendar', to: '/eventos' },
      { label: 'Historial de actividades', description: 'Lo que hemos realizado.', icon: 'i-lucide-history', to: '/noticias?tipo=ACTIVIDAD' },
      { label: 'Jornadas 2026', description: '26 al 28 de noviembre, Polyforum Chiapas.', icon: 'i-lucide-star', to: '/jornadas-2026' },
    ],
  },
  { label: 'Contacto', to: '/contacto' },
]

// En la barra de escritorio el escudo ya lleva al inicio.
// Cada sección queda marcada también en sus subpáginas (p. ej. «Organización» en /federacion).
const rutaDe = (to: unknown) => String(to ?? '').split(/[?#]/)[0]!
const enSeccion = (to: unknown, ruta: string) => {
  const r = rutaDe(to)
  return r !== '/' && (ruta === r || ruta.startsWith(`${r}/`))
}
const enlacesBarra = computed(() => enlaces
  .filter(e => e.to !== '/')
  .map(e => ({ ...e, ...(enSeccion(e.to, route.path) || e.children?.some(c => enSeccion(c.to, route.path)) ? { active: true, class: 'text-marca-800! before:bg-marca-100/70! dark:text-white! dark:before:bg-white/10!' } : {}) })))

// Grupo del pie desplegado en el celular (en pantallas mayores se ven todos).
const grupoAbierto = ref<string | null>(null)
watch(() => route.path, () => { grupoAbierto.value = null })

const gruposPie = [
  { titulo: 'Organización', enlaces: [
    { label: 'Mesa directiva', to: '/organizacion' },
    { label: 'La Federación', to: '/federacion' },
    { label: 'Consejo consultivo', to: '/expresidentes#consejo-consultivo' },
    { label: 'Expresidentes', to: '/expresidentes' },
  ] },
  { titulo: 'Afiliación', enlaces: [
    { label: 'Admisión', to: '/admision' },
    { label: 'Beneficios', to: '/beneficios' },
    { label: 'Colegios agremiados', to: '/directorio' },
    { label: 'Vinculación institucional', to: '/vinculacion' },
  ] },
  { titulo: 'Servicios', enlaces: [
    { label: 'Directorio médico', to: '/medicos' },
    { label: 'Noticias y eventos', to: '/noticias' },
    { label: 'Descargar constancias', to: '/constancias' },
    { label: 'Documentos', to: '/documentos' },
    { label: 'Contacto', to: '/contacto' },
  ] },
]
</script>
