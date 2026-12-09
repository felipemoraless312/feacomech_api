import { aprobarSolicitud } from '~~/server/services/registro-directorio'

/** Aprobación final de la Federación. */
export default defineEventHandler(async (event) => {
  const { usuario, ambito } = await requirePermiso(event, 'registro.revisar')
  return aprobarSolicitud(idDeRuta(event), ambito, { ...contextoDe(event, usuario.id), usuarioId: usuario.id })
})
