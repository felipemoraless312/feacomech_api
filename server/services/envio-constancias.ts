// Envío por correo de las constancias de las Jornadas.
//
// Destinatarios: cada correo con al menos una constancia vigente (asistencia generada desde el
// registro, o participación cargada: talleres, ponencias…). Un solo correo por persona con
// todas sus constancias. El estado de cada envío vive en EnvioConstancia; sin renglón = sin enviar.
//
// Envío por tipo: con un tipo elegido (p. ej. EVALUADOR) la lista muestra sólo a quien tiene ese
// tipo y el correo lleva sólo esas constancias; las demás de la persona siguen como estaban. Los
// folios enviados se acumulan, así cada tipo sabe si ya salió.
//
// Los correos se mandan en segundo plano (plugin envio-constancias), uno cada pocos segundos,
// y SÓLO si el servidor tiene NUXT_ENVIO_CONSTANCIAS=activo y el SMTP configurado. Así el panel
// se puede preparar y revisar (nombres, lista) sin que salga ningún correo.
import { createError } from 'h3'
import { JORNADAS_2026 } from '../../shared/jornadas2026'
import { PARTICIPACION, type TipoParticipacion } from '../../shared/constancias-jornadas'
import { PAUSA_ENTRE_CORREOS_MS, type EstadoEnvio, type TipoEnvio } from '../../shared/envio-constancias'
import { prisma } from '../utils/prisma'
import { enviarCorreoConDetalle, plantillaCorreo, smtpConfigurado, urlPublica, type Correo, type Firma } from '../utils/correo'
import { firmaInstitucional } from '../utils/firma-correo'
import { auditar, type ContextoAuditoria } from '../utils/auditoria'
import { codigoAsistencia } from './participaciones'

const EVENTO = JORNADAS_2026.slug
const NOMBRE_EVENTO = 'Jornadas Médicas FEACOMECH 2026 & Simposio de Dermatología'
const PREFIJO_ASISTENCIA = 'JAA-26-'

/** El envío real necesita el interruptor del servidor y el SMTP. */
export const envioActivo = () => process.env.NUXT_ENVIO_CONSTANCIAS === 'activo'

const normalizar = (c: string) => c.toLowerCase().replace(/\s/g, '')

export interface ConstanciaDestinatario {
  origen: 'REGISTRO' | 'PARTICIPACION'
  id: string
  folio: string
  codigo: string
  tipo: TipoParticipacion
  nombre: string
  detalle: string | null
}

export interface Destinatario {
  correo: string
  nombre: string
  constancias: ConstanciaDestinatario[]
}

// --- Destinatarios --------------------------------------------------------------------------

/**
 * Todas las personas con constancia, agrupadas por correo. Mismas reglas que la búsqueda
 * pública: asistencia sólo con ingreso en sede; una de asistente cargada a mano reemplaza
 * a la generada; las revocadas no se envían.
 */
async function destinatarios(soloCorreo?: string): Promise<Map<string, Destinatario>> {
  const [registros, participaciones] = await Promise.all([
    // Todos (con y sin ingreso): el folio es la posición en el orden de registro.
    prisma.registroAsistente.findMany({
      where: { eventoSlug: EVENTO },
      orderBy: [{ creadoEn: 'asc' }, { id: 'asc' }],
      select: { id: true, nombre: true, correo: true, _count: { select: { ingresos: true } } },
    }),
    prisma.participacionEvento.findMany({
      where: { eventoSlug: EVENTO, correo: soloCorreo ? { equals: soloCorreo, mode: 'insensitive' } : { not: null }, revocadaEn: null },
      orderBy: [{ tipo: 'asc' }, { folio: 'asc' }],
      select: { id: true, folio: true, codigo: true, tipo: true, nombre: true, correo: true, detalle: true },
    }),
  ])

  const mapa = new Map<string, Destinatario>()
  const de = (correo: string, nombre: string) => {
    let d = mapa.get(correo)
    if (!d) mapa.set(correo, (d = { correo, nombre, constancias: [] }))
    return d
  }

  const conAsistenteCargada = new Set(participaciones.filter(p => p.tipo === 'ASISTENTE').map(p => normalizar(p.correo!)))
  registros.forEach((r, i) => {
    const correo = normalizar(r.correo)
    if (!r._count.ingresos || conAsistenteCargada.has(correo) || (soloCorreo && correo !== soloCorreo)) return
    de(correo, r.nombre).constancias.push({
      origen: 'REGISTRO', id: r.id, folio: `${PREFIJO_ASISTENCIA}${String(i + 1).padStart(4, '0')}`,
      codigo: codigoAsistencia(r.id), tipo: 'ASISTENTE', nombre: r.nombre, detalle: null,
    })
  })
  for (const p of participaciones) {
    const correo = normalizar(p.correo!)
    de(correo, p.nombre).constancias.push({ origen: 'PARTICIPACION', id: p.id, folio: p.folio, codigo: p.codigo, tipo: p.tipo as TipoParticipacion, nombre: p.nombre, detalle: p.detalle })
  }
  // La asistencia primero; el nombre del saludo, el de la primera constancia.
  for (const d of mapa.values()) {
    d.constancias.sort((a, b) => Number(b.tipo === 'ASISTENTE') - Number(a.tipo === 'ASISTENTE'))
    d.nombre = d.constancias[0]!.nombre
  }
  return mapa
}

