<!-- Noticia con lenguaje de boletín institucional: banda morada con el título, la entradilla y
     quién la emite; portada montada sobre la banda con su pie; el texto en una columna de lectura
     con marca de cierre, galería con pies visibles y fuentes al final; al lado, los datos de la
     nota, compartir y más noticias. En el celular todo va en una columna. -->
<template>
  <article v-if="n" class="bg-[#f7f4fb] dark:bg-marca-950">
    <!-- Encabezado -->
    <header class="banda relative isolate text-white" :class="n.portadaId ? 'pb-28 sm:pb-36' : 'pb-12 sm:pb-16'">
      <UContainer class="pt-8 sm:pt-12">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <NuxtLink to="/noticias" class="inline-flex items-center gap-1.5 text-sm text-white/75 hover:text-white">
            <UIcon name="i-lucide-arrow-left" class="size-4" />Sala de prensa
          </NuxtLink>
          <span class="rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white ring-1 ring-white/25">{{ NOMBRE_NOTICIA[n.tipo] }}</span>
        </div>

        <h1 class="entrada mt-8 max-w-4xl font-display text-[2rem] font-semibold leading-[1.08] tracking-[-0.015em] text-balance sm:text-5xl lg:text-[3.4rem]" style="--retraso: 60ms">
          {{ n.titulo }}
        </h1>
        <p v-if="n.resumen" class="entrada mt-5 max-w-3xl text-lg leading-relaxed text-white/80 sm:text-xl" style="--retraso: 120ms">
          {{ n.resumen }}
        </p>

        <div class="filete mt-8 h-[3px] w-24 rounded-full" aria-hidden="true" />
        <div class="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <div class="flex items-center gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-white">
              <img src="/img/marca/escudo-160.png" alt="" class="h-7 w-auto" width="138" height="160">
            </span>
            <div class="leading-tight">
              <template v-if="n.organizacion">
                <p class="font-display font-semibold">
                  {{ n.organizacion.nombre }}
                </p>
                <p class="text-sm text-white/70">
                  Organización integrante de la FEACOMECH
                </p>
              </template>
              <template v-else>
                <p class="font-display font-bold tracking-[0.04em]">
                  FEACOMECH
                </p>
                <p class="text-sm text-white/70">
                  Federación de Asociaciones y Colegios Médicos del Estado de Chiapas
                </p>
              </template>
            </div>
          </div>
          <p class="text-sm text-white/80">
            <time :datetime="String(n.publicadaEn)">{{ fechaLarga(n.publicadaEn) }}</time>
          </p>
        </div>
      </UContainer>
    </header>

    <UContainer class="pb-20">
      <!-- Portada: marco del ancho completo del contenido y proporción fija, alineado con el título y las
           columnas. La imagen se ve completa (sin recortes) y el espacio que sobra se rellena con la
           misma imagen desenfocada, así banners y carteles verticales quedan igual de ordenados. -->
      <figure v-if="n.portadaId" class="entrada relative -mt-20 sm:-mt-28" style="--retraso: 160ms">
        <a :href="`/api/archivos/${n.portadaId}`" target="_blank" rel="noopener" class="group relative block overflow-hidden rounded-2xl bg-marca-950 shadow-[0_30px_60px_-30px_rgb(30_18_48/0.6)] ring-1 ring-black/5" title="Ver imagen en tamaño completo">
          <img :src="`/api/archivos/${n.portadaId}`" alt="" aria-hidden="true" class="absolute inset-0 size-full scale-110 object-cover opacity-70 blur-2xl">
          <img :src="`/api/archivos/${n.portadaId}`" :alt="n.titulo" class="relative aspect-[4/3] max-h-[72vh] w-full object-contain sm:aspect-[16/8]">
          <span class="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
            <UIcon name="i-lucide-maximize-2" class="size-3.5" />Ver completa
          </span>
        </a>
        <figcaption v-if="partes.credito" class="mt-3 text-sm text-gris-600 dark:text-white/60">
          {{ partes.credito }}
        </figcaption>
      </figure>

      <div class="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-20">
        <!-- Texto -->
        <div class="min-w-0">
          <div class="cuerpo max-w-[68ch]">
            <SitioTexto :texto="partes.cuerpo" class="!text-[1.075rem] !leading-[1.75] !text-gris-700 dark:!text-white/80" />
            <p class="mt-8 text-acento-600" aria-hidden="true">
              ◆
            </p>
          </div>

          <!-- Galería con pies visibles -->
          <section v-if="n.fotos?.length" class="mt-14" aria-labelledby="galeria">
            <div class="flex items-baseline justify-between gap-4 border-b border-marca-200 pb-3 dark:border-white/10">
              <h2 id="galeria" class="font-display text-2xl font-semibold text-marca-900 dark:text-white">
                Galería
              </h2>
              <p class="text-sm text-gris-600 dark:text-white/60">
                {{ n.fotos.length }} {{ n.fotos.length === 1 ? 'fotografía' : 'fotografías' }}
              </p>
            </div>
            <div class="mt-5 grid gap-x-5 gap-y-7 sm:grid-cols-2">
              <figure v-for="(f, i) in n.fotos" :key="f.id" :class="n.fotos.length % 2 === 1 && i === 0 ? 'sm:col-span-2' : ''">
                <button type="button" class="group block w-full overflow-hidden rounded-xl bg-marca-100 dark:bg-white/5" :aria-label="`Ampliar foto ${i + 1}${f.pie ? `: ${f.pie}` : ''}`" @click="visor = i">
                  <img :src="`/api/archivos/${f.archivoId}`" :alt="f.pie ?? `Foto ${i + 1} de ${n.titulo}`" loading="lazy" class="w-full object-cover transition duration-500 group-hover:scale-[1.02]" :class="n.fotos.length % 2 === 1 && i === 0 ? 'aspect-[16/8]' : 'aspect-[4/3]'">
                </button>
                <figcaption v-if="f.pie" class="mt-2.5 border-l-2 border-acento-500 pl-3 text-sm leading-snug text-gris-700 dark:text-white/70">
                  {{ f.pie }}
                </figcaption>
              </figure>
            </div>
          </section>

          <!-- Fuentes -->
          <section v-if="partes.fuentes.length" class="mt-14 max-w-[68ch] rounded-2xl bg-white p-5 ring-1 ring-marca-200 dark:bg-white/5 dark:ring-white/10" aria-labelledby="fuentes">
            <h2 id="fuentes" class="font-display text-base font-semibold text-marca-900 dark:text-white">
              Fuentes
            </h2>
            <ul class="mt-3 space-y-2.5">
              <li v-for="(f, i) in partes.fuentes" :key="i" class="flex gap-2.5 text-sm leading-snug">
                <UIcon :name="f.url ? 'i-lucide-external-link' : 'i-lucide-newspaper'" class="mt-0.5 size-4 shrink-0 text-acento-600" />
                <span class="min-w-0">
                  <a v-if="f.url" :href="f.url" target="_blank" rel="noopener noreferrer nofollow" class="font-medium text-marca-900 underline decoration-marca-300 underline-offset-2 hover:text-primary hover:decoration-primary dark:text-white">{{ f.texto }}</a>
                  <span v-else class="text-gris-700 dark:text-white/80">{{ f.texto }}</span>
                  <span v-if="f.url" class="block text-xs text-gris-600 dark:text-white/50">{{ dominio(f.url) }}</span>
                </span>
              </li>
            </ul>
          </section>
        </div>

        <!-- Columna lateral -->
        <aside class="space-y-6 lg:sticky lg:top-[calc(var(--ui-header-height)+1.5rem)] lg:self-start">
          <section class="rounded-2xl bg-white p-5 ring-1 ring-marca-200 dark:bg-white/5 dark:ring-white/10" aria-labelledby="datos-nota">
            <h2 id="datos-nota" class="font-display text-base font-semibold text-marca-900 dark:text-white">
              Datos de la nota
            </h2>
            <dl class="mt-3 divide-y divide-marca-100 text-sm dark:divide-white/10">
              <div class="flex justify-between gap-4 py-2.5">
                <dt class="text-gris-600 dark:text-white/60">
                  Tipo
                </dt>
                <dd class="text-right font-medium text-marca-950 dark:text-white">
                  {{ NOMBRE_NOTICIA[n.tipo] }}
                </dd>
              </div>
              <div class="flex justify-between gap-4 py-2.5">
                <dt class="text-gris-600 dark:text-white/60">
                  Publicada
                </dt>
                <dd class="text-right font-medium text-marca-950 dark:text-white">
                  {{ fechaLarga(n.publicadaEn) }}
                </dd>
              </div>
              <div class="flex justify-between gap-4 py-2.5">
                <dt class="text-gris-600 dark:text-white/60">
                  Emite
                </dt>
                <dd class="text-right font-medium text-marca-950 dark:text-white">
                  <NuxtLink v-if="n.organizacion?.slug" :to="`/directorio/${n.organizacion.slug}`" class="hover:text-primary">{{ n.organizacion.nombre }}</NuxtLink>
                  <template v-else>
                    {{ n.organizacion?.nombre || 'FEACOMECH' }}
                  </template>
                </dd>
              </div>
            </dl>

            <p class="mt-4 text-sm font-medium text-marca-950 dark:text-white">
              Compartir
            </p>
            <div class="mt-2 flex gap-2">
              <UButton :to="enlaceWhatsapp" target="_blank" icon="i-lucide-message-circle" color="neutral" variant="soft" aria-label="Compartir por WhatsApp" />
              <UButton :to="`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}`" target="_blank" icon="i-lucide-facebook" color="neutral" variant="soft" aria-label="Compartir en Facebook" />
              <UButton :icon="copiado ? 'i-lucide-check' : 'i-lucide-link'" :label="copiado ? 'Enlace copiado' : 'Copiar enlace'" color="neutral" variant="soft" class="flex-1 justify-center" @click="copiar" />
            </div>
          </section>

          <section v-if="otras.length" aria-labelledby="mas-noticias">
            <h2 id="mas-noticias" class="font-display text-base font-semibold text-marca-900 dark:text-white">
              Más noticias
            </h2>
            <ul class="mt-3 space-y-1">
              <li v-for="o in otras" :key="o.slug">
                <NuxtLink :to="`/noticias/${o.slug}`" class="group -mx-2 flex gap-3 rounded-xl p-2 transition-colors hover:bg-white dark:hover:bg-white/5">
                  <img v-if="o.portadaId" :src="`/api/archivos/${o.portadaId}`" alt="" loading="lazy" class="aspect-[4/3] w-20 shrink-0 rounded-lg bg-marca-100 object-cover">
                  <span v-else class="flex aspect-[4/3] w-20 shrink-0 items-center justify-center rounded-lg bg-marca-900">
                    <img src="/img/marca/escudo-160.png" alt="" class="h-8 w-auto opacity-90" width="138" height="160">
                  </span>
                  <span class="min-w-0">
                    <span class="line-clamp-3 text-sm font-semibold leading-snug text-marca-950 group-hover:text-primary dark:text-white">{{ o.titulo }}</span>
                    <span class="mt-1 block text-xs text-gris-600 dark:text-white/60">{{ fechaLarga(o.publicadaEn) }}</span>
                  </span>
                </NuxtLink>
              </li>
            </ul>
            <UButton to="/noticias" label="Ir a la sala de prensa" trailing-icon="i-lucide-arrow-right" color="neutral" variant="link" class="mt-2 px-0" />
          </section>
        </aside>
      </div>
    </UContainer>

    <!-- Visor de la galería -->
    <Teleport to="body">
      <div v-if="n && visor !== null && n.fotos?.[visor]" class="fixed inset-0 z-[100] flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label="Galería" @click.self="visor = null">
        <div class="flex items-center justify-between p-3 sm:p-4">
          <p class="text-sm text-white/60">{{ visor + 1 }} de {{ n.fotos.length }}</p>
          <button type="button" class="rounded-full p-2 hover:bg-white/10" aria-label="Cerrar" @click="visor = null"><UIcon name="i-lucide-x" class="size-6" /></button>
        </div>
        <div class="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16" @click.self="visor = null">
          <img :key="n.fotos[visor]!.id" :src="`/api/archivos/${n.fotos[visor]!.archivoId}`" :alt="n.fotos[visor]!.pie ?? ''" class="max-h-full max-w-full rounded-md object-contain">
          <button v-if="visor > 0" type="button" class="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 hover:bg-white/20" aria-label="Anterior" @click="visor--"><UIcon name="i-lucide-chevron-left" class="size-6" /></button>
          <button v-if="visor < n.fotos.length - 1" type="button" class="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 hover:bg-white/20" aria-label="Siguiente" @click="visor++"><UIcon name="i-lucide-chevron-right" class="size-6" /></button>
        </div>
        <p v-if="n.fotos[visor]!.pie" class="p-4 text-center text-sm text-white/85 sm:px-8">{{ n.fotos[visor]!.pie }}</p>
      </div>
    </Teleport>
  </article>
