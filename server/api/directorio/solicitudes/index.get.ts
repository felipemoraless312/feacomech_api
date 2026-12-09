import { solicitudesDirectorioQuery } from '~~/shared/schemas/registro-directorio-admin'
import { listarSolicitudes } from '~~/server/services/registro-directorio'

/** Bandeja del registro de médicos: la del colegio (sus integrantes) o la de la Federación. */
export default defineEventHandler(async (event) => {
  const { ambito } = await requirePermiso(event, 'registro.revisar')
  return listarSolicitudes(leerQuery(event, solicitudesDirectorioQuery), ambito)
})
