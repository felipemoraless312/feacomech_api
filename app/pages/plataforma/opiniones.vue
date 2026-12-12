<!-- Opiniones de pacientes del directorio médico. Se publican solas cuando el paciente confirma
     su correo; aquí la Federación atiende las que los visitantes reportan:
     - «En revisión»: juntaron varios reportes y están ocultas hasta que alguien decida.
     - «Reportadas»: siguen publicadas pero ya tienen algún reporte.
     Volver a publicar borra los reportes; retirar pide un motivo. Ambas quedan en la bitácora. -->
<template>
  <PanelPagina id="opiniones" titulo="Opiniones de pacientes" tamano="lg">
    <p class="mb-4 max-w-3xl text-sm text-muted">
      Las opiniones del directorio médico se publican cuando el paciente confirma su correo. Si los visitantes reportan una varias veces, se oculta hasta que usted la vuelva a publicar o la retire.
    </p>

    <UTabs v-model="filtro" :items="pestanas" :content="false" size="sm" variant="link" class="mb-4" />

    <div class="overflow-hidden rounded-2xl bg-default shadow-tarjeta">
      <EstadoVacio v-if="status !== 'pending' && !pagina?.datos.length" icono="i-lucide-message-square-quote" :titulo="VACIO[filtro]" />
      <ul v-else class="divide-y divide-default">
        <li v-for="o in pagina?.datos" :key="o.id" class="space-y-3 px-5 py-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm text-muted">
                Sobre
                <NuxtLink v-if="o.medico.slug" :to="`/medicos/${o.medico.slug}`" target="_blank" class="font-semibold text-highlighted hover:underline">{{ o.medico.nombre }}</NuxtLink>
                <strong v-else class="font-semibold text-highlighted">{{ o.medico.nombre }}</strong>
              </p>
              <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <MedicoEstrellas :valor="o.calificacion" />
                <span class="font-medium text-highlighted">{{ o.nombre }}</span>
                <span class="text-muted">{{ o.correo }}</span>
                <span class="text-dimmed">{{ fechaCorta(o.confirmadaEn ?? o.creadaEn) }}</span>
              </p>
            </div>
            <UBadge v-if="o.reportes" color="warning" variant="soft" icon="i-lucide-flag">
              {{ o.reportes === 1 ? '1 reporte' : `${o.reportes} reportes` }}
            </UBadge>
          </div>
          <p v-if="o.comentario" class="max-w-[75ch] whitespace-pre-line text-[15px] leading-relaxed text-toned">
            {{ o.comentario }}
          </p>
          <p v-else class="text-sm italic text-dimmed">
            Sin comentario, sólo calificación.
          </p>
          <p v-if="o.estado === 'RETIRADA'" class="text-sm text-muted">
            Retirada<template v-if="o.revisadaPor">
              por {{ o.revisadaPor }}
            </template>: {{ o.motivoRetiro }}
          </p>
          <div v-if="o.estado !== 'RETIRADA'" class="flex flex-wrap gap-2">
            <UButton v-if="o.estado === 'EN_REVISION' || o.reportes" :label="o.estado === 'EN_REVISION' ? 'Volver a publicar' : 'Mantener publicada'" icon="i-lucide-check" size="sm" color="success" variant="soft" :loading="trabajando === o.id" @click="publicar(o.id)" />
            <UButton label="Retirar" icon="i-lucide-eye-off" size="sm" color="error" variant="soft" @click="retirarId = o.id; retirarAbierto = true" />
          </div>
        </li>
      </ul>
    </div>

    <div v-if="(pagina?.total ?? 0) > POR_PAGINA" class="flex justify-center pt-4">
      <UPagination v-model:page="numeroPagina" :total="pagina?.total ?? 0" :items-per-page="POR_PAGINA" size="sm" />
    </div>

    <DialogoMotivo
      v-model:open="retirarAbierto"
      titulo="Retirar opinión"
      descripcion="La opinión deja de verse en la ficha del médico y el paciente no podrá publicar otra sobre él con ese correo. Queda en la bitácora."
      confirmar="Retirar"
      :accion="m => api(`/api/directorio/resenas/${retirarId}`, { method: 'PATCH', body: { accion: 'retirar', motivo: m } })"
      @hecho="hecho('Opinión retirada')"
    />
  </PanelPagina>
</template>

<script setup lang="ts">
import type { ResenasModeracionDto } from '~~/server/services/resenas'

definePageMeta({ layout: 'plataforma', permiso: 'resena.moderar' })
useSeoMeta({ title: 'Opiniones de pacientes' })

type Vista = 'EN_REVISION' | 'REPORTADAS' | 'PUBLICADA' | 'RETIRADA'
const VACIO: Record<Vista, string> = {
  EN_REVISION: 'No hay opiniones esperando revisión',
  REPORTADAS: 'Ninguna opinión publicada tiene reportes',
  PUBLICADA: 'Aún no hay opiniones publicadas',
  RETIRADA: 'No se ha retirado ninguna opinión',
}

const api = useApi()
const toast = useToast()
const POR_PAGINA = 25
const filtro = ref<Vista>('EN_REVISION')
const numeroPagina = ref(1)
watch(filtro, () => (numeroPagina.value = 1))

const { data: pagina, status, refresh } = await useAsyncData(
  'opiniones-moderacion',
  () => api<ResenasModeracionDto>('/api/directorio/resenas', { query: { estado: filtro.value, pagina: numeroPagina.value, porPagina: POR_PAGINA } }),
  { watch: [filtro, numeroPagina] },
)
const pestanas = computed(() => [
  { label: pagina.value?.pendientes ? `En revisión (${pagina.value.pendientes})` : 'En revisión', value: 'EN_REVISION' },
  { label: 'Reportadas', value: 'REPORTADAS' },
  { label: 'Publicadas', value: 'PUBLICADA' },
  { label: 'Retiradas', value: 'RETIRADA' },
])

const trabajando = ref<string | null>(null)
async function publicar(id: string) {
  trabajando.value = id
  try {
    await api(`/api/directorio/resenas/${id}`, { method: 'PATCH', body: { accion: 'publicar' } })
    hecho('Opinión publicada')
  }
  catch (e) {
    toast.add({ title: errorDeApi(e).mensaje, color: 'error' })
  }
  finally {
    trabajando.value = null
  }
}

const retirarAbierto = ref(false)
const retirarId = ref<string | null>(null)
function hecho(titulo: string) {
  toast.add({ title: titulo, color: 'success', icon: 'i-lucide-check' })
  refresh()
}
</script>
