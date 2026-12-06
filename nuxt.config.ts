// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  devtools: { enabled: true },

  modules: ['@nuxt/ui', 'nuxt-auth-utils'],

  css: ['~/assets/css/main.css'],

  // Siempre en claro, aunque el dispositivo esté en modo oscuro; el usuario puede cambiarlo.
  colorMode: {
    preference: 'light',
    fallback: 'light',
    storageKey: 'feacomech-tema',
  },

  // Se descargan al compilar y se sirven desde el propio servidor.
  fonts: {
    families: [
      { name: 'Public Sans', provider: 'google', weights: [400, 500, 600, 700], global: true },
      // Títulos: Barlow, la misma familia de rótulos espaciados de la papelería oficial.
      { name: 'Barlow', provider: 'google', weights: [500, 600, 700, 800], global: true },
      // Constancias de las Jornadas: la más cercana libre a Interstate, la letra del diseño oficial.
      { name: 'Overpass', provider: 'google', weights: [700, 800, 900] },
    ],
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es-MX' },
      titleTemplate: '%s · FEACOMECH',
      meta: [
        { name: 'description', content: 'Federación de Asociaciones y Colegios Médicos del Estado de Chiapas' },
        { name: 'theme-color', content: '#f9f7fc' },
        // Al compartir en redes (cada página puede sobrescribirlos; ver useCompartir).
        { property: 'og:site_name', content: 'FEACOMECH' },
        { property: 'og:locale', content: 'es_MX' },
        { name: 'twitter:card', content: 'summary_large_image' },
        // App instalable en el teléfono (manifest.webmanifest)
        { name: 'apple-mobile-web-app-title', content: 'FEACOMECH' },
        { name: 'mobile-web-app-capable', content: 'yes' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
    },
  },

  // El portal público se renderiza en el servidor (SEO) y sólo recibe datos públicos.
  // La plataforma privada y las impresiones son SPA: no se genera HTML con datos personales
  // en el servidor y se evitan diferencias de hidratación (IDs de etiquetas de formulario).
  routeRules: {
    // Imágenes públicas: el navegador las revalida cada 5 min (con ETag, responde 304 si no
    // cambiaron), para que una foto reemplazada con el mismo nombre se actualice pronto.
    '/img/**': { headers: { 'cache-control': 'public, max-age=300, must-revalidate' } },
    // Memoria fotográfica de las Jornadas: archivos que no cambian; se guardan un día.
    '/jornadas/memoria/**': { headers: { 'cache-control': 'public, max-age=86400' } },
    '/plataforma/**': { ssr: false },
    '/imprimir/**': { ssr: false },
    // Registro en sede (enlace oculto por QR): sólo en el navegador, guarda el pase en el teléfono.
    '/jornadas-2026/registro/**': { ssr: false },
    // «Nosotros» pasó a «Organización».
    '/nosotros': { redirect: { to: '/organizacion', statusCode: 301 } },
    // El directorio de profesionales pasó a ser el directorio médico (buscador con fichas).
    '/directorio/profesionales': { redirect: { to: '/medicos', statusCode: 301 } },
  },

  // Sesión: cookie sellada httpOnly (nuxt-auth-utils). maxAge = vida máxima absoluta;
  // la inactividad se controla en server/middleware/02.sesion.ts.
  runtimeConfig: {
    // Clave del enlace secreto /acceso/<clave> que muestra el inicio de sesión (NUXT_CLAVE_ACCESO,
    // 24+ caracteres). Vacía = puerta desactivada (desarrollo). Ver server/utils/puerta.ts.
    claveAcceso: '',
    session: {
      name: 'feacomech-sesion',
      password: '', // NUXT_SESSION_PASSWORD
      maxAge: 60 * 60 * 12,
      // En producción sólo por HTTPS. En desarrollo se permite HTTP para probar desde un
      // teléfono en la red local; "localhost" ya es seguro.
      cookie: { sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
    },
    public: {
      // Dirección pública del sitio para enlaces absolutos (imágenes al compartir, sitemap).
      // NUXT_PUBLIC_URL_PUBLICA; si falta, en el servidor se usa NUXT_URL_PUBLICA (nunca la petición).
      urlPublica: '',
    },
  },

  // Dependencias que Vite empaqueta al arrancar (si las descubre a mitad del uso, recarga
  // y la página en curso falla con "useHead() was called without provide context").
  vite: {
    optimizeDeps: {
      include: ['zod', 'date-fns', '@date-fns/tz', '@vueuse/core'],
    },
  },

  nitro: {
    rollupConfig: {
      plugins: [
        {
          // El cliente generado por Prisma 7 hace `fileURLToPath(import.meta.url)` para
          // definir __dirname; al empaquetar, Nitro sustituye import.meta.url por
          // "file:///_entry.js", que en Windows no es una ruta válida y tumba el servidor.
          // Con el adaptador pg el motor va incrustado (wasm base64) y no usa __dirname.
          name: 'feacomech:prisma-dirname',
          transform(code: string, id: string) {
            if (!id.replaceAll('\\', '/').includes('/server/generated/prisma/')) return null
            const sinDirname = code.replace(/^globalThis\['__dirname'\] = .*$/m, '')
            return sinDirname === code ? null : { code: sinDirname, map: null }
          },
        },
      ],
    },
  },

  // Transición suave entre páginas con la View Transitions API (estilos en main.css).
  // Los navegadores sin soporte navegan normal; se respeta "reducir movimiento".
  experimental: {
    viewTransition: true,
  },

  typescript: {
    strict: true,
  },
})
