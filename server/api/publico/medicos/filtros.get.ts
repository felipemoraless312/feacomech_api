import { filtrosDirectorio } from '~~/server/services/directorio-medico'

/** Especialidades y municipios con médicos publicados, para los filtros del buscador. */
export default defineEventHandler((event) => {
  exigirFrecuencia(`medicos:${contextoDe(event).ip}`, 120, 60_000)
  return filtrosDirectorio()
})
