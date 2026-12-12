<!-- Página del directorio médico para una especialidad, un municipio o ambos
     («Dermatología en Tuxtla Gutiérrez»). Es la que encuentra quien busca en Google por
     especialidad y ciudad: dice cuántos médicos hay, los lista con contacto directo, los muestra
     en el mapa y lleva a las páginas vecinas (la misma especialidad en otros municipios, otras
     especialidades en el mismo municipio). -->
<template>
  <div v-if="s">
    <section class="relative isolate overflow-hidden bg-marca-700 text-white dark:bg-marca-800">
      <div class="trama-calles pointer-events-none absolute inset-0 -z-10 [--trama-foco:85%_40%]" aria-hidden="true" />
      <UContainer class="py-7 lg:py-9">
        <nav class="flex flex-wrap items-center gap-1.5 text-[13px] text-white/70" aria-label="Ruta">
          <template v-for="(r, i) in ruta" :key="r.texto">
            <UIcon v-if="i" name="i-lucide-chevron-right" class="size-3.5" />
            <NuxtLink v-if="r.a" :to="r.a" class="transition-colors hover:text-white">
              {{ r.texto }}
            </NuxtLink>
            <span v-else class="font-medium text-white" aria-current="page">{{ r.texto }}</span>
          </template>
        </nav>
        <div class="mt-3 grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <h1 class="font-display text-3xl font-bold leading-[1.05] tracking-tight text-balance sm:text-4xl">
              {{ titulo }}
            </h1>
            <p class="mt-2 max-w-[62ch] text-[15px] leading-snug text-white/80">
              {{ entrada }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <UButton :to="enBuscador(true)" label="Ver quién atiende cerca de mí" icon="i-lucide-locate-fixed" size="lg" class="bg-white text-marca-800 hover:bg-marca-50" />
            <UButton :to="enBuscador(false)" label="Buscar con más filtros" icon="i-lucide-search" size="lg" color="neutral" variant="ghost" class="text-white hover:bg-white/10" />
          </div>
        </div>
      </UContainer>
    </section>

    <UContainer class="py-6 pb-16 lg:py-8">
      <!-- Lista y páginas vecinas a la izquierda; el mapa a la derecha toma la altura de esa
           columna (entre 26 y 42 rem) y se queda fijo al desplazarse si la lista es larga. -->
      <div class="grid grid-cols-1 gap-x-5 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] xl:gap-x-6">
        <!-- En el celular el contenedor se disuelve para poner el mapa justo después de la lista -->
        <div class="max-lg:contents lg:space-y-10">
          <ul class="-mx-4 divide-y divide-default border-y border-default bg-default sm:mx-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-tarjeta">
            <li v-for="m in s.medicos" :key="m.slug" class="fila relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-elevated/60">
              <MedicoFila :m="m" enlace-completo />
            </li>
          </ul>

          <nav v-if="s.otrosMunicipios.length || s.otrasEspecialidades.length" class="grid gap-x-10 gap-y-8 max-lg:order-2 sm:grid-cols-2" aria-label="Más secciones del directorio">
            <div v-if="s.otrosMunicipios.length">
              <h2 class="font-display text-lg font-semibold text-highlighted">
                {{ s.municipio ? `${s.especialidad!.nombre} en otros municipios` : `${s.especialidad!.nombre} por municipio` }}
              </h2>
              <ul class="mt-2 text-[15px]">
                <li v-for="mu in s.otrosMunicipios" :key="mu.id" class="py-1">
                  <NuxtLink :to="`/medicos/especialidad/${s.especialidad!.slug}/${mu.slug}`" class="text-toned underline-offset-4 hover:text-primary hover:underline">
                    {{ mu.nombre }}
                  </NuxtLink>
                  <span class="ml-1.5 text-xs tabular-nums text-dimmed">{{ mu.total }}</span>
                </li>
              </ul>
            </div>
            <div v-if="s.otrasEspecialidades.length">
              <h2 class="font-display text-lg font-semibold text-highlighted">
                {{ s.municipio ? `Otras especialidades en ${s.municipio.nombre}` : 'Otras especialidades' }}
              </h2>
              <ul class="mt-2 text-[15px]">
                <li v-for="e in s.otrasEspecialidades" :key="e.id" class="py-1">
                  <NuxtLink :to="s.municipio ? `/medicos/especialidad/${e.slug}/${s.municipio.slug}` : `/medicos/especialidad/${e.slug}`" class="text-toned underline-offset-4 hover:text-primary hover:underline">
                    {{ e.nombre }}
                  </NuxtLink>
                  <span class="ml-1.5 text-xs tabular-nums text-dimmed">{{ e.total }}</span>
                </li>
              </ul>
            </div>
          </nav>

          <p class="max-w-3xl text-xs text-dimmed max-lg:order-3">
            La Federación verifica la cédula profesional y la afiliación de cada médico; consultorios, horarios y servicios los captura el propio médico.
            Este directorio no sustituye una valoración médica. En caso de urgencia llame al 911.
          </p>
        </div>

        <div v-if="s.puntos.length" class="relative h-80 overflow-hidden rounded-2xl max-lg:order-1 border border-marca-200 shadow-flotante sm:h-96 lg:sticky lg:top-24 lg:h-auto lg:max-h-[min(42rem,calc(100vh-8rem))] lg:min-h-[26rem] dark:border-white/10">
          <ClientOnly>
            <MapaMedicos :puntos="s.puntos" />
            <template #fallback>
              <div class="flex size-full items-center justify-center bg-elevated text-muted">
                <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin" />
              </div>
            </template>
          </ClientOnly>
        </div>
      </div>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import type { SeccionDirectorioDto } from '~~/server/services/directorio-medico'

const props = defineProps<{ especialidad?: string, municipio?: string }>()

const { data: s, error } = await useFetch<SeccionDirectorioDto>('/api/publico/medicos/seccion', {
  query: { especialidad: props.especialidad, municipio: props.municipio },
})
if (error.value) throw createError({ statusCode: 404, statusMessage: 'Sección del directorio no encontrada', fatal: true })

const cuantos = (n: number) => (n === 1 ? '1 médico' : `${n} médicos`)
const lista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '')

