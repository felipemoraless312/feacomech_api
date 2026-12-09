import { vistoBuenoColegio } from '~~/server/services/registro-directorio'

/** La presidencia del colegio confirma al médico y la solicitud pasa a la Federación. */
export default defineEventHandler(async (event) => {
  const { usuario, ambito } = await requirePermiso(event, 'registro.revisar')
  await vistoBuenoColegio(idDeRuta(event), ambito, { ...contextoDe(event, usuario.id), usuarioId: usuario.id })
  return { ok: true }
})
