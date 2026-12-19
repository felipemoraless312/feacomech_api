import { MAX_BYTES_FOTO_REGISTRO, registroDirectorioSchema } from '~~/shared/schemas/registro-directorio'
import { MAX_BYTES_FACHADA, MAX_CONSULTORIOS } from '~~/shared/schemas/directorio-medico'
import { enviarSolicitud } from '~~/server/services/registro-directorio'

/**
 * Solicitud de alta en el directorio médico: multipart con "datos" (JSON) y, opcionales, "foto"
 * (la del médico) y "fachada0", "fachada1"… (la de cada consultorio, por su posición).
 */
export default defineEventHandler(async (event) => {
  const { ip } = contextoDe(event)
  exigirFrecuencia(`registro-directorio:${ip}`, 6, 60 * 60_000)
  const largo = Number(getRequestHeader(event, 'content-length') ?? 0)
  if (!largo || largo > MAX_BYTES_FOTO_REGISTRO + MAX_CONSULTORIOS * MAX_BYTES_FACHADA + 128 * 1024) {
    throw createError({ statusCode: 413, message: 'Las fotos son demasiado grandes' })
  }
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
  const fachadas = datos.consultorios.map((_, i) => partes.find(p => p.name === `fachada${i}`)?.data ?? null)
  await enviarSolicitud(datos, foto, fachadas, ip ?? null)
  return { ok: true }
})
