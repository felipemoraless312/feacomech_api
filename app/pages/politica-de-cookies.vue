<!-- Política de cookies: qué guarda el sitio en el navegador, para qué y por cuánto tiempo, y qué
     contenido de terceros incrusta. La tabla sale de shared/cookies.ts (mantenerla al día ahí).
     Complementa la sección «Cookies» del aviso de privacidad. -->
<template>
  <div>
    <SitioEncabezado
      antetitulo="Protección de datos"
      titulo="Política de cookies"
      descripcion="Qué guarda este sitio en su navegador, para qué lo usa y cómo puede borrarlo."
    >
      <p class="text-sm text-muted">Última actualización: {{ COOKIES_ACTUALIZADO }}</p>
    </SitioEncabezado>

    <UContainer class="py-12 sm:py-16">
      <article class="mx-auto max-w-4xl">
        <section class="border-b border-default pb-10">
          <h2 class="font-display text-2xl font-bold tracking-tight text-highlighted">
            En resumen
          </h2>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            El sitio y la plataforma de {{ siglas }} usan únicamente cookies y almacenamiento <strong class="font-semibold text-highlighted">técnicos</strong>: los necesarios para mantener su sesión, proteger el acceso a la plataforma y recordar algunas preferencias. No usamos cookies de publicidad, de analítica ni de redes sociales, y no compartimos esta información con anunciantes.
          </p>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            Por tratarse de tecnologías indispensables para prestar el servicio que usted solicita, no requieren su consentimiento; aun así le informamos de cada una conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.
          </p>
        </section>

        <section class="border-b border-default py-10">
          <h2 class="font-display text-2xl font-bold tracking-tight text-highlighted">
            ¿Qué son las cookies?
          </h2>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            Las cookies son pequeños archivos que un sitio guarda en su navegador para reconocerlo entre una página y otra. El almacenamiento local y el de sesión cumplen una función parecida, pero sus datos se quedan en su dispositivo y no viajan al servidor en cada visita; el de sesión se borra al cerrar la pestaña.
          </p>
        </section>

        <section class="border-b border-default py-10">
          <h2 class="font-display text-2xl font-bold tracking-tight text-highlighted">
            Lo que guardamos en su navegador
          </h2>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            Todas son propias de {{ siglas }} y se usan sólo en este sitio.
          </p>

          <!-- Tabla en pantallas medianas y grandes -->
          <div class="mt-6 hidden overflow-hidden rounded-lg ring-1 ring-default md:block">
            <table class="w-full text-left text-sm">
              <thead class="bg-elevated/60 text-xs uppercase tracking-wider text-dimmed">
                <tr>
                  <th scope="col" class="px-4 py-3 font-semibold">
                    Nombre
                  </th>
                  <th scope="col" class="px-4 py-3 font-semibold">
                    Tipo
                  </th>
                  <th scope="col" class="px-4 py-3 font-semibold">
                    Finalidad
                  </th>
                  <th scope="col" class="px-4 py-3 font-semibold">
                    Duración
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-default">
                <tr v-for="c in ALMACEN_PROPIO" :key="c.nombre" class="align-top">
                  <td class="whitespace-nowrap px-4 py-3 font-mono text-[13px] text-highlighted">
                    {{ c.nombre }}
                  </td>
                  <td class="whitespace-nowrap px-4 py-3 text-muted">
                    {{ c.tipo }}
                  </td>
                  <td class="px-4 py-3 leading-relaxed text-toned">
                    {{ c.finalidad }}
                    <span v-if="c.ambito" class="mt-1 block text-xs text-dimmed">{{ c.ambito }}</span>
                  </td>
                  <td class="px-4 py-3 text-muted">
                    {{ c.duracion }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Lista en el celular -->
          <dl class="mt-6 divide-y divide-default border-y border-default md:hidden">
            <div v-for="c in ALMACEN_PROPIO" :key="c.nombre" class="py-4">
              <dt class="font-mono text-[13px] text-highlighted">
                {{ c.nombre }}
              </dt>
              <dd class="mt-0.5 text-xs text-dimmed">
                {{ c.tipo }} · {{ c.duracion }}<template v-if="c.ambito">
                  · {{ c.ambito }}
                </template>
              </dd>
              <dd class="mt-1.5 text-sm leading-relaxed text-toned">
                {{ c.finalidad }}
              </dd>
            </div>
          </dl>
        </section>

        <section class="border-b border-default py-10">
          <h2 class="font-display text-2xl font-bold tracking-tight text-highlighted">
            Contenido de terceros
          </h2>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            Algunas páginas muestran mapas de otros proveedores. Lo que esos proveedores hagan con sus datos se rige por sus propias políticas.
          </p>
          <dl class="mt-6 divide-y divide-default border-y border-default">
            <div v-for="t in TERCEROS" :key="t.nombre" class="grid gap-1 py-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-8">
              <dt>
                <span class="block font-semibold text-highlighted">{{ t.nombre }}</span>
                <span class="block text-xs text-dimmed">{{ t.donde }}</span>
              </dt>
              <dd class="text-[15px] leading-relaxed text-toned">
                {{ t.descripcion }}
                <a :href="t.politica" target="_blank" rel="noopener" class="whitespace-nowrap font-medium text-primary underline-offset-4 hover:underline">Política de {{ t.nombre }} ↗</a>
              </dd>
            </div>
          </dl>
          <p class="mt-4 text-[15px] leading-relaxed text-muted">
            Los enlaces a redes sociales, como la página de Facebook de la Federación, son enlaces normales: no cargan nada de esas redes hasta que usted los abre.
          </p>
        </section>

        <section class="border-b border-default py-10">
          <h2 class="font-display text-2xl font-bold tracking-tight text-highlighted">
            Cómo borrarlas o bloquearlas
          </h2>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            Puede borrar en cualquier momento las cookies y los datos de este sitio desde la configuración de su navegador. Si bloquea las cookies, el portal público seguirá funcionando, pero no podrá iniciar sesión en la plataforma de afiliados.
          </p>
          <ul class="mt-4 grid gap-2 sm:grid-cols-2">
            <li v-for="n in NAVEGADORES" :key="n.nombre">
              <a :href="n.enlace" target="_blank" rel="noopener" class="font-medium text-primary underline-offset-4 hover:underline">{{ n.nombre }} ↗</a>
            </li>
          </ul>
        </section>

        <section class="py-10">
          <h2 class="font-display text-2xl font-bold tracking-tight text-highlighted">
            Cambios y contacto
          </h2>
          <p class="mt-4 text-[16px] leading-relaxed text-toned">
            Si cambiamos lo que guardamos en su navegador, actualizaremos esta página y su fecha, y volveremos a mostrarle el aviso de cookies. Para cualquier duda sobre el tratamiento de sus datos personales, o para ejercer sus derechos ARCO, consulte el
            <NuxtLink to="/aviso-de-privacidad" class="font-medium text-primary underline-offset-4 hover:underline">aviso de privacidad</NuxtLink>.
          </p>
        </section>
      </article>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { ALMACEN_PROPIO, COOKIES_ACTUALIZADO, TERCEROS } from '#shared/cookies'

useSeoMeta({ title: 'Política de cookies', description: 'Cookies y almacenamiento técnico que usa el sitio de la FEACOMECH, su finalidad, su duración y cómo borrarlos.' })

const { data: institucion } = await useInstitucion()
const siglas = computed(() => institucion.value?.siglas ?? 'la FEACOMECH')

const NAVEGADORES = [
  { nombre: 'Google Chrome', enlace: 'https://support.google.com/chrome/answer/95647?hl=es' },
  { nombre: 'Mozilla Firefox', enlace: 'https://support.mozilla.org/es/kb/Borrar%20cookies' },
  { nombre: 'Safari (iPhone y Mac)', enlace: 'https://support.apple.com/es-mx/105082' },
  { nombre: 'Microsoft Edge', enlace: 'https://support.microsoft.com/es-es/microsoft-edge/eliminar-las-cookies-en-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09' },
]
</script>
