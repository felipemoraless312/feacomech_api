<template>
  <PanelPagina id="ficha" titulo="Mi ficha médica" tamano="md">
    <div v-if="!ficha" class="flex justify-center py-20">
      <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" />
    </div>

    <div v-else class="space-y-10">
      <section class="space-y-4">
        <p class="text-muted">
          Lo que capture aquí aparece en el <NuxtLink to="/medicos" target="_blank" class="font-medium text-primary hover:underline">directorio médico</NuxtLink>
          del portal, donde los pacientes buscan médicos por especialidad y municipio. Su nombre, especialidad y foto se toman de «Mi perfil».
        </p>

        <div v-if="publicada" class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-success/10 px-4 py-3 ring-1 ring-success/25">
          <p class="flex items-center gap-2 text-sm font-medium text-success">
            <UIcon name="i-lucide-circle-check" class="size-5" />
            Su ficha está publicada en el directorio.
          </p>
          <UButton :to="`/medicos/${ficha.slug}`" target="_blank" label="Ver mi ficha" icon="i-lucide-external-link" color="success" variant="soft" size="sm" />
        </div>
        <div v-else class="space-y-2 rounded-xl bg-warning/10 px-4 py-3 ring-1 ring-warning/25">
          <p class="text-sm font-medium text-highlighted">
            Para que su ficha se vea en el directorio falta:
          </p>
          <ul class="space-y-1 text-sm text-toned">
            <li v-if="!ficha.requisitos.autorizo" class="flex gap-2">
              <UIcon name="i-lucide-circle-dashed" class="mt-0.5 size-4 shrink-0 text-warning" />
              <span>Activar «Aparecer en el directorio público» en <NuxtLink to="/plataforma/cuenta/perfil#perfil" class="font-medium text-primary hover:underline">Mi perfil</NuxtLink>.</span>
            </li>
            <li v-if="!ficha.requisitos.validado" class="flex gap-2">
              <UIcon name="i-lucide-circle-dashed" class="mt-0.5 size-4 shrink-0 text-warning" />
              <span>Que la Federación valide su cédula profesional (regístrela en Mi perfil si aún no lo hace).</span>
            </li>
            <li v-if="!ficha.requisitos.membresia" class="flex gap-2">
              <UIcon name="i-lucide-circle-dashed" class="mt-0.5 size-4 shrink-0 text-warning" />
              <span>Tener una membresía activa en un colegio o asociación afiliada.</span>
            </li>
          </ul>
          <p class="text-xs text-dimmed">
            Puede ir capturando su ficha desde ahora; se publicará en cuanto cumpla lo anterior.
          </p>
        </div>
      </section>

      <UForm ref="form" :schema="fichaMedicaSchema" :state="estado" class="space-y-10" @submit="guardar">
        <GrupoDatos titulo="Presentación">
          <div class="space-y-5 px-5 py-5">
            <UFormField label="Semblanza" name="semblanza" :help="`Formación, experiencia y enfoque de atención, en lenguaje claro para pacientes. ${(estado.semblanza ?? '').length}/1500`">
              <UTextarea v-model="estado.semblanza" :rows="6" autoresize :maxrows="14" class="w-full" placeholder="Ej.: Pediatra egresada de… Atiendo a recién nacidos, niñas, niños y adolescentes…" />
            </UFormField>
            <UFormField label="Servicios y padecimientos que atiende" name="servicios" :help="`Uno por renglón (máximo ${MAX_SERVICIOS}). Los pacientes también encuentran su ficha buscando estos términos.`">
              <UTextarea v-model="estado.servicios" :rows="5" autoresize :maxrows="14" class="w-full" placeholder="Control del niño sano&#10;Vacunación&#10;Asma infantil" />
            </UFormField>
            <UFormField label="Sitio web" name="sitioWeb" help="Opcional. Página propia o de su clínica; aparecerá como enlace en su ficha.">
              <UInput v-model="estado.sitioWeb" type="url" inputmode="url" icon="i-lucide-globe" class="w-full" placeholder="https://www.miclinica.com" />
            </UFormField>
          </div>
        </GrupoDatos>

        <GrupoDatos titulo="Consultorios">
          <template #acciones>
            <span class="text-xs text-dimmed">{{ estado.consultorios.length }}/{{ MAX_CONSULTORIOS }}</span>
          </template>

          <p v-if="!estado.consultorios.length" class="px-5 py-6 text-sm text-muted">
            Aún no registra consultorios. Agregue al menos uno para que los pacientes sepan dónde atiende y cómo contactarle.
          </p>

          <div v-for="(c, i) in estado.consultorios" :key="claves[i]" class="space-y-4 px-5 py-5">
            <div class="flex items-center justify-between gap-2">
              <p class="font-medium text-highlighted">
                Consultorio {{ i + 1 }}
              </p>
              <div class="flex gap-1">
                <UButton v-if="i > 0" icon="i-lucide-arrow-up" color="neutral" variant="ghost" size="xs" aria-label="Subir" @click="mover(i, -1)" />
                <UButton icon="i-lucide-trash-2" color="error" variant="ghost" size="xs" label="Quitar" @click="quitar(i)" />
              </div>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <UFormField label="Nombre o referencia" :name="`consultorios.${i}.nombre`" class="sm:col-span-2" help="Opcional. Ej.: Torre Médica Sur, consultorio 204">
                <UInput v-model="c.nombre" class="w-full" />
              </UFormField>
              <UFormField label="Calle y número" :name="`consultorios.${i}.direccion`" class="sm:col-span-2" required>
                <UInput v-model="c.direccion" class="w-full" autocomplete="street-address" />
              </UFormField>
              <UFormField label="Colonia" :name="`consultorios.${i}.colonia`">
                <UInput v-model="c.colonia" class="w-full" />
              </UFormField>
              <UFormField label="Código postal" :name="`consultorios.${i}.codigoPostal`">
                <UInput v-model="c.codigoPostal" inputmode="numeric" maxlength="5" class="w-full" autocomplete="postal-code" />
              </UFormField>
              <UFormField label="Municipio" :name="`consultorios.${i}.municipioId`" class="sm:col-span-2" required>
                <USelectMenu v-model="c.municipioId" :items="opcionesMunicipio" value-key="value" :search-input="{ placeholder: 'Buscar municipio…' }" placeholder="Elija el municipio" class="w-full" />
              </UFormField>
              <UFormField label="Teléfono del consultorio" :name="`consultorios.${i}.telefono`">
                <UInput v-model="c.telefono" type="tel" class="w-full" />
              </UFormField>
              <UFormField label="WhatsApp para citas" :name="`consultorios.${i}.whatsapp`">
                <UInput v-model="c.whatsapp" type="tel" class="w-full" />
              </UFormField>
              <UFormField label="Horario de atención" :name="`consultorios.${i}.horario`" class="sm:col-span-2" help="Ej.: Lunes a viernes de 9 a 14 h y de 16 a 20 h; sábados de 9 a 13 h">
                <UTextarea v-model="c.horario" :rows="2" autoresize class="w-full" />
              </UFormField>
              <UFormField label="Enlace de Google Maps" :name="`consultorios.${i}.mapaUrl`" class="sm:col-span-2" help="Opcional. En Google Maps: Compartir → Copiar vínculo. Si lo deja vacío, el mapa se busca por la dirección.">
                <UInput v-model="c.mapaUrl" type="url" :placeholder="EJEMPLO_MAPA" class="w-full" @update:model-value="desdeEnlace(c)" />
              </UFormField>
              <UFormField label="Ubicación en el mapa" :name="`consultorios.${i}.latitud`" class="sm:col-span-2" :help="c.latitud === null ? 'Toque el mapa donde está el consultorio. Sin ubicación, no aparece en el mapa del directorio ni en las búsquedas por cercanía.' : 'Puede arrastrar el pin para ajustarlo.'">
                <div class="space-y-2">
                  <div class="h-72 overflow-hidden rounded-xl ring-1 ring-default">
                    <MapaSelector :model-value="c.latitud !== null && c.longitud !== null ? [c.latitud, c.longitud] : null" @update:model-value="v => fijarUbicacion(c, v)" />
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <UButton label="Estoy en el consultorio: usar mi ubicación" icon="i-lucide-locate-fixed" color="neutral" variant="outline" size="sm" :loading="localizando === i" @click="miUbicacion(c, i)" />
                    <UButton v-if="c.latitud !== null" label="Quitar ubicación" icon="i-lucide-x" color="neutral" variant="ghost" size="sm" @click="fijarUbicacion(c, null)" />
                    <span v-if="c.latitud !== null" class="text-xs text-dimmed">{{ c.latitud.toFixed(5) }}, {{ c.longitud?.toFixed(5) }}</span>
                  </div>
                </div>
              </UFormField>
              <UFormField label="Foto de la fachada" :name="`consultorios.${i}.fachadaId`" class="sm:col-span-2" help="Opcional. Se publica en su ficha para que sus pacientes reconozcan el lugar. Que se vea la entrada o el letrero; evite que salgan personas o placas de autos.">
                <div class="space-y-2">
                  <div v-if="c.fachadaId" class="max-w-md overflow-hidden rounded-xl ring-1 ring-default">
                    <img :src="vistas[c.fachadaId] ?? `/api/archivos/${c.fachadaId}`" alt="Fachada del consultorio" class="aspect-[4/3] w-full bg-elevated object-cover">
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <UButton :label="c.fachadaId ? 'Cambiar foto' : 'Subir foto de la fachada'" icon="i-lucide-image-up" color="neutral" variant="outline" size="sm" :loading="subiendoFachada === i" @click="elegirFachada(i)" />
                    <UButton v-if="c.fachadaId" label="Quitar foto" icon="i-lucide-x" color="neutral" variant="ghost" size="sm" @click="c.fachadaId = null" />
                  </div>
                </div>
              </UFormField>
            </div>
          </div>

          <div v-if="estado.consultorios.length < MAX_CONSULTORIOS" class="px-5 py-4">
            <UButton label="Agregar consultorio" icon="i-lucide-plus" color="neutral" variant="outline" @click="agregar" />
          </div>
          <p class="px-5 py-3 text-xs text-dimmed">
            El teléfono y el WhatsApp de cada consultorio se publican para que los pacientes pidan cita. No se usa el teléfono personal de su cuenta.
          </p>
        </GrupoDatos>

        <div class="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <AlertaError :mensaje="error" class="sm:mr-auto" />
          <UButton type="submit" label="Guardar ficha" icon="i-lucide-check" size="lg" :loading="enviando" class="justify-center" />
        </div>
      </UForm>
    </div>
  </PanelPagina>
