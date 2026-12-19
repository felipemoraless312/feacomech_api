<!-- Un consultorio del formulario de registro. La dirección va de lo general a lo particular,
     como se da en Chiapas: estado (fijo), municipio, colonia, calle y número. Al elegir el
     municipio el mapa se acerca; al escribir la calle se busca y se coloca el pin, que el médico
     puede mover. -->
<template>
  <div class="space-y-7">
    <!-- Dirección -->
    <div class="space-y-4">
      <div class="flex items-center gap-2 text-sm text-muted">
        <UIcon name="i-lucide-map" class="size-4 text-primary" />
        <span>Estado: <strong class="font-semibold text-highlighted">Chiapas</strong></span>
      </div>
      <UFormField label="Municipio" required :error="err('municipioId')">
        <USelectMenu v-model="c.municipioId" :items="opcionesMunicipio" value-key="value" size="xl" icon="i-lucide-map-pin" placeholder="¿En qué municipio está?" :search-input="{ placeholder: 'Escriba para buscar…' }" class="w-full" />
      </UFormField>
      <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <UFormField label="Colonia o barrio" :error="err('colonia')">
          <UInput v-model="c.colonia" size="xl" class="w-full" :disabled="!c.municipioId" />
        </UFormField>
        <UFormField label="Código postal" :error="err('codigoPostal')">
          <UInput v-model="c.codigoPostal" inputmode="numeric" maxlength="5" size="xl" class="w-full" autocomplete="postal-code" :disabled="!c.municipioId" />
        </UFormField>
      </div>
      <UFormField label="Calle y número" required :error="err('direccion')">
        <UInput v-model="c.direccion" placeholder="Ej.: 5a Norte Poniente 1250" size="xl" class="w-full" autocomplete="address-line1" :disabled="!c.municipioId" @blur="alTerminarCalle" />
      </UFormField>
      <UFormField label="Nombre del lugar o referencia" hint="Opcional" :error="err('nombre')">
        <UInput v-model="c.nombre" placeholder="Ej.: Torre Médica, consultorio 204" size="xl" class="w-full" :disabled="!c.municipioId" />
      </UFormField>
    </div>

    <!-- Ubicación -->
    <div>
      <p class="font-medium text-highlighted">
        Su consultorio en el mapa
      </p>
      <p class="mt-0.5 text-sm text-muted">
        Así sus pacientes sabrán llegar. Si el punto no quedó exacto, toque el lugar correcto o arrastre el pin.
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <UButton label="Buscar mi dirección" icon="i-lucide-search" size="md" variant="soft" :loading="buscando" :disabled="!c.municipioId" @click="ubicar(true)" />
        <UButton label="Estoy aquí ahora" icon="i-lucide-locate-fixed" size="md" color="neutral" variant="soft" :loading="localizando" @click="miUbicacion" />
      </div>
      <div class="relative mt-3 h-72 overflow-hidden rounded-2xl ring-1 ring-default sm:h-80">
        <ClientOnly>
          <MapaSelector :model-value="punto" :centro="centro" @update:model-value="v => fijar(v)" />
          <template #fallback>
            <div class="size-full animate-pulse bg-elevated" />
          </template>
        </ClientOnly>
        <p v-if="!punto" class="pointer-events-none absolute inset-x-3 bottom-3 z-[500] mx-auto w-fit max-w-[calc(100%-1.5rem)] rounded-full bg-default/95 px-3 py-1.5 text-center text-xs text-toned shadow ring-1 ring-default">
          {{ c.municipioId ? 'Toque el mapa donde está su consultorio' : 'Elija primero el municipio' }}
        </p>
      </div>
      <p v-if="mensaje" class="mt-2 flex items-start gap-1.5 text-sm" :class="mensaje.tono === 'ok' ? 'text-success' : 'text-warning'">
        <UIcon :name="mensaje.tono === 'ok' ? 'i-lucide-circle-check' : 'i-lucide-info'" class="mt-0.5 size-4 shrink-0" />
        <span>{{ mensaje.texto }}</span>
      </p>
    </div>

    <!-- Fachada -->
    <div>
      <p class="font-medium text-highlighted">
        Foto de la fachada <span class="text-sm font-normal text-muted">· opcional</span>
      </p>
      <p class="mt-0.5 text-sm text-muted">
        Aparece en su ficha para que sus pacientes reconozcan el lugar al llegar. Que se vea la entrada o el letrero; evite que salgan personas o placas de autos.
      </p>
      <div v-if="fachadaUrl" class="mt-3 overflow-hidden rounded-2xl ring-1 ring-default">
        <img :src="fachadaUrl" alt="Fachada del consultorio" class="aspect-[4/3] w-full object-cover sm:aspect-[16/9]">
        <div class="flex flex-wrap gap-2 border-t border-default bg-elevated/50 p-2">
          <UButton label="Cambiar foto" icon="i-lucide-image-up" size="sm" color="neutral" variant="soft" @click="selectorFachada?.click()" />
          <UButton label="Quitar" icon="i-lucide-trash-2" size="sm" color="neutral" variant="ghost" @click="quitarFachada" />
        </div>
      </div>
      <button
        v-else
        type="button"
        class="mt-3 flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-default px-4 py-7 text-center text-muted transition hover:border-primary hover:text-primary disabled:opacity-60"
        :disabled="procesandoFachada"
        @click="selectorFachada?.click()"
      >
        <UIcon :name="procesandoFachada ? 'i-lucide-loader-circle' : 'i-lucide-store'" class="size-7" :class="{ 'animate-spin': procesandoFachada }" />
        <span class="text-sm font-medium">{{ procesandoFachada ? 'Preparando la foto…' : 'Tomar o elegir una foto de la fachada' }}</span>
      </button>
      <input ref="selectorFachada" type="file" accept="image/*" class="hidden" @change="elegirFachada">
      <p v-if="errorFachada" class="mt-2 flex items-start gap-1.5 text-sm text-warning">
        <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0" />
        <span>{{ errorFachada }}</span>
      </p>
    </div>

    <!-- Horario -->
    <div>
      <p class="mb-3 font-medium text-highlighted">
        ¿Qué días y a qué hora atiende?
      </p>
      <RegistroMedicoHorario v-model="c.horario" />
    </div>

    <!-- Teléfonos del consultorio -->
    <div>
      <p class="mb-3 font-medium text-highlighted">
        ¿Cómo piden cita sus pacientes?
      </p>
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Teléfono del consultorio" hint="Opcional" :error="err('telefono')">
          <UInput v-model="c.telefono" type="tel" inputmode="tel" placeholder="961 000 0000" size="xl" icon="i-lucide-phone" class="w-full" />
        </UFormField>
        <UFormField label="WhatsApp para citas" hint="Opcional" :error="err('whatsapp')">
          <UInput v-model="c.whatsapp" type="tel" inputmode="tel" placeholder="961 000 0000" size="xl" icon="i-lucide-message-circle" class="w-full" />
        </UFormField>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { watchDebounced } from '@vueuse/core'
