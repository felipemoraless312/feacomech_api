<!-- Solicitudes del registro de médicos (formulario público /medicos/registro), en dos pasos:
     1. La presidencia del colegio que eligió el médico da el visto bueno (o la rechaza).
     2. La Federación aprueba: crea o completa la cuenta, lo da de alta en su colegio y, si el
        médico lo pidió, publica su ficha en el directorio con los domicilios que eligió.
     Una presidencia de colegio sólo ve a los médicos de su colegio. -->
<template>
  <PanelPagina id="directorio-solicitudes" titulo="Registro de médicos" tamano="lg">
    <template #herramientas>
      <UButton :label="copiado ? 'Enlace copiado' : 'Copiar enlace del formulario'" :icon="copiado ? 'i-lucide-check' : 'i-lucide-link'" color="neutral" variant="soft" size="sm" @click="copiarEnlace" />
    </template>

    <p v-if="pagina" class="mb-4 max-w-3xl text-sm text-muted">
      <template v-if="pagina.federacion">
        Cada colegio da primero el visto bueno a sus integrantes; aquí llegan para la aprobación final. Al aprobar, el médico queda dado de alta en su colegio.
      </template>
      <template v-else>
        Médicos que se registraron como integrantes de <strong class="text-highlighted">{{ pagina.colegios?.join(', ') || 'su colegio' }}</strong>. Confirme que pertenecen a su colegio: con su visto bueno pasan a la Federación para la aprobación final.
      </template>
    </p>

    <div class="mb-4 flex flex-wrap items-center gap-3">
      <UTabs v-model="filtro" :items="pestanas" :content="false" size="sm" variant="link" />
      <UInput v-model="busqueda" icon="i-lucide-search" placeholder="Nombre, correo o cédula" size="sm" class="ml-auto w-full sm:w-64" />
    </div>

    <div class="overflow-hidden rounded-2xl bg-default shadow-tarjeta">
      <EstadoVacio v-if="status !== 'pending' && !pagina?.datos.length" icono="i-lucide-stethoscope" titulo="No hay solicitudes en esta vista" :descripcion="filtro === 'POR_REVISAR' ? 'Comparta el enlace del formulario con los médicos para que registren sus datos.' : undefined" />
      <ul v-else class="divide-y divide-default">
        <li v-for="s in pagina?.datos" :key="s.id">
          <button type="button" class="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-muted/60" @click="abrir(s.id)">
            <img v-if="s.fotoId" :src="`/api/directorio/solicitudes/${s.id}/foto`" alt="" class="size-11 shrink-0 rounded-full object-cover" loading="lazy">
            <span v-else class="flex size-11 shrink-0 items-center justify-center rounded-full bg-marca-100 text-sm font-bold text-marca-700">{{ s.nombre[0] }}{{ s.apellidoPaterno[0] }}</span>
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold text-highlighted">
                {{ s.titulo }} {{ s.nombre }} {{ s.apellidoPaterno }} {{ s.apellidoMaterno }}
              </p>
              <p class="truncate text-sm text-muted">
                {{ s.especialidad || 'Medicina general' }} · Cédula {{ s.cedula }} · {{ formatoFechaHora(s.creadoEn) }}
              </p>
              <p v-if="pagina?.federacion" class="mt-0.5 truncate text-xs font-medium text-muted">
                <UIcon name="i-lucide-landmark" class="mr-1 inline size-3.5 align-[-2px]" />{{ s.colegio || 'Sin colegio' }}
              </p>
              <p v-if="!s.apareceDirectorio" class="mt-0.5 text-xs font-medium text-muted">
                <UIcon name="i-lucide-eye-off" class="mr-1 inline size-3.5 align-[-2px]" />Sólo registro, sin directorio
              </p>
            </div>
            <EstadoPunto :texto="nombreEstado(s.estado)" :tono="tono(s.estado)" />
          </button>
        </li>
      </ul>
    </div>
    <div v-if="(pagina?.total ?? 0) > POR_PAGINA" class="mt-6 flex justify-center">
      <UPagination v-model:page="numeroPagina" :total="pagina?.total ?? 0" :items-per-page="POR_PAGINA" />
    </div>

    <USlideover v-model:open="abierto" :title="d ? `${d.titulo} ${d.nombre} ${d.apellidoPaterno} ${d.apellidoMaterno ?? ''}` : 'Solicitud'" :ui="{ content: 'sm:max-w-xl' }">
      <template #body>
        <div v-if="!d" class="flex justify-center py-10">
          <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" />
        </div>
        <div v-else class="space-y-6">
          <div class="flex items-center gap-4">
            <img v-if="d.fotoId" :src="`/api/directorio/solicitudes/${d.id}/foto`" alt="" class="size-20 rounded-full object-cover ring-1 ring-default">
            <div>
              <EstadoPunto :texto="nombreEstado(d.estado)" :tono="tono(d.estado)" />
              <p class="mt-1 text-sm text-muted">
                Recibida el {{ formatoFechaHora(d.creadoEn) }}
              </p>
              <p v-if="d.colegioRevisadaEn" class="text-sm text-muted">
                Visto bueno del colegio el {{ formatoFechaHora(d.colegioRevisadaEn) }}{{ d.colegioRevisadaPor ? ` por ${d.colegioRevisadaPor}` : '' }}
              </p>
              <p v-if="d.revisadaEn" class="text-sm text-muted">
                Revisada el {{ formatoFechaHora(d.revisadaEn) }}{{ d.revisadaPor ? ` por ${d.revisadaPor}` : '' }}
              </p>
            </div>
          </div>

          <UAlert v-if="d.acciones.sinColegio" color="warning" variant="soft" icon="i-lucide-hourglass" title="Su colegio aún no la revisa" :description="`Espera el visto bueno de ${d.colegioNombre}. Puede aprobarla de todos modos si ya confirmó que pertenece al colegio.`" />
          <UAlert v-if="d.cuentaExistente && d.acciones.aprobar" color="info" variant="soft" icon="i-lucide-user-check" title="Ese correo ya tiene cuenta" description="Al aprobar se completa su perfil existente (no se crea otra cuenta). La cédula y especialidad ya validadas no se reemplazan." />
          <UAlert v-if="d.motivoRechazo" color="neutral" variant="soft" icon="i-lucide-circle-x" title="Motivo del rechazo" :description="d.motivoRechazo" />

          <UAlert v-if="!d.apareceDirectorio" color="neutral" variant="soft" icon="i-lucide-eye-off" title="No quiere aparecer en el directorio" description="Al aprobar se valida su registro, pero no se publica ninguna ficha." />

          <GrupoDatos titulo="Datos personales (no se publican)">
            <FilaDato etiqueta="RFC" :valor="d.rfc" />
            <FilaDato etiqueta="CURP">
              <span v-if="d.curp" class="font-medium tabular-nums">{{ d.curp }}</span>
              <span v-else class="text-muted">—</span>
              <a v-if="d.curp" href="https://www.gob.mx/curp/" target="_blank" rel="noopener" class="ml-2 text-xs text-primary hover:underline">Verificar</a>
            </FilaDato>
            <FilaDato v-if="d.regimenFiscal" etiqueta="Régimen" :valor="`${d.regimenFiscal} · ${d.regimenNombre}`" />
            <FilaDato v-if="d.codigoPostalFiscal" etiqueta="C.P. fiscal" :valor="d.codigoPostalFiscal" />
          </GrupoDatos>

          <GrupoDatos titulo="Profesión">
            <FilaDato etiqueta="Cédula profesional">
              <span class="font-medium tabular-nums">{{ d.cedula }}</span>
              <a href="https://www.cedulaprofesional.sep.gob.mx/" target="_blank" rel="noopener" class="ml-2 text-xs text-primary hover:underline">Verificar en la SEP</a>
            </FilaDato>
            <FilaDato etiqueta="Especialidad" :valor="d.especialidad ? `${d.especialidad}${d.especialidadOtra && !d.especialidadId ? ' (no está en el catálogo: se agregará)' : ''}` : 'Medicina general'" />
            <FilaDato etiqueta="Subespecialidad" :valor="d.subespecialidad" />
            <FilaDato etiqueta="Cédula de especialidad" :valor="d.cedulaEspecialidad" />
            <FilaDato etiqueta="Cert. de consejo" :valor="d.certConsejo ? [d.certConsejoNombre, d.certConsejoFolio && `núm. ${d.certConsejoFolio}`, d.certConsejoVigencia && `vigente hasta ${formatoFecha(d.certConsejoVigencia)}`].filter(Boolean).join(' · ') : 'No'" />
            <FilaDato etiqueta="Certificación CMM" :valor="d.certCmm ? [d.certCmmFolio && `núm. ${d.certCmmFolio}`, d.certCmmVigencia && `vigente hasta ${formatoFecha(d.certCmmVigencia)}`].filter(Boolean).join(' · ') || 'Sí' : 'No'" />
            <FilaDato etiqueta="Colegio" :valor="d.colegioNombre" />
          </GrupoDatos>

          <GrupoDatos titulo="Contacto">
            <FilaDato etiqueta="Correo">
              <a :href="`mailto:${d.correo}`" class="text-primary hover:underline">{{ d.correo }}</a>
            </FilaDato>
            <FilaDato etiqueta="Celular" :valor="d.celular" />
            <FilaDato etiqueta="WhatsApp" :valor="d.whatsapp || 'El mismo celular'" />
          </GrupoDatos>

          <GrupoDatos v-if="d.institucion" :titulo="d.apareceDirectorio ? (d.mostrarInstitucion ? 'Hospital o institución · se publica' : 'Hospital o institución · no se publica') : 'Hospital o institución'">
            <FilaDato etiqueta="Institución" :valor="d.institucion" />
            <FilaDato etiqueta="Puesto" :valor="d.cargo" />
            <FilaDato etiqueta="Dirección" :valor="[d.direccionTrabajo, d.coloniaTrabajo, d.codigoPostalTrabajo && `C.P. ${d.codigoPostalTrabajo}`, d.municipioTrabajo].filter(Boolean).join(', ') || null" />
          </GrupoDatos>

          <GrupoDatos v-for="(c, i) in d.consultorios" :key="i" :titulo="`${d.consultorios.length > 1 ? `Consultorio particular ${i + 1}` : 'Consultorio particular'}${d.apareceDirectorio ? (c.publico ? ' · se publica' : ' · no se publica') : ''}`">
            <FilaDato etiqueta="Nombre" :valor="c.nombre" />
            <FilaDato etiqueta="Dirección" :valor="[c.direccion, c.colonia, c.codigoPostal && `C.P. ${c.codigoPostal}`, c.municipio].filter(Boolean).join(', ')" />
            <FilaDato etiqueta="Ubicación">
              <a v-if="c.latitud !== null" :href="`https://www.google.com/maps?q=${c.latitud},${c.longitud}`" target="_blank" rel="noopener" class="text-primary hover:underline">Ver en el mapa</a>
              <span v-else class="text-muted">Sin marcar (no saldrá en el mapa)</span>
            </FilaDato>
            <FilaDato etiqueta="Horario" :valor="c.horario" />
            <FilaDato etiqueta="Teléfono" :valor="c.telefono" />
            <FilaDato etiqueta="WhatsApp" :valor="c.whatsapp" />
            <FilaDato etiqueta="Fachada">
              <a v-if="c.fachadaId" :href="`/api/directorio/solicitudes/${d.id}/fachada/${i}`" target="_blank" rel="noopener" class="block w-full max-w-xs overflow-hidden rounded-lg ring-1 ring-default" title="Ver la foto completa">
                <img :src="`/api/directorio/solicitudes/${d.id}/fachada/${i}`" alt="Fachada del consultorio" class="aspect-[4/3] w-full object-cover" loading="lazy">
              </a>
              <span v-else class="text-muted">Sin foto</span>
            </FilaDato>
          </GrupoDatos>

          <GrupoDatos v-if="d.apareceDirectorio" titulo="Servicios">
            <div class="flex flex-wrap gap-1.5 px-4 py-3">
              <span v-for="s in d.servicios" :key="s" class="rounded-full bg-elevated px-2.5 py-1 text-xs font-medium text-toned">{{ s }}</span>
              <span v-if="!d.servicios.length" class="text-sm text-muted">Sin servicios</span>
            </div>
          </GrupoDatos>
          <p v-if="d.semblanza" class="whitespace-pre-line rounded-2xl bg-muted p-4 text-sm leading-relaxed text-highlighted">
            {{ d.semblanza }}
          </p>
          <a v-if="d.apareceDirectorio && d.paginaWeb" :href="d.paginaWeb" target="_blank" rel="noopener nofollow" class="flex items-center gap-2 rounded-2xl p-4 text-sm ring-1 ring-default hover:bg-elevated/60">
            <UIcon name="i-lucide-globe" class="size-4 shrink-0 text-primary" />
            <span class="text-muted">Sitio web:</span>
            <span class="truncate font-medium text-primary">{{ d.paginaWeb }}</span>
            <UIcon name="i-lucide-arrow-up-right" class="ml-auto size-4 shrink-0 text-muted" />
          </a>

          <AlertaError :mensaje="error" />
          <div v-if="d.acciones.rechazar || d.acciones.aprobar || d.acciones.vistoBueno" class="flex flex-wrap justify-end gap-2 border-t border-default pt-4">
            <UButton v-if="d.acciones.rechazar" :label="d.acciones.vistoBueno ? 'No pertenece al colegio' : 'Rechazar'" color="neutral" variant="ghost" @click="rechazoAbierto = true" />
            <UButton v-if="d.acciones.vistoBueno" label="Dar visto bueno" icon="i-lucide-check" :loading="enviando" @click="vistoBueno" />
            <UButton v-if="d.acciones.aprobar" :label="d.apareceDirectorio ? 'Aprobar y publicar' : 'Aprobar registro'" icon="i-lucide-check" :loading="enviando" @click="aprobar" />
          </div>
          <div v-else-if="d.estado === 'APROBADA' && fichaPublicada && d.apareceDirectorio" class="flex justify-end border-t border-default pt-4">
            <UButton :to="`/medicos/${fichaPublicada}`" target="_blank" label="Ver la ficha publicada" icon="i-lucide-external-link" color="neutral" variant="soft" />
          </div>
        </div>
      </template>
    </USlideover>

    <DialogoMotivo
      v-model:open="rechazoAbierto"
      titulo="Rechazar solicitud"
      etiqueta="Motivo (para el registro interno)"
      confirmar="Rechazar"
      :accion="m => api(`/api/directorio/solicitudes/${d!.id}/rechazar`, { method: 'POST', body: { motivo: m } })"
      @hecho="terminar('Solicitud rechazada')"
    />
  </PanelPagina>