</template>

<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import { CHIAPAS, coordenadasDeEnlace, fichaMedicaSchema, LADO_FACHADA, MAX_CONSULTORIOS, MAX_SERVICIOS, type FichaMedicaInput } from '#shared/schemas/directorio-medico'
import type { MiFichaDto } from '~~/server/services/directorio-medico'

definePageMeta({ layout: 'plataforma' })
useSeoMeta({ title: 'Mi ficha médica' })

const api = useApi()
const toast = useToast()

type ConsultorioForm = {
  nombre: string, direccion: string, colonia: string, codigoPostal: string, municipioId: string
  telefono: string, whatsapp: string, horario: string, mapaUrl: string, latitud: number | null, longitud: number | null
  fachadaId: string | null
}
const EJEMPLO_MAPA = 'https://maps.app.goo.gl/…'
const vacio = (): ConsultorioForm => ({ nombre: '', direccion: '', colonia: '', codigoPostal: '', municipioId: '', telefono: '', whatsapp: '', horario: '', mapaUrl: '', latitud: null, longitud: null, fachadaId: null })

const { data: ficha } = await useAsyncData('mi-ficha', () => api<MiFichaDto>('/api/cuenta/ficha'))
const { data: municipios } = await useAsyncData('municipios', () => api<{ id: string, nombre: string, region: { nombre: string } }[]>('/api/catalogos/municipios'), { default: () => [] })
const opcionesMunicipio = computed(() => municipios.value.map(m => ({ label: m.nombre, description: m.region.nombre, value: m.id })))