/** La persona sólo con las constancias de ese tipo (null si no tiene ninguna). */
function delTipo(d: Destinatario, tipo: TipoEnvio): Destinatario | null {
  if (tipo === 'TODOS') return d
  const constancias = d.constancias.filter(c => c.tipo === tipo)
  return constancias.length ? { ...d, nombre: constancias[0]!.nombre, constancias } : null
}

/** Destinatarios de la vista: todos, o sólo quien tiene constancias de ese tipo (sólo con ésas). */
async function destinatariosDe(tipo: TipoEnvio, soloCorreo?: string) {
  const mapa = new Map<string, Destinatario>()
  for (const [c, d] of await destinatarios(soloCorreo)) {
    const f = delTipo(d, tipo)
    if (f) mapa.set(c, f)
  }
  return mapa
}

interface Envio { estado: string, folios: string[], tipo: string | null }

/**
 * Estado de una persona en la vista de un tipo. La cola y los errores son del envío que se pidió
 * (sólo cuentan en la vista de ese tipo o en la de todos). Enviado = todos sus folios de la vista
 * ya salieron; si se le agregaron constancias después (p. ej. un cartel a quien ya recibió su
 * asistencia), las nuevas no han salido: cuenta como pendiente.
 */
function estadoEn(d: Destinatario, e: Envio | undefined, tipo: TipoEnvio): { estado: EstadoEnvio, nuevasSinEnviar: boolean } {
  if (!e) return { estado: 'PENDIENTE', nuevasSinEnviar: false }
  if (e.estado !== 'ENVIADO' && (tipo === 'TODOS' || !e.tipo || e.tipo === tipo)) return { estado: e.estado as EstadoEnvio, nuevasSinEnviar: false }
  const faltan = d.constancias.some(c => !e.folios.includes(c.folio))
  return faltan ? { estado: 'PENDIENTE', nuevasSinEnviar: e.folios.length > 0 } : { estado: 'ENVIADO', nuevasSinEnviar: false }
}

