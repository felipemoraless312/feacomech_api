<template>
  <div v-if="m">
    <section class="relative isolate overflow-hidden">
      <div class="pointer-events-none absolute inset-0 -z-20 bg-gradient-to-br from-marca-100 via-marca-50 to-acento-50 dark:from-marca-900 dark:via-marca-950 dark:to-marca-950" />
      <div class="aurora [--aurora-opacidad:0.5]" />
      <UContainer class="py-10 sm:py-14">
        <nav class="flex flex-wrap items-center gap-1.5 text-[13px] text-muted" aria-label="Ruta">
          <NuxtLink to="/" class="hover:text-marca-700 dark:hover:text-white">
            Inicio
          </NuxtLink>
          <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          <NuxtLink to="/medicos" class="hover:text-marca-700 dark:hover:text-white">
            Directorio médico
          </NuxtLink>
          <template v-if="m.especialidad">
            <UIcon name="i-lucide-chevron-right" class="size-3.5" />
            <NuxtLink :to="{ path: '/medicos', query: { especialidad: m.especialidad.id } }" class="hover:text-marca-700 dark:hover:text-white">
              {{ m.especialidad.nombre }}
            </NuxtLink>
          </template>
        </nav>

        <div class="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
          <FotoPerfil :foto-id="m.fotoId" :nombre="m.nombre" tamano="3xl" class="size-28 shrink-0 text-3xl ring-4 ring-white shadow-lg dark:ring-white/10" />
          <div class="min-w-0 space-y-2">
            <h1 class="font-display text-3xl font-bold leading-tight tracking-tight text-marca-900 text-balance sm:text-4xl dark:text-white">
              {{ m.nombre }}
            </h1>
            <p class="text-lg font-medium text-primary">
              {{ [m.especialidad?.nombre, m.subespecialidad].filter(Boolean).join(' · ') || m.profesion || 'Medicina' }}
            </p>
            <div class="flex flex-wrap gap-2 pt-1">
              <UBadge color="success" variant="soft" icon="i-lucide-badge-check" :label="m.especialidadValidada ? 'Cédula profesional y de especialidad verificadas' : 'Cédula profesional verificada'" />
              <NuxtLink v-for="c in m.colegios" :key="c.slug" :to="`/directorio/${c.slug}`">
                <UBadge :label="c.siglas || c.nombre" color="primary" variant="soft" icon="i-lucide-landmark" />
              </NuxtLink>
            </div>
          </div>
        </div>

        <div v-if="contactoPrincipal || m.sitioWeb" class="mt-6 flex flex-wrap gap-2">
          <UButton v-if="contactoPrincipal?.whatsapp" :to="enlaceWhatsapp(contactoPrincipal.whatsapp, MENSAJE)" target="_blank" label="Pedir cita por WhatsApp" icon="i-lucide-message-circle" color="success" size="lg" />
          <UButton v-if="contactoPrincipal?.telefono" :to="enlaceTelefono(contactoPrincipal.telefono)" :label="`Llamar al ${contactoPrincipal.telefono}`" icon="i-lucide-phone" color="neutral" variant="outline" size="lg" />
          <UButton v-if="m.sitioWeb" :to="m.sitioWeb" target="_blank" rel="noopener" label="Visitar sitio web" icon="i-lucide-globe" trailing-icon="i-lucide-arrow-up-right" color="neutral" variant="outline" size="lg" class="bg-white/70 backdrop-blur dark:bg-white/5" />
        </div>
      </UContainer>
    </section>

    <UContainer class="grid gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div class="space-y-10">
        <section v-if="m.semblanza" class="space-y-3">
          <h2 class="font-display text-xl font-semibold text-highlighted">
            Acerca de
          </h2>
          <div class="space-y-3 leading-relaxed text-toned">
            <p v-for="(parrafo, i) in m.semblanza.split(/\n\s*\n|\n/)" :key="i">
              {{ parrafo }}
            </p>
          </div>
        </section>

        <section v-if="m.servicios.length" class="space-y-3">
          <h2 class="font-display text-xl font-semibold text-highlighted">
            Servicios y padecimientos que atiende
          </h2>
          <ul class="grid gap-2 sm:grid-cols-2">
            <li v-for="s in m.servicios" :key="s" class="flex items-start gap-2 text-toned">
              <UIcon name="i-lucide-check" class="mt-1 size-4 shrink-0 text-primary" />
              {{ s }}
            </li>
          </ul>
        </section>

        <section class="space-y-4">
          <h2 class="font-display text-xl font-semibold text-highlighted">
            {{ m.consultorios.length > 1 ? 'Consultorios' : 'Consultorio' }}
          </h2>
          <p v-if="!m.consultorios.length" class="text-muted">
            Este médico aún no registra un consultorio.<template v-if="m.municipio">
              Ejerce en {{ m.municipio }}.
            </template>
          </p>
          <div v-if="puntos.length" class="h-72 overflow-hidden rounded-2xl ring-1 ring-default">
            <ClientOnly>
              <MapaMedicos :puntos="puntos" sin-enlaces />
            </ClientOnly>
          </div>
          <article v-for="c in m.consultorios" :key="c.id" class="space-y-4 rounded-2xl bg-default p-5 shadow-tarjeta ring-1 ring-default">
            <div class="flex items-start gap-3">
              <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UIcon name="i-lucide-building-2" class="size-5" />
              </span>
              <div class="min-w-0">
                <p v-if="c.nombre" class="font-medium text-highlighted">
                  {{ c.nombre }}
                </p>
                <p class="text-toned">
                  {{ direccionDe(c) }}
                </p>
              </div>
            </div>
            <div v-if="c.horario" class="flex items-start gap-3 text-sm text-toned">
              <UIcon name="i-lucide-clock" class="mt-0.5 size-4 shrink-0 text-muted" />
              <p class="whitespace-pre-line">
                {{ c.horario }}
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <UButton v-if="c.whatsapp" :to="enlaceWhatsapp(c.whatsapp, MENSAJE)" target="_blank" label="WhatsApp" icon="i-lucide-message-circle" color="success" variant="soft" size="sm" />
              <UButton v-if="c.telefono" :to="enlaceTelefono(c.telefono)" :label="c.telefono" icon="i-lucide-phone" color="neutral" variant="soft" size="sm" />
              <UButton :to="mapaDe(c)" target="_blank" label="Cómo llegar" icon="i-lucide-map" color="neutral" variant="soft" size="sm" />
            </div>
          </article>
        </section>
      </div>

      <aside class="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <!-- Sitio web propio: tarjeta destacada, lo primero que se ve junto a la ficha -->
        <a
          v-if="m.sitioWeb"
          :href="m.sitioWeb"
          target="_blank"
          rel="noopener"
          class="group relative isolate block overflow-hidden rounded-3xl bg-gradient-to-br from-marca-700 via-marca-800 to-marca-950 p-6 text-white shadow-xl shadow-marca-900/20 ring-1 ring-white/10 transition duration-300 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-marca-900/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <!-- Fondo: halo de color y globo de línea fina -->
          <span class="pointer-events-none absolute -top-16 -right-16 -z-10 size-48 rounded-full bg-acento-400/30 blur-3xl transition duration-500 group-hover:bg-acento-300/40" aria-hidden="true" />
          <UIcon name="i-lucide-globe" class="pointer-events-none absolute -right-8 -bottom-10 -z-10 size-40 text-white/[0.06] transition duration-700 group-hover:rotate-12" aria-hidden="true" />

          <p class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 ring-1 ring-white/15">
            <UIcon name="i-lucide-sparkles" class="size-3.5" />
            Sitio oficial
          </p>
          <p class="mt-4 font-display text-xl font-semibold leading-snug text-balance">
            Conozca más de su consulta
          </p>
          <p class="mt-1.5 text-sm leading-relaxed text-white/75">
            Servicios, instalaciones y citas en el sitio web de {{ m.nombre }}.
          </p>

          <div class="mt-5 flex items-center gap-3 rounded-2xl bg-white/95 p-2 pl-3 text-marca-900 shadow-sm dark:bg-white/10 dark:text-white">
            <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-marca-100 text-marca-700 dark:bg-white/10 dark:text-white">
              <UIcon name="i-lucide-globe" class="size-4" />
            </span>
            <span class="min-w-0 flex-1 truncate text-sm font-semibold">{{ dominioDe(m.sitioWeb) }}</span>
            <span class="inline-flex shrink-0 items-center gap-1 rounded-xl bg-marca-700 px-3 py-2 text-sm font-semibold text-white transition group-hover:bg-marca-800 dark:bg-white dark:text-marca-900">
              Visitar
              <UIcon name="i-lucide-arrow-up-right" class="size-4 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>
        </a>

        <div class="space-y-3 rounded-2xl bg-elevated/60 p-5 ring-1 ring-default">
          <p class="flex items-center gap-2 font-medium text-highlighted">
            <UIcon name="i-lucide-shield-check" class="size-5 text-success" />
            Verificado por la FEACOMECH
          </p>
          <p class="text-sm text-muted">
            La Federación de Asociaciones y Colegios Médicos del Estado de Chiapas comprobó la cédula profesional{{ m.especialidadValidada ? ' y la de especialidad' : '' }}
            de este médico<template v-if="m.colegios.length">
              y su afiliación a {{ m.colegios.map(c => c.nombre).join(', ') }}
            </template>.
          </p>
          <p v-if="m.validadoEn" class="text-xs text-dimmed">
            Validación: {{ fechaCorta(m.validadoEn) }}
          </p>
        </div>
        <div v-if="m.institucion" class="flex items-start gap-3 rounded-2xl p-5 ring-1 ring-default">
          <UIcon name="i-lucide-hospital" class="mt-0.5 size-5 shrink-0 text-muted" />
          <div>
            <p class="text-xs uppercase tracking-wide text-dimmed">
              Institución
            </p>
            <p class="text-toned">
              {{ m.institucion }}
            </p>
          </div>
        </div>
        <p class="px-1 text-xs text-dimmed">
          Consultorios, horarios y servicios los captura el propio médico (actualizado el {{ fechaCorta(m.actualizadoEn) }}). En caso de urgencia llame al 911.
        </p>
        <UButton to="/medicos" label="Buscar otro médico" icon="i-lucide-arrow-left" color="neutral" variant="ghost" />
      </aside>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { enlaceTelefono, enlaceWhatsapp } from '#shared/schemas/directorio-medico'
