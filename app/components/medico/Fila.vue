<!-- Contenido de una fila del directorio médico (va dentro de un <li relative>): foto, nombre,
     especialidad, dónde atiende, qué atiende y botones redondos de WhatsApp, llamada y sitio web.
     `enlace-completo`: toda la fila abre la ficha. Sin él (listado del directorio), tocar la fila
     la despliega y sólo el nombre abre la ficha. -->
<template>
  <FotoPerfil :foto-id="m.fotoId" :nombre="m.nombre" tamano="3xl" class="size-12 shrink-0 text-sm" />
  <div class="min-w-0 flex-1">
    <component :is="nivel" class="flex items-center gap-1 font-semibold leading-tight text-highlighted">
      <NuxtLink :to="`/medicos/${m.slug}`" class="truncate hover:underline" :class="{ 'after:absolute after:inset-0': enlaceCompleto }" @click.stop>
        {{ m.nombre }}
      </NuxtLink>
      <UIcon name="i-lucide-badge-check" class="size-4 shrink-0 text-success" aria-label="Cédula verificada" />
    </component>
    <p class="flex items-center gap-2 text-[13px] font-medium text-primary">
      <span class="truncate">{{ [m.especialidad, m.subespecialidad].filter(Boolean).join(' · ') || m.profesion || 'Medicina' }}</span>
      <span v-if="m.opiniones" class="inline-flex shrink-0 items-center gap-1 text-xs font-normal text-muted" :title="`${m.opiniones.total === 1 ? '1 opinión' : `${m.opiniones.total} opiniones`} de pacientes`">
        <svg viewBox="0 0 20 20" class="size-3.5 text-acento-500" fill="currentColor" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z" /></svg>
        <strong class="font-semibold text-highlighted tabular-nums">{{ m.opiniones.promedio.toLocaleString('es-MX', { minimumFractionDigits: 1 }) }}</strong>
        <span class="tabular-nums">({{ m.opiniones.total }})</span>
      </span>
    </p>
    <p class="flex items-center gap-1 text-xs text-muted">
      <span v-if="m.cercano" class="shrink-0 font-semibold text-info">{{ textoDistancia(m.cercano.distanciaKm) }} ·</span>
      <span class="truncate">{{ m.cercano ? [m.cercano.nombre, m.cercano.municipio].filter(Boolean).join(', ') : m.municipios.join(' · ') || 'Sin consultorio registrado' }}</span>
    </p>
    <p v-if="m.servicios.length && !abierta" class="mt-1 hidden truncate text-xs text-toned sm:block">
      Atiende: {{ m.servicios.join(', ') }}
    </p>
  </div>
  <!-- Contacto directo -->
  <div class="relative z-10 flex shrink-0 gap-1.5" @click.stop>
    <a v-if="m.whatsapp && !abierta" :href="enlaceWhatsapp(m.whatsapp, MENSAJE_CITA)" target="_blank" rel="noopener" class="boton-redondo bg-[#25d366]/15 text-[#128c4a] dark:text-[#4ade80]" :aria-label="`WhatsApp a ${m.nombre}`">
      <UIcon name="i-lucide-message-circle" class="size-5" />
    </a>
    <a v-if="m.telefono && !abierta" :href="enlaceTelefono(m.telefono)" class="boton-redondo bg-elevated text-highlighted" :class="{ 'solo-ancho': m.whatsapp }" :aria-label="`Llamar a ${m.nombre}`">
      <UIcon name="i-lucide-phone" class="size-5" />
    </a>
    <a v-if="m.sitioWeb && !abierta" :href="m.sitioWeb" target="_blank" rel="noopener" class="boton-redondo solo-ancho bg-marca-50 text-marca-700 dark:bg-white/10 dark:text-marca-300" :aria-label="`Sitio web de ${m.nombre}`" :title="m.sitioWeb.replace(/^https?:\/\/(www\.)?/i, '')">
      <UIcon name="i-lucide-globe" class="size-5" />
    </a>
    <UIcon v-if="enlaceCompleto" name="i-lucide-chevron-right" class="size-5 self-center text-dimmed" aria-hidden="true" />
    <UIcon v-else name="i-lucide-chevron-down" class="size-5 self-center text-dimmed transition-transform duration-200" :class="{ 'rotate-180 text-acento-500': abierta }" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { enlaceTelefono, enlaceWhatsapp, textoDistancia } from '#shared/schemas/directorio-medico'
import type { MedicoResumenDto } from '~~/server/services/directorio-medico'

withDefaults(defineProps<{ m: MedicoResumenDto, enlaceCompleto?: boolean, nivel?: 'h2' | 'h3', abierta?: boolean }>(), { enlaceCompleto: false, nivel: 'h2', abierta: false })

const MENSAJE_CITA = 'Hola, vi su ficha en el directorio médico de la FEACOMECH y quisiera solicitar una cita.'
</script>

<style scoped>
.boton-redondo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  transition: transform 150ms ease, filter 150ms ease;
}
.boton-redondo:active { transform: scale(0.92); }
.boton-redondo:hover { filter: brightness(0.95); }
/* En el celular, un solo botón rápido por fila (WhatsApp o, si no tiene, teléfono). */
@media (max-width: 639px) {
  .solo-ancho { display: none; }
}
</style>
