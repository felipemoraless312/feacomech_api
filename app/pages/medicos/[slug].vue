<!-- Ficha pública del médico. Todo lo que sirve para contactarlo (WhatsApp, teléfono, sitio web,
     consultorio y horario) vive en un solo panel: en escritorio acompaña al lector a la derecha,
     montado sobre la portada; en el celular va justo después del nombre. -->
<template>
  <div v-if="m">
    <section class="relative isolate overflow-hidden border-b border-marca-100 dark:border-white/10">
      <div class="pointer-events-none absolute inset-0 -z-20 bg-gradient-to-br from-marca-100 via-marca-50 to-acento-50 dark:from-marca-900 dark:via-marca-950 dark:to-marca-950" />
      <div class="aurora [--aurora-opacidad:0.4]" />
      <UContainer class="max-w-none pt-5 pb-7 lg:px-10 lg:pt-7 lg:pb-10 2xl:px-14">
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

        <!-- En escritorio deja libre a la derecha el sitio del panel de contacto, que sube hasta aquí -->
        <div class="mt-5 flex items-center gap-4 sm:gap-6 lg:mr-[28.5rem] xl:mr-[31rem]">
          <FotoPerfil :foto-id="m.fotoId" :nombre="m.nombre" tamano="3xl" class="size-20 shrink-0 text-2xl ring-4 ring-white shadow-lg sm:size-28 sm:text-3xl dark:ring-white/10" />
          <div class="min-w-0">
            <h1 class="font-display text-2xl font-bold leading-tight tracking-tight text-marca-900 text-balance sm:text-4xl dark:text-white">
              {{ m.nombre }}
            </h1>
            <p class="mt-1 font-medium text-primary sm:text-lg">
              {{ [m.especialidad?.nombre, m.subespecialidad].filter(Boolean).join(' · ') || m.profesion || 'Medicina' }}
            </p>
            <a v-if="m.opiniones" href="#opiniones" class="mt-1.5 inline-flex items-center gap-2 text-sm text-toned hover:text-highlighted">
              <MedicoEstrellas :valor="m.opiniones.promedio" />
              <strong class="font-semibold text-highlighted tabular-nums">{{ m.opiniones.promedio.toLocaleString('es-MX', { minimumFractionDigits: 1 }) }}</strong>
              <span class="underline decoration-dotted underline-offset-4">{{ m.opiniones.total === 1 ? '1 opinión' : `${m.opiniones.total} opiniones` }}</span>
            </a>
            <p class="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-toned">
              <span class="inline-flex items-center gap-1.5 font-semibold text-success">
                <UIcon name="i-lucide-badge-check" class="size-4" />
                {{ m.especialidadValidada ? 'Cédulas profesional y de especialidad verificadas' : 'Cédula profesional verificada' }}
              </span>
              <NuxtLink v-for="c in m.colegios" :key="c.slug" :to="`/directorio/${c.slug}`" class="inline-flex items-center gap-1.5 font-medium hover:text-marca-700 hover:underline dark:hover:text-white">
                <UIcon name="i-lucide-landmark" class="size-4 text-marca-500" />{{ c.siglas || c.nombre }}
              </NuxtLink>
              <span v-if="m.institucion" class="inline-flex items-center gap-1.5">
                <UIcon name="i-lucide-hospital" class="size-4 text-marca-500" />{{ m.institucion }}
              </span>
            </p>
          </div>
        </div>
      </UContainer>
    </section>

    <UContainer class="grid max-w-none gap-8 pt-6 pb-14 lg:px-10 2xl:px-14 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-10 lg:pt-10 xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-12">
      <!-- Contacto: un solo lugar para todo -->
      <aside class="relative z-10 lg:col-start-2 lg:row-start-1 lg:-mt-44 lg:self-start" aria-labelledby="titulo-contacto">
        <div class="overflow-hidden rounded-xl bg-default shadow-flotante ring-1 ring-marca-100 dark:ring-white/10">
          <div class="p-5">
            <h2 id="titulo-contacto" class="rotulo">
              Contacto
            </h2>
            <div v-if="principal?.whatsapp || principal?.telefono" class="mt-4 grid gap-2">
              <UButton v-if="principal.whatsapp" :to="enlaceWhatsapp(principal.whatsapp, MENSAJE)" target="_blank" label="Pedir cita por WhatsApp" icon="i-lucide-message-circle" color="success" size="xl" block />
              <UButton v-if="principal.telefono" :to="enlaceTelefono(principal.telefono)" :label="`Llamar al ${principal.telefono}`" icon="i-lucide-phone" :color="principal.whatsapp ? 'neutral' : 'primary'" :variant="principal.whatsapp ? 'outline' : 'solid'" size="xl" block />
            </div>
            <p v-else class="mt-3 text-sm text-muted">
              {{ m.sitioWeb ? 'Para pedir cita, consulte su sitio web o acuda a su consultorio.' : 'Este médico aún no publica un teléfono de contacto.' }}
            </p>
          </div>

          <dl class="border-t border-default text-sm">
            <div v-if="m.sitioWeb" class="dato group relative hover:bg-marca-50/70 dark:hover:bg-white/5">
              <dt>Sitio web</dt>
              <dd class="min-w-0">
                <!-- El enlace cubre toda la fila -->
                <a :href="m.sitioWeb" target="_blank" rel="noopener" class="flex items-center gap-1.5 font-semibold text-marca-700 after:absolute after:inset-0 group-hover:underline dark:text-marca-300" :aria-label="`Sitio web: ${dominioDe(m.sitioWeb)} (se abre en otra pestaña)`">
                  <span class="truncate">{{ dominioDe(m.sitioWeb) }}</span>
                  <UIcon name="i-lucide-arrow-up-right" class="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <span class="text-xs text-muted">Página del propio médico</span>
              </dd>
            </div>
            <div v-if="principal" class="dato">
              <dt>{{ m.consultorios.length > 1 ? 'Consultorio principal' : 'Consultorio' }}</dt>
              <dd class="min-w-0 text-toned">
                <span v-if="principal.nombre" class="block font-medium text-highlighted">{{ principal.nombre }}</span>
                {{ direccionDe(principal) }}
                <a :href="mapaDe(principal)" target="_blank" rel="noopener" class="mt-1.5 flex w-fit items-center gap-1 font-semibold text-marca-700 hover:underline dark:text-marca-300">
                  <UIcon name="i-lucide-navigation" class="size-3.5" />Cómo llegar
                </a>
                <a v-if="principal.fachadaId" :href="`/api/archivos/${principal.fachadaId}`" target="_blank" rel="noopener" class="mt-3 block overflow-hidden rounded-lg ring-1 ring-default" title="Ver la foto completa">
                  <img :src="`/api/archivos/${principal.fachadaId}`" :alt="`Fachada de ${principal.nombre || 'su consultorio'}`" class="aspect-[4/3] w-full object-cover" loading="lazy">
                </a>
              </dd>
            </div>
            <div v-if="principal?.horario" class="dato">
              <dt>Horario</dt>
              <dd class="whitespace-pre-line text-toned">
                {{ principal.horario }}
              </dd>
            </div>
            <div v-if="!principal && m.municipio" class="dato">
              <dt>Ejerce en</dt>
              <dd class="text-toned">
                {{ m.municipio }}, Chiapas
              </dd>
            </div>
          </dl>

          <p class="border-t border-default bg-elevated/50 px-5 py-3 text-xs leading-relaxed text-muted">
            Datos capturados por el médico, actualizados el {{ fechaCorta(m.actualizadoEn) }}. En caso de urgencia llame al 911.
          </p>
        </div>

        <!-- Mapa junto a la dirección: completa la columna de contacto -->
        <div v-if="puntos.length" class="mt-4 h-64 overflow-hidden rounded-xl ring-1 ring-default lg:h-72">
          <ClientOnly>
            <MapaMedicos :puntos="puntos" sin-enlaces />
          </ClientOnly>
        </div>
      </aside>

      <div class="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
        <section v-if="m.semblanza" aria-labelledby="titulo-acerca">
          <h2 id="titulo-acerca" class="rotulo">
            Acerca de
          </h2>
          <!-- En pantallas anchas, dos columnas: renglones cómodos de leer sin dejar medio ancho vacío -->
          <div class="mt-4 max-w-[68ch] space-y-3 text-[17px] leading-relaxed text-toned xl:max-w-none xl:columns-2 xl:gap-12 xl:space-y-0 xl:[&>p+p]:mt-3 xl:[&>p]:break-inside-avoid-column">
            <p v-for="(parrafo, i) in m.semblanza.split(/\n\s*\n|\n/)" :key="i">
              {{ parrafo }}
            </p>
          </div>
        </section>

        <section v-if="m.servicios.length" aria-labelledby="titulo-servicios">
          <h2 id="titulo-servicios" class="rotulo">
            Servicios y padecimientos
          </h2>
          <ul class="mt-4 grid gap-x-8 border-t border-default sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-4">
            <li v-for="s in m.servicios" :key="s" class="flex items-baseline gap-3 border-b border-default py-2.5 text-highlighted">
              <span class="size-1.5 shrink-0 -translate-y-0.5 rotate-45 bg-acento-500" aria-hidden="true" />
              {{ s }}
            </li>
          </ul>
        </section>

        <MedicoOpiniones :slug="m.slug" :nombre="m.nombre" />

        <!-- El consultorio principal y el mapa ya están en la columna de contacto: aquí sólo los demás -->
        <section v-if="otros.length" aria-labelledby="titulo-consultorios">
          <h2 id="titulo-consultorios" class="rotulo">
            {{ otros.length > 1 ? 'Otros consultorios' : 'Otro consultorio' }}
          </h2>
          <div class="mt-4 grid gap-px overflow-hidden rounded-xl bg-[var(--ui-border)] ring-1 ring-default sm:grid-cols-2">
            <div v-for="c in otros" :key="c.id" class="bg-default">
              <a v-if="c.fachadaId" :href="`/api/archivos/${c.fachadaId}`" target="_blank" rel="noopener" class="block" title="Ver la foto completa">
                <img :src="`/api/archivos/${c.fachadaId}`" :alt="`Fachada de ${c.nombre || `consultorio en ${c.municipio.nombre}`}`" class="aspect-[16/9] w-full object-cover" loading="lazy">
              </a>
              <article class="space-y-3 p-5">
                <div>
                  <h3 class="font-semibold text-highlighted">
                    {{ c.nombre || `Consultorio en ${c.municipio.nombre}` }}
                  </h3>
                  <p class="mt-0.5 text-toned">
                    {{ direccionDe(c) }}
                  </p>
                </div>
                <p v-if="c.horario" class="flex items-start gap-2 text-sm text-toned">
                  <UIcon name="i-lucide-clock" class="mt-0.5 size-4 shrink-0 text-marca-500" />
                  <span class="whitespace-pre-line">{{ c.horario }}</span>
                </p>
                <div class="flex flex-wrap gap-2 pt-1">
                  <UButton v-if="c.whatsapp" :to="enlaceWhatsapp(c.whatsapp, MENSAJE)" target="_blank" label="WhatsApp" icon="i-lucide-message-circle" color="success" variant="soft" size="sm" />
                  <UButton v-if="c.telefono" :to="enlaceTelefono(c.telefono)" :label="c.telefono" icon="i-lucide-phone" color="neutral" variant="soft" size="sm" />
                  <UButton :to="mapaDe(c)" target="_blank" label="Cómo llegar" icon="i-lucide-navigation" color="primary" variant="soft" size="sm" />
                </div>
              </article>
            </div>
          </div>
        </section>

        <section class="flex gap-4 border-t border-default pt-6" aria-label="Verificación">
          <UIcon name="i-lucide-shield-check" class="mt-0.5 size-6 shrink-0 text-marca-600 dark:text-marca-300" />
          <div class="space-y-1 text-sm">
            <p class="font-semibold text-highlighted">
              Verificado por la FEACOMECH<span v-if="m.validadoEn" class="font-normal text-muted"> · {{ fechaCorta(m.validadoEn) }}</span>
            </p>
            <p class="max-w-[68ch] text-muted">
              La Federación de Asociaciones y Colegios Médicos del Estado de Chiapas comprobó la cédula profesional{{ m.especialidadValidada ? ' y la de especialidad' : '' }}
              de este médico<template v-if="m.colegios.length">
                y su afiliación a {{ m.colegios.map(c => c.nombre).join(', ') }}
              </template>.<template v-if="m.sitioWeb">
                El contenido de su sitio web es responsabilidad del médico.
              </template>
            </p>
            <NuxtLink to="/medicos" class="inline-flex items-center gap-1.5 pt-2 font-semibold text-marca-700 hover:underline dark:text-marca-300">
              <UIcon name="i-lucide-arrow-left" class="size-4" />Buscar otro médico
            </NuxtLink>
          </div>
        </section>
      </div>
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

/** Consultorio del panel de contacto: el primero con teléfono o WhatsApp; si ninguno tiene, el primero. */
const principal = computed(() => m.value?.consultorios.find(c => c.whatsapp || c.telefono) ?? m.value?.consultorios[0] ?? null)
const otros = computed(() => (m.value?.consultorios ?? []).filter(c => c.id !== principal.value?.id))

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
        'aggregateRating': x.opiniones ? { '@type': 'AggregateRating', 'ratingValue': x.opiniones.promedio, 'reviewCount': x.opiniones.total, 'bestRating': 5, 'worstRating': 1 } : undefined,
      }).replace(/</g, '\\u003c'),
    }],
  }
})
</script>

<style scoped>
/* Fila del panel de contacto: rótulo corto a la izquierda, dato a la derecha, filete entre filas. */
.dato {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
  border-top: 1px solid var(--ui-border);
  transition: background-color 150ms ease;
}
.dato:first-child { border-top: 0; }
.dato dt {
  font-size: 0.8125rem;
  color: var(--ui-text-muted);
}
</style>
