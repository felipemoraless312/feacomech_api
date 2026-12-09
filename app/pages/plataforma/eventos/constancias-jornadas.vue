<!-- Envío por correo de las constancias de las Jornadas 2026: a quién se envió, a quién no,
     quién tuvo error, corrección de nombres, vista previa y correo de prueba.
     El filtro de tipo permite mandar cada tipo por separado (p. ej. sólo evaluación de carteles):
     con un tipo elegido, la lista y los correos llevan únicamente esas constancias.
     Los correos salen en segundo plano desde el servidor (uno cada pocos segundos). -->
<template>
  <PanelPagina id="constancias-jornadas" titulo="Envío de constancias · Jornadas 2026" tamano="xl">
    <template #acciones>
      <UButton icon="i-lucide-refresh-cw" color="neutral" variant="ghost" aria-label="Actualizar" :loading="status === 'pending'" @click="() => refresh()" />
      <UButton icon="i-lucide-send" :label="`Enviar ${tipo === 'TODOS' ? 'a pendientes' : `«${etiquetaTipo(tipo)}» a pendientes`} (${nf(d?.resumen.PENDIENTE ?? 0)})`" :disabled="!d?.resumen.PENDIENTE" @click="confirmar({ estado: 'PENDIENTE' })" />
    </template>

    <div v-if="d" class="space-y-6">
      <!-- Avisos del servidor -->
      <UAlert v-if="!d.envioActivo" color="warning" variant="subtle" icon="i-lucide-pause-circle" title="El envío está desactivado en el servidor">
        <template #description>
          Puede revisar la lista, corregir nombres, ver la vista previa y poner personas en cola: <strong>ningún correo sale</strong>
          hasta que se active el envío en el servidor. Lo que esté en cola se enviará en ese momento.
        </template>
      </UAlert>
      <UAlert v-if="!d.smtp" color="error" variant="subtle" icon="i-lucide-mail-warning" title="El correo saliente no está configurado" description="Sin SMTP no se pueden enviar ni los correos de prueba." />

      <!-- Tipo de constancia: cada tipo se puede enviar por separado -->
      <div class="space-y-2">
        <p class="text-xs font-semibold uppercase tracking-wide text-dimmed">Tipo de constancia</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="t in opcionesTipo"
            :key="t.value"
            :label="`${t.label} (${nf(t.cantidad)})`"
            size="sm"
            :color="tipo === t.value ? 'primary' : 'neutral'"
            :variant="tipo === t.value ? 'solid' : 'soft'"
            @click="tipo = t.value"
          />
        </div>
        <p v-if="tipo !== 'TODOS'" class="text-sm text-muted">
          Sólo se muestran y se envían las constancias de <strong class="text-highlighted">{{ etiquetaTipo(tipo) }}</strong>: el correo no incluye las demás constancias de la persona.
        </p>
      </div>

      <!-- Cifras (también filtran la lista) -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <button
          v-for="t in tarjetas"
          :key="t.estado"
          type="button"
          class="rounded-2xl bg-default p-4 text-left shadow-tarjeta ring-2 transition-shadow hover:shadow-flotante"
          :class="filtro === t.estado ? 'ring-marca-500' : 'ring-transparent'"
          @click="filtro = filtro === t.estado ? 'TODOS' : t.estado"
        >
          <p class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-dimmed">
            <UIcon :name="t.icono" class="size-4" :class="t.clase" />{{ t.etiqueta }}
          </p>
          <p class="mt-1 font-display text-3xl font-bold tabular-nums text-highlighted">{{ nf(t.valor) }}</p>
          <p class="mt-0.5 text-xs text-muted">{{ t.nota }}</p>
        </button>
      </div>

      <!-- Progreso del envío -->
      <section v-if="enCola" class="rounded-2xl bg-default p-5 shadow-tarjeta">
        <div class="flex flex-wrap items-center gap-3">
          <UIcon :name="d.envioActivo && d.smtp ? 'i-lucide-loader' : 'i-lucide-pause'" class="size-5 text-marca-600" :class="{ 'animate-spin': d.envioActivo && d.smtp }" />
          <div class="min-w-0 flex-1">
            <p class="font-semibold text-highlighted">
              {{ nf(enCola) }} {{ enCola === 1 ? 'correo en cola' : 'correos en cola' }}
              <span v-if="d.envioActivo && d.smtp" class="font-normal text-muted">· terminará en ~{{ tiempoRestante }}</span>
              <span v-else class="font-normal text-muted">· en espera de que se active el envío</span>
            </p>
            <UProgress v-if="loteTotal" :model-value="loteHechos" :max="loteTotal" size="sm" class="mt-2" />
          </div>
          <UButton icon="i-lucide-octagon-x" label="Detener envío" color="error" variant="outline" size="sm" :loading="ocupado === 'cancelar'" @click="cancelar()" />
        </div>
      </section>

      <!-- Lista -->
      <section class="overflow-hidden rounded-2xl bg-default shadow-tarjeta">
        <div class="flex flex-wrap items-center gap-3 border-b border-default px-5 py-3">
          <h2 class="font-display text-base font-bold text-highlighted">
            {{ filtro === 'TODOS' ? 'Destinatarios' : ESTADO_ENVIO[filtro].etiqueta }}
            <span class="font-normal text-muted">({{ nf(d.lista.length) }})</span>
          </h2>
          <UButton v-if="filtro !== 'TODOS'" label="Ver todos" icon="i-lucide-x" size="xs" color="neutral" variant="soft" @click="filtro = 'TODOS'" />
          <UButton v-if="filtro === 'ERROR' && d.lista.length" label="Reintentar todos" icon="i-lucide-rotate-cw" size="xs" color="error" variant="soft" @click="confirmar({ estado: 'ERROR' })" />
          <UInput v-model="busqueda" icon="i-lucide-search" placeholder="Nombre, correo o folio" size="sm" class="ml-auto w-full sm:w-72" />
        </div>

        <!-- Selección -->
        <div v-if="seleccion.length" class="flex flex-wrap items-center gap-2 border-b border-default bg-marca-50/60 px-5 py-2 text-sm dark:bg-white/5">
          <span class="font-medium text-highlighted">{{ seleccion.length }} seleccionado(s)</span>
          <UButton label="Enviar" icon="i-lucide-send" size="xs" @click="confirmar({ correos: seleccion })" />
          <UButton label="Quitar de la cola" icon="i-lucide-circle-slash" size="xs" color="neutral" variant="outline" @click="cancelar(seleccion)" />
          <UButton label="Limpiar" size="xs" color="neutral" variant="ghost" class="ml-auto" @click="seleccion = []" />
        </div>

        <EstadoVacio v-if="!d.lista.length" icono="i-lucide-users" :titulo="busqueda ? 'Sin coincidencias' : 'No hay destinatarios en este estado'" />
        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="text-left text-xs uppercase tracking-wide text-dimmed">
              <tr>
                <th class="w-10 py-2 pl-5">
                  <UCheckbox :model-value="todosMarcados" :indeterminate="!!seleccion.length && !todosMarcados" aria-label="Seleccionar todos" @update:model-value="marcarTodos" />
                </th>
                <th class="px-3 py-2 font-medium">Persona</th>
                <th class="hidden px-3 py-2 font-medium md:table-cell">Constancias</th>
                <th class="px-3 py-2 font-medium">Estado</th>
                <th class="w-12 px-3 py-2" />
              </tr>
            </thead>
            <tbody class="divide-y divide-default">
              <tr v-for="p in visibles" :key="p.correo" class="align-top">
                <td class="py-3 pl-5">
                  <UCheckbox :model-value="seleccion.includes(p.correo)" :aria-label="`Seleccionar ${p.nombre}`" @update:model-value="alternar(p.correo)" />
                </td>
                <td class="px-3 py-3">
                  <p class="font-medium text-highlighted">{{ p.nombre }}</p>
                  <p class="break-all text-xs text-muted">{{ p.correo }}</p>
                  <div class="mt-1.5 flex flex-wrap gap-1 md:hidden">
                    <UBadge v-for="c in p.constancias" :key="c.folio" :label="etiquetaTipo(c.tipo)" size="sm" color="neutral" variant="soft" />
                  </div>
                </td>
                <td class="hidden px-3 py-3 md:table-cell">
                  <ul class="space-y-0.5">
                    <li v-for="c in p.constancias" :key="c.folio" class="text-xs">
                      <span class="font-semibold text-highlighted">{{ etiquetaTipo(c.tipo) }}</span>
                      <span v-if="c.detalle" class="text-muted"> · {{ c.detalle }}</span>
                      <span class="font-mono text-dimmed"> · {{ c.folio }}</span>
                      <span v-if="c.nombre !== p.nombre" class="text-amber-600"> · «{{ c.nombre }}»</span>
                    </li>
                  </ul>
                </td>
                <td class="px-3 py-3">
                  <UBadge :label="ESTADO_ENVIO[p.estado].etiqueta" :icon="ESTADO_ENVIO[p.estado].icono" :color="ESTADO_ENVIO[p.estado].color" variant="subtle" :ui="{ leadingIcon: p.estado === 'ENVIANDO' ? 'animate-spin' : '' }" />
                  <p v-if="p.estado === 'ENVIADO' && p.enviadoEn" class="mt-1 text-xs text-dimmed">{{ fecha(p.enviadoEn) }}</p>
                  <p v-if="p.error" class="mt-1 max-w-xs text-xs text-red-600 dark:text-red-400">{{ p.error }}</p>
                  <p v-if="p.nuevasSinEnviar" class="mt-1 text-xs text-amber-600">Ya recibió un correo antes; tiene constancias nuevas sin enviar.</p>
                  <p v-else-if="p.estado === 'ENVIADO' && cambioDesdeEnvio(p)" class="mt-1 text-xs text-amber-600">Cambió desde el envío: conviene reenviar.</p>
                </td>
                <td class="px-3 py-3 text-right">
                  <UDropdownMenu :items="acciones(p)" :content="{ align: 'end' }">
                    <UButton icon="i-lucide-ellipsis-vertical" color="neutral" variant="ghost" size="sm" :aria-label="`Acciones para ${p.nombre}`" />
                  </UDropdownMenu>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="d.lista.length > limite" class="border-t border-default px-5 py-3 text-center">
            <UButton :label="`Mostrar más (${nf(d.lista.length - limite)} restantes)`" color="neutral" variant="ghost" size="sm" @click="limite += 200" />
          </div>
        </div>
      </section>

      <p class="text-xs text-dimmed">
        Se envía un solo correo por persona con todas sus constancias (o sólo las del tipo elegido arriba), uno cada {{ d.pausaSegundos }} segundos.
        «Con error» es el rechazo inmediato del servidor de correo; los rebotes que lleguen después (buzón inexistente)
        llegan a la bandeja de la cuenta remitente.
      </p>
    </div>

    <!-- Confirmación de envío -->
    <UModal v-model:open="confirmacion.abierto" title="Confirmar envío" :description="confirmacion.texto">
      <template #body>
        <p v-if="!d?.envioActivo" class="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-800">
          El envío está desactivado en el servidor: quedarán en cola y saldrán cuando se active.
        </p>
        <div class="mt-4 flex justify-end gap-2">
          <UButton label="Cancelar" color="neutral" variant="ghost" @click="confirmacion.abierto = false" />
          <UButton :label="d?.envioActivo ? 'Enviar' : 'Poner en cola'" icon="i-lucide-send" :loading="ocupado === 'encolar'" @click="encolar" />
        </div>
      </template>
    </UModal>

    <!-- Corrección de nombres -->
    <UModal v-model:open="edicion.abierto" title="Corregir nombre" description="Así aparecerá impreso en la constancia. Use el nombre como está en su identificación.">
      <template #body>
        <div class="space-y-4">
          <div v-for="c in edicion.filas" :key="c.id">
            <UFormField :label="`${etiquetaTipo(c.tipo)}${c.detalle ? ` · ${c.detalle}` : ''}`" :hint="c.folio">
              <UInput v-model="c.nombre" class="w-full" />
            </UFormField>
          </div>
          <UButton v-if="edicion.filas.length > 1" label="Usar el primer nombre en todas" icon="i-lucide-copy" size="xs" color="neutral" variant="soft" @click="edicion.filas.forEach(f => (f.nombre = edicion.filas[0]!.nombre))" />
          <AlertaError :mensaje="edicion.error" />
          <p v-if="edicion.persona?.estado === 'ENVIADO'" class="text-xs text-amber-600">Esta persona ya recibió el correo: los enlaces muestran el nombre nuevo de inmediato; puede reenviarle el correo si lo desea.</p>
          <div class="flex justify-end gap-2">
            <UButton label="Cancelar" color="neutral" variant="ghost" @click="edicion.abierto = false" />
            <UButton label="Guardar" icon="i-lucide-check" :loading="ocupado === 'nombres'" @click="guardarNombres" />
          </div>
        </div>
      </template>
    </UModal>

    <!-- Vista previa -->
    <UModal v-model:open="vista.abierto" :title="vista.asunto || 'Vista previa'" description="Así verá el correo la persona." :ui="{ content: 'sm:max-w-3xl' }">
      <template #body>
        <div v-if="vista.cargando" class="flex h-96 items-center justify-center"><UIcon name="i-lucide-loader" class="size-6 animate-spin text-dimmed" /></div>
        <iframe v-else :srcdoc="vista.html" sandbox="allow-popups allow-popups-to-escape-sandbox" title="Vista previa del correo" class="h-[70vh] w-full rounded-md bg-white ring-1 ring-default" />
      </template>
    </UModal>

    <!-- Correo de prueba -->
    <UModal v-model:open="prueba.abierto" title="Enviar correo de prueba" :description="prueba.persona ? `El correo de ${prueba.persona.nombre}, con «[Prueba]» en el asunto. No cambia su estado.` : ''">
      <template #body>
        <div class="space-y-4">
          <UFormField label="Enviar a" name="para">
            <UInput v-model="prueba.para" type="email" placeholder="su-correo@ejemplo.com" class="w-full" />
          </UFormField>
          <AlertaError :mensaje="prueba.error" />
          <div class="flex justify-end gap-2">
            <UButton label="Cancelar" color="neutral" variant="ghost" @click="prueba.abierto = false" />
            <UButton label="Enviar prueba" icon="i-lucide-flask-conical" :loading="ocupado === 'prueba'" :disabled="!prueba.para" @click="enviarPrueba" />
          </div>
        </div>
      </template>
    </UModal>
  </PanelPagina>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { refDebounced, useIntervalFn } from '@vueuse/core'
