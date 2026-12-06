import { fichaMedico } from '~~/server/services/directorio-medico'

/** Ficha pública de un médico del directorio. */
export default defineEventHandler((event) => {
  exigirFrecuencia(`medicos:${contextoDe(event).ip}`, 120, 60_000)
  const slug = getRouterParam(event, 'slug') ?? ''
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) throw createError({ statusCode: 404, message: 'No encontramos a este médico en el directorio' })
  return fichaMedico(slug)
})
