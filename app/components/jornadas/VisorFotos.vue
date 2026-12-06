<!-- Visor de fotografías a pantalla completa (memoria de las Jornadas).
     - Anterior/siguiente con botones, flechas del teclado, deslizando el dedo o con la tira de
       miniaturas; Escape o el botón cierran.
     - Presentación automática (botón ▶ o barra espaciadora): avanza sola cada pocos segundos con
       una barra de progreso; se detiene al ampliar, al llegar a la última foto o al cerrar.
     - Doble clic (o doble toque) o la lupa amplían la foto a tamaño real; se recorre desplazándose.
     - «Compartir» usa el menú del teléfono o copia el enlace directo a la foto (#foto-N).
     Mientras está abierto, el foco no sale del visor y al cerrar vuelve al elemento que lo abrió. -->
<template>
  <Teleport to="body">
    <Transition name="visor">
      <div
        v-if="foto"
        ref="raiz"
        class="fixed inset-0 z-[100] flex flex-col bg-marca-950/[0.97] text-white"
        role="dialog"
        aria-modal="true"
        :aria-label="`Fotografía ${indice! + 1} de ${fotos.length}`"
        @keydown="teclas"
      >
        <!-- Progreso de la presentación -->
        <div class="h-0.5 bg-white/10" aria-hidden="true">
          <div v-if="reproduciendo" :key="`${indice}`" class="progreso h-full bg-acento-400" :style="{ animationDuration: `${INTERVALO}ms` }" />
        </div>

        <!-- Barra superior -->
        <div class="flex items-center justify-between gap-3 px-3 py-2 sm:px-5 sm:py-3">
          <p class="min-w-0 truncate text-sm" aria-live="polite">
            <span class="font-display font-semibold uppercase tracking-[0.16em] text-acento-300">{{ foto.capitulo }}</span>
            <span class="ml-3 tabular-nums text-white/60">{{ indice! + 1 }} / {{ fotos.length }}</span>
          </p>
          <div class="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <button type="button" class="boton-visor" :aria-label="reproduciendo ? 'Pausar presentación' : 'Iniciar presentación'" :aria-pressed="reproduciendo" @click="alternarPresentacion">
              <UIcon :name="reproduciendo ? 'i-lucide-pause' : 'i-lucide-play'" class="size-5" />
            </button>
            <button type="button" class="boton-visor" :aria-label="ampliada ? 'Ajustar a la pantalla' : 'Ampliar fotografía'" :aria-pressed="ampliada" @click="alternarZoom()">
              <UIcon :name="ampliada ? 'i-lucide-zoom-out' : 'i-lucide-zoom-in'" class="size-5" />
            </button>
            <button type="button" class="boton-visor" aria-label="Compartir esta fotografía" @click="compartir">
              <UIcon :name="copiado ? 'i-lucide-check' : 'i-lucide-share-2'" class="size-5" />
            </button>
            <button ref="botonCerrar" type="button" class="boton-visor" aria-label="Cerrar visor" @click="cerrar">
              <UIcon name="i-lucide-x" class="size-6" />
            </button>
          </div>
        </div>

        <!-- Fotografía -->
        <div
          ref="escenario"
          class="relative min-h-0 flex-1 select-none"
          :class="ampliada ? 'cursor-zoom-out touch-auto overflow-auto' : 'cursor-zoom-in touch-pan-y touch-pinch-zoom overflow-hidden'"
          @pointerdown="inicioToque"
          @pointerup="finToque"
          @dblclick="alternarZoom($event)"
          @click.self="!ampliada && cerrar()"
        >
          <div :class="ampliada ? 'w-max' : 'flex size-full items-center justify-center px-2 sm:px-20'" @click.self="!ampliada && cerrar()">
            <img
              :key="foto.archivo"
              :src="fotoGrande(foto)"
              :width="foto.w"
              :height="foto.h"
              :alt="foto.alt"
              draggable="false"
              class="foto-visor"
              :class="[ampliada ? 'max-w-none' : 'max-h-full max-w-full object-contain', direccion < 0 ? 'desde-izquierda' : 'desde-derecha']"
              :style="{ backgroundColor: foto.color }"
            >
          </div>

          <button v-if="indice! > 0 && !ampliada" type="button" class="boton-visor flecha left-2 sm:left-5" aria-label="Fotografía anterior" @click.stop="ir(-1)">
            <UIcon name="i-lucide-chevron-left" class="size-7" />
          </button>
          <button v-if="indice! < fotos.length - 1 && !ampliada" type="button" class="boton-visor flecha right-2 sm:right-5" aria-label="Fotografía siguiente" @click.stop="ir(1)">
            <UIcon name="i-lucide-chevron-right" class="size-7" />
          </button>
        </div>

        <!-- Pie -->
        <p class="mx-auto w-full max-w-3xl px-5 pt-3 pb-2 text-center text-sm leading-relaxed text-white/80">{{ foto.alt }}</p>

        <!-- Miniaturas -->
        <div ref="tira" class="hidden gap-1.5 overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none] sm:flex" aria-hidden="true">
          <button
            v-for="(f, i) in fotos"
            :key="f.archivo"
            type="button"
            tabindex="-1"
            class="miniatura h-14 shrink-0 overflow-hidden rounded-sm transition-[opacity,box-shadow] duration-200"
            :class="i === indice ? 'opacity-100 ring-2 ring-acento-400' : 'opacity-40 hover:opacity-80'"
            :style="{ aspectRatio: `${f.w} / ${f.h}`, backgroundColor: f.color }"
            @click="irA(i)"
          >
            <img :src="fotoChica(f)" alt="" loading="lazy" decoding="async" class="size-full object-cover">
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { fotoChica, fotoGrande, type FotoMemoria } from '#shared/jornadas2026-memoria'

type FotoVisor = FotoMemoria & { capitulo: string }

const props = defineProps<{ fotos: FotoVisor[] }>()
const indice = defineModel<number | null>('indice', { required: true })
const reproduciendo = defineModel<boolean>('presentacion', { default: false })

const INTERVALO = 5000

const foto = computed(() => (indice.value === null ? null : props.fotos[indice.value] ?? null))
const ampliada = ref(false)
const direccion = ref(1)
const copiado = ref(false)
const raiz = ref<HTMLElement>()
const escenario = ref<HTMLElement>()
const tira = ref<HTMLElement>()
const botonCerrar = ref<HTMLButtonElement>()
let previo: HTMLElement | null = null

function cerrar() {
  indice.value = null
}

function irA(n: number) {
  if (indice.value === null || n < 0 || n >= props.fotos.length) return
  direccion.value = n < indice.value ? -1 : 1
  indice.value = n
}
const ir = (paso: number) => indice.value !== null && irA(indice.value + paso)

// -- Presentación -------------------------------------------------------------------------
let temporizador: ReturnType<typeof setTimeout> | undefined
function programar() {
  clearTimeout(temporizador)
  if (!reproduciendo.value || indice.value === null) return
  temporizador = setTimeout(() => {
    if (indice.value !== null && indice.value < props.fotos.length - 1) ir(1)
    else reproduciendo.value = false
  }, INTERVALO)
}
function alternarPresentacion() {
  // En la última foto, la presentación vuelve a empezar.
  if (!reproduciendo.value && indice.value === props.fotos.length - 1) irA(0)
  ampliada.value = false
  reproduciendo.value = !reproduciendo.value
}
watch([reproduciendo, indice], programar)

// -- Ampliación ---------------------------------------------------------------------------
/** Amplía a tamaño real centrando el punto tocado, o vuelve a ajustar a la pantalla. */
async function alternarZoom(e?: MouseEvent) {
  const el = escenario.value
  const img = el?.querySelector('img')
  const rel = e && img
    ? { x: (e.clientX - img.getBoundingClientRect().left) / img.clientWidth, y: (e.clientY - img.getBoundingClientRect().top) / img.clientHeight }
    : { x: 0.5, y: 0.5 }
  ampliada.value = !ampliada.value
  if (!ampliada.value || !el || !foto.value) return
  reproduciendo.value = false
  await nextTick()
  el.scrollLeft = Math.max(0, foto.value.w * rel.x - el.clientWidth / 2)
  el.scrollTop = Math.max(0, foto.value.h * rel.y - el.clientHeight / 2)
}

// -- Compartir ----------------------------------------------------------------------------
async function compartir() {
  if (indice.value === null) return
  const url = `${location.origin}${location.pathname}#foto-${indice.value + 1}`
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, text: foto.value?.alt, url })
      return
    }
    await navigator.clipboard.writeText(url)
    copiado.value = true
    setTimeout(() => (copiado.value = false), 1800)
  }
  catch { /* el visitante canceló el menú de compartir */ }
}

