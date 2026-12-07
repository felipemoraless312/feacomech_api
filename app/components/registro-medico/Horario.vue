<!-- Horario de atención sin escribir: se tocan los días y se eligen las horas de cada turno.
     El texto («Lunes a viernes de 9:00 a 14:00») se arma solo y se muestra abajo. -->
<template>
  <div class="space-y-3">
    <div>
      <div class="flex gap-1 sm:gap-1.5" role="group" aria-label="Días de atención">
        <button
          v-for="(d, i) in DIAS_CORTOS"
          :key="d"
          type="button"
          class="dia"
          :class="{ 'dia-activo': modelo.dias.includes(i) }"
          :aria-pressed="modelo.dias.includes(i)"
          :aria-label="DIAS[i]"
          @click="alternar(i)"
        >
          {{ d }}
        </button>
      </div>
      <div class="mt-1.5 flex gap-3 text-sm">
        <button type="button" class="font-medium text-primary hover:underline" @click="modelo.dias = [0, 1, 2, 3, 4]">
          Lunes a viernes
        </button>
        <button type="button" class="font-medium text-primary hover:underline" @click="modelo.dias = [0, 1, 2, 3, 4, 5]">
          Lunes a sábado
        </button>
      </div>
    </div>

    <div class="space-y-3">
      <div v-for="(t, i) in modelo.turnos" :key="i" class="flex items-end gap-2 sm:max-w-md">
        <label class="min-w-0 flex-1">
          <span class="mb-1 block text-xs text-muted">{{ i === 0 ? 'Desde' : 'Por la tarde, desde' }}</span>
          <UInput v-model="t.de" type="time" step="900" size="lg" class="w-full" />
        </label>
        <label class="min-w-0 flex-1">
          <span class="mb-1 block text-xs text-muted">Hasta</span>
          <UInput v-model="t.a" type="time" step="900" size="lg" class="w-full" />
        </label>
        <UButton v-if="i > 0" icon="i-lucide-x" color="neutral" variant="ghost" aria-label="Quitar el turno de la tarde" class="mb-0.5" @click="modelo.turnos.splice(i, 1)" />
      </div>
      <UButton v-if="modelo.turnos.length < 2" label="También atiendo por la tarde" icon="i-lucide-plus" color="neutral" variant="link" size="sm" class="px-0" @click="modelo.turnos.push({ de: '16:00', a: '20:00' })" />
    </div>

    <UInput v-model="modelo.notas" placeholder="Algo más (opcional): sábados con cita, urgencias 24 h…" class="w-full" />

    <p v-if="texto" class="flex items-start gap-2 rounded-lg bg-elevated px-3 py-2 text-sm text-toned">
      <UIcon name="i-lucide-clock" class="mt-0.5 size-4 shrink-0 text-primary" />
      <span>{{ texto }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { DIAS, DIAS_CORTOS, horarioTexto, type HorarioForm } from '#shared/schemas/registro-directorio'

const modelo = defineModel<HorarioForm>({ required: true })

function alternar(i: number) {
  const d = modelo.value.dias
  modelo.value.dias = d.includes(i) ? d.filter(x => x !== i) : [...d, i]
}

const texto = computed(() => horarioTexto(modelo.value))
</script>

<style scoped>
.dia {
  display: inline-flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  max-width: 2.75rem;
  aspect-ratio: 1;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ui-text-toned);
  background: var(--ui-bg-elevated);
  transition: background-color 150ms ease, color 150ms ease, transform 120ms ease;
}
.dia:active { transform: scale(0.94); }
.dia-activo { background: var(--color-marca-700); color: white; }
</style>
