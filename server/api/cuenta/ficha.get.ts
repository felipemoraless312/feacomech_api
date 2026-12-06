import { obtenerMiFicha } from '../../services/directorio-medico'

export default defineEventHandler(async (event) => {
  const { usuario } = await requireUsuarioActivo(event)
  return obtenerMiFicha(usuario.id)
})
