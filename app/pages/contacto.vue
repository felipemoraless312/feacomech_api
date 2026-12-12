<!-- Contacto: primero se elige el tema (tarjetas), luego se despliega el formulario de ese tema.
     Al lado, el panel con los otros medios de contacto y el plazo de respuesta. Se puede llegar
     con el tema ya elegido: /contacto?asunto=directorio-medico (desde Admisión). -->
<template>
  <div>
    <SitioEncabezado compacto antetitulo="Contacto" titulo="Comuníquese con la Federación" descripcion="Elija el tema de su mensaje y le respondemos por correo." />

    <UContainer class="grid gap-10 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12 lg:py-14">
      <div ref="principal" class="min-w-0 scroll-mt-28">
        <Transition name="aparecer" mode="out-in">
          <!-- Mensaje enviado -->
          <section v-if="enviado" key="enviado" class="exito relative isolate overflow-hidden rounded-3xl bg-default px-6 py-12 text-center shadow-tarjeta ring-1 ring-default sm:px-12" aria-live="polite">
            <MarcaRed class="pointer-events-none absolute -top-20 -left-20 -z-10 size-72 text-marca-100 dark:text-white/5" />
            <svg class="palomita mx-auto size-20" viewBox="0 0 80 80" aria-hidden="true">
              <circle cx="40" cy="40" r="36" class="palomita-circulo" />
              <path d="M25 41.5l10 10 20-22" class="palomita-trazo" />
            </svg>
            <h2 class="mt-6 font-display text-3xl font-semibold text-highlighted">
              Mensaje enviado
            </h2>
            <p class="mx-auto mt-3 max-w-md text-pretty leading-relaxed text-muted">
              Gracias, {{ primerNombre }}. Recibimos su mensaje sobre <strong class="font-medium text-highlighted">{{ asuntoEnviado }}</strong>
              y le responderemos a <strong class="font-medium text-highlighted">{{ estado.email }}</strong> en un máximo de 3 días hábiles.
            </p>
            <p class="mx-auto mt-2 max-w-md text-sm text-dimmed">
              Le enviamos un acuse de recibo a su correo; si no lo ve, revise la carpeta de spam.
            </p>
            <div class="mt-8 flex flex-wrap justify-center gap-3">
              <UButton label="Enviar otro mensaje" icon="i-lucide-rotate-ccw" color="neutral" variant="outline" @click="reiniciar" />
              <UButton label="Ir al inicio" to="/" trailing-icon="i-lucide-arrow-right" />
            </div>
          </section>

          <div v-else key="formulario">
            <!-- Paso 1: tema -->
            <section aria-labelledby="titulo-tema">
              <h2 id="titulo-tema" class="flex items-center gap-3 font-display text-xl font-semibold text-highlighted sm:text-2xl">
                <span class="numero" :class="{ 'numero-listo': tipoAsunto }">
                  <UIcon v-if="tipoAsunto" name="i-lucide-check" class="size-4" />
                  <template v-else>1</template>
                </span>
                ¿Sobre qué nos escribe?
              </h2>

              <Transition name="plegar" mode="out-in">
                <div
                  v-if="!tipoAsunto || eligiendo"
                  key="temas"
                  role="radiogroup"
                  aria-labelledby="titulo-tema"
                  class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
                >
                  <button
                    v-for="(a, i) in ASUNTOS_CONTACTO"
                    :key="a.id"
                    ref="temas"
                    type="button"
                    role="radio"
                    :aria-checked="tipoAsunto === a.id"
                    :tabindex="(tipoAsunto ? tipoAsunto === a.id : i === 0) ? 0 : -1"
                    class="tema"
                    :class="{ 'tema-activo': tipoAsunto === a.id }"
                    :style="{ '--i': i }"
                    @click="elegirAsunto(a.id)"
                    @keydown="moverTema($event, i)"
                  >
                    <span class="tema-icono">
                      <UIcon :name="a.icono" class="size-5" />
                    </span>
                    <span class="text-[0.9rem] font-medium leading-snug text-pretty">{{ a.texto }}</span>
                  </button>
                  <p class="col-span-full mt-1 flex items-center gap-2 text-sm text-dimmed">
                    <UIcon name="i-lucide-mouse-pointer-click" class="size-4" />Al elegir un tema aparece el formulario para escribirnos.
                  </p>
                </div>

                <div v-else key="elegido" class="mt-5 flex items-center gap-3 rounded-2xl bg-marca-50 py-2.5 pr-2.5 pl-3 ring-1 ring-marca-200 dark:bg-white/5 dark:ring-white/10">
                  <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-marca-700 text-white">
                    <UIcon :name="asuntoElegido!.icono" class="size-5" />
                  </span>
                  <span class="min-w-0 flex-1 font-medium leading-snug text-highlighted">{{ asuntoElegido!.texto }}</span>
                  <UButton label="Cambiar" icon="i-lucide-pencil" color="neutral" variant="ghost" size="sm" @click="cambiarAsunto" />
                </div>
              </Transition>
            </section>

            <!-- Paso 2: datos y mensaje -->
            <Transition name="aparecer">
              <section v-if="tipoAsunto && !eligiendo" ref="seccionFormulario" aria-labelledby="titulo-datos" class="mt-10 scroll-mt-28">
                <h2 id="titulo-datos" class="flex items-center gap-3 font-display text-xl font-semibold text-highlighted sm:text-2xl">
                  <span class="numero">2</span>
                  Sus datos y su mensaje
                </h2>

                <UForm ref="form" :schema="contactoSchema" :state="estado" class="mt-5 space-y-5 rounded-3xl bg-default p-5 shadow-tarjeta ring-1 ring-default sm:p-8" @submit="enviarMensaje">
                  <p v-if="asuntoElegido?.ayuda" class="flex gap-2.5 rounded-xl bg-acento-50 px-4 py-3 text-sm leading-relaxed text-toned dark:bg-white/5">
                    <UIcon name="i-lucide-lightbulb" class="mt-0.5 size-4 shrink-0 text-acento-600 dark:text-acento-300" />{{ asuntoElegido.ayuda }}
                  </p>

                  <UFormField v-if="tipoAsunto === 'otro'" label="Asunto" name="asunto" required>
                    <UInput v-model="asuntoLibre" placeholder="¿Sobre qué nos escribe?" maxlength="160" class="w-full" />
                  </UFormField>

                  <div class="grid gap-5 sm:grid-cols-2">
                    <UFormField label="Nombre" name="nombre" required>
                      <UInput ref="campoNombre" v-model="estado.nombre" autocomplete="name" icon="i-lucide-user-round" class="w-full" />
                    </UFormField>
                    <UFormField label="Correo" name="email" required>
                      <UInput v-model="estado.email" type="email" autocomplete="email" icon="i-lucide-at-sign" class="w-full" />
                    </UFormField>
                    <UFormField label="Teléfono" name="telefono" hint="Opcional">
                      <UInput v-model="estado.telefono" type="tel" autocomplete="tel" icon="i-lucide-phone" class="w-full" />
                    </UFormField>
                  </div>

                  <template v-if="tipoAsunto === 'directorio-medico'">
                    <UFormField label="Colegio al que está afiliado" :name="colegioElegido === OTRO_COLEGIO ? undefined : 'colegio'" required>
                      <USelectMenu v-model="colegioElegido" :items="opcionesColegio" value-key="value" placeholder="Elija su colegio" :search-input="{ placeholder: 'Buscar colegio…' }" icon="i-lucide-landmark" class="w-full" />
                    </UFormField>
                    <UFormField v-if="colegioElegido === OTRO_COLEGIO" label="Nombre de su colegio" name="colegio" required>
                      <UInput v-model="colegioLibre" placeholder="Nombre completo del colegio o asociación" maxlength="200" class="w-full" />
                    </UFormField>
                  </template>

                  <UFormField label="Mensaje" name="mensaje" required>
                    <UTextarea v-model="estado.mensaje" :rows="5" autoresize :maxrows="14" :placeholder="asuntoElegido?.ejemplo" class="w-full" />
                    <template #help>
                      <span class="flex items-center gap-1.5 text-xs" :class="faltan ? 'text-dimmed' : 'text-success'">
                        <UIcon :name="faltan ? 'i-lucide-pen-line' : 'i-lucide-check'" class="size-3.5" />
                        {{ faltan ? `Escriba al menos ${faltan} ${faltan === 1 ? 'carácter' : 'caracteres'} más` : `${largoMensaje} de 5000 caracteres` }}
                      </span>
                    </template>
                  </UFormField>

                  <!-- Campo trampa para robots: invisible para las personas -->
                  <div class="absolute -left-[9999px]" aria-hidden="true">
                    <label>Sitio web <input v-model="estado.sitio" type="text" tabindex="-1" autocomplete="off"></label>
                  </div>

                  <UFormField name="aceptaAviso">
                    <UCheckbox v-model="estado.aceptaAviso">
                      <template #label>
                        He leído el <NuxtLink to="/aviso-de-privacidad" target="_blank" class="text-primary hover:underline">aviso de privacidad</NuxtLink> y autorizo el uso de mis datos para atender este mensaje.
                      </template>
                    </UCheckbox>
                  </UFormField>
                  <AlertaError :mensaje="error" />
                  <UButton type="submit" label="Enviar mensaje" icon="i-lucide-send" size="xl" block :loading="enviando" class="enviar" />
                </UForm>
              </section>
            </Transition>
          </div>
        </Transition>
      </div>

      <!-- Otros medios -->
      <aside class="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div class="relative isolate overflow-hidden rounded-3xl bg-marca-800 p-6 text-white dark:bg-marca-900">
          <MarcaRed class="pointer-events-none absolute -right-20 -bottom-24 -z-10 size-72 text-white/10" />
          <div class="flex items-start gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <UIcon name="i-lucide-clock-3" class="size-5 text-acento-300" />
            </span>
            <p class="leading-snug">
              <span class="block font-display text-lg font-semibold">Respondemos en 3 días hábiles</span>
              <span class="text-sm text-white/70">como máximo, al correo que nos deje.</span>
            </p>
          </div>

          <ul v-if="datos.length" class="mt-6 space-y-1 border-t border-white/15 pt-4">
            <li v-for="d in datos" :key="d.etiqueta" class="canal group">
              <UIcon :name="d.icono" class="size-[1.1rem] shrink-0 text-white/60" />
              <span class="min-w-0 flex-1">
                <span class="block text-xs text-white/55">{{ d.etiqueta }}</span>
                <a v-if="d.enlace" :href="d.enlace" class="block break-words text-[0.95rem] [overflow-wrap:anywhere] text-white underline-offset-4 hover:underline" :target="d.externo ? '_blank' : undefined" rel="noopener">{{ d.valor }}</a>
                <span v-else class="block text-[0.95rem]">{{ d.valor }}</span>
              </span>
              <button
                v-if="d.copiar"
                type="button"
                class="copiar"
                :aria-label="copiado === d.etiqueta ? 'Copiado' : `Copiar ${d.etiqueta.toLowerCase()}`"
                :title="copiado === d.etiqueta ? 'Copiado' : 'Copiar'"
                @click="copiarDato(d)"
              >
                <UIcon :name="copiado === d.etiqueta ? 'i-lucide-check' : 'i-lucide-copy'" class="size-4" />
              </button>
            </li>
          </ul>
          <p v-else class="mt-6 border-t border-white/15 pt-4 text-sm text-white/75">
            Los datos de contacto de la Federación se publicarán próximamente. Mientras tanto, use el formulario.
          </p>
        </div>

        <div v-if="mapa" class="overflow-hidden rounded-3xl ring-1 ring-default">
          <iframe :src="mapa.embed" title="Ubicación de la Federación" class="h-56 w-full" loading="lazy" referrerpolicy="no-referrer" />
          <a :href="mapa.enlace" target="_blank" rel="noopener" class="flex items-center gap-1.5 bg-muted px-4 py-2.5 text-sm text-primary hover:underline">
            <UIcon name="i-lucide-map" class="size-4" />Abrir en el mapa
          </a>
        </div>

        <!-- Quién desarrolló la plataforma -->
        <NuxtLink
          to="/desarrollo"
          class="group relative flex items-center gap-4 overflow-hidden rounded-3xl bg-default p-4 ring-1 ring-default transition hover:-translate-y-0.5 hover:shadow-tarjeta hover:ring-acento-300 dark:hover:ring-acento-500/50"
        >
          <FotoPerfil :src="DESARROLLADOR.foto" nombre="Luis Felipe Morales Gutiérrez" class="size-14 shrink-0 transition-transform duration-300 group-hover:scale-105" />
          <span class="min-w-0 flex-1 leading-snug">
            <span class="block truncate text-xs font-medium text-acento-700 dark:text-acento-300">Desarrollo y soporte</span>
            <span class="mt-0.5 flex items-center gap-1.5 font-display text-[1.05rem] font-semibold text-highlighted">
              Ing. Felipe Morales
              <UIcon name="i-lucide-arrow-up-right" class="size-4 text-dimmed transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-acento-600" />
            </span>
            <span class="block truncate text-[0.8rem] text-muted">{{ DESARROLLADOR.cargo }}</span>
          </span>
        </NuxtLink>
      </aside>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { DESARROLLADOR } from '#shared/desarrollo'
