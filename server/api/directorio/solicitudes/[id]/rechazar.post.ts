import { motivoSchema } from '~~/shared/schemas/comunes'
import { rechazarSolicitud } from '~~/server/services/registro-directorio'

export default defineEventHandler(async (event) => {
  const { usuario, ambito } = await requirePermiso(event, 'registro.revisar')
  const { motivo } = await leerCuerpo(event, motivoSchema)
  await rechazarSolicitud(idDeRuta(event), motivo, ambito, { ...contextoDe(event, usuario.id), usuarioId: usuario.id })
  return { ok: true }
})