import type { HorarioForm } from '#shared/schemas/registro-directorio'
import { LADO_FACHADA, MAX_BYTES_FACHADA } from '#shared/schemas/directorio-medico'

export interface ConsultorioForm {
  nombre: string, direccion: string, colonia: string, codigoPostal: string, municipioId: string
  telefono: string, whatsapp: string, horario: HorarioForm, mapaUrl: string, latitud: number | null, longitud: number | null
}

const c = defineModel<ConsultorioForm>({ required: true })
/** Foto de la fachada, ya reducida (no va en el borrador del navegador: es un archivo). */
const fachada = defineModel<File | null>('fachada', { default: null })
const props = defineProps<{ municipios: { id: string, nombre: string }[], errores: Record<string, string>, prefijo: string }>()

// -- Fachada --------------------------------------------------------------------------------
const selectorFachada = useTemplateRef<HTMLInputElement>('selectorFachada')
const procesandoFachada = ref(false)
const errorFachada = ref('')
const fachadaUrl = ref('')
watch(fachada, (f) => {
  if (fachadaUrl.value) URL.revokeObjectURL(fachadaUrl.value)
  fachadaUrl.value = f ? URL.createObjectURL(f) : ''
}, { immediate: true })
onBeforeUnmount(() => fachadaUrl.value && URL.revokeObjectURL(fachadaUrl.value))

