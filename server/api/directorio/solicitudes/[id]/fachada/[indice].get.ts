import { MAX_CONSULTORIOS } from '~~/shared/schemas/directorio-medico'
import { fachadaSolicitud } from '~~/server/services/registro-directorio'

/** Foto de la fachada de un consultorio de la solicitud (restringida hasta que se aprueba). */
export default defineEventHandler(async (event) => {
  const { ambito } = await requirePermiso(event, 'registro.revisar')
  const indice = Number(getRouterParam(event, 'indice'))
  if (!Number.isInteger(indice) || indice < 0 || indice >= MAX_CONSULTORIOS) throw createError({ statusCode: 404, message: 'No encontrado' })
  const f = await fachadaSolicitud(idDeRuta(event), indice, ambito)
  const datos = await leerArchivo(f.ruta).catch(() => {
    throw createError({ statusCode: 404, message: 'No encontrado' })
  })
  setResponseHeaders(event, {
    'content-type': f.mime,
    'content-disposition': 'inline',
    'content-security-policy': 'default-src \'none\'; img-src \'self\'; sandbox',
    'cache-control': 'private, max-age=600',
  })
  return datos
})