import { PARTICIPACION, type TipoParticipacion } from '#shared/constancias-jornadas'
import { ESTADO_ENVIO, TIPOS_ENVIO, type TipoEnvio } from '#shared/envio-constancias'
import type { DestinatarioDto, EnviosDto } from '~~/server/services/envio-constancias'

definePageMeta({ layout: 'plataforma', permiso: 'evento.gestionar' })
useSeoMeta({ title: 'Envío de constancias · Jornadas 2026' })

type Filtro = 'TODOS' | 'PENDIENTE' | 'EN_COLA' | 'ENVIADO' | 'ERROR'

const api = useApi()
const toast = useToast()
const { user } = useUserSession()
const nf = (n: number) => n.toLocaleString('es-MX')
const fecha = (f: string | Date) => new Date(f).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
const etiquetaTipo = (t: TipoParticipacion | 'TODOS') => t === 'TODOS' ? 'Todas' : (t === 'ASISTENTE' ? 'Asistencia' : PARTICIPACION[t].etiqueta)

const filtro = ref<Filtro>('TODOS')
const tipo = ref<TipoEnvio>('TODOS')
const busqueda = ref('')
const q = refDebounced(busqueda, 300)
const { data: d, status, refresh } = await useAsyncData('envio-constancias', () => api<EnviosDto>('/api/jornadas/constancias', { query: { q: q.value, estado: filtro.value, tipo: tipo.value } }), { watch: [q, filtro, tipo] })