// -- Gestos y teclado ---------------------------------------------------------------------
let toque: { x: number, y: number } | null = null
function inicioToque(e: PointerEvent) {
  toque = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY }
}
function finToque(e: PointerEvent) {
  if (!toque || ampliada.value) return
  const dx = e.clientX - toque.x
  const dy = e.clientY - toque.y
  toque = null
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(dx < 0 ? 1 : -1)
}

function teclas(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    if (ampliada.value) ampliada.value = false
    else cerrar()
  }
  else if (e.key === 'ArrowRight' && !ampliada.value) ir(1)
  else if (e.key === 'ArrowLeft' && !ampliada.value) ir(-1)
  else if (e.key === ' ' && (e.target as HTMLElement).tagName !== 'BUTTON') {
    e.preventDefault()
    alternarPresentacion()
  }
  else if (e.key === 'Tab') {
    // El foco no sale del visor (las miniaturas no reciben foco: se recorren con las flechas).
    const enfocables = [...(raiz.value?.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])') ?? [])]
    if (!enfocables.length) return
    const primero = enfocables[0]!
    const ultimo = enfocables[enfocables.length - 1]!
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
  }
}

// -- Abrir, cambiar y cerrar --------------------------------------------------------------
function precargar(i: number) {
  for (const j of [i - 1, i + 1]) {
    const f = props.fotos[j]
    if (f) new Image().src = fotoGrande(f)
  }
}

