import QRCode from 'qrcode'
import { qrIesch, type TipoParticipacion } from '~~/shared/constancias-jornadas'
import { constanciaPorCodigo } from '~~/server/services/participaciones'
import { urlPublica } from '~~/server/utils/correo'

const svg = (url: string) => QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1d1d1b', light: '#ffffff' } })

/**
 * Constancia de las Jornadas por su código (el mismo del QR), con el QR de verificación y,
 * si el diseño oficial lo trae para ese tipo, el QR del IESCH.
 */
export default defineEventHandler(async (event) => {
  const { ip } = contextoDe(event)
  exigirFrecuencia(`constancia-jornadas:${ip}`, 60, 10 * 60_000)
  const c = await constanciaPorCodigo(getRouterParam(event, 'codigo') ?? '')
  const url = urlPublica(`/jornadas-2026/constancia/${c.codigo}`)
  const iesch = qrIesch(c.tipo as TipoParticipacion, c.detalle)
  return { ...c, url, qr: await svg(url), qrIesch: iesch ? await svg(iesch) : null }
})
