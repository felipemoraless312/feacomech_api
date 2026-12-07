// Ubicar una dirección de Chiapas en el mapa (formulario de registro del directorio médico).
// Se consulta Nominatim (OpenStreetMap) desde el servidor: la política de seguridad del sitio no
// deja al navegador conectarse a otros dominios. La búsqueda se limita al recuadro de Chiapas y
// se intenta de lo más preciso a lo más general: calle → colonia → municipio. Las respuestas se
// guardan en memoria un día (las mismas direcciones se repiten y Nominatim pide no abusar).
import { CHIAPAS } from '../../shared/schemas/directorio-medico'

export type Precision = 'calle' | 'colonia' | 'municipio'
export interface Ubicacion { lat: number, lng: number, precision: Precision }

const URL_NOMINATIM = 'https://nominatim.openstreetmap.org/search'
const AGENTE = 'FEACOMECH-directorio/1.0 (+https://feacomech.com)'
const DIA = 24 * 60 * 60_000
const cache = new Map<string, { valor: [number, number] | null, vence: number }>()

async function buscar(params: Record<string, string>): Promise<[number, number] | null> {
  const consulta = new URLSearchParams({
    format: 'jsonv2', limit: '1', countrycodes: 'mx', 'accept-language': 'es', bounded: '1',
    viewbox: `${CHIAPAS.oeste},${CHIAPAS.norte},${CHIAPAS.este},${CHIAPAS.sur}`,
    ...params,
  })
  const clave = consulta.toString()
  const previa = cache.get(clave)
  if (previa && previa.vence > Date.now()) return previa.valor
  let valor: [number, number] | null = null
  try {
    const r = await fetch(`${URL_NOMINATIM}?${clave}`, { headers: { 'User-Agent': AGENTE }, signal: AbortSignal.timeout(8000) })
    if (r.ok) {
      const [p] = await r.json() as { lat: string, lon: string }[]
      if (p) valor = [Number(p.lat), Number(p.lon)]
    }
  }
  catch { /* sin red o sin respuesta: se intenta el siguiente nivel */ }
  if (cache.size > 2000) cache.clear()
  cache.set(clave, { valor, vence: Date.now() + DIA })
  return valor
}

export async function ubicarDireccion(d: { municipio: string, colonia?: string, calle?: string }): Promise<Ubicacion | null> {
  const intentos: [Precision, Record<string, string>][] = []
  if (d.calle) intentos.push(['calle', { street: d.calle, city: d.municipio, state: 'Chiapas', country: 'México' }])
  if (d.calle && d.colonia) intentos.push(['calle', { q: `${d.calle}, ${d.colonia}, ${d.municipio}, Chiapas` }])
  if (d.colonia) intentos.push(['colonia', { q: `${d.colonia}, ${d.municipio}, Chiapas` }])
  intentos.push(['municipio', { city: d.municipio, state: 'Chiapas', country: 'México' }])
  intentos.push(['municipio', { q: `${d.municipio}, Chiapas, México` }])
  for (const [precision, params] of intentos) {
    const p = await buscar(params)
    if (p) return { lat: p[0], lng: p[1], precision }
  }
  return null
}
