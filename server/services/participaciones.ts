// Constancias de participación en las Jornadas: búsqueda pública por correo o folio y
// consulta por código (QR). Los participantes no necesitan cuenta en la plataforma.
//
// Dos orígenes:
//  - ParticipacionEvento: constancias cargadas una por una (talleres, ponentes, coordinadores…).
//  - Asistencia: NO se guardan. Se generan al momento para cada persona del registro de
//    asistentes que marcó su ingreso en sede al menos un día. Su folio (JAA-26-NNNN) es el
//    orden de registro, y su código es el id del registro con una firma HMAC de la clave de
//    sesión: se verifica sin tabla y no se puede inventar. Si la clave cambia, los QR anteriores
//    dejan de validar (basta volver a abrir la constancia).
import { createHmac, timingSafeEqual } from 'node:crypto'
import { createError } from 'h3'
import { prisma } from '../utils/prisma'

const FOLIO = /^[A-Z0-9]{2,8}-\d{2}-\d{4}$/i
const PREFIJO_ASISTENCIA = 'JAA-26-'
/** Fecha de emisión de las constancias de asistencia: el último día de las Jornadas. */
const EMISION_ASISTENCIA = new Date('2026-11-28T18:00:00-06:00')

export interface ConstanciaJornadaResumen {
  codigo: string
  folio: string
  tipo: string
  nombre: string
  detalle: string | null
  revocada: boolean
}

// --- Asistencia generada desde el registro -----------------------------------------------

function firma(registroId: string): string {
  const secreto = process.env.NUXT_SESSION_PASSWORD
  if (!secreto) throw createError({ statusCode: 503, message: 'Constancias no disponibles' })
  return createHmac('sha256', secreto).update(`constancia-asistencia:${registroId}`).digest('base64url').slice(0, 22)
}

/** Código del QR: id del registro (sin guiones) + firma. 54 caracteres de [A-Za-z0-9_-]. */
export const codigoAsistencia = (registroId: string) => `${registroId.replace(/-/g, '')}${firma(registroId)}`

/** Id del registro si el código es una constancia de asistencia bien firmada; si no, null. */
function registroDeCodigo(codigo: string): string | null {
  const m = /^([0-9a-f]{32})([A-Za-z0-9_-]{22})$/.exec(codigo)
  if (!m) return null
  const h = m[1]!
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
  const esperada = Buffer.from(firma(id))
  const recibida = Buffer.from(m[2]!)
  return esperada.length === recibida.length && timingSafeEqual(esperada, recibida) ? id : null
}

/** Folio = posición en el orden de registro del evento (estable: el registro ya cerró). */
async function folioAsistencia(eventoSlug: string, r: { id: string, creadoEn: Date }) {
  const antes = await prisma.registroAsistente.count({
    where: { eventoSlug, OR: [{ creadoEn: { lt: r.creadoEn } }, { creadoEn: r.creadoEn, id: { lt: r.id } }] },
  })
  return `${PREFIJO_ASISTENCIA}${String(antes + 1).padStart(4, '0')}`
}

const conIngreso = { ingresos: { some: {} } }

async function asistenciaPorCorreo(eventoSlug: string, correo: string): Promise<ConstanciaJornadaResumen[]> {
  const r = await prisma.registroAsistente.findFirst({
    where: { eventoSlug, correo: correo.toLowerCase().replace(/\s/g, ''), ...conIngreso },
    select: { id: true, nombre: true, creadoEn: true },
  })
  if (!r) return []
  return [{ codigo: codigoAsistencia(r.id), folio: await folioAsistencia(eventoSlug, r), tipo: 'ASISTENTE', nombre: r.nombre, detalle: null, revocada: false }]
}

async function asistenciaPorFolio(eventoSlug: string, folio: string): Promise<ConstanciaJornadaResumen[]> {
  if (!folio.startsWith(PREFIJO_ASISTENCIA)) return []
  const n = Number(folio.slice(PREFIJO_ASISTENCIA.length))
  if (!n) return []
  const [r] = await prisma.registroAsistente.findMany({
    where: { eventoSlug },
    orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }],
    skip: n - 1,
    take: 1,
    select: { id: true, nombre: true, _count: { select: { ingresos: true } } },
  })
  if (!r || !r._count.ingresos) return []
  return [{ codigo: codigoAsistencia(r.id), folio, tipo: 'ASISTENTE', nombre: r.nombre, detalle: null, revocada: false }]
}

// --- Búsqueda y consulta ------------------------------------------------------------------

/**
 * Busca por correo exacto (sin distinguir mayúsculas) o por folio exacto.
 * Nunca hace búsquedas parciales: así no se pueden listar participantes ajenos.
 */
export async function buscarConstancias(eventoSlug: string, consulta: string): Promise<ConstanciaJornadaResumen[]> {
  const q = consulta.trim()
  const esFolio = FOLIO.test(q)
  const esCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)
  if (!esFolio && !esCorreo) {
    throw createError({ statusCode: 400, message: 'Escriba el correo con el que se registró o el folio de su constancia.' })
  }
  const [asistencia, filas] = await Promise.all([
    esFolio ? asistenciaPorFolio(eventoSlug, q.toUpperCase()) : asistenciaPorCorreo(eventoSlug, q),
    prisma.participacionEvento.findMany({
      where: {
        eventoSlug,
        ...(esFolio ? { folio: q.toUpperCase() } : { correo: { equals: q, mode: 'insensitive' } }),
      },
      orderBy: [{ tipo: 'asc' }, { folio: 'asc' }],
      select: { codigo: true, folio: true, tipo: true, nombre: true, detalle: true, revocadaEn: true },
    }),
  ])
  // Si alguna vez se cargó a mano una constancia de asistente, ésa manda sobre la generada.
  const generada = filas.some(f => f.tipo === 'ASISTENTE') ? [] : asistencia
  return [...generada, ...filas.map(f => ({ codigo: f.codigo, folio: f.folio, tipo: f.tipo, nombre: f.nombre, detalle: f.detalle, revocada: !!f.revocadaEn }))]
}

/** Constancia completa para mostrar, imprimir o verificar (el código del QR es secreto y no adivinable). */
export async function constanciaPorCodigo(codigo: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(codigo)) throw createError({ statusCode: 404, message: 'Constancia no encontrada' })

  const registroId = registroDeCodigo(codigo)
  if (registroId) {
    const r = await prisma.registroAsistente.findFirst({
      where: { id: registroId, ...conIngreso },
      select: { id: true, nombre: true, eventoSlug: true, creadoEn: true },
    })
    if (!r) throw createError({ statusCode: 404, message: 'Constancia no encontrada' })
    return {
      codigo,
      folio: await folioAsistencia(r.eventoSlug, r),
      tipo: 'ASISTENTE' as const,
      nombre: r.nombre,
      detalle: null,
      horas: null,
      eventoSlug: r.eventoSlug,
      emitidaEn: EMISION_ASISTENCIA,
      revocadaEn: null,
      motivoRevocacion: null,
    }
  }

  const c = await prisma.participacionEvento.findUnique({
    where: { codigo },
    select: { codigo: true, folio: true, tipo: true, nombre: true, detalle: true, horas: true, eventoSlug: true, emitidaEn: true, revocadaEn: true, motivoRevocacion: true },
  })
  if (!c) throw createError({ statusCode: 404, message: 'Constancia no encontrada' })
  return c
}
