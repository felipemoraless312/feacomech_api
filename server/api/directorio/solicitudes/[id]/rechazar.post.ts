import { motivoSchema } from '~~/shared/schemas/comunes'
import { rechazarSolicitud } from '~~/server/services/registro-directorio'

export default defineEventHandler(async (event) => {
  const { usuario } = await requirePermiso(event, 'profesional.validar')
  const { motivo } = await leerCuerpo(event, motivoSchema)
  await rechazarSolicitud(idDeRuta(event), motivo, { ...contextoDe(event, usuario.id), usuarioId: usuario.id })
  return { ok: true }
})
