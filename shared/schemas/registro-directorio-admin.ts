import { z } from 'zod'
import { paginacion } from './comunes'

export const ESTADOS_SOLICITUD_DIRECTORIO = ['PENDIENTE', 'APROBADA', 'RECHAZADA'] as const

export const solicitudesDirectorioQuery = z.object({
  estado: z.enum(ESTADOS_SOLICITUD_DIRECTORIO).optional(),
  q: z.string().trim().max(80).optional(),
  ...paginacion,
})