// Sólo los tipos que tienen constancias.
const opcionesTipo = computed(() => TIPOS_ENVIO
  .filter(t => t === 'TODOS' || d.value?.tipos[t])
  .map(t => ({ value: t, label: t === 'TODOS' ? 'Todas' : etiquetaTipo(t), cantidad: d.value?.tipos[t] ?? 0 })))

// --- Cifras y progreso ---------------------------------------------------------------------
const enCola = computed(() => (d.value?.resumen.EN_COLA ?? 0) + (d.value?.resumen.ENVIANDO ?? 0))
const tarjetas = computed(() => {
  const r = d.value?.resumen
  if (!r) return []
  return [
    { estado: 'TODOS' as const, etiqueta: 'Destinatarios', valor: r.total, nota: `${nf(r.constancias)} constancias`, icono: 'i-lucide-users', clase: 'text-marca-600' },
    { estado: 'ENVIADO' as const, etiqueta: 'Enviados', valor: r.ENVIADO, nota: r.total ? `${Math.round((r.ENVIADO / r.total) * 100)} % del total` : '—', icono: ESTADO_ENVIO.ENVIADO.icono, clase: 'text-emerald-600' },
    { estado: 'PENDIENTE' as const, etiqueta: 'Sin enviar', valor: r.PENDIENTE, nota: 'aún no se piden', icono: ESTADO_ENVIO.PENDIENTE.icono, clase: 'text-dimmed' },
    { estado: 'EN_COLA' as const, etiqueta: 'En cola', valor: r.EN_COLA + r.ENVIANDO, nota: d.value?.envioActivo ? 'saliendo ahora' : 'en espera', icono: ESTADO_ENVIO.EN_COLA.icono, clase: 'text-sky-600' },
    { estado: 'ERROR' as const, etiqueta: 'Con error', valor: r.ERROR, nota: r.ERROR ? 'revise y reintente' : 'ninguno', icono: ESTADO_ENVIO.ERROR.icono, clase: 'text-red-600' },
  ]
})
const tiempoRestante = computed(() => {
  const s = enCola.value * (d.value?.pausaSegundos ?? 6)
  return s < 60 ? `${s} s` : s < 3600 ? `${Math.ceil(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.ceil((s % 3600) / 60)} min`
})
// Barra de avance del lote actual (desde que se vio la cola por primera vez).
const loteTotal = ref(0)
const loteHechos = computed(() => Math.max(0, loteTotal.value - enCola.value))
watch(enCola, (n) => {
  if (!n) loteTotal.value = 0
  else if (n > loteTotal.value) loteTotal.value = n
}, { immediate: true })

