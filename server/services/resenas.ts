// Reseñas de pacientes en el directorio médico.
//
//   - Cualquier paciente puede opinar, pero la reseña sólo se publica cuando confirma su correo
//     con el enlace que le llega (48 h). Una reseña por correo y médico: si vuelve a escribir,
//     la nueva reemplaza a la anterior y se publica al confirmarla.
//   - El correo nunca se publica; de quien escribe sólo se guarda una huella irreversible.
//   - Campo trampa, tiempo mínimo de llenado, límites por persona, correo y médico, y el mismo
//     filtro de groserías del muro; además, sin enlaces, correos ni teléfonos en el comentario.
//   - Cualquier visitante puede reportar una reseña: con REPORTES_PARA_REVISAR se oculta sola
//     hasta que la Federación la vuelve a publicar o la retira (permiso resena.moderar).
import { createHash, randomBytes } from 'node:crypto'
import { createError } from 'h3'
import type { z } from 'zod'
import { REPORTES_PARA_REVISAR, SEGUNDOS_MINIMOS_RESENA, type moderarResenaSchema, type nuevaResenaSchema, type resenasModeracionQuery } from '../../shared/schemas/resenas'
import { auditar, type ContextoAuditoria } from '../utils/auditoria'
import { enviarCorreo, plantillaCorreo, urlPublica } from '../utils/correo'
import { firmaInstitucional } from '../utils/firma-correo'
import { permitirIntento } from '../utils/frecuencia'
import { prisma } from '../utils/prisma'
import { PUBLICO } from './directorio-medico'

const HORA = 60 * 60_000
const VIGENCIA_ENLACE_MS = 48 * HORA
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
const nombreDe = (u: { nombre: string, apellidoPaterno: string, apellidoMaterno: string | null }) =>
  [u.nombre, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(' ')
const demasiadas = () => createError({ statusCode: 429, message: 'Recibimos muchas opiniones desde aquí. Inténtelo más tarde.' })

async function medicoPublico(slug: string) {
  const u = await prisma.usuario.findFirst({
    where: { AND: [PUBLICO, { perfil: { is: { slug } } }] },
    select: { id: true, email: true, nombre: true, apellidoPaterno: true, apellidoMaterno: true, perfil: { select: { slug: true } } },
  })
  if (!u) throw createError({ statusCode: 404, message: 'No encontramos a este médico en el directorio' })
  return u
}

// -----------------------------------------------------------------------------
//  Paciente
// -----------------------------------------------------------------------------

/** Guarda la opinión sin publicar y envía el enlace para confirmarla. */
export async function crearResena(slug: string, d: z.output<typeof nuevaResenaSchema>, huella: string) {
  // Robots: el campo trampa se responde como si todo fuera bien, sin guardar nada.
  if (d.sitioWeb) return { ok: true }
  if (Date.now() - d.abiertoEn < SEGUNDOS_MINIMOS_RESENA * 1000) {
    throw createError({ statusCode: 400, message: 'Tómese unos segundos para revisar su opinión antes de enviarla.' })
  }
  const medico = await medicoPublico(slug)
  if (medico.email.toLowerCase() === d.correo) throw createError({ statusCode: 400, message: 'Un médico no puede opinar sobre sí mismo.' })
  if (!permitirIntento(`resena:huella:${huella}`, 6, HORA) || !permitirIntento(`resena:correo:${d.correo}`, 5, 24 * HORA)
    || !permitirIntento(`resena:medico:${medico.id}`, 40, HORA)) throw demasiadas()

  const antes = await prisma.resenaMedico.findUnique({ where: { medicoId_correo: { medicoId: medico.id, correo: d.correo } }, select: { estado: true } })
  if (antes?.estado === 'RETIRADA') throw createError({ statusCode: 409, message: 'Ya no es posible publicar otra opinión sobre este médico con este correo.' })
  if (antes?.estado === 'EN_REVISION') throw createError({ statusCode: 409, message: 'Su opinión anterior sobre este médico está en revisión por la Federación; podrá escribir otra cuando termine.' })

  const token = randomBytes(32).toString('base64url')
  const datos = {
    nombre: d.nombre, calificacion: d.calificacion, trato: d.trato, puntualidad: d.puntualidad, claridad: d.claridad,
    comentario: d.comentario, huella, tokenHash: hashToken(token), expiraEn: new Date(Date.now() + VIGENCIA_ENLACE_MS),
  }
  // Si ya tenía una, la nueva la reemplaza y se publica al confirmar el correo.
  await prisma.resenaMedico.upsert({
    where: { medicoId_correo: { medicoId: medico.id, correo: d.correo } },
    create: { medicoId: medico.id, correo: d.correo, ...datos },
    update: { ...datos, estado: 'SIN_CONFIRMAR', reportes: 0, confirmadaEn: null },
  })

  const nombreMedico = nombreDe(medico)
  await enviarCorreo({
    para: d.correo,
    asunto: `Confirme su opinión sobre ${nombreMedico}`,
    ...plantillaCorreo({
      firma: await firmaInstitucional(),
      titulo: 'Confirme su opinión',
      saludo: `Hola, ${d.nombre}:`,
      parrafos: [
        `Gracias por compartir su experiencia con ${nombreMedico} en el directorio médico de la FEACOMECH.`,
        'Para publicarla, confirme que este correo es suyo con el botón de abajo. El enlace vale 48 horas. Su correo no se publica.',
        'Si usted no escribió esta opinión, ignore este mensaje: no se publicará nada.',
      ],
      boton: { texto: 'Confirmar y publicar mi opinión', url: urlPublica(`/medicos/opinion?t=${encodeURIComponent(token)}`) },
    }),
  })
  return { ok: true }
}

/** El paciente abrió el enlace del correo: la opinión se publica. */
export async function confirmarResena(token: string) {
  const r = await prisma.resenaMedico.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, estado: true, expiraEn: true, medico: { select: { nombre: true, apellidoPaterno: true, apellidoMaterno: true, perfil: { select: { slug: true } } } } },
  })
  if (!r) throw createError({ statusCode: 404, message: 'Este enlace ya se usó o no es válido.' })
  if (r.expiraEn && r.expiraEn < new Date()) throw createError({ statusCode: 410, message: 'El enlace venció. Escriba su opinión de nuevo desde la ficha del médico.' })
  if (r.estado === 'RETIRADA' || r.estado === 'EN_REVISION') throw createError({ statusCode: 409, message: 'Esta opinión está en revisión por la Federación.' })
  await prisma.resenaMedico.update({
    where: { id: r.id },
    data: { estado: 'PUBLICADA', confirmadaEn: new Date(), tokenHash: null, expiraEn: null },
  })
  return { medico: { nombre: nombreDe(r.medico), slug: r.medico.perfil?.slug ?? null } }
}

