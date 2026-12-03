import { z } from 'zod'
import { vistaPrevia } from '~~/server/services/envio-constancias'

/** HTML del correo que recibiría una persona. */
export default defineEventHandler(async (event) => {
  await requireGestionJornadas(event)
  const { correo } = leerQuery(event, z.object({ correo: z.string().trim().toLowerCase().email().max(200) }))
  return vistaPrevia(correo)
})
