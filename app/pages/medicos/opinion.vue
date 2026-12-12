<!-- Enlace del correo de confirmación: /medicos/opinion?t=… publica la opinión del paciente.
     Se confirma en el navegador (no al pintar en el servidor): así los antivirus de correo que
     abren los enlaces para revisarlos no la publican por su cuenta sin JavaScript. -->
<template>
  <UContainer class="grid min-h-[60vh] place-items-center py-16">
    <div class="w-full max-w-md text-center">
      <template v-if="estado === 'confirmando'">
        <UIcon name="i-lucide-loader-circle" class="mx-auto size-8 animate-spin text-marca-500" />
        <p class="mt-4 text-muted">
          Publicando su opinión…
        </p>
      </template>

      <template v-else-if="estado === 'listo'">
        <span class="mx-auto grid size-16 place-items-center rounded-full bg-acento-50 text-acento-600 dark:bg-white/10">
          <UIcon name="i-lucide-heart-handshake" class="size-8" />
        </span>
        <h1 class="mt-5 font-display text-3xl font-bold tracking-tight text-highlighted">
          Gracias por su opinión
        </h1>
        <p class="mt-2 text-toned">
          Ya se publicó en la ficha de {{ medico?.nombre }}. Su experiencia ayuda a otros pacientes a encontrar buena atención.
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-2">
          <UButton v-if="medico?.slug" :to="`/medicos/${medico.slug}#opiniones`" label="Ver mi opinión" icon="i-lucide-message-square-quote" />
          <UButton to="/medicos" label="Ir al directorio médico" color="neutral" variant="outline" />
        </div>
      </template>

      <template v-else>
        <span class="mx-auto grid size-16 place-items-center rounded-full bg-marca-50 text-marca-600 dark:bg-white/10">
          <UIcon name="i-lucide-link-2-off" class="size-8" />
        </span>
        <h1 class="mt-5 font-display text-2xl font-bold tracking-tight text-highlighted">
          No pudimos publicar su opinión
        </h1>
        <p class="mt-2 text-toned">
          {{ error }}
        </p>
        <UButton to="/medicos" label="Ir al directorio médico" class="mt-6" />
      </template>
    </div>
  </UContainer>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'Confirmar opinión', robots: 'noindex' })

const route = useRoute()
const estado = ref<'confirmando' | 'listo' | 'error'>('confirmando')
const medico = ref<{ nombre: string, slug: string | null } | null>(null)
const error = ref('')

onMounted(async () => {
  const token = typeof route.query.t === 'string' ? route.query.t : ''
  if (!token) {
    estado.value = 'error'
    error.value = 'El enlace está incompleto. Ábralo directamente desde el correo que le enviamos.'
    return
  }
  try {
    const r = await $fetch<{ medico: { nombre: string, slug: string | null } }>('/api/publico/resenas/confirmar', { method: 'POST', body: { token } })
    medico.value = r.medico
    estado.value = 'listo'
  }
  catch (e) {
    error.value = errorDeApi(e).mensaje
    estado.value = 'error'
  }
})
</script>
