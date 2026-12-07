import { aprobarSolicitud } from '~~/server/services/registro-directorio'

export default defineEventHandler(async (event) => {
  const { usuario } = await requirePermiso(event, 'profesional.validar')
  return aprobarSolicitud(idDeRuta(event), { ...contextoDe(event, usuario.id), usuarioId: usuario.id })
})