const titulo = computed(() => {
  const x = s.value!
  if (x.especialidad && x.municipio) return `${x.especialidad.nombre} en ${x.municipio.nombre}`
  if (x.especialidad) return `${x.especialidad.nombre} en Chiapas`
  return `Médicos en ${x.municipio!.nombre}`
})
const entrada = computed(() => {
  const x = s.value!
  const verifica = `La Federación verificó su cédula profesional; usted ${x.total === 1 ? 'lo' : 'los'} contacta directo, sin intermediarios.`
  if (x.especialidad && x.municipio) {
    return `${cuantos(x.total)} de ${x.especialidad.nombre.toLowerCase()} con consultorio en ${x.municipio.nombre}, Chiapas. ${verifica}`
  }
  if (x.especialidad) {
    const lugares = [...new Set(x.medicos.flatMap(m => m.municipios))].sort((a, b) => a.localeCompare(b, 'es'))
    return `${cuantos(x.total)} de ${x.especialidad.nombre.toLowerCase()} ${x.total === 1 ? 'afiliado' : 'afiliados'} a la FEACOMECH${lugares.length ? `, con consultorio en ${lista(lugares)}` : ''}. ${verifica}`
  }
  const n = new Set(x.medicos.map(m => m.especialidad).filter(Boolean)).size
  return `${cuantos(x.total)} con consultorio en ${x.municipio!.nombre}, Chiapas${n > 1 ? `, de ${n} especialidades` : ''}. ${verifica}`
})

const ruta = computed(() => {
  const x = s.value!
  return [
    { texto: 'Inicio', a: '/' },
    { texto: 'Directorio médico', a: '/medicos' },
    ...(x.especialidad ? [{ texto: x.especialidad.nombre, a: x.municipio ? `/medicos/especialidad/${x.especialidad.slug}` : null }] : []),
    ...(x.municipio ? [{ texto: x.municipio.nombre, a: null }] : []),
  ]
})

/** El buscador con mapa, con esta especialidad y municipio ya elegidos. */
const enBuscador = (cerca: boolean) => ({
  path: '/medicos',
  query: { especialidad: s.value?.especialidad?.id, municipio: s.value?.municipio?.id, cerca: cerca ? '1' : undefined },
})

// -- Buscadores ------------------------------------------------------------------------------
const route = useRoute()
const base = ((useRuntimeConfig().public.urlPublica as string) || useRequestURL().origin).replace(/\/$/, '')
// Si la especialidad sólo está en este municipio, la página combinada repite la de la especialidad.
const canonica = computed(() => {
  const x = s.value!
  if (x.especialidad && x.municipio && !x.otrosMunicipios.length) return `${base}/medicos/especialidad/${x.especialidad.slug}`
  return `${base}${route.path}`
})
const descripcion = computed(() => `${titulo.value}: ${cuantos(s.value!.total)} ${s.value!.total === 1 ? 'afiliado' : 'afiliados'} a la FEACOMECH con cédula verificada. Consultorio, horario, WhatsApp y teléfono para pedir cita.`)

useSeoMeta({ title: () => `${titulo.value}: médicos con cédula verificada`, description: descripcion })
useCompartir({ titulo, descripcion })
useHead(() => ({
  link: [{ rel: 'canonical', href: canonica.value }],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          'itemListElement': ruta.value.map((r, i) => ({ '@type': 'ListItem', 'position': i + 1, 'name': r.texto, 'item': r.a ? `${base}${r.a}` : canonica.value })),
        },
        {
          '@type': 'ItemList',
          'name': titulo.value,
          'numberOfItems': s.value!.total,
          'itemListElement': s.value!.medicos.map((m, i) => ({ '@type': 'ListItem', 'position': i + 1, 'url': `${base}/medicos/${m.slug}`, 'name': m.nombre })),
        },
      ],
    }).replace(/</g, '\\u003c'),
  }],
}))
</script>

<style scoped>
.fila:active { background: var(--ui-bg-elevated); }
</style>
