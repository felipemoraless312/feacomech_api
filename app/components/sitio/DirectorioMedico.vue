<!-- Directorio médico en el inicio (primera sección tras la portada): banda en el morado de la
     marca con una trama de calles de fondo, para que destaque entre la portada clara y la memoria
     oscura. Buscador directo, especialidades a un toque, cifras reales y el mapa con marco blanco. Si aún no hay médicos
     publicados, la sección no se muestra. -->
<template>
  <section v-if="(resultado?.total ?? 0) > 0" class="relative isolate overflow-hidden bg-marca-700 py-14 text-white sm:py-20 dark:bg-marca-800">
    <!-- Trama de calles: el propio tema (un mapa) como textura, muy tenue -->
    <div class="trama-calles pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />

    <UContainer class="grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <!-- Texto -->
      <div>
        <p v-revelar class="flex items-center gap-2.5 text-sm font-medium text-white/80">
          <span class="rounded-full bg-acento-500 px-2.5 py-0.5 text-xs font-semibold text-white">Nuevo</span>
          Directorio médico
        </p>
        <h2 v-revelar="60" class="mt-4 font-display text-3xl font-bold leading-[1.05] tracking-tight text-balance sm:text-5xl">
          Encuentre a su médico cerca de usted
        </h2>
        <p v-revelar="120" class="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
          Médicos afiliados a la Federación, con su consultorio en el mapa, especialidad y contacto directo por WhatsApp o teléfono.
        </p>

        <!-- Buscador directo: lleva a los resultados del directorio -->
        <form v-revelar="160" role="search" class="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl bg-default p-2 shadow-[0_18px_40px_-16px_rgb(20_8_40/0.6)] sm:flex-row" @submit.prevent="buscar">
          <UInput v-model="texto" icon="i-lucide-search" size="xl" variant="none" placeholder="Nombre del médico o especialidad" aria-label="Buscar médico por nombre o especialidad" class="min-w-0 flex-1" />
          <div class="grid grid-cols-2 gap-2 sm:flex">
            <UButton type="submit" label="Buscar" size="xl" class="justify-center" />
            <UButton to="/medicos?cerca=1" label="Cerca de mí" icon="i-lucide-locate-fixed" size="xl" color="neutral" variant="soft" class="justify-center" />
          </div>
        </form>

        <div v-if="especialidades.length" v-revelar="240" class="mt-5 flex flex-wrap gap-2">
          <NuxtLink
            v-for="e in especialidades"
            :key="e.id"
            :to="`/medicos?especialidad=${e.id}`"
            class="rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white hover:text-marca-800"
          >
            {{ e.nombre }}
          </NuxtLink>
        </div>

        <dl v-revelar="280" class="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-white/20 pt-6 sm:flex sm:max-w-none sm:gap-x-10">
          <div>
            <dt class="text-sm text-white/70">
              Médicos
            </dt>
            <dd class="font-display text-3xl font-bold">
              <SitioContador :valor="String(resultado?.total ?? 0)" />
            </dd>
          </div>
          <div>
            <dt class="text-sm text-white/70">
              Especialidades
            </dt>
            <dd class="font-display text-3xl font-bold">
              <SitioContador :valor="String(filtros?.especialidades.length ?? 0)" />
            </dd>
          </div>
          <div>
            <dt class="text-sm text-white/70">
              <span class="sm:hidden">En el mapa</span><span class="hidden sm:inline">Consultorios en el mapa</span>
            </dt>
            <dd class="font-display text-3xl font-bold">
              <SitioContador :valor="String(resultado?.puntos.length ?? 0)" />
            </dd>
          </div>
        </dl>
      </div>

      <!-- Mapa con los consultorios y los primeros médicos: un plano con marco blanco -->
      <div v-revelar.derecha="120" class="relative">
        <div class="rounded-[1.75rem] bg-white p-1.5 shadow-[0_32px_64px_-24px_rgb(20_8_40/0.7)] sm:p-2 dark:bg-marca-950">
          <div class="relative h-80 overflow-hidden rounded-[1.35rem] sm:h-[26rem] lg:h-[32rem]">
            <!-- En el celular el mapa es una vista previa: tocarlo abre el directorio (así no atrapa el desplazamiento) -->
            <NuxtLink to="/medicos" class="absolute inset-0 z-[450] flex items-end justify-center pb-4 lg:hidden" aria-label="Abrir el mapa del directorio médico">
              <span class="rounded-full bg-marca-900 px-4 py-2 text-sm font-semibold text-white shadow-flotante">Abrir el mapa</span>
            </NuxtLink>
            <ClientOnly>
              <MapaMedicos :puntos="resultado?.puntos ?? []" />
              <template #fallback>
                <div class="size-full animate-pulse bg-gris-100" />
              </template>
            </ClientOnly>
          </div>
        </div>
        <!-- Tarjetas flotantes -->
        <ul class="pointer-events-none absolute inset-x-4 bottom-4 z-[500] hidden gap-2 sm:grid sm:grid-cols-2 lg:-left-10 lg:right-auto lg:w-80 lg:grid-cols-1">
          <li v-for="m in resultado?.datos.slice(0, 3)" :key="m.slug" class="pointer-events-auto">
            <NuxtLink :to="`/medicos/${m.slug}`" class="flex items-center gap-3 rounded-2xl bg-default p-3 text-default shadow-[0_12px_28px_-12px_rgb(20_8_40/0.5)] ring-1 ring-default transition hover:ring-primary/40">
              <FotoPerfil :foto-id="m.fotoId" :nombre="m.nombre" tamano="3xl" class="size-10 shrink-0 text-xs" />
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold text-highlighted">{{ m.nombre }}</span>
                <span class="block truncate text-xs font-medium text-primary">{{ m.especialidad || m.profesion || 'Medicina' }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </div>
    </UContainer>
  </section>
</template>

<script setup lang="ts">
import type { BusquedaMedicosDto } from '~~/server/services/directorio-medico'

interface Opcion { id: string, nombre: string, total: number }
const [{ data: resultado }, { data: filtros }] = await Promise.all([
  useFetch<BusquedaMedicosDto>('/api/publico/medicos', { query: { pagina: 1, porPagina: 3 }, key: 'inicio-medicos' }),
  useFetch<{ total: number, especialidades: Opcion[], municipios: Opcion[] }>('/api/publico/medicos/filtros', { key: 'inicio-medicos-filtros' }),
])
const texto = ref('')
function buscar() {
  const q = texto.value.trim()
  navigateTo(q ? { path: '/medicos', query: { q } } : '/medicos')
}
const especialidades = computed(() => [...(filtros.value?.especialidades ?? [])].sort((a, b) => b.total - a.total).slice(0, 8))
</script>

