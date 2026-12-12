import { confirmarResenaSchema } from '~~/shared/schemas/resenas'
import { confirmarResena } from '~~/server/services/resenas'

/** Enlace del correo: confirma y publica la opinión del paciente. */
export default defineEventHandler(async (event) => {
  exigirFrecuencia(`resenas:${contextoDe(event).ip}`, 20, 60_000)
  return confirmarResena((await leerCuerpo(event, confirmarResenaSchema)).token)
})
