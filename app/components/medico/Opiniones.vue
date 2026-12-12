<!-- Opiniones de pacientes en la ficha del médico: resumen (promedio, reparto de estrellas y
     aspectos), las opiniones más recientes y el formulario para escribir una. La opinión se
     publica cuando el paciente confirma su correo (ver server/services/resenas.ts). -->
<template>
  <section id="opiniones" class="scroll-mt-28" aria-labelledby="titulo-opiniones">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <h2 id="titulo-opiniones" class="rotulo">
        Opiniones de pacientes
      </h2>
      <UButton v-if="r?.resumen.total" label="Escribir una opinión" icon="i-lucide-pencil-line" variant="soft" @click="abrirFormulario" />
    </div>

    <!-- Sin opiniones todavía: una invitación, no un vacío -->
    <div v-if="r && !r.resumen.total" class="mt-4 flex flex-col gap-4 rounded-2xl border border-dashed border-marca-200 px-6 py-6 sm:flex-row sm:items-center sm:justify-between dark:border-white/15">
      <div class="flex items-start gap-4">
        <MedicoEstrellas :valor="0" tamano="size-5" class="mt-0.5" />
        <div>
          <p class="font-semibold text-highlighted">
            Aún no hay opiniones sobre {{ nombre }}
          </p>
          <p class="mt-0.5 max-w-[60ch] text-sm text-muted">
            Si ya se atendió en su consultorio, su experiencia orienta a otros pacientes que buscan médico.
          </p>
        </div>
      </div>
      <UButton label="Escribir la primera opinión" icon="i-lucide-pencil-line" class="shrink-0 justify-center" @click="abrirFormulario" />
    </div>

    <div v-else-if="r" class="mt-5 grid gap-x-12 gap-y-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <!-- Resumen -->
      <div class="space-y-5 lg:sticky lg:top-28 lg:self-start">
        <div class="flex items-center gap-4">
          <p class="font-display text-6xl font-bold leading-none tracking-tight text-marca-900 tabular-nums dark:text-white">
            {{ formato(r.resumen.promedio ?? 0) }}
          </p>
          <div>
            <MedicoEstrellas :valor="r.resumen.promedio ?? 0" tamano="size-5" />
            <p class="mt-1 text-sm text-muted">
              {{ r.resumen.total === 1 ? '1 opinión' : `${r.resumen.total} opiniones` }}
            </p>
          </div>
        </div>
        <ul class="space-y-1.5" aria-label="Reparto de calificaciones">
          <li v-for="b in r.resumen.reparto" :key="b.estrellas" class="flex items-center gap-2.5 text-xs text-muted">
            <span class="w-3 text-right tabular-nums">{{ b.estrellas }}</span>
            <span class="h-1.5 flex-1 overflow-hidden rounded-full bg-gris-100 dark:bg-white/10">
              <span class="block h-full rounded-full bg-acento-500" :style="{ width: `${r.resumen.total ? b.total / r.resumen.total * 100 : 0}%` }" />
            </span>
            <span class="w-6 tabular-nums">{{ b.total }}</span>
          </li>
        </ul>
        <dl v-if="aspectos.length" class="space-y-2 border-t border-default pt-4 text-sm">
          <div v-for="a in aspectos" :key="a.clave" class="flex items-center justify-between gap-3">
            <dt class="text-toned">
              {{ a.texto }}
            </dt>
            <dd class="flex items-center gap-2 font-semibold text-highlighted tabular-nums">
              <MedicoEstrellas :valor="a.valor" tamano="size-3.5" espacio="gap-px" />{{ formato(a.valor) }}
            </dd>
          </div>
        </dl>
      </div>

      <!-- Opiniones -->
      <div>
        <ul class="divide-y divide-default border-y border-default">
          <li v-for="o in opiniones" :key="o.id" class="py-5">
            <article>
              <header class="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span class="grid size-9 shrink-0 place-items-center rounded-full bg-marca-100 font-semibold text-marca-800 dark:bg-white/10 dark:text-marca-200" aria-hidden="true">{{ o.nombre.charAt(0).toUpperCase() }}</span>
                <div class="min-w-0">
                  <p class="font-semibold text-highlighted">
                    {{ o.nombre }}
                  </p>
                  <p class="flex items-center gap-2 text-xs text-muted">
                    <MedicoEstrellas :valor="o.calificacion" tamano="size-3.5" espacio="gap-px" />
                    <time v-if="o.fecha" :datetime="String(o.fecha)">{{ hace(o.fecha) }}</time>
                  </p>
                </div>
              </header>
              <p v-if="o.comentario" class="mt-3 max-w-[70ch] whitespace-pre-line text-[15px] leading-relaxed text-toned">
                {{ o.comentario }}
              </p>
              <footer class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span v-for="a in aspectosDe(o)" :key="a.texto">{{ a.texto }}: <strong class="font-semibold text-toned">{{ a.valor }}/5</strong></span>
                <button v-if="!reportadas.has(o.id)" type="button" class="ml-auto inline-flex items-center gap-1 hover:text-error" @click="reportar(o.id)">
                  <UIcon name="i-lucide-flag" class="size-3.5" />Reportar
                </button>
                <span v-else class="ml-auto">Gracias, la revisaremos.</span>
              </footer>
            </article>
          </li>
        </ul>
        <div v-if="opiniones.length < r.resumen.total" class="pt-4">
          <UButton label="Ver más opiniones" color="neutral" variant="outline" :loading="cargando" @click="verMas" />
        </div>
        <p class="mt-4 max-w-[70ch] text-xs text-dimmed">
          Opiniones de pacientes que confirmaron su correo; reflejan su experiencia personal, no una valoración médica. Si una opinión es ofensiva o falsa, repórtela: la Federación la revisa.
        </p>
      </div>
    </div>

    <!-- Formulario -->
    <UModal v-model:open="abierto" :title="enviado ? 'Revise su correo' : 'Su opinión'" :description="enviado ? undefined : `Sobre ${nombre}. Cuéntenos cómo le fue en la consulta: ayuda a otros pacientes a elegir.`" :ui="{ content: 'sm:max-w-xl' }">
      <template #body>
        <div v-if="enviado" class="space-y-3 py-2 text-center">
          <span class="mx-auto grid size-14 place-items-center rounded-full bg-acento-50 text-acento-600 dark:bg-white/10">
            <UIcon name="i-lucide-mail-check" class="size-7" />
          </span>
          <p class="text-toned">
            Le enviamos un enlace a <strong class="text-highlighted">{{ estado.correo }}</strong>. Su opinión se publica en cuanto lo abra.
          </p>
          <p class="text-sm text-muted">
            ¿No le llegó? Revise la carpeta de correo no deseado. El enlace vale 48 horas.
          </p>
          <UButton label="Listo" class="mt-2" @click="abierto = false" />
        </div>

        <UForm v-else ref="form" :schema="nuevaResenaSchema" :state="estado" class="space-y-5" @submit="enviarOpinion">
          <UFormField name="calificacion" label="¿Cómo califica su experiencia en general?" required>
            <MedicoElegirEstrellas v-model="estado.calificacion" etiqueta="Calificación general" grande class="mt-1" />
          </UFormField>

          <fieldset class="rounded-xl bg-elevated/60 px-4 py-3">
            <legend class="sr-only">
              Aspectos de la atención (opcional)
            </legend>
            <p class="mb-2 text-[13px] font-medium text-muted">
              Si quiere, califique también (opcional)
            </p>
            <div class="space-y-1.5">
              <div v-for="a in ASPECTOS_RESENA" :key="a.clave" class="grid items-center sm:grid-cols-[10rem_minmax(0,1fr)]">
                <span class="text-sm text-highlighted">{{ a.texto }}</span>
                <MedicoElegirEstrellas v-model="estado[a.clave]" :etiqueta="a.texto" />
              </div>
            </div>
          </fieldset>

          <UFormField name="comentario" label="Su experiencia" :hint="`${estado.comentario.length}/${MAX_COMENTARIO_RESENA}`" help="Hable del trato, los tiempos y cómo le explicó. No incluya diagnósticos, teléfonos ni datos de otras personas.">
            <UTextarea v-model="estado.comentario" :rows="4" :maxlength="MAX_COMENTARIO_RESENA" autoresize placeholder="Por ejemplo: me atendió a tiempo y me explicó con calma el tratamiento." class="w-full" />
          </UFormField>

          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField name="nombre" label="Cómo quiere aparecer" required help="Puede ser su nombre y la inicial del apellido.">
              <UInput v-model="estado.nombre" autocomplete="given-name" placeholder="María G." class="w-full" />
            </UFormField>
            <UFormField name="correo" label="Su correo" required help="Para confirmar su opinión. No se publica.">
              <UInput v-model="estado.correo" type="email" autocomplete="email" class="w-full" />
            </UFormField>
          </div>

          <!-- Campo trampa para robots: invisible para las personas -->
          <div class="absolute -left-[9999px]" aria-hidden="true">
            <label>Sitio web <input v-model="estado.sitioWeb" type="text" tabindex="-1" autocomplete="off"></label>
          </div>

          <UFormField name="acepto">
            <UCheckbox v-model="estado.acepto">
              <template #label>
                He leído el <NuxtLink to="/aviso-de-privacidad" target="_blank" class="text-primary hover:underline">aviso de privacidad</NuxtLink>. Mi opinión es sobre una atención que recibí.
              </template>
            </UCheckbox>
          </UFormField>

          <AlertaError :mensaje="error" />
          <UButton type="submit" label="Enviar mi opinión" icon="i-lucide-send" size="lg" block :loading="enviando" />
        </UForm>
      </template>
    </UModal>
  </section>