</template>

<script setup lang="ts">
import { NOMBRE_NOTICIA } from '#shared/schemas/portal'
import { ZONA_HORARIA } from '#shared/texto'
import type { NoticiaPublica } from '~~/server/services/noticias'

const route = useRoute()
const { data: n, error } = await useFetch<NoticiaPublica & { contenido: string, fotos: { id: string, archivoId: string, pie: string | null }[] }>(`/api/publico/noticias/${route.params.slug}`)
if (error.value) throw createError({ statusCode: 404, statusMessage: 'Noticia no encontrada', fatal: true })

useSeoMeta({
  title: () => n.value?.titulo ?? 'Noticia',
  description: () => n.value?.resumen ?? n.value?.contenido.slice(0, 160),
})
useCompartir({
  tipo: 'article',
  titulo: () => n.value?.titulo,
  descripcion: () => n.value?.resumen ?? n.value?.contenido.slice(0, 200),
  imagen: () => n.value?.portadaId ? `/api/archivos/${n.value.portadaId}` : null,
})

const fmtLarga = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA_HORARIA })
const fechaLarga = (f: string | Date | null) => (f ? fmtLarga.format(new Date(f)) : '')

/**
 * El contenido trae al final el crédito de la foto («Foto: …», «Imagen ilustrativa: …») y las
 * fuentes («Fuente: …»). Se separan del cuerpo: el crédito va al pie de la portada y las fuentes
 * en su propio bloque.
 */