import type { FichaMedicoDto } from '~~/server/services/directorio-medico'

const route = useRoute()
const { data: m, error } = await useFetch<FichaMedicoDto>(`/api/publico/medicos/${route.params.slug}`)
if (error.value) throw createError({ statusCode: 404, statusMessage: 'Médico no encontrado', fatal: true })

type Consultorio = FichaMedicoDto['consultorios'][number]
const direccionDe = (c: Consultorio) =>
  [c.direccion, c.colonia && `Col. ${c.colonia}`, c.codigoPostal && `C.P. ${c.codigoPostal}`, `${c.municipio.nombre}, Chiapas`].filter(Boolean).join(', ')
const mapaDe = (c: Consultorio) =>
  c.mapaUrl
  || (c.latitud !== null && c.longitud !== null ? `https://www.google.com/maps/dir/?api=1&destination=${c.latitud},${c.longitud}` : null)
  || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.nombre, direccionDe(c)].filter(Boolean).join(', '))}`
const puntos = computed(() => (m.value?.consultorios ?? []).flatMap(c => (c.latitud !== null && c.longitud !== null
  ? [{ id: c.id, lat: c.latitud, lng: c.longitud, slug: m.value!.slug, medico: c.nombre || m.value!.nombre, especialidad: null, nombre: null, direccion: c.direccion, municipio: c.municipio.nombre, fotoId: m.value!.fotoId, nombreMedico: m.value!.nombre }]
  : [])))
const dominioDe = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')
const MENSAJE = 'Hola, vi su ficha en el directorio médico de la FEACOMECH y quisiera solicitar una cita.'

const contactoPrincipal = computed(() => m.value?.consultorios.find(c => c.whatsapp || c.telefono) ?? null)

const especialidadTexto = computed(() => [m.value?.especialidad?.nombre, m.value?.subespecialidad].filter(Boolean).join(', '))
const descripcion = computed(() => {
  const x = m.value
  if (!x) return undefined
  const lugares = [...new Set(x.consultorios.map(c => c.municipio.nombre))].join(', ') || x.municipio
  return [`${x.nombre}${especialidadTexto.value ? `, ${especialidadTexto.value}` : ''}${lugares ? ` en ${lugares}, Chiapas` : ''}.`, 'Cédula verificada por la FEACOMECH.', x.semblanza?.slice(0, 120)].filter(Boolean).join(' ')
})
useSeoMeta({ title: () => `${m.value?.nombre ?? 'Médico'}${especialidadTexto.value ? ` · ${especialidadTexto.value}` : ''}`, description: descripcion })
useCompartir({ titulo: () => m.value?.nombre, descripcion })

// Datos estructurados para buscadores (schema.org/Physician).
useHead(() => {
  const x = m.value
  if (!x) return {}
  return {
    script: [{
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Physician',
        'name': x.nombre,
        'medicalSpecialty': x.especialidad?.nombre,
        'description': x.semblanza ?? undefined,
        'url': x.sitioWeb ?? undefined,
        'telephone': x.consultorios.find(c => c.telefono)?.telefono ?? undefined,
        'geo': x.consultorios.find(c => c.latitud !== null) ? { '@type': 'GeoCoordinates', 'latitude': x.consultorios.find(c => c.latitud !== null)!.latitud, 'longitude': x.consultorios.find(c => c.latitud !== null)!.longitud } : undefined,
        'address': x.consultorios.map(c => ({
          '@type': 'PostalAddress',
          'streetAddress': [c.direccion, c.colonia].filter(Boolean).join(', '),
          'postalCode': c.codigoPostal ?? undefined,
          'addressLocality': c.municipio.nombre,
          'addressRegion': 'Chiapas',
          'addressCountry': 'MX',
        })),
        'memberOf': x.colegios.map(c => ({ '@type': 'MedicalOrganization', 'name': c.nombre })),
      }).replace(/</g, '\\u003c'),
    }],
  }
})
</script>