</template>

<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import { ASPECTOS_RESENA, MAX_COMENTARIO_RESENA, nuevaResenaSchema, type NuevaResena } from '#shared/schemas/resenas'
import type { ResenasMedicoDto } from '~~/server/services/resenas'

const props = defineProps<{ slug: string, nombre: string }>()

const POR_PAGINA = 6
const { data: r } = await useFetch<ResenasMedicoDto>(() => `/api/publico/medicos/${props.slug}/resenas`, { query: { porPagina: POR_PAGINA } })

// Más opiniones bajo demanda: se suman a las primeras.
const extra = ref<ResenasMedicoDto['datos']>([])
const opiniones = computed(() => [...(r.value?.datos ?? []), ...extra.value])
const cargando = ref(false)
async function verMas() {
  cargando.value = true
  try {
    const pagina = Math.floor(opiniones.value.length / POR_PAGINA) + 1
    const mas = await $fetch<ResenasMedicoDto>(`/api/publico/medicos/${props.slug}/resenas`, { query: { pagina, porPagina: POR_PAGINA } })
    extra.value.push(...mas.datos.filter(o => !opiniones.value.some(x => x.id === o.id)))
  }
  finally {
    cargando.value = false
  }
}

const formato = (v: number) => v.toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const aspectos = computed(() => ASPECTOS_RESENA.flatMap(a => (r.value?.resumen.aspectos[a.clave] != null ? [{ ...a, valor: r.value.resumen.aspectos[a.clave]! }] : [])))
const aspectosDe = (o: ResenasMedicoDto['datos'][number]) => ASPECTOS_RESENA.flatMap(a => (o[a.clave] ? [{ texto: a.texto, valor: o[a.clave] }] : []))