// Mientras haya cola, la lista se actualiza sola.
useIntervalFn(() => { if (enCola.value && document.visibilityState === 'visible') refresh() }, 5_000)

// --- Lista y selección ---------------------------------------------------------------------
const limite = ref(200)
watch([q, filtro, tipo], () => { limite.value = 200; seleccion.value = [] })
const visibles = computed(() => d.value?.lista.slice(0, limite.value) ?? [])
const seleccion = ref<string[]>([])
const todosMarcados = computed(() => !!visibles.value.length && visibles.value.every(p => seleccion.value.includes(p.correo)))
function marcarTodos(v: boolean | 'indeterminate') {
  seleccion.value = v === true ? visibles.value.map(p => p.correo) : []
}
function alternar(correo: string) {
  seleccion.value = seleccion.value.includes(correo) ? seleccion.value.filter(c => c !== correo) : [...seleccion.value, correo]
}
const cambioDesdeEnvio = (p: DestinatarioDto) => tipo.value === 'TODOS' && p.foliosEnviados.length > 0 && p.constancias.map(c => c.folio).sort().join() !== [...p.foliosEnviados].sort().join()

function acciones(p: DestinatarioDto): DropdownMenuItem[][] {
  return [
    [
      { label: p.estado === 'ENVIADO' ? 'Reenviar' : p.estado === 'ERROR' ? 'Reintentar' : 'Enviar', icon: 'i-lucide-send', disabled: p.estado === 'EN_COLA' || p.estado === 'ENVIANDO', onSelect: () => confirmar({ correos: [p.correo] }, p) },
      { label: 'Quitar de la cola', icon: 'i-lucide-circle-slash', disabled: p.estado !== 'EN_COLA', onSelect: () => cancelar([p.correo]) },
    ],
    [
      { label: 'Corregir nombre', icon: 'i-lucide-pencil', onSelect: () => abrirEdicion(p) },
      { label: 'Vista previa del correo', icon: 'i-lucide-eye', onSelect: () => abrirVista(p) },
      { label: 'Enviar prueba a…', icon: 'i-lucide-flask-conical', onSelect: () => abrirPrueba(p) },
      { label: 'Abrir sus constancias', icon: 'i-lucide-external-link', to: `/jornadas-2026/constancias?q=${encodeURIComponent(p.correo)}`, target: '_blank' },
    ],
  ]
}

