import { z } from 'zod'
import { prisma } from '~~/server/utils/prisma'
import { ubicarDireccion } from '~~/server/services/geocodificacion'

/** Coordenadas aproximadas de una dirección de Chiapas (municipio obligatorio). */
export default defineEventHandler(async (event) => {
  const { ip } = contextoDe(event)
  exigirFrecuencia(`ubicar:${ip}`, 40, 10 * 60_000)
  const q = leerQuery(event, z.object({
    municipioId: z.uuid(),
    colonia: z.string().trim().max(120).optional(),
    calle: z.string().trim().max(200).optional(),
  }))
  const m = await prisma.municipio.findUnique({ where: { id: q.municipioId }, select: { nombre: true } })
  if (!m) throw createError({ statusCode: 400, message: 'Municipio no válido' })
  return { ubicacion: await ubicarDireccion({ municipio: m.nombre, colonia: q.colonia || undefined, calle: q.calle || undefined }) }
})