export async function listarEnvios(filtro: { q: string, estado: 'TODOS' | EstadoEnvio, tipo: TipoEnvio }) {
  const [completos, envios] = await Promise.all([
    destinatarios(),
    prisma.envioConstancia.findMany({ where: { eventoSlug: EVENTO } }),
  ])
  const porCorreo = new Map(envios.map(e => [e.correo, e]))

  // Cuántas personas tienen cada tipo (para el filtro).
  const tipos: Partial<Record<TipoEnvio, number>> = { TODOS: completos.size }
  for (const d of completos.values()) {
    for (const t of new Set(d.constancias.map(c => c.tipo))) tipos[t] = (tipos[t] ?? 0) + 1
  }

  const todos = [...completos.values()].map(d => delTipo(d, filtro.tipo)).filter(d => !!d).map((d) => {
    const e = porCorreo.get(d.correo)
    return {
      ...d,
      ...estadoEn(d, e, filtro.tipo),
      error: e?.error ?? null,
      intentos: e?.intentos ?? 0,
      enviadoEn: e?.enviadoEn ?? null,
      foliosEnviados: e?.folios ?? [],
    }
  })

  const resumen = { total: todos.length, PENDIENTE: 0, EN_COLA: 0, ENVIANDO: 0, ENVIADO: 0, ERROR: 0, constancias: 0 }
  for (const t of todos) {
    resumen[t.estado]++
    resumen.constancias += t.constancias.length
  }

  const q = filtro.q.toLowerCase()
  const lista = todos
    .filter(t => filtro.estado === 'TODOS' || t.estado === filtro.estado || (filtro.estado === 'EN_COLA' && t.estado === 'ENVIANDO'))
    .filter(t => !q || t.correo.includes(q) || t.constancias.some(c => c.nombre.toLowerCase().includes(q) || c.folio.toLowerCase().includes(q)))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  return {
    resumen,
    tipos,
    lista,
    envioActivo: envioActivo(),
    smtp: smtpConfigurado(),
    pausaSegundos: PAUSA_ENTRE_CORREOS_MS / 1000,
  }
}
export type EnviosDto = Awaited<ReturnType<typeof listarEnvios>>
export type DestinatarioDto = EnviosDto['lista'][number]

// --- Cola ----------------------------------------------------------------------------------

/** Pone en cola: correos concretos o todos los de un estado, con todas sus constancias o sólo las de un tipo. */
export async function encolar(sel: ({ correos: string[] } | { estado: 'PENDIENTE' | 'ERROR' }) & { tipo: TipoEnvio }) {
  const [mapa, envios] = await Promise.all([
    destinatariosDe(sel.tipo),
    prisma.envioConstancia.findMany({ where: { eventoSlug: EVENTO }, select: { correo: true, estado: true, folios: true, tipo: true } }),
  ])
  const porCorreo = new Map(envios.map(e => [e.correo, e]))
  let correos: string[]
  if ('correos' in sel) {
    correos = sel.correos.map(normalizar).filter(c => mapa.has(c))
  }
  else {
    correos = [...mapa.entries()].filter(([c, d]) => estadoEn(d, porCorreo.get(c), sel.tipo).estado === sel.estado).map(([c]) => c)
  }
  // Lo que está saliendo en este momento no se toca.
  correos = correos.filter(c => porCorreo.get(c)?.estado !== 'ENVIANDO')
  const ahora = new Date()
  const tipo = sel.tipo === 'TODOS' ? null : sel.tipo
  for (const correo of correos) {
    await prisma.envioConstancia.upsert({
      where: { eventoSlug_correo: { eventoSlug: EVENTO, correo } },
      create: { eventoSlug: EVENTO, correo, estado: 'EN_COLA', encoladoEn: ahora, tipo },
      update: { estado: 'EN_COLA', encoladoEn: ahora, error: null, tipo },
    })
  }
  return { encolados: correos.length }
}

/** Saca de la cola (todos o algunos): lo ya enviado antes vuelve a «Enviado», lo demás a «Sin enviar». */
export async function cancelarCola(correos?: string[]) {
  const where = { eventoSlug: EVENTO, estado: 'EN_COLA' as const, ...(correos?.length ? { correo: { in: correos.map(normalizar) } } : {}) }
  const [a, b] = await prisma.$transaction([
    prisma.envioConstancia.updateMany({ where: { ...where, enviadoEn: { not: null } }, data: { estado: 'ENVIADO', encoladoEn: null, tipo: null } }),
    prisma.envioConstancia.deleteMany({ where: { ...where, enviadoEn: null, intentos: 0 } }),
  ])
  // Los que fallaron alguna vez y se volvieron a encolar regresan a «Con error».
  const c = await prisma.envioConstancia.updateMany({ where, data: { estado: 'ERROR', encoladoEn: null } })
  return { cancelados: a.count + b.count + c.count }
}

/** Si el servidor se reinició a media entrega, lo que quedó «enviando» vuelve a la cola. */
export async function recuperarInterrumpidos() {
  await prisma.envioConstancia.updateMany({ where: { estado: 'ENVIANDO' }, data: { estado: 'EN_COLA' } })
}

