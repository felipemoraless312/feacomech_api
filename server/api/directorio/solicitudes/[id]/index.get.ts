import { detalleSolicitud } from '~~/server/services/registro-directorio'

export default defineEventHandler(async (event) => {
  await requirePermiso(event, 'profesional.validar')
  return detalleSolicitud(idDeRuta(event))
})
