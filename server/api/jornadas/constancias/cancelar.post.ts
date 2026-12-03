import { cancelarSchema } from '~~/shared/envio-constancias'
import { cancelarCola } from '~~/server/services/envio-constancias'

/** Detiene el envío: saca de la cola a todos o a los correos indicados. */
export default defineEventHandler(async (event) => {
  const { ctx } = await requireGestionJornadas(event)
  const { correos } = await leerCuerpo(event, cancelarSchema)
  const r = await cancelarCola(correos)
  await auditar(prisma, ctx, { accion: 'ACTUALIZAR', entidad: 'EnvioConstancia', entidadId: 'cola', despues: { cancelados: r.cancelados } })
  return r
})
