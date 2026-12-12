<!-- Admisión: tres caminos según quién llega (un colegio, un profesional, un médico colegiado que
     quiere aparecer en el directorio). Se elige el camino arriba y abajo se ve sólo ese: a la
     izquierda qué es y qué hacer; a la derecha, los pasos como una línea de tiempo.
     Los enlaces del menú (#colegio, #individual, #directorio-medico) abren el camino indicado. -->
<template>
  <div>
    <SitioEncabezado antetitulo="Admisión" titulo="Únase a la FEACOMECH" descripcion="La Federación recibe a colegios y asociaciones de la salud, y a sus profesionales. Elija su caso y le mostramos los pasos." />

    <UContainer class="py-10 lg:py-14">
      <!-- ¿Quién es usted? -->
      <div class="grid gap-2.5 sm:grid-cols-3 sm:gap-3" role="tablist" aria-label="Elija su caso">
        <button
          v-for="(c, i) in CAMINOS"
          :id="c.id"
          :key="c.id"
          ref="pestanas"
          type="button"
          role="tab"
          :aria-selected="activo === c.id"
          :aria-controls="`panel-${c.id}`"
          :tabindex="activo === c.id ? 0 : -1"
          class="camino group scroll-mt-28"
          :class="{ 'camino-activo': activo === c.id }"
          @click="elegir(c.id)"
          @keydown.right.prevent="mover(i, 1)"
          @keydown.left.prevent="mover(i, -1)"
        >
          <span class="camino-icono">
            <UIcon :name="c.icono" class="size-5" />
          </span>
          <span class="min-w-0 flex-1 text-left">
            <span class="block font-display text-[17px] font-semibold leading-tight">{{ c.etiqueta }}</span>
            <span class="camino-sub mt-0.5 block text-[13px] leading-snug">{{ c.sub }}</span>
          </span>
          <UIcon name="i-lucide-arrow-down" class="camino-flecha size-4 shrink-0" />
        </button>
      </div>

      <!-- El camino elegido -->
      <Transition name="cambio" mode="out-in">
        <div :id="`panel-${camino.id}`" :key="camino.id" role="tabpanel" :aria-labelledby="camino.id" class="mt-10 grid gap-x-16 gap-y-10 lg:mt-14 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div class="lg:sticky lg:top-28 lg:self-start">
            <h2 class="font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-highlighted text-balance sm:text-3xl">
              {{ camino.titulo }}
            </h2>
            <p class="mt-3 text-[17px] leading-relaxed text-toned">
              {{ camino.intro }}
            </p>
            <p v-if="camino.nota" class="mt-5 flex gap-2.5 rounded-xl bg-marca-50 px-4 py-3 text-sm leading-relaxed text-toned dark:bg-white/5">
              <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0 text-marca-600 dark:text-marca-300" />
              {{ camino.nota }}
            </p>
            <div class="mt-6 flex flex-wrap gap-2">
              <UButton
                v-for="(a, j) in camino.acciones"
                :key="a.to"
                :to="a.to"
                :label="a.label"
                :icon="a.icono"
                size="lg"
                :color="j === 0 ? 'primary' : 'neutral'"
                :variant="j === 0 ? 'solid' : 'outline'"
                :class="j === 0 && camino.id === 'directorio-medico' ? 'bg-acento-500 hover:bg-acento-600' : ''"
              />
            </div>
          </div>

          <ol class="pasos" :aria-label="`Pasos: ${camino.etiqueta}`">
            <li v-for="(p, j) in camino.pasos" :key="p.titulo" class="paso" :class="{ 'paso-final': j === camino.pasos.length - 1 }">
              <span class="paso-numero" aria-hidden="true">{{ j + 1 }}</span>
              <h3 class="font-display text-lg font-semibold leading-snug text-highlighted">
                <span class="sr-only">Paso {{ j + 1 }}: </span>{{ p.titulo }}
              </h3>
              <p class="mt-1 max-w-[60ch] text-[15px] leading-relaxed text-muted">
                {{ p.texto }}
                <NuxtLink v-if="p.enlace" :to="p.enlace.to" class="font-medium whitespace-nowrap text-primary hover:underline">{{ p.enlace.texto }}</NuxtLink>
              </p>
            </li>
          </ol>
        </div>
      </Transition>

      <!-- Beneficios -->
      <section class="relative isolate mt-16 overflow-hidden rounded-2xl bg-marca-800 px-7 py-8 text-white sm:px-10 sm:py-10 lg:mt-24 dark:bg-marca-900">
        <MarcaRed class="pointer-events-none absolute -right-16 -bottom-24 -z-10 size-72 text-white/10" />
        <div class="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 class="font-display text-2xl font-semibold">
              ¿Qué obtiene al formar parte?
            </h2>
            <p class="mt-2 max-w-2xl text-white/80">
              Asesoría legal, apoyo para sus eventos, cursos y certificaciones, y acceso a las promociones y convenios de la Federación.
            </p>
          </div>
          <UButton to="/beneficios" label="Conozca los beneficios" trailing-icon="i-lucide-arrow-right" size="lg" class="shrink-0 justify-center bg-white text-marca-800 hover:bg-marca-50" />
        </div>
      </section>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { ADMISION } from '#shared/organizacion'

useSeoMeta({ title: 'Admisión', description: 'Cómo incorporar un colegio a la FEACOMECH, afiliarse como profesional de la salud o aparecer en el directorio médico.' })

interface Paso { titulo: string, texto: string, enlace?: { to: string, texto: string } }
interface Camino {
  id: string, etiqueta: string, sub: string, icono: string
  titulo: string, intro: string, nota?: string, pasos: Paso[]
  acciones: { label: string, to: string, icono: string }[]
}

const CAMINOS: Camino[] = [
  {
    id: 'colegio',
    etiqueta: 'Soy un colegio',
    sub: 'Colegios y asociaciones de la salud',
    icono: 'i-lucide-landmark',
    ...ADMISION.colegio,
    acciones: [{ label: 'Solicitar información', to: '/contacto', icono: 'i-lucide-mail' }],
  },
  {
    id: 'individual',
    etiqueta: 'Soy profesional de la salud',
    sub: 'Afiliación a través de su colegio',
    icono: 'i-lucide-stethoscope',
    ...ADMISION.individual,
    acciones: [
      { label: 'Ver colegios agremiados', to: '/directorio', icono: 'i-lucide-landmark' },
      { label: 'Contáctenos', to: '/contacto', icono: 'i-lucide-mail' },
    ],
  },
  {
    id: 'directorio-medico',
    etiqueta: 'Quiero aparecer en el directorio',
    sub: 'Para médicos colegiados',
    icono: 'i-lucide-map-pinned',
    titulo: '¿Cómo aparezco en el directorio médico?',
    intro: 'Si ya pertenece a un colegio de la Federación, publique su consultorio para que los pacientes de su zona le encuentren y le escriban directo. Su colegio y la FEACOMECH revisan cada solicitud antes de publicarla.',
    nota: 'El formulario no es público: solicítelo en Contacto y le enviaremos el enlace a su correo.',
    pasos: [
      { titulo: 'Pertenezca a un colegio', texto: 'Debe ser integrante de un colegio médico afiliado a la Federación.', enlace: { to: '/directorio', texto: 'Ver colegios' } },
      { titulo: 'Solicite el formulario', texto: 'Escríbanos en Contacto con su nombre y su colegio; le enviamos el enlace a su correo.', enlace: { to: '/contacto?asunto=directorio-medico', texto: 'Solicitarlo' } },
      { titulo: 'Llene el formulario', texto: 'Sus cédulas, consultorio, horario y lo que atiende. Toma unos 5 minutos.' },
      { titulo: 'Su colegio da el visto bueno', texto: 'La presidencia de su colegio confirma que usted es integrante.' },
      { titulo: 'La Federación verifica', texto: 'La FEACOMECH revisa sus cédulas y aprueba la publicación.' },
      { titulo: 'Aparece en el directorio', texto: 'Su ficha se publica en el directorio médico y en la página de su colegio.' },
    ],
    acciones: [
      { label: 'Solicitar el formulario', to: '/contacto?asunto=directorio-medico', icono: 'i-lucide-mail' },
      { label: 'Ver el directorio médico', to: '/medicos', icono: 'i-lucide-map' },
    ],
  },
]

// El camino vive en el #hash de la dirección: así los enlaces del menú abren el indicado.
const route = useRoute()
const deHash = (h: string) => CAMINOS.find(c => `#${c.id}` === h)?.id
const activo = ref(CAMINOS[0]!.id)
const camino = computed(() => CAMINOS.find(c => c.id === activo.value) ?? CAMINOS[0]!)
onMounted(() => {
  activo.value = deHash(route.hash) ?? activo.value
})
watch(() => route.hash, (h) => {
  activo.value = deHash(h) ?? activo.value
})

function elegir(id: string) {
  activo.value = id
  // Sin navegar (no salta la página): sólo se actualiza la dirección para poder compartirla.
  history.replaceState(history.state, '', `#${id}`)
}
const pestanas = useTemplateRef<HTMLButtonElement[]>('pestanas')
function mover(i: number, paso: number) {
  const j = (i + paso + CAMINOS.length) % CAMINOS.length
  elegir(CAMINOS[j]!.id)
  pestanas.value?.[j]?.focus()
}
</script>

<style scoped>
/* Los tres caminos: tarjetas claras; la elegida, en el morado de la marca con su flecha hacia
   los pasos. */
.camino {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  border-radius: 1rem;
  padding: 1rem 1.125rem;
  background: var(--ui-bg);
  color: var(--ui-text-highlighted);
  box-shadow: inset 0 0 0 1px var(--ui-border);
  transition: background-color 180ms ease, box-shadow 180ms ease, transform 180ms ease;
}
.camino:hover { box-shadow: inset 0 0 0 1px var(--color-marca-300); }
.camino:active { transform: scale(0.985); }
.camino:focus-visible { outline: 2px solid var(--color-marca-600); outline-offset: 2px; }
.camino-icono {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 9999px;
  background: var(--color-marca-50);
  color: var(--color-marca-700);
  transition: background-color 180ms ease, color 180ms ease;
}
.camino-sub { color: var(--ui-text-muted); }
.camino-flecha { opacity: 0; color: var(--color-acento-300); transition: opacity 180ms ease, transform 180ms ease; transform: translateY(-3px); }
.camino-activo, .camino-activo:hover {
  background: var(--color-marca-700);
  color: white;
  box-shadow: 0 14px 30px -16px rgb(64 40 88 / 0.8);
}
.camino-activo .camino-icono { background: rgb(255 255 255 / 0.14); color: white; }
.camino-activo .camino-sub { color: rgb(255 255 255 / 0.75); }
.camino-activo .camino-flecha { opacity: 1; transform: none; }

/* Pasos como línea de tiempo: círculos numerados unidos por una línea; el último, en cobre
   (es el resultado). */
.pasos { position: relative; }
.paso { position: relative; padding: 0 0 2rem 3.75rem; min-height: 3.5rem; }
.paso:last-child { padding-bottom: 0; }
.paso:not(:last-child)::before {
  content: '';
  position: absolute;
  top: 2.75rem;
  bottom: 0.25rem;
  left: 1.3125rem;
  border-left: 2px dashed var(--color-marca-200);
}
.paso-numero {
  position: absolute;
  top: -0.125rem;
  left: 0;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 9999px;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--color-marca-700);
  background: var(--ui-bg);
  box-shadow: inset 0 0 0 2px var(--color-marca-200);
}
.paso-final .paso-numero { color: white; background: var(--color-acento-500); box-shadow: 0 8px 18px -8px rgb(200 90 30 / 0.8); }

.cambio-enter-active, .cambio-leave-active { transition: opacity 180ms ease, transform 180ms ease; }
.cambio-enter-from { opacity: 0; transform: translateY(6px); }
.cambio-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .cambio-enter-active, .cambio-leave-active, .camino, .camino-flecha { transition: none; }
}
</style>
