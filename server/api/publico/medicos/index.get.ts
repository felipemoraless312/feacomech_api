import { buscarMedicosQuery } from '~~/shared/schemas/directorio-medico'
import { buscarMedicos } from '~~/server/services/directorio-medico'

/** Buscador público del directorio médico. */
export default defineEventHandler((event) => {
  exigirFrecuencia(`medicos:${contextoDe(event).ip}`, 120, 60_000)
  return buscarMedicos(leerQuery(event, buscarMedicosQuery))
})
