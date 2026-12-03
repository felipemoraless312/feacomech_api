// Envío en segundo plano de las constancias en cola: uno cada PAUSA_ENTRE_CORREOS_MS.
// No manda nada si el servidor no tiene NUXT_ENVIO_CONSTANCIAS=activo (ver envio-constancias.ts).
import { PAUSA_ENTRE_CORREOS_MS } from '~~/shared/envio-constancias'
import { procesarSiguiente, recuperarInterrumpidos } from '~~/server/services/envio-constancias'

export default defineNitroPlugin((nitroApp) => {
  if (process.env.VITEST || import.meta.prerender) return

  let ocupado = false
  const turno = async () => {
    if (ocupado) return
    ocupado = true
    try {
      await procesarSiguiente()
    }
    catch (e) {
      console.error('[envío de constancias]', (e as Error).message)
    }
    finally {
      ocupado = false
    }
  }

  recuperarInterrumpidos().catch(() => {})
  const reloj = setInterval(turno, PAUSA_ENTRE_CORREOS_MS)
  nitroApp.hooks.hook('close', () => clearInterval(reloj))
})