// --- Envío -----------------------------------------------------------------------------------
type Seleccion = { correos: string[] } | { estado: 'PENDIENTE' | 'ERROR' }
const ocupado = ref('')
const confirmacion = reactive({ abierto: false, texto: '', sel: null as Seleccion | null })
function confirmar(sel: Seleccion, p?: DestinatarioDto) {
  const r = d.value?.resumen
  confirmacion.sel = sel
  const solo = tipo.value === 'TODOS' ? '' : ` Sólo con las constancias de «${etiquetaTipo(tipo.value)}».`
  confirmacion.texto = ('estado' in sel
    ? sel.estado === 'PENDIENTE' ? `Se enviará el correo a ${nf(r?.PENDIENTE ?? 0)} persona(s) que aún no lo reciben.` : `Se reintentará el envío a ${nf(r?.ERROR ?? 0)} persona(s) con error.`
    : p ? `Se enviará el correo con sus constancias a ${p.nombre} (${p.correo}).` : `Se enviará el correo a ${sel.correos.length} persona(s) seleccionada(s).`) + solo
  confirmacion.abierto = true
}
async function encolar() {
  if (!confirmacion.sel) return
  ocupado.value = 'encolar'
  try {
    const r = await api<{ encolados: number }>('/api/jornadas/constancias/enviar', { method: 'POST', body: { ...confirmacion.sel, tipo: tipo.value } })
    toast.add({ title: `${nf(r.encolados)} en cola de envío`, description: d.value?.envioActivo ? undefined : 'Saldrán cuando se active el envío en el servidor.', color: 'success' })
    confirmacion.abierto = false
    seleccion.value = []
    await refresh()
  }
  catch (e) {
    toast.add({ title: errorDeApi(e).mensaje, color: 'error' })
  }
  finally {
    ocupado.value = ''
  }
}
async function cancelar(correos?: string[]) {
  ocupado.value = 'cancelar'
  try {
    const r = await api<{ cancelados: number }>('/api/jornadas/constancias/cancelar', { method: 'POST', body: { correos } })
    toast.add({ title: r.cancelados ? `${nf(r.cancelados)} fuera de la cola` : 'No había nada en cola', color: 'neutral' })
    seleccion.value = []
    await refresh()
  }
  catch (e) {
    toast.add({ title: errorDeApi(e).mensaje, color: 'error' })
  }
  finally {
    ocupado.value = ''
  }
}

