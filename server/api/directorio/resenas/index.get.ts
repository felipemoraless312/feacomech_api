import { resenasModeracionQuery } from '~~/shared/schemas/resenas'
import { resenasModeracion } from '~~/server/services/resenas'

/** Opiniones de pacientes para la Federación: en revisión, reportadas, publicadas o retiradas. */
export default defineEventHandler(async (event) => {
  await requirePermiso(event, 'resena.moderar')
  return resenasModeracion(leerQuery(event, resenasModeracionQuery))
})
