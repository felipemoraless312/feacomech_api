import { huellaDe } from '~~/server/services/muro-jornadas'
import { reportarResena } from '~~/server/services/resenas'

/** Un visitante reporta una opinión; con varios reportes se oculta hasta que la Federación decida. */
export default defineEventHandler((event) => {
  exigirFrecuencia(`resenas:${contextoDe(event).ip}`, 20, 60_000)
  return reportarResena(idDeRuta(event), huellaDe(event))
})
