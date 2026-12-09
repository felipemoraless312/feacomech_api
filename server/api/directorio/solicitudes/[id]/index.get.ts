import { detalleSolicitud } from '~~/server/services/registro-directorio'

export default defineEventHandler(async (event) => {
  const { ambito } = await requirePermiso(event, 'registro.revisar')
  return detalleSolicitud(idDeRuta(event), ambito)
})