</template>

<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { formatoFecha, formatoFechaHora } from '#shared/texto'
import type { VistaSolicitudDirectorio } from '#shared/schemas/registro-directorio-admin'
import type { DetalleSolicitudDto, SolicitudesDirectorioDto } from '~~/server/services/registro-directorio'

definePageMeta({ layout: 'plataforma', permiso: 'registro.revisar' })
useSeoMeta({ title: 'Registro de médicos' })

const api = useApi()
const toast = useToast()

const POR_PAGINA = 25
const filtro = ref<VistaSolicitudDirectorio>('POR_REVISAR')
const busqueda = ref('')
const q = refDebounced(busqueda, 300)
const numeroPagina = ref(1)
watch([filtro, q], () => (numeroPagina.value = 1))

const { data: pagina, status, refresh } = await useAsyncData(
  'directorio-solicitudes',
  () => api<SolicitudesDirectorioDto>('/api/directorio/solicitudes', {
    query: { vista: filtro.value, q: q.value || undefined, pagina: numeroPagina.value, porPagina: POR_PAGINA },
  }),
  { watch: [filtro, q, numeroPagina] },
)
const federacion = computed(() => pagina.value?.federacion ?? false)
const pestanas = computed(() => [
  { label: pagina.value?.pendientes ? `Por revisar (${pagina.value.pendientes})` : 'Por revisar', value: 'POR_REVISAR' },
  { label: federacion.value ? 'En revisión del colegio' : 'Enviadas a la Federación', value: 'EN_ESPERA' },
  { label: 'Aprobadas', value: 'APROBADA' },
  { label: 'Rechazadas', value: 'RECHAZADA' },
  { label: 'Todas', value: 'TODAS' },
])