/** Promedio y número de opiniones publicadas de varios médicos (para el listado). */
export async function resumenResenas(medicoIds: string[]) {
  if (!medicoIds.length) return new Map<string, { promedio: number, total: number }>()
  const filas = await prisma.resenaMedico.groupBy({
    by: ['medicoId'],
    where: { medicoId: { in: medicoIds }, estado: 'PUBLICADA' },
    _avg: { calificacion: true },
    _count: { _all: true },
  })
  return new Map(filas.map(f => [f.medicoId, { promedio: Math.round((f._avg.calificacion ?? 0) * 10) / 10, total: f._count._all }]))
}

const redondear = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10)

/** Opiniones publicadas de un médico, con el resumen (promedio, reparto de estrellas y aspectos). */
export async function resenasDeMedico(slug: string, pagina: number, porPagina: number) {
  const { id } = await medicoPublico(slug)
  const donde = { medicoId: id, estado: 'PUBLICADA' as const }
  const [agregado, reparto, datos] = await Promise.all([
    prisma.resenaMedico.aggregate({ where: donde, _avg: { calificacion: true, trato: true, puntualidad: true, claridad: true }, _count: { _all: true } }),
    prisma.resenaMedico.groupBy({ by: ['calificacion'], where: donde, _count: { _all: true } }),
    prisma.resenaMedico.findMany({
      where: donde,
      orderBy: { confirmadaEn: 'desc' },
      skip: (pagina - 1) * porPagina,
      take: porPagina,
      select: { id: true, nombre: true, calificacion: true, trato: true, puntualidad: true, claridad: true, comentario: true, confirmadaEn: true },
    }),
  ])
  return {
    resumen: {
      total: agregado._count._all,
      promedio: redondear(agregado._avg.calificacion),
      aspectos: { trato: redondear(agregado._avg.trato), puntualidad: redondear(agregado._avg.puntualidad), claridad: redondear(agregado._avg.claridad) },
      /** Opiniones con 5, 4, 3, 2 y 1 estrellas. */
      reparto: [5, 4, 3, 2, 1].map(n => ({ estrellas: n, total: reparto.find(r => r.calificacion === n)?._count._all ?? 0 })),
    },
    pagina,
    porPagina,
    datos: datos.map(({ confirmadaEn, ...r }) => ({ ...r, fecha: confirmadaEn })),
  }
}
export type ResenasMedicoDto = Awaited<ReturnType<typeof resenasDeMedico>>

