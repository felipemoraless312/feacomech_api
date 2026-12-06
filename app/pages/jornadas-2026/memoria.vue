<!-- Memoria fotográfica de las VII Jornadas Académicas FEACOMECH y Simposio de Dermatología 2026.
     Fotografías y textos en shared/jornadas2026-memoria.ts.
     - Portada que pasa sola entre las mejores fotos (con acercamiento lento). El texto va
       compacto en la franja inferior; al lado, el momento de la foto (tocarlo la amplía).
     - Dos formas de ver: «Por momentos» (relato: cada momento abre con una foto principal y sigue
       con filas justificadas) y «Todas» (mosaico completo que se filtra por momento).
     - Barra fija con los momentos, el modo de vista y el avance de la lectura.
     - Cada foto tiene enlace directo (#foto-N): al abrirlo se muestra en el visor.
     - Contenedor más ancho que el del sitio (hasta 112rem) para que las fotos aprovechen las
       pantallas grandes. -->
<template>
  <div>
    <!-- Portada -->
    <section class="relative isolate flex h-[78svh] min-h-[28rem] items-end overflow-hidden bg-marca-950 text-white sm:h-[86svh]">
      <!-- En pantallas verticales (celular) cada diapositiva usa una foto vertical: una horizontal
           tendría que agrandarse más del doble para cubrir el alto y se vería pixeleada. -->
      <div class="absolute inset-0 -z-20">
        <picture v-for="(d, i) in destacadas" :key="d.h.archivo" class="contents">
          <source media="(orientation: portrait) and (max-width: 1023px)" :srcset="srcsetFoto(d.v)" sizes="100vw">
          <img
            :src="fotoChica(d.h)"
            :srcset="srcsetFoto(d.h)"
            sizes="100vw"
            :width="d.h.w"
            :height="d.h.h"
            alt=""
            :fetchpriority="i === 0 ? 'high' : 'low'"
            :loading="i === 0 ? 'eager' : 'lazy'"
            class="acercamiento absolute inset-0 size-full object-cover transition-opacity duration-[1600ms] ease-in-out"
            :class="i === portadaActual ? 'opacity-100' : 'opacity-0'"
            :style="{ backgroundColor: d.h.color }"
          >
        </picture>
      </div>
      <!-- Sólo se oscurece la franja inferior, donde va el texto: la foto queda a la vista -->
      <div class="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-marca-950/90 via-marca-950/45 to-transparent sm:h-2/5" />

      <UContainer class="max-w-[112rem] 2xl:px-12 w-full pb-6 sm:pb-9">
        <div class="flex flex-col gap-5 [text-shadow:0_1px_14px_rgb(20_10_35/0.55)] sm:flex-row sm:items-end sm:justify-between sm:gap-10">
          <div class="max-w-2xl">
            <p class="entrada font-display text-xs font-semibold uppercase tracking-[0.26em] text-acento-300 sm:text-[13px]">
              Memoria fotográfica · {{ J.edicion }} Jornadas
            </p>
            <h1 class="entrada mt-2 font-display text-[2rem] font-bold leading-none tracking-tight sm:text-5xl lg:text-6xl" style="--retraso: 100ms">
              Tres días de encuentro
            </h1>
            <p class="entrada mt-3 text-sm leading-relaxed text-white/80 sm:text-base" style="--retraso: 180ms">
              {{ J.fechas }} · {{ J.sede.nombre }}
            </p>
          </div>

          <!-- Momento de la foto que se ve (tocar la amplía) e indicadores -->
          <div class="entrada flex shrink-0 items-center justify-between gap-5 sm:flex-col sm:items-end sm:gap-3" style="--retraso: 260ms">
            <button type="button" class="group flex items-center gap-2 text-left text-sm text-white/85 transition-colors hover:text-white" :aria-label="`Ampliar la fotografía: ${destacadas[portadaActual]!.h.alt}`" @click="abrir(destacadas[portadaActual]!.h.n)">
              <span class="h-px w-6 bg-acento-400 transition-[width] duration-300 group-hover:w-9" />
              <Transition name="rotulo-portada" mode="out-in">
                <span :key="portadaActual" class="font-medium">{{ destacadas[portadaActual]!.h.capitulo }}</span>
              </Transition>
            </button>
            <div class="flex items-center gap-1.5">
              <button
                v-for="(d, i) in destacadas"
                :key="d.h.archivo"
                type="button"
                class="group relative h-8 w-7 sm:w-9"
                :aria-label="`Mostrar fotografía ${i + 1} de ${destacadas.length} de la portada`"
                :aria-current="i === portadaActual ? 'true' : undefined"
                @click="mostrarPortada(i)"
              >
                <span class="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 overflow-hidden bg-white/30 transition-colors group-hover:bg-white/50">
                  <span v-if="i === portadaActual" :key="ciclo" class="indicador block h-full bg-white" :style="{ animationDuration: `${INTERVALO_PORTADA}ms` }" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </UContainer>
    </section>

    <!-- Introducción y sumario -->
    <section class="py-14 sm:py-20">
      <UContainer class="max-w-[112rem] 2xl:px-12 grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-20">
        <div>
          <p v-revelar class="rotulo">La memoria</p>
          <p v-revelar="60" class="mt-6 text-xl leading-relaxed text-highlighted first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-bold first-letter:leading-[0.8] first-letter:text-marca-700 sm:text-2xl sm:leading-relaxed dark:first-letter:text-marca-300">
            Durante tres días, el {{ J.sede.nombre }} reunió a médicos, estudiantes y profesionales de la salud
            en torno a la actualización médica y al encuentro entre colegas.
          </p>
          <p v-revelar="120" class="justificado mt-6 max-w-2xl leading-relaxed text-muted">
            Estas fotografías recorren las Jornadas en el orden en que se vivieron: la llegada, las conferencias
            y el Simposio de Dermatología, los carteles científicos, los expositores, los reconocimientos y los
            momentos compartidos que quedan cuando termina el programa.
          </p>
          <dl class="mt-10 flex flex-wrap gap-x-12 gap-y-6 border-t border-default pt-6">
            <div v-for="(d, i) in cifras" :key="d.t" v-revelar="i * 80">
              <dt class="text-[11px] font-semibold uppercase tracking-[0.18em] text-dimmed">{{ d.t }}</dt>
              <dd class="font-display text-4xl font-bold text-marca-800 dark:text-white"><SitioContador :valor="String(d.v)" /></dd>
            </div>
          </dl>
        </div>

        <nav aria-label="Momentos de la memoria" class="lg:pt-12">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-dimmed">Sumario</p>
          <ol class="mt-3 border-t border-default">
            <li v-for="(c, i) in capitulos" :key="c.id" v-revelar="i * 50">
              <a :href="`#${c.id}`" class="group flex items-center gap-4 border-b border-default py-2.5 transition-colors" @click="irAMomento(c.id, $event)">
                <span class="font-display text-sm font-semibold tabular-nums text-acento-600 dark:text-acento-300">{{ numero(i) }}</span>
                <span class="flex-1 font-display text-lg font-semibold text-highlighted transition-transform duration-300 group-hover:translate-x-1">{{ c.titulo }}</span>
                <!-- Vista previa del momento -->
                <span class="relative h-9 w-14 overflow-hidden rounded-sm" :style="{ backgroundColor: c.principal.color }">
                  <img :src="fotoChica(c.principal)" alt="" loading="lazy" decoding="async" class="size-full object-cover grayscale-[60%] transition-[filter,transform] duration-500 group-hover:scale-110 group-hover:grayscale-0">
                </span>
                <span class="w-5 text-right text-xs tabular-nums text-dimmed">{{ c.fotos.length }}</span>
              </a>
            </li>
          </ol>
        </nav>
      </UContainer>
    </section>

    <!-- Barra fija: momentos (o filtros, en «Todas») y modo de vista. En el celular, los momentos
         se eligen con un solo selector; en pantallas anchas, como enlaces de texto. -->
    <nav class="sticky top-[var(--ui-header-height)] z-20 border-y border-default bg-default/90 backdrop-blur" aria-label="Momentos y modo de vista">
      <UContainer class="max-w-[112rem] 2xl:px-12 flex h-12 items-center gap-3">
        <!-- Celular y tableta: selector -->
        <label class="relative flex min-w-0 flex-1 items-center gap-2 xl:hidden">
          <span class="font-display text-xs font-semibold tabular-nums text-acento-600 dark:text-acento-300">{{ selector.numero }}</span>
          <span class="truncate font-display text-[15px] font-semibold text-highlighted">{{ selector.titulo }}</span>
          <UIcon name="i-lucide-chevrons-up-down" class="size-4 shrink-0 text-dimmed" />
          <select class="absolute inset-0 size-full cursor-pointer opacity-0" :value="selector.valor" :aria-label="modo === 'momentos' ? 'Ir al momento' : 'Filtrar por momento'" @change="elegir(($event.target as HTMLSelectElement).value)">
            <option v-if="modo === 'todas'" value="">Todas las fotografías ({{ FOTOS_MEMORIA.length }})</option>
            <option v-for="(c, i) in capitulos" :key="c.id" :value="c.id">{{ numero(i) }} · {{ c.titulo }}{{ modo === 'todas' ? ` (${c.fotos.length})` : '' }}</option>
          </select>
        </label>

        <!-- Pantallas anchas: enlaces -->
        <div class="hidden min-w-0 flex-1 items-center gap-0.5 xl:flex">
          <button v-if="modo === 'todas'" type="button" class="enlace" :class="{ 'enlace-activo': filtro === null }" :aria-pressed="filtro === null" @click="filtro = null">Todas</button>
          <component
            :is="modo === 'momentos' ? 'a' : 'button'"
            v-for="c in capitulos"
            :key="c.id"
            :href="modo === 'momentos' ? `#${c.id}` : undefined"
            :type="modo === 'todas' ? 'button' : undefined"
            class="enlace"
            :class="{ 'enlace-activo': modo === 'momentos' ? activo === c.id : filtro === c.id }"
            :aria-current="modo === 'momentos' && activo === c.id ? 'true' : undefined"
            :aria-pressed="modo === 'todas' ? filtro === c.id : undefined"
            @click="modo === 'momentos' ? irAMomento(c.id, $event) : (filtro = c.id)"
          >
            {{ c.titulo }}
          </component>
        </div>

        <!-- Modo de vista -->
        <div class="relative flex shrink-0 rounded-md bg-elevated p-0.5 text-sm" role="group" aria-label="Modo de vista">
          <span class="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-[5px] bg-default shadow-sm ring-1 ring-default transition-transform duration-300" :class="modo === 'todas' ? 'translate-x-full' : ''" aria-hidden="true" />
          <button v-for="m in MODOS" :key="m.id" type="button" class="relative flex flex-1 items-center justify-center gap-1.5 rounded-[5px] px-2.5 py-1.5 font-medium transition-colors 2xl:px-3" :class="modo === m.id ? 'text-highlighted' : 'text-muted hover:text-highlighted'" :aria-label="m.t" :aria-pressed="modo === m.id" :title="m.t" @click="cambiarModo(m.id)">
            <UIcon :name="m.icono" class="size-4" /><span class="hidden 2xl:inline">{{ m.t }}</span>
          </button>
        </div>
      </UContainer>
      <div class="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-acento-500" :style="{ transform: `scaleX(${avance})` }" aria-hidden="true" />
    </nav>

    <div ref="inicioFotos" class="scroll-mt-[calc(var(--ui-header-height)+3.5rem)]" />

    <!-- Vista «Por momentos» -->
    <template v-if="modo === 'momentos'">
      <section
        v-for="(c, ci) in capitulos"
        :id="c.id"
        :key="c.id"
        class="scroll-mt-[calc(var(--ui-header-height)+3.5rem)] py-12 sm:py-16"
        :class="ci % 2 ? 'bg-muted/70' : ''"
      >
        <UContainer class="max-w-[112rem] 2xl:px-12">
          <!-- Encabezado y foto principal: alternan de lado para dar ritmo -->
          <div class="grid gap-6 lg:items-end lg:gap-12" :class="ci % 2 ? 'lg:grid-cols-[1fr_1.7fr]' : 'lg:grid-cols-[1.7fr_1fr]'">
            <header v-revelar class="lg:pb-8" :class="ci % 2 ? '' : 'lg:order-2'">
              <p class="font-display text-6xl font-bold leading-none tabular-nums text-marca-200 sm:text-7xl dark:text-marca-800" aria-hidden="true">{{ numero(ci) }}</p>
              <h2 class="mt-3 font-display text-3xl font-bold tracking-tight text-highlighted sm:text-4xl">{{ c.titulo }}</h2>
              <div class="mt-4 h-0.5 w-10 bg-acento-500" />
              <p class="mt-4 leading-relaxed text-muted">{{ c.texto }}</p>
              <p class="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-dimmed">
                {{ c.fotos.length }} fotografías
              </p>
            </header>
            <figure v-revelar="80">
              <button type="button" class="foto w-full" :aria-label="`Ampliar: ${c.principal.alt}`" @click="abrir(c.principal.n)">
                <img
                  :src="fotoChica(c.principal)"
                  :srcset="srcsetFoto(c.principal)"
                  sizes="(min-width: 1024px) 62vw, 100vw"
                  :width="c.principal.w"
                  :height="c.principal.h"
                  :alt="c.principal.alt"
                  loading="lazy"
                  decoding="async"
                  class="aspect-[3/2] w-full object-cover"
                  :style="{ backgroundColor: c.principal.color }"
                >
                <UIcon name="i-lucide-maximize-2" class="lupa size-5" />
              </button>
              <figcaption class="mt-2.5 flex gap-2 text-[13px] leading-snug text-muted">
                <span class="mt-[0.45em] h-px w-5 shrink-0 bg-acento-500" aria-hidden="true" />{{ c.principal.alt }}
              </figcaption>
            </figure>
          </div>

          <!-- Filas justificadas -->
          <div v-if="c.resto.length" class="filas mt-8 sm:mt-10" :style="{ '--alto-lg': c.altoFila }">
            <button
              v-for="(f, fi) in c.resto"
              :key="f.archivo"
              v-revelar="(fi % 4) * 60"
              type="button"
              class="foto"
              :style="estiloFila(f)"
              :aria-label="`Ampliar: ${f.alt}`"
              @click="abrir(f.n)"
            >
              <img
                :src="fotoChica(f)"
                :srcset="srcsetFoto(f)"
                sizes="(min-width: 1024px) 34vw, (min-width: 640px) 45vw, 60vw"
                :width="f.w"
                :height="f.h"
                :alt="f.alt"
                loading="lazy"
                decoding="async"
                class="block h-auto w-full"
                :style="{ backgroundColor: f.color, aspectRatio: `${f.w} / ${f.h}` }"
              >
              <span class="pie">{{ f.alt }}</span>
            </button>
          </div>
        </UContainer>
      </section>
    </template>

    <!-- Vista «Todas»: mosaico completo, filtrable por momento -->
    <section v-else class="py-10 sm:py-14">
      <UContainer class="max-w-[112rem] 2xl:px-12">
        <div class="mb-6 flex items-baseline justify-between gap-4">
          <p class="font-display text-2xl font-bold text-highlighted">
            <Transition name="titulo" mode="out-in">
              <span :key="filtro ?? 'todas'">{{ tituloFiltro }}</span>
            </Transition>
          </p>
          <p class="text-sm tabular-nums text-muted">{{ visibles.length }} fotografías</p>
        </div>
        <TransitionGroup name="mosaico" tag="div" class="filas [--alto-lg:13rem]">
          <button
            v-for="f in visibles"
            :key="f.archivo"
            type="button"
            class="foto"
            :style="estiloFila(f)"
            :aria-label="`Ampliar: ${f.alt}`"
            @click="abrir(f.n)"
          >
            <img
              :src="fotoChica(f)"
              :srcset="srcsetFoto(f)"
              sizes="(min-width: 1024px) 28vw, (min-width: 640px) 40vw, 55vw"
              :width="f.w"
              :height="f.h"
              :alt="f.alt"
              loading="lazy"
              decoding="async"
              class="block h-auto w-full"
              :style="{ backgroundColor: f.color, aspectRatio: `${f.w} / ${f.h}` }"
            >
            <span class="pie"><b class="mb-0.5 block font-display text-[10px] uppercase tracking-[0.16em] text-acento-200">{{ f.capitulo }}</b>{{ f.alt }}</span>
          </button>
        </TransitionGroup>
      </UContainer>
    </section>

    <!-- Cierre -->
    <section class="relative isolate overflow-hidden bg-marca-900 py-16 text-white sm:py-24">
      <div class="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[34%] bg-acento-500 [clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)] lg:block" />
      <UContainer class="max-w-[112rem] 2xl:px-12 grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <div v-revelar>
          <p class="font-display text-sm font-semibold uppercase tracking-[0.28em] text-acento-300">Para recordar</p>
          <h2 class="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-5xl">Cada fotografía guarda una conversación, una pregunta o un reencuentro.</h2>
          <p class="mt-6 max-w-xl leading-relaxed text-white/80">
            Gracias a ponentes, autores, expositores, organizadores y asistentes por hacer posibles estas Jornadas.
            Si usted también tomó fotografías, compártalas en el Muro de las Jornadas para que formen parte de esta memoria.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <UButton to="/jornadas-2026/muro" icon="i-lucide-image-plus" label="Compartir en el muro" size="xl" class="bg-white text-marca-900 hover:bg-marca-50" />
          </div>
        </div>
        <button v-revelar.derecha="120" type="button" class="foto mx-auto w-full max-w-sm lg:max-w-none" :aria-label="`Ampliar: ${cierre.alt}`" @click="abrir(cierre.n)">
          <img :src="fotoChica(cierre)" :srcset="srcsetFoto(cierre)" sizes="(min-width: 1024px) 40vw, 384px" :width="cierre.w" :height="cierre.h" :alt="cierre.alt" loading="lazy" decoding="async" class="aspect-[4/5] w-full object-cover shadow-flotante" :style="{ backgroundColor: cierre.color }">
          <UIcon name="i-lucide-maximize-2" class="lupa size-5" />
        </button>
      </UContainer>
    </section>

    <JornadasVisorFotos v-model:indice="visor" v-model:presentacion="presentacion" :fotos="FOTOS_MEMORIA" />
  </div>
</template>

<script setup lang="ts">
import { JORNADAS_2026 as J } from '#shared/jornadas2026'
import { CAPITULOS_MEMORIA, FOTOS_MEMORIA, fotoChica, srcsetFoto, RUTA_MEMORIA, type FotoMemoria } from '#shared/jornadas2026-memoria'

const titulo = `Memoria fotográfica · ${J.titulo} ${J.anio}`
const descripcion = `Fotografías de las ${J.edicion} Jornadas Académicas FEACOMECH y Simposio de Dermatología, ${J.fechas} en el ${J.sede.nombre}.`
useSeoMeta({ title: titulo, description: descripcion })
useCompartir({ titulo, descripcion, imagen: `${RUTA_MEMORIA}/compartir.jpg` })

// Cada foto con su posición en la lista completa (la del visor) y su capítulo.
let n = 0
const conPosicion = CAPITULOS_MEMORIA.map(c => ({ ...c, fotos: c.fotos.map(f => ({ ...f, n: n++, capitulo: c.titulo, capituloId: c.id })) }))
const todas = conPosicion.flatMap(c => c.fotos)
const porArchivo = (a: string) => todas.find(f => f.archivo === a)!

// Una vertical del último capítulo acompaña el cierre y no se repite en él.
const ultimo = conPosicion.at(-1)!.fotos
const cierre = ultimo.find((f, i) => i > 0 && f.h > f.w) ?? ultimo.at(-1)!

// En escritorio, los capítulos con pocas fotos usan filas más altas.
const capitulos = conPosicion.map((c) => {
  const fotos = c.fotos.filter(f => f !== cierre)
  const resto = fotos.slice(1)
  return { ...c, principal: fotos[0]!, resto, altoFila: resto.length > 9 ? '14rem' : '18rem' }
})

/** Filas justificadas: cada foto crece en proporción a su ancho relativo. */
const estiloFila = (f: FotoMemoria) => {
  const r = f.w / f.h
  return { flexGrow: r, flexBasis: `calc(${r.toFixed(3)} * var(--alto-fila))` }
}

const cifras = [
  { t: 'Días', v: 3 },
  { t: 'Momentos', v: CAPITULOS_MEMORIA.length },
  { t: 'Fotografías', v: FOTOS_MEMORIA.length },
]
const numero = (i: number) => String(i + 1).padStart(2, '0')

// -- Portada que pasa sola ----------------------------------------------------------------
// Cada diapositiva: foto horizontal (pantallas anchas) y vertical (celular).
const destacadas = [
  ['j26-097', 'j26-095'], // auditorio · vestíbulo lleno
  ['j26-093', 'j26-083'], // mesa de honor · atril
  ['j26-011', 'j26-003'], // carteles científicos
  ['j26-025', 'j26-068'], // estrado
  ['j26-065', 'j26-063'], // grupo · ponente
].map(([h, v]) => ({ h: porArchivo(h!), v: porArchivo(v!) }))
const INTERVALO_PORTADA = 6500
const portadaActual = ref(0)
const ciclo = ref(0) // reinicia la barra del indicador
let relojPortada: ReturnType<typeof setInterval> | undefined
function iniciarPortada() {
  clearInterval(relojPortada)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  relojPortada = setInterval(() => {
    if (document.visibilityState !== 'visible' || visor.value !== null) return
    portadaActual.value = (portadaActual.value + 1) % destacadas.length
    ciclo.value++
  }, INTERVALO_PORTADA)
}
function mostrarPortada(i: number) {
  portadaActual.value = i
  ciclo.value++
  iniciarPortada()
}

// -- Visor --------------------------------------------------------------------------------
const visor = ref<number | null>(null)
const presentacion = ref(false)
const abrir = (i: number, conPresentacion = false) => {
  visor.value = i
  presentacion.value = conPresentacion
}

// Enlace directo: #foto-N abre el visor en esa foto; la dirección sigue a la foto abierta.
watch(visor, (i) => {
  const hash = i === null ? '' : `#foto-${i + 1}`
  if (location.hash.startsWith('#foto-') || hash) history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`)
})
function abrirDesdeEnlace() {
  const m = location.hash.match(/^#foto-(\d+)$/)
  const i = m ? Number(m[1]) - 1 : -1
  if (i >= 0 && i < FOTOS_MEMORIA.length) visor.value = i
}

// -- Modos de vista -----------------------------------------------------------------------
const MODOS = [
  { id: 'momentos', t: 'Por momentos', icono: 'i-lucide-book-open' },
  { id: 'todas', t: 'Todas', icono: 'i-lucide-layout-grid' },
] as const
type Modo = (typeof MODOS)[number]['id']
const modo = ref<Modo>('momentos')
const filtro = ref<string | null>(null)
const visibles = computed(() => (filtro.value ? todas.filter(f => f.capituloId === filtro.value) : todas))
const tituloFiltro = computed(() => capitulos.find(c => c.id === filtro.value)?.titulo ?? 'Todas las fotografías')
const inicioFotos = ref<HTMLElement>()

async function cambiarModo(m: Modo) {
  if (modo.value === m) return
  modo.value = m
  filtro.value = null
  await nextTick()
  // Si el cambio deja al visitante más abajo del inicio de las fotos, lo lleva ahí.
  if (inicioFotos.value && inicioFotos.value.getBoundingClientRect().top < 0) inicioFotos.value.scrollIntoView({ behavior: 'smooth' })
}

/** Desde el sumario o la barra: en «Todas» primero vuelve al relato y luego baja al momento. */
async function irAMomento(id: string, e: Event) {
  if (modo.value === 'momentos') return
  e.preventDefault()
  modo.value = 'momentos'
  await nextTick()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

// -- Momento en curso y avance de la lectura ----------------------------------------------
const activo = ref<string>(CAPITULOS_MEMORIA[0]!.id)
const avance = ref(0)
let observador: IntersectionObserver | undefined
let cuadro = 0

function medirAvance() {
  cancelAnimationFrame(cuadro)
  cuadro = requestAnimationFrame(() => {
    const total = document.documentElement.scrollHeight - window.innerHeight
    avance.value = total > 0 ? Math.min(1, window.scrollY / total) : 0
  })
}

function observarMomentos() {
  observador?.disconnect()
  if (modo.value !== 'momentos') return
  observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) activo.value = e.target.id
  }, { rootMargin: '-35% 0px -60% 0px' })
  for (const c of CAPITULOS_MEMORIA) {
    const el = document.getElementById(c.id)
    if (el) observador.observe(el)
  }
}
watch(modo, async () => {
  await nextTick()
  observarMomentos()
  medirAvance()
})

// Selector del celular: muestra el momento en curso (o el filtro) y lleva a lo elegido.
const selector = computed(() => {
  const id = modo.value === 'momentos' ? activo.value : filtro.value
  const i = capitulos.findIndex(c => c.id === id)
  return i < 0
    ? { numero: '', titulo: 'Todas las fotografías', valor: '' }
    : { numero: numero(i), titulo: capitulos[i]!.titulo, valor: capitulos[i]!.id }
})
function elegir(id: string) {
  if (modo.value === 'todas') filtro.value = id || null
  else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

onMounted(() => {
  observarMomentos()
  iniciarPortada()
  abrirDesdeEnlace()
  window.addEventListener('scroll', medirAvance, { passive: true })
  window.addEventListener('hashchange', abrirDesdeEnlace)
  medirAvance()
})
onBeforeUnmount(() => {
  observador?.disconnect()
  clearInterval(relojPortada)
  window.removeEventListener('scroll', medirAvance)
  window.removeEventListener('hashchange', abrirDesdeEnlace)
  cancelAnimationFrame(cuadro)
})
</script>

<style scoped>
.rotulo-portada-enter-active, .rotulo-portada-leave-active { transition: opacity 0.4s ease, transform 0.4s ease; }
.rotulo-portada-enter-from { opacity: 0; transform: translateY(6px); }
.rotulo-portada-leave-to { opacity: 0; transform: translateY(-6px); }

.foto {
  position: relative;
  display: block;
  overflow: hidden;
  cursor: zoom-in;
  border-radius: 2px;
}
.foto img {
  transition: transform 700ms var(--curva-salida), filter 300ms ease;
}
.foto::after {
  content: '';
  position: absolute;
  inset: 0;
  box-shadow: inset 0 0 0 0 var(--color-acento-400);
  transition: box-shadow 200ms ease;
  pointer-events: none;
}
.foto:focus-visible { outline: none; }
.foto:focus-visible::after { box-shadow: inset 0 0 0 3px var(--color-acento-400); }

/* Pie que sube al pasar el cursor (sólo con ratón) y lupa en la esquina. */
.pie {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  display: none;
  padding: 2rem 0.75rem 0.625rem;
  background: linear-gradient(to top, rgb(30 18 48 / 0.88), transparent);
  color: white;
  font-size: 0.75rem;
  line-height: 1.35;
  text-align: left;
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 250ms ease, transform 350ms var(--curva-salida);
  pointer-events: none;
}
.lupa {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  color: white;
  opacity: 0;
  filter: drop-shadow(0 1px 3px rgb(0 0 0 / 0.5));
  transition: opacity 200ms ease;
}
@media (hover: hover) {
  .pie { display: block; }
  .foto:hover img { transform: scale(1.03); filter: brightness(1.05); }
  .foto:hover .pie, .foto:focus-visible .pie { opacity: 1; transform: none; }
  .foto:hover .lupa { opacity: 1; }
}

/* Filas justificadas: todas las fotos de una fila comparten altura; el relleno final evita que la
   última fila se estire. */
.filas {
  --alto-fila: 8.5rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.filas::after {
  content: '';
  flex-grow: 999999;
}
@media (min-width: 640px) {
  .filas { --alto-fila: 12rem; gap: 0.75rem; }
}
@media (min-width: 1024px) {
  .filas { --alto-fila: var(--alto-lg, 14rem); gap: 1rem; }
}
@media (min-width: 1536px) {
  .filas { --alto-fila: calc(var(--alto-lg, 14rem) * 1.18); }
}

/* Barra en pantallas anchas: enlaces de texto con subrayado cobre en el activo. */
.enlace {
  position: relative;
  flex-shrink: 0;
  padding: 0.75rem 0.625rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--ui-text-muted);
  white-space: nowrap;
  transition: color 200ms ease;
}
.enlace::after {
  content: '';
  position: absolute;
  inset-inline: 0.625rem;
  bottom: 0.375rem;
  height: 2px;
  background: var(--color-acento-500);
  transform: scaleX(0);
  transition: transform 300ms var(--curva-salida);
}
.enlace:hover { color: var(--ui-text-highlighted); }
.enlace-activo { color: var(--ui-text-highlighted); }
.enlace-activo::after { transform: scaleX(1); }

/* Indicador de la portada: se llena durante el intervalo. */
.indicador { animation: llenar linear forwards; transform-origin: left; }
@keyframes llenar {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

/* Mosaico «Todas»: las fotos entran escalando y se reacomodan al filtrar. */
.mosaico-enter-active { transition: opacity 400ms ease, transform 500ms var(--curva-salida); }
.mosaico-enter-from { opacity: 0; transform: scale(0.94); }
.mosaico-move { transition: transform 500ms var(--curva-salida); }

.titulo-enter-active, .titulo-leave-active { transition: opacity 180ms ease, transform 180ms ease; }
.titulo-enter-from { opacity: 0; transform: translateY(6px); }
.titulo-leave-to { opacity: 0; transform: translateY(-6px); }

@media (prefers-reduced-motion: reduce) {
  .foto img, .pie, .enlace, .enlace::after { transition: none; }
  .foto:hover img { transform: none; }
  .indicador { animation: none; transform: scaleX(1); }
  .mosaico-enter-active, .mosaico-move, .titulo-enter-active, .titulo-leave-active { transition: none; }
}
</style>
