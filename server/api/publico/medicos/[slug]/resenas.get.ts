import { resenasPublicasQuery } from '~~/shared/schemas/resenas'
import { resenasDeMedico } from '~~/server/services/resenas'

/** Opiniones publicadas de los pacientes sobre un médico del directorio, con su resumen. */
export default defineEventHandler((event) => {
  exigirFrecuencia(`medicos:${contextoDe(event).ip}`, 120, 60_000)
  const slug = getRouterParam(event, 'slug') ?? ''
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) throw createError({ statusCode: 404, message: 'No encontramos a este médico en el directorio' })
  const q = leerQuery(event, resenasPublicasQuery)
  return resenasDeMedico(slug, q.pagina, q.porPagina)
})