import type { Form } from '@nuxt/ui'
import { ASUNTOS_CONTACTO, contactoSchema, type AsuntoContactoId, type ContactoInput } from '#shared/schemas/portal'

useSeoMeta({ title: 'Contacto', description: 'Datos de contacto y formulario para comunicarse con la Federación.' })

const { data: institucion } = await useInstitucion()

interface Dato { etiqueta: string, valor: string, icono: string, enlace?: string, externo?: boolean, copiar?: boolean }
const datos = computed(() => {
  const i = institucion.value
  if (!i) return []
  return [
    i.email && { etiqueta: 'Correo', valor: i.email, icono: 'i-lucide-mail', enlace: `mailto:${i.email}`, copiar: true },
    i.telefono && { etiqueta: 'Teléfono', valor: i.telefono, icono: 'i-lucide-phone', enlace: `tel:${i.telefono.replace(/[^\d+]/g, '')}`, copiar: true },
    (i.direccion || i.ciudad) && { etiqueta: 'Dirección', valor: [i.direccion, i.ciudad].filter(Boolean).join(', '), icono: 'i-lucide-map-pin' },
    i.horario && { etiqueta: 'Horario', valor: i.horario, icono: 'i-lucide-clock' },
    i.facebook && { etiqueta: 'Facebook', valor: i.facebook.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''), icono: 'i-lucide-facebook', enlace: i.facebook, externo: true },
  ].filter(Boolean) as Dato[]
})

