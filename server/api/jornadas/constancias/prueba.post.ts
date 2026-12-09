import { pruebaSchema } from '~~/shared/envio-constancias'
import { enviarPrueba } from '~~/server/services/envio-constancias'

/** Manda a `para` el correo que recibiría `correo` (asunto con «[Prueba]»). */
export default defineEventHandler(async (event) => {
  const { ctx } = await requireGestionJornadas(event)
  exigirFrecuencia(`prueba-constancias:${ctx.usuarioId}`, 20, 60 * 60_000)
  const { correo, para, tipo } = await leerCuerpo(event, pruebaSchema)
  return enviarPrueba(correo, para, tipo)
})
