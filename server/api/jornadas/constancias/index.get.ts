import { filtroEnvioSchema } from '~~/shared/envio-constancias'
import { listarEnvios } from '~~/server/services/envio-constancias'

/** Destinatarios de las constancias de las Jornadas con su estado de envío. */
export default defineEventHandler(async (event) => {
  await requireGestionJornadas(event)
  return listarEnvios(leerQuery(event, filtroEnvioSchema))
})
