import { z } from 'zod'
import { paginacion } from './comunes'

export const ESTADOS_SOLICITUD_DIRECTORIO = ['PENDIENTE', 'VALIDADA_COLEGIO', 'APROBADA', 'RECHAZADA'] as const

/**
 * Vistas de la bandeja. «Por revisar» y «En espera» dependen de quién la ve:
 *   colegio    – por revisar: las pendientes de su colegio; en espera: las que ya envió a la Federación.
 *   Federación – por revisar: las que ya filtró el colegio (o sin colegio); en espera: las que siguen en el colegio.
 */
export const VISTAS_SOLICITUD_DIRECTORIO = ['POR_REVISAR', 'EN_ESPERA', 'APROBADA', 'RECHAZADA', 'TODAS'] as const
export type VistaSolicitudDirectorio = (typeof VISTAS_SOLICITUD_DIRECTORIO)[number]

export const solicitudesDirectorioQuery = z.object({
  vista: z.enum(VISTAS_SOLICITUD_DIRECTORIO).default('POR_REVISAR'),
  q: z.string().trim().max(80).optional(),
  ...paginacion,
})
