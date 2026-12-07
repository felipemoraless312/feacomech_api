import { MAX_BYTES_FOTO_REGISTRO, registroDirectorioSchema } from '~~/shared/schemas/registro-directorio'
import { enviarSolicitud } from '~~/server/services/registro-directorio'

/** Solicitud de alta en el directorio médico: multipart con "datos" (JSON) y, opcional, "foto". */
export default defineEventHandler(async (event) => {
  const { ip } = contextoDe(event)
  exigirFrecuencia(`registro-directorio:${ip}`, 6, 60 * 60_000)
  const largo = Number(getRequestHeader(event, 'content-length') ?? 0)
  if (!largo || largo > MAX_BYTES_FOTO_REGISTRO + 128 * 1024) throw createError({ statusCode: 413, message: 'La foto es demasiado grande' })
  const partes = (await readMultipartFormData(event)) ?? []
  let crudo: unknown
  try {
    crudo = JSON.parse(partes.find(p => p.name === 'datos')?.data.toString('utf8') ?? '')
  }
  catch {
    throw createError({ statusCode: 400, message: 'Datos no válidos' })
  }
  const datos = validar(registroDirectorioSchema, crudo)
  const foto = partes.find(p => p.name === 'foto')?.data ?? null
  await enviarSolicitud(datos, foto, ip ?? null)
  return { ok: true }
})