/** Envía el siguiente de la cola. Devuelve false si no había nada que enviar. */
export async function procesarSiguiente(): Promise<boolean> {
  if (!envioActivo() || !smtpConfigurado()) return false
  const siguiente = await prisma.envioConstancia.findFirst({ where: { estado: 'EN_COLA' }, orderBy: { encoladoEn: 'asc' } })
  if (!siguiente) return false
  const tomado = await prisma.envioConstancia.updateMany({ where: { id: siguiente.id, estado: 'EN_COLA' }, data: { estado: 'ENVIANDO' } })
  if (!tomado.count) return true

  const tipo = (siguiente.tipo ?? 'TODOS') as TipoEnvio
  const d = (await destinatariosDe(tipo, siguiente.correo)).get(siguiente.correo)
  if (!d?.constancias.length) {
    const error = tipo === 'TODOS' ? 'Ya no tiene constancias vigentes con este correo.' : 'Ya no tiene constancias vigentes de este tipo con este correo.'
    await prisma.envioConstancia.update({ where: { id: siguiente.id }, data: { estado: 'ERROR', error, intentos: { increment: 1 } } })
    return true
  }
  const r = await enviarCorreoConDetalle(correoConstancias(d, await firmaInstitucional()))
  await prisma.envioConstancia.update({
    where: { id: siguiente.id },
    data: r.ok
      ? { estado: 'ENVIADO', enviadoEn: new Date(), error: null, folios: [...new Set([...siguiente.folios, ...d.constancias.map(c => c.folio)])], intentos: { increment: 1 }, encoladoEn: null, tipo: null }
      : { estado: 'ERROR', error: r.error.slice(0, 500), intentos: { increment: 1 }, encoladoEn: null },
  })
  return true
}

/** Correo de prueba: las constancias de una persona, enviadas a otra dirección. No cambia su estado. */
export async function enviarPrueba(correo: string, para: string, tipo: TipoEnvio = 'TODOS') {
  if (!smtpConfigurado()) throw createError({ statusCode: 409, message: 'El correo saliente (SMTP) no está configurado en el servidor.' })
  const d = (await destinatariosDe(tipo, normalizar(correo))).get(normalizar(correo))
  if (!d) throw createError({ statusCode: 404, message: 'Ese correo no tiene constancias.' })
  const c = correoConstancias(d, await firmaInstitucional())
  const r = await enviarCorreoConDetalle({ ...c, para, asunto: `[Prueba] ${c.asunto}` })
  if (!r.ok) throw createError({ statusCode: 502, message: `No se pudo enviar: ${r.error}` })
  return { ok: true }
}

// --- Nombres --------------------------------------------------------------------------------

/** Corrige el nombre de una o varias constancias (como aparecerá impreso). */
export async function editarNombres(cambios: { origen: 'REGISTRO' | 'PARTICIPACION', id: string, nombre: string }[], ctx: ContextoAuditoria) {
  await prisma.$transaction(async (tx) => {
    for (const c of cambios) {
      const nombre = c.nombre.replace(/\s+/g, ' ').trim()
      if (c.origen === 'REGISTRO') {
        const antes = await tx.registroAsistente.findFirst({ where: { id: c.id, eventoSlug: EVENTO }, select: { nombre: true } })
        if (!antes) throw createError({ statusCode: 404, message: 'Registro no encontrado' })
        if (antes.nombre === nombre) continue
        await tx.registroAsistente.update({ where: { id: c.id }, data: { nombre } })
        await auditar(tx, ctx, { accion: 'ACTUALIZAR', entidad: 'RegistroAsistente.nombre', entidadId: c.id, antes, despues: { nombre } })
      }
      else {
        const antes = await tx.participacionEvento.findFirst({ where: { id: c.id, eventoSlug: EVENTO }, select: { nombre: true } })
        if (!antes) throw createError({ statusCode: 404, message: 'Constancia no encontrada' })
        if (antes.nombre === nombre) continue
        await tx.participacionEvento.update({ where: { id: c.id }, data: { nombre } })
        await auditar(tx, ctx, { accion: 'ACTUALIZAR', entidad: 'ParticipacionEvento.nombre', entidadId: c.id, antes, despues: { nombre } })
      }
    }
  })
  return { ok: true }
}

// --- Correo ---------------------------------------------------------------------------------

