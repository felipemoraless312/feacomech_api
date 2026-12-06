import { fichaMedicaSchema } from '../../../shared/schemas/directorio-medico'
import { guardarMiFicha } from '../../services/directorio-medico'

export default defineEventHandler(async (event) => {
  const { usuario, ctx } = await requireUsuarioActivo(event)
  const datos = await leerCuerpo(event, fichaMedicaSchema)
  return guardarMiFicha(usuario.id, datos, ctx)
})