const estado = reactive<{ semblanza: string, servicios: string, sitioWeb: string, consultorios: ConsultorioForm[] }>({ semblanza: '', servicios: '', sitioWeb: '', consultorios: [] })
// Claves estables para la lista (al quitar o reordenar no se mezclan los campos).
const claves = ref<number[]>([])
let siguiente = 0

function cargar(f: MiFichaDto) {
  estado.semblanza = f.semblanza ?? ''
  estado.servicios = f.servicios ?? ''
  estado.sitioWeb = f.sitioWeb ?? ''
  estado.consultorios = f.consultorios.map(c => ({
    nombre: c.nombre ?? '', direccion: c.direccion, colonia: c.colonia ?? '', codigoPostal: c.codigoPostal ?? '', municipioId: c.municipioId,
    telefono: c.telefono ?? '', whatsapp: c.whatsapp ?? '', horario: c.horario ?? '', mapaUrl: c.mapaUrl ?? '',
    latitud: c.latitud, longitud: c.longitud, fachadaId: c.fachadaId,
  }))
  claves.value = estado.consultorios.map(() => siguiente++)
}
watch(ficha, f => f && cargar(f), { immediate: true })

const publicada = computed(() => !!ficha.value?.slug && Object.values(ficha.value.requisitos).every(Boolean))

