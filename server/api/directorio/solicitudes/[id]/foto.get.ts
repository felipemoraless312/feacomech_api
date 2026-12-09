import { fotoSolicitud } from '~~/server/services/registro-directorio'

/** Foto enviada con la solicitud (restringida hasta que se aprueba). */
export default defineEventHandler(async (event) => {
  const { ambito } = await requirePermiso(event, 'registro.revisar')
  const f = await fotoSolicitud(idDeRuta(event), ambito)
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
