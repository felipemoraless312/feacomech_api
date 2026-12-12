import { z } from 'zod'
import { seccionDirectorio } from '~~/server/services/directorio-medico'

const slug = z.string().trim().regex(/^[a-z0-9-]{1,80}$/).optional()
const query = z.object({ especialidad: slug, municipio: slug }).refine(q => q.especialidad || q.municipio)

/** Página de una especialidad y/o un municipio del directorio médico (/medicos/especialidad/…, /medicos/municipio/…). */
export default defineEventHandler((event) => {
  exigirFrecuencia(`medicos:${contextoDe(event).ip}`, 120, 60_000)
  return seccionDirectorio(leerQuery(event, query))
})
