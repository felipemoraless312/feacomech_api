import { encolarSchema } from '~~/shared/envio-constancias'
import { encolar } from '~~/server/services/envio-constancias'

/** Pone en cola de envío a ciertas personas, o a todas las pendientes / con error. */
export default defineEventHandler(async (event) => {
  const { ctx } = await requireGestionJornadas(event)
  const sel = await leerCuerpo(event, encolarSchema)
  const r = await encolar(sel)
  await auditar(prisma, ctx, { accion: 'CREAR', entidad: 'EnvioConstancia', entidadId: 'cola', despues: { tipo: sel.tipo, ...('estado' in sel ? { estado: sel.estado } : { correos: sel.correos.length }), encolados: r.encolados } })
  return r
})