async function elegirFachada(e: Event) {
  const archivo = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!archivo) return
  errorFachada.value = ''
  procesandoFachada.value = true
  try {
    // Se reduce y se le quitan los metadatos (ubicación GPS del teléfono) antes de subirla.
    const reducida = await reducirImagen(archivo, LADO_FACHADA, 0.82)
    if (reducida.size > MAX_BYTES_FACHADA) throw new Error('grande')
    fachada.value = new File([reducida], 'fachada.jpg', { type: 'image/jpeg' })
  }
  catch {
    errorFachada.value = 'No pudimos usar esa imagen. Intente con otra foto (JPG o PNG).'
  }
  finally {
    procesandoFachada.value = false
  }
}
function quitarFachada() {
  fachada.value = null
  errorFachada.value = ''
}

const err = (campo: string) => props.errores[`${props.prefijo}.${campo}`]
const opcionesMunicipio = computed(() => props.municipios.map(m => ({ label: m.nombre, value: m.id })))
const punto = computed<[number, number] | null>(() => (c.value.latitud !== null && c.value.longitud !== null ? [c.value.latitud, c.value.longitud] : null))

const centro = ref<[number, number] | null>(null)
const buscando = ref(false)
const localizando = ref(false)
const mensaje = ref<{ tono: 'ok' | 'aviso', texto: string } | null>(null)

function fijar(p: [number, number] | null, texto?: { tono: 'ok' | 'aviso', texto: string }) {
  c.value.latitud = p ? p[0] : null
  c.value.longitud = p ? p[1] : null
  mensaje.value = p ? texto ?? { tono: 'ok', texto: 'Listo, su consultorio quedó marcado.' } : null
}

interface Ubicacion { lat: number, lng: number, precision: 'calle' | 'colonia' | 'municipio' }

/** Busca la dirección; con `colocar`, pone el pin (si sólo se halló el municipio, sólo acerca el mapa). */
async function ubicar(colocar: boolean) {
  if (!c.value.municipioId) return
  buscando.value = true
  try {
    const { ubicacion } = await $fetch<{ ubicacion: Ubicacion | null }>('/api/publico/mapa/ubicar', {
      query: { municipioId: c.value.municipioId, colonia: c.value.colonia || undefined, calle: colocar ? c.value.direccion || undefined : undefined },
    })
    if (!ubicacion) {
      if (colocar) mensaje.value = { tono: 'aviso', texto: 'No encontramos esa dirección. Toque el mapa donde está su consultorio.' }
      return
    }
    const p: [number, number] = [ubicacion.lat, ubicacion.lng]
    if (!colocar) {
      centro.value = p
      return
    }
    if (ubicacion.precision === 'calle') {
      fijar(p, { tono: 'ok', texto: 'Encontramos su calle. Revise que el pin esté en su consultorio; puede moverlo.' })
    }
    else {
      centro.value = p
      mensaje.value = { tono: 'aviso', texto: `Encontramos ${ubicacion.precision === 'colonia' ? 'la colonia' : 'el municipio'}, pero no la calle exacta. Toque el mapa donde está su consultorio.` }
    }
  }
  catch {
    if (colocar) mensaje.value = { tono: 'aviso', texto: 'No pudimos buscar la dirección. Toque el mapa donde está su consultorio.' }
  }
  finally {
    buscando.value = false
  }
}

// Al elegir el municipio (o la colonia), el mapa se acerca ahí.
watch(() => c.value.municipioId, () => ubicar(false), { immediate: true })
watchDebounced(() => c.value.colonia, () => !punto.value && ubicar(false), { debounce: 700 })

/** Al terminar de escribir la calle, si aún no hay pin, se intenta ubicar sola. */
function alTerminarCalle() {
  if (!punto.value && c.value.municipioId && c.value.direccion.trim().length > 4) ubicar(true)
}

function miUbicacion() {
  if (!window.isSecureContext || !navigator.geolocation) {
    mensaje.value = { tono: 'aviso', texto: 'Su navegador no permite usar la ubicación aquí. Toque el mapa donde está su consultorio.' }
    return
  }
  localizando.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      localizando.value = false
      fijar([pos.coords.latitude, pos.coords.longitude], { tono: 'ok', texto: 'Usamos su ubicación actual. Si no está en el consultorio, mueva el pin.' })
    },
    (e) => {
      localizando.value = false
      mensaje.value = {
        tono: 'aviso',
        texto: e.code === e.PERMISSION_DENIED
          ? 'No se dio permiso para usar la ubicación. Toque el mapa donde está su consultorio.'
          : 'No se pudo obtener la ubicación. Toque el mapa donde está su consultorio.',
      }
    },
    { enableHighAccuracy: true, timeout: 15000 },
  )
}
</script>