// El mismo estado se lee distinto según quién revisa.
function nombreEstado(estado: string) {
  if (estado === 'PENDIENTE') return federacion.value ? 'En el colegio' : 'Por revisar'
  if (estado === 'VALIDADA_COLEGIO') return federacion.value ? 'Por aprobar' : 'En la Federación'
  return estado === 'APROBADA' ? 'Aprobada' : 'Rechazada'
}
function tono(estado: string) {
  const toca = federacion.value ? estado === 'VALIDADA_COLEGIO' : estado === 'PENDIENTE'
  return toca ? 'info' : estado === 'APROBADA' ? 'exito' : 'neutro'
}

const abierto = ref(false)
const d = ref<DetalleSolicitudDto | null>(null)
const fichaPublicada = ref<string | null>(null)
const rechazoAbierto = ref(false)
async function abrir(id: string) {
  d.value = null
  fichaPublicada.value = null
  abierto.value = true
  d.value = await api<DetalleSolicitudDto>(`/api/directorio/solicitudes/${id}`)
  fichaPublicada.value = d.value.cuentaExistente?.slug ?? null
}

const { enviando, error, enviar } = useEnvio()
async function aprobar() {
  const r = await enviar(() => api<{ slug: string | null }>(`/api/directorio/solicitudes/${d.value!.id}/aprobar`, { method: 'POST' }))
  if (r.ok) {
    toast.add({ title: d.value!.apareceDirectorio ? 'Ficha publicada en el directorio médico' : 'Registro aprobado', color: 'success', icon: 'i-lucide-check' })
    await abrir(d.value!.id)
    fichaPublicada.value = r.valor.slug ?? fichaPublicada.value
    refresh()
  }
}
async function vistoBueno() {
  const r = await enviar(() => api(`/api/directorio/solicitudes/${d.value!.id}/visto-bueno`, { method: 'POST' }))
  if (r.ok) terminar('Enviada a la Federación para su aprobación')
}
function terminar(titulo: string) {
  abierto.value = false
  toast.add({ title: titulo, color: 'success', icon: 'i-lucide-check' })
  refresh()
}

const copiado = ref(false)
async function copiarEnlace() {
  await navigator.clipboard.writeText(`${window.location.origin}/medicos/registro`)
  copiado.value = true
  setTimeout(() => (copiado.value = false), 2000)
}
</script>