const partes = computed(() => {
  const parrafos = (n.value?.contenido ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  const esCredito = (p: string) => /^(fotos?|imagen(es)?( ilustrativa)?)\s*:/i.test(p)
  const esFuente = (p: string) => /^fuentes?\s*:/i.test(p)
  return {
    cuerpo: parrafos.filter(p => !esCredito(p) && !esFuente(p)).join('\n\n'),
    credito: parrafos.find(esCredito) ?? null,
    // «Fuentes: Medio, fecha (url); Otro medio, fecha.» → una entrada por medio, enlazada si trae dirección
    fuentes: parrafos.filter(esFuente).flatMap(p => p.replace(/^fuentes?\s*:\s*/i, '').replace(/\.\s*$/, '').split(/;\s+/)).map((f) => {
      const m = f.match(/^(.*?)\s*\((https?:\/\/[^\s)]+)\)$/)
      return m ? { texto: m[1]!, url: m[2]! } : { texto: f, url: null }
    }),
  }
})
const dominio = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url } }

// Compartir
const enlace = useRequestURL().href
const enlaceWhatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(`${n.value?.titulo ?? ''} ${enlace}`)}`)
const copiado = ref(false)
async function copiar() {
  await navigator.clipboard.writeText(window.location.href)
  copiado.value = true
  setTimeout(() => (copiado.value = false), 2000)
}

// Otras noticias recientes para la columna lateral
const { data: recientes } = await useFetch<{ datos: NoticiaPublica[] }>('/api/publico/noticias', { query: { porPagina: 5 }, key: 'noticias-recientes' })
const otras = computed(() => (recientes.value?.datos ?? []).filter(o => o.slug !== route.params.slug).slice(0, 4))

// Visor de la galería: flechas del teclado y Esc
const visor = ref<number | null>(null)
function teclas(e: KeyboardEvent) {
  const total = n.value?.fotos?.length ?? 0
  if (visor.value === null) return
  if (e.key === 'Escape') visor.value = null
  else if (e.key === 'ArrowRight' && visor.value < total - 1) visor.value++
  else if (e.key === 'ArrowLeft' && visor.value > 0) visor.value--
}
watch(visor, (v) => { document.documentElement.style.overflow = v === null ? '' : 'hidden' })
onMounted(() => window.addEventListener('keydown', teclas))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', teclas)
  document.documentElement.style.overflow = ''
})
</script>

<style scoped>
/* Banda institucional: morado profundo con un rayado fino de seguridad (como la credencial). */
.banda {
  background:
    repeating-linear-gradient(135deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 7px),
    radial-gradient(90% 120% at 100% 0%, rgb(125 91 166 / 0.5), transparent 60%),
    var(--color-marca-900);
}
.filete {
  background: linear-gradient(90deg, var(--color-acento-500), var(--color-acento-300));
}
</style>