// --- Nombres ---------------------------------------------------------------------------------
type FilaNombre = DestinatarioDto['constancias'][number]
const edicion = reactive({ abierto: false, persona: null as DestinatarioDto | null, filas: [] as FilaNombre[], error: '' })
function abrirEdicion(p: DestinatarioDto) {
  Object.assign(edicion, { abierto: true, persona: p, filas: p.constancias.map(c => ({ ...c })), error: '' })
}
async function guardarNombres() {
  ocupado.value = 'nombres'
  edicion.error = ''
  try {
    await api('/api/jornadas/constancias/nombres', { method: 'PUT', body: { cambios: edicion.filas.map(f => ({ origen: f.origen, id: f.id, nombre: f.nombre })) } })
    toast.add({ title: 'Nombre corregido', color: 'success' })
    edicion.abierto = false
    await refresh()
  }
  catch (e) {
    edicion.error = errorDeApi(e).mensaje
  }
  finally {
    ocupado.value = ''
  }
}

// --- Vista previa y prueba -------------------------------------------------------------------
const vista = reactive({ abierto: false, cargando: false, asunto: '', html: '' })
async function abrirVista(p: DestinatarioDto) {
  Object.assign(vista, { abierto: true, cargando: true, asunto: '', html: '' })
  try {
    const r = await api<{ asunto: string, html: string }>('/api/jornadas/constancias/vista-previa', { query: { correo: p.correo, tipo: tipo.value } })
    Object.assign(vista, r)
  }
  catch (e) {
    vista.abierto = false
    toast.add({ title: errorDeApi(e).mensaje, color: 'error' })
  }
  finally {
    vista.cargando = false
  }
}

const CLAVE_PRUEBA = 'envio-constancias-prueba'
const prueba = reactive({ abierto: false, persona: null as DestinatarioDto | null, para: '', error: '' })
function abrirPrueba(p: DestinatarioDto) {
  const guardado = import.meta.client ? localStorage.getItem(CLAVE_PRUEBA) : null
  Object.assign(prueba, { abierto: true, persona: p, para: guardado ?? (user.value as { email?: string } | null)?.email ?? '', error: '' })
}
async function enviarPrueba() {
  if (!prueba.persona) return
  ocupado.value = 'prueba'
  prueba.error = ''
  try {
    await api('/api/jornadas/constancias/prueba', { method: 'POST', body: { correo: prueba.persona.correo, para: prueba.para, tipo: tipo.value } })
    localStorage.setItem(CLAVE_PRUEBA, prueba.para)
    toast.add({ title: `Prueba enviada a ${prueba.para}`, color: 'success' })
    prueba.abierto = false
  }
  catch (e) {
    prueba.error = errorDeApi(e).mensaje
  }
  finally {
    ocupado.value = ''
  }
}

</script>
