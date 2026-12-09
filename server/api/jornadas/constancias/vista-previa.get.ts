import { vistaPreviaSchema } from '~~/shared/envio-constancias'
import { vistaPrevia } from '~~/server/services/envio-constancias'

/** HTML del correo que recibiría una persona (con todas sus constancias o sólo las de un tipo). */
export default defineEventHandler(async (event) => {
  await requireGestionJornadas(event)
  const { correo, tipo } = leerQuery(event, vistaPreviaSchema)
  return vistaPrevia(correo, tipo)
})
