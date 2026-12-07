import { solicitudesDirectorioQuery } from '~~/shared/schemas/registro-directorio-admin'
import { listarSolicitudes } from '~~/server/services/registro-directorio'

export default defineEventHandler(async (event) => {
  await requirePermiso(event, 'profesional.validar')
  return listarSolicitudes(leerQuery(event, solicitudesDirectorioQuery))
})