function centrarMiniatura(i: number, suave: boolean) {
  const cont = tira.value
  const m = cont?.children[i] as HTMLElement | undefined
  if (cont && m) cont.scrollTo({ left: m.offsetLeft - cont.clientWidth / 2 + m.clientWidth / 2, behavior: suave ? 'smooth' : 'instant' })
}

watch(indice, async (i, anterior) => {
  ampliada.value = false
  if (i === null) {
    reproduciendo.value = false
    document.documentElement.style.overflow = ''
    previo?.focus()
    previo = null
    return
  }
  precargar(i)
  if (anterior === null) {
    previo = document.activeElement as HTMLElement | null
    document.documentElement.style.overflow = 'hidden'
    await nextTick()
    botonCerrar.value?.focus()
    centrarMiniatura(i, false)
  }
  else {
    await nextTick()
    centrarMiniatura(i, true)
  }
})

onBeforeUnmount(() => {
  clearTimeout(temporizador)
  document.documentElement.style.overflow = ''
})
</script>

<style scoped>
.boton-visor {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  padding: 0.625rem;
  color: white;
  transition: background-color 150ms ease, transform 150ms var(--curva-salida);
}
.boton-visor:hover { background: rgb(255 255 255 / 0.12); }
.boton-visor:active { transform: scale(0.94); }
.boton-visor:focus-visible { outline: 2px solid var(--color-acento-300); outline-offset: 2px; }

.flecha {
  position: absolute;
  top: 50%;
  translate: 0 -50%;
  background: rgb(255 255 255 / 0.08);
  padding: 0.875rem;
}

/* La foto entra desde el lado hacia el que se avanza. */
.foto-visor { animation: entrar 320ms var(--curva-salida); }
.desde-izquierda { --desde: -24px; }
.desde-derecha { --desde: 24px; }
@keyframes entrar {
  from { opacity: 0; transform: translateX(var(--desde, 0)); }
}

.progreso { animation: llenar linear forwards; transform-origin: left; }
@keyframes llenar {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

.visor-enter-active, .visor-leave-active { transition: opacity 200ms ease; }
.visor-enter-from, .visor-leave-to { opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .foto-visor { animation: none; }
  .progreso { animation: none; transform: scaleX(1); }
  .visor-enter-active, .visor-leave-active, .boton-visor { transition: none; }
}
</style>