const relativo = new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' })
function hace(fecha: string | Date) {
  const dias = Math.round((new Date(fecha).getTime() - Date.now()) / 86_400_000)
  if (dias > -1) return 'hoy'
  if (dias > -30) return relativo.format(dias, 'day')
  if (dias > -365) return relativo.format(Math.round(dias / 30), 'month')
  return relativo.format(Math.round(dias / 365), 'year')
}

// -- Reportar ---------------------------------------------------------------------------------
const reportadas = ref(new Set<string>())
async function reportar(id: string) {
  reportadas.value = new Set([...reportadas.value, id])
  await $fetch(`/api/publico/resenas/${id}/reportar`, { method: 'POST' }).catch(() => {})
}

// -- Formulario -------------------------------------------------------------------------------
type Estado = Omit<NuevaResena, 'calificacion' | 'trato' | 'puntualidad' | 'claridad' | 'comentario' | 'acepto' | 'abiertoEn'> & {
  calificacion: number | null, trato: number | null, puntualidad: number | null, claridad: number | null, comentario: string, acepto: true, abiertoEn: number
}
const vacio = (): Estado => ({ nombre: '', correo: '', calificacion: null, trato: null, puntualidad: null, claridad: null, comentario: '', acepto: false as unknown as true, sitioWeb: '', abiertoEn: Date.now() })
const estado = reactive<Estado>(vacio())
const abierto = ref(false)
const enviado = ref(false)
const form = useTemplateRef<Form<NuevaResena>>('form')
const { enviando, error, enviar } = useEnvio(form)

function abrirFormulario() {
  if (enviado.value) Object.assign(estado, vacio())
  enviado.value = false
  estado.abiertoEn = Date.now()
  abierto.value = true
}
async function enviarOpinion() {
  const res = await enviar(() => $fetch(`/api/publico/medicos/${props.slug}/resenas`, { method: 'POST', body: estado }))
  if (res.ok) enviado.value = true
}
</script>