const escapar = (s: string) => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[ch]!)
/** «karla pérez montes» → «Karla Pérez Montes» (sólo para el saludo). */
const nombrePropio = (n: string) => n.toLocaleLowerCase('es-MX').replace(/(^|[\s-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toLocaleUpperCase('es-MX'))

export function correoConstancias(d: Destinatario, firma?: Firma): Correo {
  const una = d.constancias.length === 1
  // Un cartel con varios autores llega a un solo correo: cada renglón dice a nombre de quién es.
  const variosNombres = new Set(d.constancias.map(c => c.nombre.trim().toLowerCase())).size > 1
  const items = d.constancias.map(c => ({
    nombre: variosNombres ? c.nombre : null,
    tipo: c.tipo === 'ASISTENTE' ? 'Asistencia' : PARTICIPACION[c.tipo].etiqueta,
    titulo: c.tipo === 'ASISTENTE' ? NOMBRE_EVENTO : (c.detalle ?? NOMBRE_EVENTO),
    folio: c.folio,
    url: urlPublica(`/jornadas-2026/constancia/${c.codigo}`),
  }))
  const MARCA = '@@LISTA@@'
  const base = plantillaCorreo({
    titulo: una ? 'Constancia de participación' : 'Constancias de participación',
    saludo: `Estimado(a) ${nombrePropio(d.nombre)}:`,
    parrafos: [
      `Agradecemos su participación en las ${NOMBRE_EVENTO}, celebradas del 26 al 28 de noviembre en el Centro de Convenciones Polyforum, Chiapas.`,
      una
        ? 'Su constancia ya está disponible. Puede consultarla, descargarla en PDF e imprimirla; el código QR que incluye permite validar su autenticidad.'
        : 'A continuación encontrará sus constancias. Puede consultarlas, descargarlas en PDF e imprimirlas; el código QR de cada una permite validar su autenticidad.',
      MARCA,
    ],
    boton: una
      ? { texto: 'Descargar mi constancia en PDF', url: `${items[0]!.url}?descargar=1` }
      : { texto: 'Ver todas mis constancias', url: urlPublica(`/jornadas-2026/constancias?q=${encodeURIComponent(d.correo)}`) },
    firma,
  })

  const filas = items.map((k, i) => `
    <tr><td style="padding:14px 16px;${i ? 'border-top:1px solid #e5e5ea;' : ''}">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="vertical-align:middle">
          <div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#b5703a">${escapar(k.tipo)}</div>
          <div style="font-size:15px;font-weight:600;color:#1d1d1f;line-height:1.35;margin:2px 0">${escapar(k.titulo)}</div>
          <div style="font-size:12px;color:#6e6e73">${k.nombre ? `A nombre de ${escapar(k.nombre)} · ` : ''}Folio ${escapar(k.folio)}</div>
        </td>
        <td style="vertical-align:middle;text-align:right;padding-left:12px;white-space:nowrap">
          <a href="${escapar(k.url)}" style="color:#402858;font-size:13px;font-weight:600;text-decoration:none">Ver&nbsp;constancia&nbsp;›</a>
        </td>
      </tr></table>
    </td></tr>`).join('')
  const lista = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px;border:1px solid #e5e5ea;border-radius:6px;border-collapse:separate;background:#faf9fc">${filas}</table>`

  return {
    para: d.correo,
    asunto: `${una ? 'Constancia' : 'Constancias'} de participación | ${NOMBRE_EVENTO}`,
    html: base.html.replace(new RegExp(`<p[^>]*>${MARCA}</p>`), lista),
    texto: base.texto.replace(MARCA, items.map(k => `• ${k.tipo}: ${k.titulo} (${k.nombre ? `a nombre de ${k.nombre}, ` : ''}folio ${k.folio})\n  ${k.url}`).join('\n')),
  }
}

/** Vista previa del correo de una persona (para revisarlo en el panel). */
export async function vistaPrevia(correo: string, tipo: TipoEnvio = 'TODOS') {
  const d = (await destinatariosDe(tipo, normalizar(correo))).get(normalizar(correo))
  if (!d) throw createError({ statusCode: 404, message: 'Ese correo no tiene constancias.' })
  const c = correoConstancias(d, await firmaInstitucional())
  return { asunto: c.asunto, html: c.html }
}
