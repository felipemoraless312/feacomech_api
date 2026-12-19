import { MAX_BYTES_FACHADA } from '~~/shared/schemas/directorio-medico'
import { guardarArchivo, IMAGENES } from '~~/server/utils/almacen'

/**
 * Sube la foto de la fachada de un consultorio (multipart, campo "fachada"). Queda restringida
 * y sin consultorio hasta que el médico guarda su ficha con ella; ahí se publica.
 */
export default defineEventHandler(async (event) => {
  const { usuario } = await requireUsuarioActivo(event)
  exigirFrecuencia(`fachada:${usuario.id}`, 20, 60 * 60_000)

  const largo = Number(getRequestHeader(event, 'content-length') ?? 0)
  if (largo > MAX_BYTES_FACHADA + 64 * 1024) throw createError({ statusCode: 413, message: 'La foto supera el máximo de 2 MB' })

  const partes = await readMultipartFormData(event)
  const f = partes?.find(p => p.name === 'fachada' && p.filename)
  if (!f) throw createError({ statusCode: 400, message: 'Adjunte una imagen' })
  const a = await guardarArchivo(prisma, { datos: f.data, nombreOriginal: 'fachada-consultorio.jpg', permitidos: IMAGENES, maxBytes: MAX_BYTES_FACHADA, visibilidad: 'RESTRINGIDO', subidoPorId: usuario.id })
  return { id: a.id }
})
