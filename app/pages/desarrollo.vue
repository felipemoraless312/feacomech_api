<!-- Desarrollo y soporte: perfil profesional de quien desarrolla y atiende la plataforma, y cómo
     contactarle o reportar un problema. Enlazada desde el pie de página y desde /contacto.
     Datos en shared/desarrollo.ts. El teléfono y el correo se arman sólo en el navegador (no van
     en el HTML del servidor). En el celular primero va quién es y cómo contactarle; el retrato
     grande y la ficha, sólo en computadora (la ficha va al final en el celular). -->
<template>
  <div>
    <SitioEncabezado compacto antetitulo="Desarrollo y soporte" titulo="Desarrollo y soporte de la plataforma" />

    <UContainer class="py-10 sm:py-16">
      <div class="grid gap-12 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16 2xl:grid-cols-[21rem_minmax(0,1fr)] 2xl:gap-24">
        <!-- Columna lateral (en el celular, al final) -->
        <aside class="order-last space-y-8 lg:sticky lg:top-28 lg:order-none lg:self-start">
          <SitioRetratoInstitucional class="hidden lg:block" :src="d.retrato" :recorte="d.recorte" :alt="`Fotografía de ${d.nombre}`" />

          <dl class="grid gap-x-6 text-sm sm:grid-cols-2 lg:grid-cols-1">
            <div v-for="f in d.ficha" :key="f.etiqueta" class="border-t border-default py-3">
              <dt class="text-dimmed">
                {{ f.etiqueta }}
              </dt>
              <dd class="mt-0.5 font-medium text-highlighted">
                {{ f.valor }}
              </dd>
            </div>
          </dl>
        </aside>

        <article class="min-w-0">
          <!-- Presentación -->
          <header class="flex items-start gap-4 sm:gap-5">
            <FotoPerfil :src="d.foto" :nombre="d.nombre" class="size-20 shrink-0 sm:size-24 lg:hidden" />
            <div class="min-w-0">
              <h2 class="font-display text-3xl font-bold leading-tight tracking-tight text-highlighted text-balance sm:text-4xl lg:text-5xl">
                {{ d.nombre }}
              </h2>
              <p class="mt-2 text-marca-700 sm:text-lg lg:text-xl dark:text-marca-300">
                {{ d.titulo }}
              </p>
            </div>
          </header>

          <div id="contacto" class="mt-6 flex scroll-mt-28 flex-wrap gap-2.5">
            <UButton
              :to="enlaces.whatsapp"
              target="_blank"
              icon="i-lucide-message-circle"
              label="WhatsApp"
              size="lg"
              class="bg-[#1f9e54] hover:bg-[#178a48]"
              :disabled="!listo"
            />
            <UButton :to="enlaces.correo" icon="i-lucide-mail" label="Correo" size="lg" color="neutral" variant="outline" :disabled="!listo" />
            <UButton :to="`https://${d.contacto.web}`" target="_blank" icon="i-lucide-globe" :label="d.contacto.web" size="lg" color="neutral" variant="ghost" />
          </div>
          <p v-if="listo" class="mt-3 text-sm text-dimmed">
            {{ telefonoVisible }} · {{ correoVisible }}
          </p>

          <!-- Semblanza -->
          <div class="mt-10 space-y-5">
            <p
              v-for="(p, i) in d.resumen"
              :key="i"
              class="text-justify leading-relaxed hyphens-auto"
              :class="i === 0 ? 'text-lg text-highlighted sm:text-xl sm:leading-relaxed' : 'text-[17px] text-toned'"
            >
              {{ p }}
            </p>
          </div>

          <!-- La plataforma de la Federación, y soporte -->
          <section aria-labelledby="titulo-plataforma" class="relative isolate mt-14 overflow-hidden rounded-3xl bg-marca-800 p-6 text-white sm:p-9 dark:bg-marca-900">
            <MarcaRed class="pointer-events-none absolute -top-24 -right-24 -z-10 size-80 text-white/10" />
            <h2 id="titulo-plataforma" class="font-display text-2xl font-semibold sm:text-[1.75rem]">
              Plataforma digital de la FEACOMECH
            </h2>
            <p class="mt-3 text-justify leading-relaxed text-white/80 hyphens-auto">
              {{ d.plataforma.texto }}
            </p>
            <ul class="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <li v-for="x in d.plataforma.incluye" :key="x.texto" class="flex items-center gap-2.5 rounded-2xl bg-white/[0.07] px-3.5 py-3 text-sm ring-1 ring-white/10">
                <UIcon :name="x.icono" class="size-[1.1rem] shrink-0 text-acento-300" />
                <span class="leading-snug">{{ x.texto }}</span>
              </li>
            </ul>

            <div class="mt-8 flex flex-col gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p class="max-w-xl leading-snug">
                <span class="block font-display text-lg font-semibold">¿Algo no funciona en la plataforma?</span>
                <span class="block text-justify text-sm text-white/70 hyphens-auto">Escriba por WhatsApp qué ocurrió y en qué página; se revisa y se le responde.</span>
              </p>
              <UButton
                :to="enlaces.reporte"
                target="_blank"
                icon="i-lucide-bug"
                label="Reportar un problema"
                size="lg"
                color="neutral"
                class="shrink-0 justify-center bg-white text-marca-800 hover:bg-acento-50"
                :disabled="!listo"
              />
            </div>
          </section>

          <!-- Áreas de trabajo -->
          <section aria-labelledby="titulo-areas" class="mt-16">
            <h2 id="titulo-areas" class="font-display text-2xl font-semibold text-highlighted">
              Áreas de trabajo
            </h2>
            <ul class="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              <li v-for="e in d.especialidades" :key="e.titulo" class="flex gap-4">
                <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-50 text-marca-700 dark:bg-white/10 dark:text-white">
                  <UIcon :name="e.icono" class="size-5" />
                </span>
                <div>
                  <h3 class="font-semibold text-highlighted">
                    {{ e.titulo }}
                  </h3>
                  <p class="mt-1 text-justify text-[15px] leading-relaxed text-muted hyphens-auto">
                    {{ e.texto }}
                  </p>
                </div>
              </li>
            </ul>
          </section>

          <!-- Otros proyectos -->
          <section aria-labelledby="titulo-proyectos" class="mt-16">
            <h2 id="titulo-proyectos" class="font-display text-2xl font-semibold text-highlighted">
              Otros proyectos
            </h2>
            <dl class="mt-4">
              <div v-for="p in d.proyectos" :key="p.titulo" class="grid gap-1 border-t border-default py-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8">
                <dt class="font-semibold text-highlighted">
                  {{ p.titulo }}
                </dt>
                <dd class="text-justify leading-relaxed text-muted hyphens-auto">
                  {{ p.texto }}
                  <a v-if="'enlace' in p" :href="p.enlace" target="_blank" rel="noopener" class="inline-flex items-center gap-1 whitespace-nowrap font-medium text-primary underline-offset-4 hover:underline">
                    Nota en {{ p.fuente }}<UIcon name="i-lucide-arrow-up-right" class="size-3.5" />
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
useSeoMeta({ title: 'Desarrollo y soporte de la plataforma', description: descripcion })
useCompartir({ titulo: `Desarrollo y soporte de la plataforma · ${d.nombre}`, descripcion, imagen: d.retrato })

// Se arma después de montar (sólo en el navegador): el HTML del servidor no lleva el dato completo.
const listo = ref(false)
const vieneDe = ref('')
onMounted(() => {
  // Si llegó desde otra página del portal, el reporte dice cuál.
  try {
    const r = document.referrer ? new URL(document.referrer) : null
    if (r && r.origin === location.origin && r.pathname !== '/desarrollo') vieneDe.value = r.pathname
  }
  catch { /* referencia inválida: se omite */ }
  listo.value = true
})

const telefonoVisible = d.contacto.telefono.join(' ')
const correoVisible = computed(() => (listo.value ? d.contacto.correo.join('@') : ''))
const enlaces = computed(() => {
  if (!listo.value) return { whatsapp: undefined, correo: undefined, reporte: undefined }
  const wa = `https://wa.me/52${d.contacto.telefono.join('')}`
  const reporte = `Hola, quiero reportar un problema en la plataforma de la FEACOMECH${vieneDe.value ? ` (página ${vieneDe.value})` : ''}: `
  return {
    whatsapp: wa,
    correo: `mailto:${d.contacto.correo.join('@')}`,
    reporte: `${wa}?text=${encodeURIComponent(reporte)}`,
  }
})
</script>
