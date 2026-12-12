import { moderarResenaSchema } from '~~/shared/schemas/resenas'
import { moderarResena } from '~~/server/services/resenas'

/** Vuelve a publicar una opinión reportada o la retira con motivo. */
export default defineEventHandler(async (event) => {
  const { usuario, ctx } = await requirePermiso(event, 'resena.moderar')
  return moderarResena(idDeRuta(event), await leerCuerpo(event, moderarResenaSchema), { ...ctx, usuarioId: usuario.id })
})
