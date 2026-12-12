import { nuevaResenaSchema } from '~~/shared/schemas/resenas'
import { huellaDe } from '~~/server/services/muro-jornadas'
import { crearResena } from '~~/server/services/resenas'

/** Un paciente escribe su opinión; se publica cuando confirma su correo. */
export default defineEventHandler(async (event) => {
  exigirFrecuencia(`resenas:${contextoDe(event).ip}`, 20, 60_000)
  const slug = getRouterParam(event, 'slug') ?? ''
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) throw createError({ statusCode: 404, message: 'No encontramos a este médico en el directorio' })
  return crearResena(slug, await leerCuerpo(event, nuevaResenaSchema), huellaDe(event))
})
