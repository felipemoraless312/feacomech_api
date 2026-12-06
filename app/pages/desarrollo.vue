<!-- Créditos: perfil profesional de quien desarrolló la plataforma web y su contacto.
     Enlazada desde el pie de página y desde /contacto. Datos en shared/desarrollo.ts.
     Formato de semblanza: retrato, datos generales y contacto a la izquierda; texto a la derecha.
     El teléfono y el correo se arman sólo en el navegador (no van en el HTML del servidor). -->
<template>
  <div>
    <SitioEncabezado antetitulo="Créditos" titulo="Desarrollo de la plataforma" />

    <UContainer class="py-14 sm:py-20">
      <div class="grid gap-12 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-20 2xl:grid-cols-[22rem_minmax(0,1fr)] 2xl:gap-24">
        <!-- Columna lateral -->
        <aside class="space-y-10 lg:sticky lg:top-28 lg:self-start">
          <SitioRetratoInstitucional :src="d.retrato" :recorte="d.recorte" :alt="`Fotografía de ${d.nombre}`" />

          <dl class="mx-auto max-w-72 text-sm lg:max-w-none">
            <div v-for="f in d.ficha" :key="f.etiqueta" class="border-t border-default py-3 first:border-t-0 first:pt-0">
              <dt class="text-xs uppercase tracking-wider text-dimmed">
                {{ f.etiqueta }}
              </dt>
              <dd class="mt-0.5 text-highlighted">
                {{ f.valor }}
              </dd>
            </div>
          </dl>

          <div id="contacto" class="mx-auto max-w-72 scroll-mt-28 text-sm lg:max-w-none">
            <h2 class="border-b-2 border-acento-500 pb-2 font-display text-base font-semibold text-highlighted">
              Contacto
            </h2>
            <ul class="mt-3 space-y-2">
              <li v-for="c in contactos" :key="c.etiqueta" class="flex items-baseline justify-between gap-4">
                <span class="text-dimmed">{{ c.etiqueta }}</span>
                <a
                  :href="c.enlace"
                  :target="c.externo ? '_blank' : undefined"
                  :rel="c.externo ? 'noopener' : undefined"
                  class="truncate font-medium text-highlighted underline decoration-default underline-offset-4 hover:text-primary hover:decoration-current"
                >{{ c.valor }}</a>
              </li>
            </ul>
          </div>
        </aside>

        <!-- Semblanza -->
        <article class="min-w-0">
          <p class="rotulo">
            Semblanza
          </p>
          <h2 class="mt-4 font-display text-4xl font-bold leading-tight tracking-tight text-highlighted text-balance sm:text-5xl">
            {{ d.nombre }}
          </h2>
          <p class="mt-3 text-lg text-marca-700 sm:text-xl dark:text-marca-300">
            {{ d.titulo }}
          </p>

          <div class="mt-8 space-y-5 border-t border-default pt-8">
            <p
              v-for="(p, i) in d.resumen"
              :key="i"
              class="text-pretty leading-relaxed sm:text-justify sm:hyphens-auto"
              :class="i === 0 ? 'text-lg text-highlighted sm:text-xl sm:leading-relaxed' : 'text-[17px] text-toned'"
            >
              {{ p }}
            </p>
          </div>

          <section class="mt-16">
            <h2 class="border-b-2 border-acento-500 pb-2 font-display text-2xl font-semibold text-highlighted">
              Áreas de trabajo
            </h2>
            <dl>
              <div v-for="e in d.especialidades" :key="e.titulo" class="grid gap-1 border-b border-default py-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8">
                <dt class="font-semibold text-highlighted">
                  {{ e.titulo }}
                </dt>
                <dd class="leading-relaxed text-muted">
                  {{ e.texto }}
                </dd>
              </div>
            </dl>
          </section>

          <section class="mt-16">
            <h2 class="border-b-2 border-acento-500 pb-2 font-display text-2xl font-semibold text-highlighted">
              Proyectos
            </h2>
            <dl>
              <div v-for="p in d.proyectos" :key="p.titulo" class="grid gap-1 border-b border-default py-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-8">
                <dt class="font-semibold text-highlighted">
                  {{ p.titulo }}
                </dt>
                <dd class="leading-relaxed text-muted">
                  {{ p.texto }}
                  <a v-if="'enlace' in p" :href="p.enlace" target="_blank" rel="noopener" class="whitespace-nowrap font-medium text-primary underline-offset-4 hover:underline">
                    Nota en {{ p.fuente }} ↗
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </article>
      </div>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { DESARROLLADOR as d } from '#shared/desarrollo'

const descripcion = d.resumen[0].slice(0, 200)
useSeoMeta({ title: 'Desarrollo de la plataforma', description: descripcion })
useCompartir({ titulo: `Desarrollo de la plataforma · ${d.nombre}`, descripcion, imagen: d.retrato })

// Se arma después de montar (sólo en el navegador): el HTML del servidor no lleva el dato completo.
const listo = ref(false)
onMounted(() => (listo.value = true))

const contactos = computed(() => {
  const tel = d.contacto.telefono.join('')
  const correo = d.contacto.correo.join('@')
  return [
    { etiqueta: 'WhatsApp', valor: listo.value ? d.contacto.telefono.join(' ') : 'Enviar mensaje', enlace: listo.value ? `https://wa.me/52${tel}` : undefined, externo: true },
    { etiqueta: 'Teléfono', valor: listo.value ? d.contacto.telefono.join(' ') : 'Llamar', enlace: listo.value ? `tel:+52${tel}` : undefined, externo: false },
    { etiqueta: 'Correo', valor: listo.value ? correo : 'Escribir', enlace: listo.value ? `mailto:${correo}` : undefined, externo: false },
    { etiqueta: 'Sitio web', valor: d.contacto.web, enlace: `https://${d.contacto.web}`, externo: true },
  ]
})
</script>