function agregar() {
  estado.consultorios.push(vacio())
  claves.value.push(siguiente++)
}
function quitar(i: number) {
  estado.consultorios.splice(i, 1)
  claves.value.splice(i, 1)
}
function mover(i: number, d: number) {
  const j = i + d
  for (const lista of [estado.consultorios, claves.value] as unknown[][]) {
    const [x] = lista.splice(i, 1)
    lista.splice(j, 0, x)
  }
}

// --- Ubicación de cada consultorio
function fijarUbicacion(c: ConsultorioForm, p: [number, number] | null) {
  c.latitud = p?.[0] ?? null
  c.longitud = p?.[1] ?? null
}
/** Un enlace de Google Maps con coordenadas coloca el pin (si aún no hay o cambió el enlace). */
function desdeEnlace(c: ConsultorioForm) {
  const p = coordenadasDeEnlace(c.mapaUrl)
  if (p) fijarUbicacion(c, p)
}
const localizando = ref<number | null>(null)
function miUbicacion(c: ConsultorioForm, i: number) {
  if (!navigator.geolocation) {
    toast.add({ title: 'Su navegador no permite obtener la ubicación', color: 'error', icon: 'i-lucide-circle-alert' })
    return
  }
  localizando.value = i
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      localizando.value = null
      const p: [number, number] = [pos.coords.latitude, pos.coords.longitude]
      if (p[0] < CHIAPAS.sur || p[0] > CHIAPAS.norte || p[1] < CHIAPAS.oeste || p[1] > CHIAPAS.este) {
        toast.add({ title: 'Su ubicación actual está fuera de Chiapas', description: 'Marque el consultorio tocando el mapa.', color: 'warning', icon: 'i-lucide-map-pin-off' })
        return
      }
      fijarUbicacion(c, p)
    },
    () => {
      localizando.value = null
      toast.add({ title: 'No se pudo obtener su ubicación', description: 'Revise el permiso de ubicación del navegador o toque el mapa.', color: 'error', icon: 'i-lucide-circle-alert' })
    },
    { enableHighAccuracy: true, timeout: 15000 },
  )
}

// --- Foto de la fachada: se sube al elegirla y se publica al guardar la ficha
/** Vista previa local de las recién subidas (aún no son públicas hasta guardar). */
const vistas = reactive<Record<string, string>>({})
const subiendoFachada = ref<number | null>(null)
function elegirFachada(i: number) {
  const entrada = document.createElement('input')
  entrada.type = 'file'
  entrada.accept = 'image/*'
  entrada.onchange = async () => {
    const archivo = entrada.files?.[0]
    const c = estado.consultorios[i]
    if (!archivo || !c) return
    subiendoFachada.value = i
    try {
      // Reducida y sin metadatos (ubicación GPS del teléfono).
      const reducida = await reducirImagen(archivo, LADO_FACHADA, 0.82)
      const cuerpo = new FormData()
      cuerpo.append('fachada', reducida, 'fachada.jpg')
      const { id } = await api<{ id: string }>('/api/cuenta/fachada', { method: 'POST', body: cuerpo })
      vistas[id] = URL.createObjectURL(reducida)
      c.fachadaId = id
      toast.add({ title: 'Foto lista', description: 'Guarde su ficha para publicarla.', color: 'success', icon: 'i-lucide-check' })
    }
    catch (e) {
      const m = (e as { data?: { message?: string } }).data?.message
      toast.add({ title: 'No se pudo subir la foto', description: m ?? 'Intente con otra imagen (JPG o PNG).', color: 'error', icon: 'i-lucide-circle-alert' })
    }
    finally {
      subiendoFachada.value = null
    }
  }
  entrada.click()
}
onBeforeUnmount(() => Object.values(vistas).forEach(u => URL.revokeObjectURL(u)))

const form = useTemplateRef<Form<FichaMedicaInput>>('form')
const { enviando, error, enviar } = useEnvio(form)

async function guardar() {
  const r = await enviar(() => api<MiFichaDto>('/api/cuenta/ficha', { method: 'PUT', body: estado }))
  if (r.ok) {
    ficha.value = r.valor
    toast.add({ title: 'Ficha guardada', color: 'success', icon: 'i-lucide-check' })
  }
}
</script>
