import { z } from 'zod'
import { opcional, paginacion, requerido, telefono } from './comunes'

export const MAX_CONSULTORIOS = 3

/** Recuadro de Chiapas (con margen): las ubicaciones de consultorio deben caer dentro. */
export const CHIAPAS = { sur: 14.1, norte: 18.0, oeste: -94.4, este: -90.2, centro: [16.55, -92.55] as [number, number] }
const enChiapas = (lat: number, lng: number) => lat >= CHIAPAS.sur && lat <= CHIAPAS.norte && lng >= CHIAPAS.oeste && lng <= CHIAPAS.este
const coordenada = z.number().finite().optional().nullable().transform(v => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : null))
export const MAX_SERVICIOS = 20

/** Foto de la fachada del consultorio: el navegador la reduce a JPEG de este lado mayor antes de subirla. */
export const LADO_FACHADA = 1600
export const MAX_BYTES_FACHADA = 2 * 1024 * 1024

/** Sitio web propio del médico o de su clínica (opcional). */
export const sitioWebSchema = z.string().trim().max(300).optional().nullable()
  .transform(v => (v ? v : null))
  .refine(v => !v || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(v), 'Escriba la dirección completa, iniciando con https://')

/** Consultorio que el médico publica en su ficha del directorio médico. */
export const consultorioSchema = z.object({
  nombre: opcional(120),
  direccion: requerido(200),
  colonia: opcional(120),
  codigoPostal: z.string().trim().optional().nullable()
    .transform(v => (v ? v : null))
    .refine(v => !v || /^\d{5}$/.test(v), 'El código postal tiene 5 dígitos'),
  municipioId: z.uuid('Elija el municipio'),
  telefono,
  whatsapp: telefono,
  horario: opcional(300),
  mapaUrl: z.string().trim().max(500).optional().nullable()
    .transform(v => (v ? v : null))
    .refine(v => !v || /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(v), 'Pegue un enlace de Google Maps'),
  latitud: coordenada,
  longitud: coordenada,
  /**
   * Foto de la fachada ya subida. El servidor sólo acepta la del propio médico (en el registro
   * público la pone él mismo con lo que se adjuntó, nunca la que mande el navegador).
   */
  fachadaId: z.string().optional().nullable().transform(v => (v ? v : null))
    .refine(v => !v || z.uuid().safeParse(v).success, 'Foto no válida'),
}).refine(c => (c.latitud === null) === (c.longitud === null), { path: ['latitud'], message: 'Ubicación incompleta' })
  .refine(c => c.latitud === null || enChiapas(c.latitud, c.longitud!), { path: ['latitud'], message: 'La ubicación debe estar en Chiapas' })
export type ConsultorioInput = z.input<typeof consultorioSchema>

/** Lo que el médico edita de su ficha pública (los datos validados viven en «Mi perfil»). */
export const fichaMedicaSchema = z.object({
  semblanza: opcional(1500),
  /** Servicios y padecimientos, uno por renglón. */
  servicios: z.string().trim().max(2000).optional().nullable()
    .transform((v) => {
      const renglones = (v ?? '').split('\n').map(s => s.trim().replace(/^[-•·*]\s*/, '')).filter(Boolean)
      return renglones.length ? [...new Set(renglones)].join('\n') : null
    })
    .refine(v => !v || v.split('\n').length <= MAX_SERVICIOS, `Máximo ${MAX_SERVICIOS} servicios`)
    .refine(v => !v || v.split('\n').every(s => s.length <= 80), 'Cada servicio con un máximo de 80 caracteres'),
  sitioWeb: sitioWebSchema,
  consultorios: z.array(consultorioSchema).max(MAX_CONSULTORIOS, `Máximo ${MAX_CONSULTORIOS} consultorios`).default([]),
})
export type FichaMedicaInput = z.input<typeof fichaMedicaSchema>
export type FichaMedicaDatos = z.output<typeof fichaMedicaSchema>

/** Búsqueda pública del directorio médico. */
export const buscarMedicosQuery = z.object({
  q: z.string().trim().max(80).optional(),
  especialidadId: z.uuid().optional(),
  municipioId: z.uuid().optional(),
  /** «¿Qué le preocupa?» (shared/necesidades-salud.ts): especialidades o subespecialidades que lo atienden. */
  necesidad: z.string().trim().max(40).optional(),
  /** Ubicación del paciente: ordena por cercanía y muestra la distancia. */
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  ...paginacion,
  porPagina: z.coerce.number().int().min(1).max(48).default(18),
})

/** Coordenadas escritas en un enlace de Google Maps (…/@16.75,-93.11,17z o ?q=16.75,-93.11). */
export function coordenadasDeEnlace(url: string): [number, number] | null {
  // !3d…!4d… es el lugar marcado; @… es el centro de la vista (menos preciso).
  const m = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? url.match(/[@=](-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/)
  if (!m) return null
  const [lat, lng] = [Number(m[1]), Number(m[2])]
  return enChiapas(lat, lng) ? [lat, lng] : null
}

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanciaKm(a: [number, number], b: [number, number]): number {
  const rad = (g: number) => g * Math.PI / 180
  const dLat = rad(b[0] - a[0])
  const dLng = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

export const textoDistancia = (km: number) => (km < 1 ? `a ${Math.max(100, Math.round(km * 10) * 100)} m` : `a ${km < 10 ? km.toFixed(1) : Math.round(km)} km`)

/** Teléfono con lada internacional, sólo dígitos (México: 10 dígitos → 52…). */
function internacional(t: string): string {
  const d = t.replace(/\D/g, '')
  return d.length === 10 ? `52${d}` : d
}
export const enlaceTelefono = (t: string | null) => (t ? `tel:+${internacional(t)}` : undefined)
export const enlaceWhatsapp = (t: string | null, mensaje?: string) =>
  (t ? `https://wa.me/${internacional(t)}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}` : undefined)
