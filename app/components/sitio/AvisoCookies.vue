<!-- Aviso de cookies. El sitio sólo usa cookies y almacenamiento técnicos (shared/cookies.ts), así
     que el aviso informa y no pide elegir categorías: basta con «Entendido». Se recuerda con
     COOKIES_VERSION en localStorage; si cambia lo que se informa, al subir la versión reaparece.
     Se monta sólo en el navegador y no aparece en las páginas de impresión ni en la propia política. -->
<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="translate-y-4 opacity-0"
    leave-active-class="transition duration-200 ease-in"
    leave-to-class="translate-y-4 opacity-0"
  >
    <section
      v-if="visible"
      role="region"
      aria-label="Aviso de cookies"
      class="fixed inset-x-3 bottom-3 z-50 rounded-xl bg-default p-5 shadow-flotante ring-1 ring-default sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-md print:hidden"
    >
      <p class="font-display font-semibold text-highlighted">
        Cookies y privacidad
      </p>
      <p class="mt-1.5 text-sm leading-relaxed text-muted">
        Este sitio usa sólo cookies y almacenamiento técnicos, necesarios para su funcionamiento y para recordar sus preferencias. No usamos cookies de publicidad ni de rastreo.
      </p>
      <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <UButton label="Entendido" size="sm" @click="cerrar" />
        <NuxtLink to="/politica-de-cookies" class="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Política de cookies
        </NuxtLink>
        <NuxtLink to="/aviso-de-privacidad" class="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Aviso de privacidad
        </NuxtLink>
      </div>
    </section>
  </Transition>
</template>

<script setup lang="ts">
import { COOKIES_VERSION, LLAVE_AVISO_COOKIES } from '#shared/cookies'

const route = useRoute()
const leido = ref(true)

onMounted(() => {
  try {
    leido.value = localStorage.getItem(LLAVE_AVISO_COOKIES) === COOKIES_VERSION
  }
  catch {
    leido.value = false
  }
})

const visible = computed(() => !leido.value && !route.path.startsWith('/imprimir') && route.path !== '/politica-de-cookies')

function cerrar() {
  leido.value = true
  try {
    localStorage.setItem(LLAVE_AVISO_COOKIES, COOKIES_VERSION)
  }
  catch { /* sin almacenamiento: volverá a mostrarse en la próxima visita */ }
}
</script>