// Copiar correo o teléfono, con aviso «Copiado» por un momento.
const copiado = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | undefined
async function copiarDato(d: Dato) {
  try {
    await navigator.clipboard.writeText(d.valor)
    copiado.value = d.etiqueta
    clearTimeout(temporizador)
    temporizador = setTimeout(() => (copiado.value = null), 2000)
  }
  catch { /* sin permiso para el portapapeles: queda el enlace */ }
}

// Mapa de OpenStreetMap a partir de las coordenadas capturadas en el panel.
const mapa = computed(() => {
  const c = institucion.value?.mapaCoordenadas
  if (!c) return null
  const [lat, lon] = c.split(',').map(v => Number(v.trim()))
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const d = 0.006
  return {
    embed: `https://www.openstreetmap.org/export/embed.html?bbox=${lon! - d},${lat! - d},${lon! + d},${lat! + d}&layer=mapnik&marker=${lat},${lon}`,
    enlace: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`,
  }
})

const vacio = () => ({ nombre: '', email: '', telefono: '', asunto: '', colegio: null as string | null, mensaje: '', aceptaAviso: false as unknown as true, sitio: '' })
const estado = reactive<ContactoInput & { telefono: string }>(vacio())

// Tema: tarjetas; «Otro asunto» pide escribirlo.
const route = useRoute()
const deRuta = ASUNTOS_CONTACTO.find(a => a.id === route.query.asunto)?.id
const tipoAsunto = ref<AsuntoContactoId | undefined>(deRuta)
const eligiendo = ref(false)
const asuntoLibre = ref('')
const asuntoElegido = computed(() => ASUNTOS_CONTACTO.find(a => a.id === tipoAsunto.value))
watchEffect(() => {
  estado.asunto = tipoAsunto.value === 'otro' ? asuntoLibre.value : asuntoElegido.value?.texto ?? ''
})

const temas = useTemplateRef<HTMLButtonElement[]>('temas')
const seccionFormulario = useTemplateRef<HTMLElement>('seccionFormulario')
const campoNombre = useTemplateRef<{ inputRef?: HTMLInputElement }>('campoNombre')
const principal = useTemplateRef<HTMLElement>('principal')

async function elegirAsunto(id: AsuntoContactoId) {
  tipoAsunto.value = id
  eligiendo.value = false
  // Tras las transiciones: el formulario a la vista; en computadora, el cursor en «Nombre».
  setTimeout(() => {
    const el = seccionFormulario.value
    if (!el) return
    if (el.getBoundingClientRect().top > window.innerHeight * 0.55) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (window.matchMedia('(min-width: 1024px)').matches && !estado.nombre) campoNombre.value?.inputRef?.focus({ preventScroll: true })
  }, 600)
}
async function cambiarAsunto() {
  eligiendo.value = true
  await nextTick()
  setTimeout(() => temas.value?.find(b => b.getAttribute('aria-checked') === 'true')?.focus(), 320)
}
function moverTema(e: KeyboardEvent, i: number) {
  const n = ASUNTOS_CONTACTO.length
  const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!paso) return
  e.preventDefault()
  temas.value?.[(i + paso + n) % n]?.focus()
}

// Colegio (sólo al pedir el formulario del directorio médico): de la lista de colegios
// afiliados o, si no aparece, escrito.
const OTRO_COLEGIO = '__otro__'
const { data: colegios } = await useFetch<{ nombre: string, siglas: string | null }[]>('/api/publico/organizaciones', { lazy: true, server: false })
const opcionesColegio = computed(() => [
  ...(colegios.value ?? []).map(c => ({ label: c.siglas ? `${c.nombre} (${c.siglas})` : c.nombre, value: c.nombre })),
  { label: 'Mi colegio no está en la lista', value: OTRO_COLEGIO },
])
const colegioElegido = ref<string | undefined>()
const colegioLibre = ref('')
watchEffect(() => {
  estado.colegio = tipoAsunto.value !== 'directorio-medico' ? null : colegioElegido.value === OTRO_COLEGIO ? colegioLibre.value : colegioElegido.value ?? null
})

const largoMensaje = computed(() => estado.mensaje.trim().length)
const faltan = computed(() => Math.max(0, 10 - largoMensaje.value))

const enviado = ref(false)
const asuntoEnviado = ref('')
const primerNombre = computed(() => estado.nombre.trim().split(/\s+/)[0])
const form = useTemplateRef<Form<ContactoInput>>('form')
const { enviando, error, enviar } = useEnvio(form)

async function enviarMensaje() {
  const r = await enviar(() => $fetch<unknown>('/api/publico/contacto', { method: 'POST', body: estado }))
  if (!r.ok) return
  asuntoEnviado.value = estado.asunto
  enviado.value = true
  await nextTick()
  const top = principal.value?.getBoundingClientRect().top ?? 0
  if (top < 0) principal.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
function reiniciar() {
  const { nombre, email, telefono } = estado
  // Conserva quién escribe: sólo se vacía el mensaje.
  Object.assign(estado, vacio(), { nombre, email, telefono })
  tipoAsunto.value = undefined
  asuntoLibre.value = ''
  colegioElegido.value = undefined
  colegioLibre.value = ''
  enviado.value = false
}
</script>

<style scoped>
.numero {
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  font-size: 0.95rem;
  color: var(--color-marca-700);
  background: var(--color-marca-100);
  transition: background-color 0.25s, color 0.25s;
}
.numero-listo {
  color: white;
  background: var(--color-acento-500);
}
:global(.dark) .numero:not(.numero-listo) {
  color: white;
  background: rgb(255 255 255 / 0.1);
}

/* Tarjetas de tema */
.tema {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  min-height: 7.25rem;
  padding: 1rem;
  border-radius: 1.25rem;
  text-align: left;
  color: var(--ui-text-highlighted);
  background: var(--ui-bg);
  box-shadow: 0 1px 2px rgb(64 40 88 / 0.06);
  outline: 1px solid var(--ui-border);
  transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1), outline-color 0.18s, box-shadow 0.18s, background-color 0.18s;
  animation: tema-entra 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  animation-delay: calc(var(--i) * 40ms);
}
.tema:hover {
  outline-color: var(--color-marca-300);
  box-shadow: 0 10px 24px -12px rgb(64 40 88 / 0.35);
  transform: translateY(-2px);
}
.tema:active {
  transform: scale(0.97);
}
.tema:focus-visible {
  outline: 2px solid var(--color-marca-500);
  outline-offset: 2px;
}
.tema-icono {
  display: flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  border-radius: 0.85rem;
  color: var(--color-marca-700);
  background: var(--color-marca-50);
  transition: background-color 0.18s, color 0.18s, transform 0.25s;
}
.tema:hover .tema-icono {
  transform: rotate(-6deg) scale(1.06);
}
.tema-activo {
  color: white;
  background: var(--color-marca-700);
  outline-color: var(--color-marca-700);
}
.tema-activo .tema-icono {
  color: var(--color-marca-800);
  background: var(--color-acento-300);
}
:global(.dark) .tema:not(.tema-activo) .tema-icono {
  color: white;
  background: rgb(255 255 255 / 0.08);
}
@media (max-width: 639px) {
  .tema {
    min-height: 6.25rem;
    padding: 0.85rem;
    gap: 0.6rem;
  }
}
@keyframes tema-entra {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

/* Canales del panel */
.canal {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  margin-inline: -0.5rem;
  padding: 0.55rem 0.5rem;
  border-radius: 0.85rem;
  transition: background-color 0.15s;
}
.canal:hover {
  background: rgb(255 255 255 / 0.06);
}
.copiar {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
  padding: 0.4rem 0.6rem;
  border-radius: 999px;
  color: rgb(255 255 255 / 0.8);
  background: rgb(255 255 255 / 0.08);
  transition: background-color 0.15s, color 0.15s;
}
.copiar:hover {
  color: white;
  background: rgb(255 255 255 / 0.16);
}
.copiar:focus-visible {
  outline: 2px solid var(--color-acento-300);
  outline-offset: 2px;
}

/* Palomita del mensaje enviado */
.palomita-circulo {
  fill: var(--color-marca-50);
  stroke: var(--color-marca-600);
  stroke-width: 3;
  stroke-dasharray: 227;
  stroke-dashoffset: 227;
  animation: trazar 0.6s ease-out forwards;
}
.palomita-trazo {
  fill: none;
  stroke: var(--color-acento-500);
  stroke-width: 5;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 50;
  stroke-dashoffset: 50;
  animation: trazar 0.35s 0.5s ease-out forwards;
}
@keyframes trazar {
  to {
    stroke-dashoffset: 0;
  }
}

/* Transiciones */
.plegar-enter-active,
.plegar-leave-active {
  transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.plegar-enter-from,
.plegar-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
.aparecer-enter-active {
  transition: opacity 0.35s ease, transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.aparecer-leave-active {
  transition: opacity 0.15s ease;
}
.aparecer-enter-from {
  opacity: 0;
  transform: translateY(14px);
}
.aparecer-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .tema,
  .palomita-circulo,
  .palomita-trazo {
    animation: none;
    stroke-dashoffset: 0;
  }
  .tema:hover,
  .tema:active,
  .tema:hover .tema-icono {
    transform: none;
  }
  .plegar-enter-active,
  .plegar-leave-active,
  .aparecer-enter-active,
  .aparecer-leave-active {
    transition: opacity 0.15s;
  }
  .plegar-enter-from,
  .plegar-leave-to,
  .aparecer-enter-from {
    transform: none;
  }
}
</style>
