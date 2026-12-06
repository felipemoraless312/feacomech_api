// Cabeceras de seguridad para todas las respuestas.
const CSP = [
  'default-src \'self\'',
  'script-src \'self\' \'unsafe-inline\'',
  'style-src \'self\' \'unsafe-inline\'',
  'img-src \'self\' data: blob: https:',
  'font-src \'self\' data:',
  'connect-src \'self\'',
  'media-src \'self\' blob:',
  'worker-src \'self\' blob:',
  'frame-src \'self\' https://www.google.com https://maps.google.com https://www.openstreetmap.org',
  'object-src \'none\'',
  'base-uri \'self\'',
  'form-action \'self\'',
  'frame-ancestors \'none\'',
  'upgrade-insecure-requests',
].join('; ')

export default defineEventHandler((event) => {
  setResponseHeaders(event, {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
  })
  // Política de contenido de las páginas (los archivos y la API ponen la suya): sólo scripts,
  // estilos y conexiones del propio sitio; mapas de Google y OpenStreetMap como únicos marcos
  // externos; nadie puede incrustar el sitio. 'unsafe-inline' lo exigen los scripts y estilos
  // en línea que genera Nuxt. En desarrollo no se aplica (recarga en caliente).
  if (!import.meta.dev && !event.path.startsWith('/api/')) {
    setResponseHeader(event, 'Content-Security-Policy', CSP)
  }
  // Nada que dependa de la sesión debe quedar en caché de navegador o proxy.
  if (event.path.startsWith('/api/') || event.path.startsWith('/plataforma') || event.path.startsWith('/imprimir') || event.path.startsWith('/acceso')) {
    setResponseHeader(event, 'Cache-Control', 'no-store')
  }
  // La plataforma no se anuncia en robots.txt (sería señalarla): se excluye de buscadores aquí.
  if (event.path.startsWith('/plataforma') || event.path.startsWith('/imprimir') || event.path.startsWith('/acceso')) {
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow, noarchive')
  }
  // Registro en sede de las Jornadas: enlace oculto (QR), fuera de buscadores y cachés.
  if (event.path.startsWith('/jornadas-2026/registro')) {
    setResponseHeaders(event, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' })
  }
})
