import { editarNombresSchema } from '~~/shared/envio-constancias'
import { editarNombres } from '~~/server/services/envio-constancias'

/** Corrige el nombre impreso en una o varias constancias. */
export default defineEventHandler(async (event) => {
  const { ctx } = await requireGestionJornadas(event)
  const { cambios } = await leerCuerpo(event, editarNombresSchema)
  return editarNombres(cambios, ctx)
})