/** Un visitante reporta una opinión (una vez al día por persona y opinión). */
export async function reportarResena(id: string, huella: string) {
  if (!permitirIntento(`resena:rep:${huella}:${id}`, 1, 24 * HORA) || !permitirIntento(`resena:rep:${huella}`, 20, HORA)) return { ok: true }
  const r = await prisma.resenaMedico.updateMany({ where: { id, estado: 'PUBLICADA' }, data: { reportes: { increment: 1 } } })
  if (r.count) await prisma.resenaMedico.updateMany({ where: { id, estado: 'PUBLICADA', reportes: { gte: REPORTES_PARA_REVISAR } }, data: { estado: 'EN_REVISION' } })
  return { ok: true }
}

// -----------------------------------------------------------------------------
//  Federación
// -----------------------------------------------------------------------------

export async function resenasModeracion(q: z.output<typeof resenasModeracionQuery>) {
  const where = q.estado === 'REPORTADAS'
    ? { estado: 'PUBLICADA' as const, reportes: { gt: 0 } }
    : { estado: q.estado }
  const [total, filas] = await Promise.all([
    prisma.resenaMedico.count({ where }),
    prisma.resenaMedico.findMany({
      where,
      orderBy: [{ reportes: 'desc' }, { actualizadoEn: 'desc' }],
      skip: (q.pagina - 1) * q.porPagina,
      take: q.porPagina,
      select: {
        id: true, nombre: true, correo: true, calificacion: true, trato: true, puntualidad: true, claridad: true, comentario: true,
        estado: true, reportes: true, confirmadaEn: true, creadaEn: true, revisadaEn: true, motivoRetiro: true,
        medico: { select: { nombre: true, apellidoPaterno: true, apellidoMaterno: true, perfil: { select: { slug: true } } } },
        revisadaPor: { select: { nombre: true, apellidoPaterno: true } },
      },
    }),
  ])
  const pendientes = await prisma.resenaMedico.count({ where: { estado: 'EN_REVISION' } })
  return {
    total,
    pagina: q.pagina,
    porPagina: q.porPagina,
    /** Opiniones ocultas por reportes, esperando decisión (para el aviso del menú). */
    pendientes,
    datos: filas.map(({ medico, revisadaPor, ...r }) => ({
      ...r,
      medico: { nombre: nombreDe(medico), slug: medico.perfil?.slug ?? null },
      revisadaPor: revisadaPor ? `${revisadaPor.nombre} ${revisadaPor.apellidoPaterno}` : null,
    })),
  }
}
export type ResenasModeracionDto = Awaited<ReturnType<typeof resenasModeracion>>

/** Vuelve a publicar una opinión reportada (y borra sus reportes) o la retira con motivo. */
export async function moderarResena(id: string, d: z.output<typeof moderarResenaSchema>, ctx: ContextoAuditoria & { usuarioId: string }) {
  return prisma.$transaction(async (tx) => {
    const antes = await tx.resenaMedico.findUnique({ where: { id }, select: { estado: true, reportes: true, comentario: true, calificacion: true } })
    if (!antes || antes.estado === 'SIN_CONFIRMAR') throw createError({ statusCode: 404, message: 'Opinión no encontrada' })
    const data = d.accion === 'publicar'
      ? { estado: 'PUBLICADA' as const, reportes: 0, motivoRetiro: null }
      : { estado: 'RETIRADA' as const, motivoRetiro: d.motivo }
    await tx.resenaMedico.update({ where: { id }, data: { ...data, revisadaPorId: ctx.usuarioId, revisadaEn: new Date() } })
    await auditar(tx, ctx, {
      accion: d.accion === 'publicar' ? 'VALIDAR' : 'RECHAZAR',
      entidad: 'ResenaMedico',
      entidadId: id,
      antes,
      despues: data,
      motivo: d.accion === 'retirar' ? d.motivo : null,
    })
    return { ok: true }
  })
}
