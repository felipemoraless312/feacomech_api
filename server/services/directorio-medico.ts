// Directorio médico público (/medicos): buscador para pacientes y ficha de cada médico con sus
// consultorios. Cada médico captura su ficha en la plataforma; sólo se publica si autorizó
// aparecer en el directorio, la Federación validó su cédula y tiene una membresía activa.
// Nunca se publican correo, teléfono personal ni número de cédula.
import { createError } from 'h3'
import type { z } from 'zod'
import { Prisma } from '../generated/prisma/client'
import { distanciaKm, type buscarMedicosQuery, type FichaMedicaDatos } from '../../shared/schemas/directorio-medico'
import { slugPersona } from '../../shared/organizacion'
import { NECESIDADES_SALUD, necesidadPorId } from '../../shared/necesidades-salud'
import { auditar, type ContextoAuditoria } from '../utils/auditoria'
import { resumenResenas } from './resenas'
import { prisma, type Tx } from '../utils/prisma'

/** Cargo vigente en un órgano de la propia Federación (mesa directiva, consejo consultivo…). */
const CARGO_FEDERACION: Prisma.NombramientoWhereInput = { estado: 'VIGENTE', cargo: { organo: { organizacionId: null } } }

/**
 * Quiénes aparecen en el directorio médico: perfil validado y publicado, y afiliación a la
 * Federación por un colegio (membresía activa) o por un cargo vigente en ella.
 */
export const PUBLICO: Prisma.UsuarioWhereInput = {
  activo: true,
  perfil: { is: { publicarDirectorio: true, estadoValidacion: 'VALIDADO', slug: { not: null } } },
  OR: [
    { membresias: { some: { estado: 'ACTIVA' } } },
    { nombramientos: { some: CARGO_FEDERACION } },
    // Alta aprobada desde el formulario público de registro (/medicos/registro).
    { perfil: { is: { directorioAprobadoEn: { not: null } } } },
  ],
}

const SELECT_CONSULTORIO = {
  id: true, nombre: true, direccion: true, colonia: true, codigoPostal: true, telefono: true, whatsapp: true, horario: true, mapaUrl: true,
  latitud: true, longitud: true, fachadaId: true,
  municipio: { select: { id: true, nombre: true } },
} as const

const COLEGIOS = {
  where: { estado: 'ACTIVA' as const, organizacion: { publica: true, estadoAfiliacion: 'AFILIADA' as const } },
  select: { organizacion: { select: { nombre: true, siglas: true, slug: true } } },
}

const nombreDe = (u: { nombre: string, apellidoPaterno: string, apellidoMaterno: string | null }) =>
  [u.nombre, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(' ')

/**
 * Asigna la dirección de la ficha (/medicos/<slug>) si el perfil aún no tiene: el nombre completo
 * sin acentos; si ya existe, se agrega -2, -3…
 */
export async function asegurarSlug(tx: Tx, usuarioId: string) {
  const p = await tx.perfilProfesional.findUnique({
    where: { usuarioId },
    select: { slug: true, usuario: { select: { nombre: true, apellidoPaterno: true, apellidoMaterno: true } } },
  })
  if (!p || p.slug) return
  const base = slugPersona(nombreDe(p.usuario)) || 'medico'
  // Dos homónimos que guardan a la vez esperan su turno; el segundo ya ve la dirección del primero.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`slug-medico:${base}`}))`
  const ocupados = new Set((await tx.perfilProfesional.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map(x => x.slug))
  let slug = base
  for (let n = 2; ocupados.has(slug); n++) slug = `${base}-${n}`
  await tx.perfilProfesional.update({ where: { usuarioId }, data: { slug } })
}

/**
 * Ids que coinciden con el texto buscado, sin distinguir acentos ni mayúsculas: nombre,
 * especialidad, subespecialidad, servicios y semblanza.
 */
async function idsPorTexto(q: string): Promise<string[]> {
  const patron = `%${q.toLowerCase().replace(/[\\%_]/g, c => `\\${c}`)}%`
  const sa = (sql: Prisma.Sql) => Prisma.sql`translate(lower(${sql}), 'áàäâéèëêíìïîóòöôúùüûñ', 'aaaaeeeeiiiioooouuuun')`
  const filas = await prisma.$queryRaw<{ id: string }[]>`
    SELECT p."usuarioId"::text AS id
    FROM "PerfilProfesional" p
    JOIN "Usuario" u ON u."id" = p."usuarioId"
    LEFT JOIN "Especialidad" e ON e."id" = p."especialidadId"
    LEFT JOIN "Especialidad" s ON s."id" = p."subespecialidadId"
    WHERE p."publicarDirectorio" AND p."estadoValidacion" = 'VALIDADO'
      AND ${sa(Prisma.sql`concat_ws(' ', u."nombre", u."apellidoPaterno", u."apellidoMaterno", e."nombre", s."nombre", p."servicios", p."semblanza")`)}
          LIKE ${sa(Prisma.sql`${patron}`)}
    LIMIT 500`
  return filas.map(f => f.id)
}

/** Primer tramo de un texto, cortado en la última palabra completa. */
function resumir(t: string | null, max: number) {
  const limpio = t?.replace(/\s+/g, ' ').trim()
  if (!limpio) return null
  if (limpio.length <= max) return limpio
  return `${limpio.slice(0, limpio.lastIndexOf(' ', max))}…`
}

/**
 * Búsqueda del directorio. El directorio es pequeño (cientos de médicos), así que se leen todos
 * los que coinciden y se ordenan aquí: por cercanía si el paciente compartió su ubicación, o
 * alfabéticamente. Devuelve la página de la lista y todos los consultorios con ubicación para
 * el mapa.
 */
export async function buscarMedicos(q: z.output<typeof buscarMedicosQuery>) {
  const and: Prisma.UsuarioWhereInput[] = [PUBLICO]
  if (q.q) and.push({ id: { in: await idsPorTexto(q.q) } })
  if (q.especialidadId) and.push({ perfil: { is: { especialidadId: q.especialidadId } } })
  if (q.necesidad) {
    // Lo que le preocupa al paciente → especialidades o subespecialidades que lo atienden.
    const nombres = necesidadPorId(q.necesidad)?.especialidades ?? []
    and.push({ perfil: { is: { OR: [{ especialidad: { nombre: { in: nombres } } }, { subespecialidad: { nombre: { in: nombres } } }] } } })
  }
  if (q.municipioId) {
    and.push({ perfil: { is: { OR: [{ consultorios: { some: { municipioId: q.municipioId } } }, { municipioId: q.municipioId }] } } })
  }

  const filas = await prisma.usuario.findMany({
    where: { AND: and },
    orderBy: [{ apellidoPaterno: 'asc' }, { apellidoMaterno: 'asc' }, { nombre: 'asc' }],
    take: 2000,
    select: {
      id: true, nombre: true, apellidoPaterno: true, apellidoMaterno: true, profesion: true,
      perfil: {
        select: {
          slug: true, fotoId: true, servicios: true, sitioWeb: true, semblanza: true,
          especialidad: { select: { nombre: true } }, subespecialidad: { select: { nombre: true } },
          municipio: { select: { nombre: true } },
          consultorios: {
            orderBy: { orden: 'asc' },
            select: { id: true, nombre: true, direccion: true, colonia: true, horario: true, telefono: true, whatsapp: true, latitud: true, longitud: true, municipio: { select: { nombre: true } } },
          },
        },
      },
      membresias: COLEGIOS,
    },
  })

  const opiniones = await resumenResenas(filas.map(u => u.id))
  const yo: [number, number] | null = q.lat !== undefined && q.lng !== undefined ? [q.lat, q.lng] : null
  const medicos = filas.map((u) => {
    const p = u.perfil!
    const consultorios = p.consultorios.map(c => ({
      ...c,
      distanciaKm: yo && c.latitud !== null && c.longitud !== null ? distanciaKm(yo, [c.latitud, c.longitud]) : null,
    }))
    const conDistancia = consultorios.filter(c => c.distanciaKm !== null).sort((a, b) => a.distanciaKm! - b.distanciaKm!)
    const cercano = conDistancia[0] ?? null
    const contacto = (cercano && (cercano.telefono || cercano.whatsapp) ? cercano : null) ?? consultorios.find(c => c.telefono || c.whatsapp)
    const municipios = [...new Set(consultorios.map(c => c.municipio.nombre))]
    const especialidad = p.especialidad?.nombre ?? null
    const servicios = p.servicios?.split('\n').filter(Boolean) ?? []
    // Consultorio que se muestra al abrir la fila: el más cercano, el de contacto o el primero.
    const donde = cercano ?? contacto ?? consultorios[0] ?? null
    return {
      slug: p.slug!,
      nombre: nombreDe(u),
      fotoId: p.fotoId,
      profesion: u.profesion,
      especialidad,
      subespecialidad: p.subespecialidad?.nombre ?? null,
      municipios: municipios.length ? municipios : (p.municipio ? [p.municipio.nombre] : []),
      servicios: servicios.slice(0, 6),
      totalServicios: servicios.length,
      /** Inicio de la semblanza, para presentar al médico en la fila abierta. */
      presentacion: resumir(p.semblanza, 220),
      consultorio: donde ? { nombre: donde.nombre, direccion: [donde.direccion, donde.colonia && `Col. ${donde.colonia}`].filter(Boolean).join(', '), municipio: donde.municipio.nombre, horario: donde.horario } : null,
      consultorios: consultorios.length,
      sitioWeb: p.sitioWeb,
      /** Consultorio más cercano al paciente (si compartió su ubicación y el consultorio tiene la suya). */
      cercano: cercano ? { nombre: cercano.nombre, direccion: cercano.direccion, municipio: cercano.municipio.nombre, distanciaKm: Math.round(cercano.distanciaKm! * 10) / 10 } : null,
      telefono: contacto?.telefono ?? null,
      whatsapp: contacto?.whatsapp ?? null,
      /** Opiniones publicadas de pacientes (promedio de 1 a 5 y cuántas). */
      opiniones: opiniones.get(u.id) ?? null,
      colegios: u.membresias.map(m => ({ nombre: m.organizacion.siglas || m.organizacion.nombre, slug: m.organizacion.slug })),
      puntos: consultorios.flatMap(c => (c.latitud !== null && c.longitud !== null
        ? [{ id: c.id, lat: c.latitud, lng: c.longitud, nombre: c.nombre, direccion: c.direccion, municipio: c.municipio.nombre }]
        : [])),
    }
  })
  if (yo) medicos.sort((a, b) => (a.cercano?.distanciaKm ?? Infinity) - (b.cercano?.distanciaKm ?? Infinity))

  const inicio = (q.pagina - 1) * q.porPagina
  return {
    total: medicos.length,
    pagina: q.pagina,
    porPagina: q.porPagina,
    datos: medicos.slice(inicio, inicio + q.porPagina).map(({ puntos: _, ...m }) => m),
    /** Todos los consultorios con ubicación de los médicos que coinciden, para el mapa. */
    puntos: medicos.flatMap(m => m.puntos.map(pt => ({ ...pt, slug: m.slug, medico: m.nombre, especialidad: m.especialidad, fotoId: m.fotoId }))),
  }
}
export type BusquedaMedicosDto = Awaited<ReturnType<typeof buscarMedicos>>
export type MedicoResumenDto = BusquedaMedicosDto['datos'][number]
export type PuntoMapaDto = BusquedaMedicosDto['puntos'][number]

/** Ficha pública de un médico; 404 si no existe o no está publicada. */
export async function fichaMedico(slug: string) {
  const u = await prisma.usuario.findFirst({
    where: { AND: [PUBLICO, { perfil: { is: { slug } } }] },
    select: {
      id: true, nombre: true, apellidoPaterno: true, apellidoMaterno: true, profesion: true,
      perfil: {
        select: {
          slug: true, fotoId: true, semblanza: true, servicios: true, sitioWeb: true, validadoEn: true, actualizadoEn: true,
          mostrarInstitucion: true, institucionTrabajo: true, cedulaEspecialidad: true,
          especialidad: { select: { id: true, nombre: true } }, subespecialidad: { select: { nombre: true } },
          municipio: { select: { nombre: true } },
          consultorios: { orderBy: { orden: 'asc' }, select: { ...SELECT_CONSULTORIO, fachada: { select: { visibilidad: true } } } },
        },
      },
      membresias: COLEGIOS,
    },
  })
  if (!u?.perfil) throw createError({ statusCode: 404, message: 'No encontramos a este médico en el directorio' })
  const p = u.perfil
  return {
    slug: p.slug!,
    nombre: nombreDe(u),
    fotoId: p.fotoId,
    profesion: u.profesion,
    especialidad: p.especialidad,
    subespecialidad: p.subespecialidad?.nombre ?? null,
    /** La Federación validó la cédula profesional (y la de especialidad, si la registró). */
    validadoEn: p.validadoEn,
    especialidadValidada: !!(p.especialidad && p.cedulaEspecialidad),
    institucion: p.mostrarInstitucion ? p.institucionTrabajo : null,
    municipio: p.municipio?.nombre ?? null,
    semblanza: p.semblanza,
    servicios: p.servicios?.split('\n') ?? [],
    sitioWeb: p.sitioWeb,
    // La foto de la fachada sólo si ya es pública (al aprobar sin directorio queda restringida).
    consultorios: p.consultorios.map(({ fachada, ...c }) => ({ ...c, fachadaId: fachada?.visibilidad === 'PUBLICO' ? c.fachadaId : null })),
    colegios: u.membresias.map(m => ({ nombre: m.organizacion.nombre, siglas: m.organizacion.siglas, slug: m.organizacion.slug })),
    actualizadoEn: p.actualizadoEn,
    /** Opiniones publicadas de pacientes (promedio de 1 a 5 y cuántas). */
    opiniones: (await resumenResenas([u.id])).get(u.id) ?? null,
  }
}
export type FichaMedicoDto = Awaited<ReturnType<typeof fichaMedico>>

/** Dirección legible de una especialidad o municipio: «Tuxtla Gutiérrez» → «tuxtla-gutierrez». */
export const slugTexto = (t: string) =>
  t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

interface Opcion { id: string, slug: string, nombre: string, total: number }

/**
 * Especialidades y municipios con al menos un médico publicado (para los filtros), y qué
 * especialidades hay en cada municipio: con eso se arman las páginas por especialidad y
 * municipio (/medicos/especialidad/…, /medicos/municipio/…). Sólo existen las que tienen médicos.
 */
export async function filtrosDirectorio() {
  const filas = await prisma.usuario.findMany({
    where: PUBLICO,
    select: {
      perfil: {
        select: {
          especialidad: { select: { id: true, nombre: true } },
          subespecialidad: { select: { nombre: true } },
          municipio: { select: { id: true, nombre: true } },
          consultorios: { select: { municipio: { select: { id: true, nombre: true } } } },
        },
      },
    },
  })
  const especialidades = new Map<string, Opcion>()
  const municipios = new Map<string, Opcion>()
  /** «especialidadId|municipioId» → médicos. */
  const pares = new Map<string, number>()
  const sumar = (m: Map<string, Opcion>, x: { id: string, nombre: string }) => {
    const e = m.get(x.id)
    if (e) e.total++
    else m.set(x.id, { ...x, slug: slugTexto(x.nombre), total: 1 })
  }
  const necesidades = new Map<string, number>()
  for (const { perfil: p } of filas) {
    if (!p) continue
    if (p.especialidad) sumar(especialidades, p.especialidad)
    const suyas = [p.especialidad?.nombre, p.subespecialidad?.nombre]
    for (const n of NECESIDADES_SALUD) {
      if (n.especialidades.some(e => suyas.includes(e))) necesidades.set(n.id, (necesidades.get(n.id) ?? 0) + 1)
    }
    const ms = p.consultorios.length ? p.consultorios.map(c => c.municipio) : (p.municipio ? [p.municipio] : [])
    for (const m of new Map(ms.map(x => [x.id, x])).values()) {
      sumar(municipios, m)
      if (p.especialidad) pares.set(`${p.especialidad.id}|${m.id}`, (pares.get(`${p.especialidad.id}|${m.id}`) ?? 0) + 1)
    }
  }
  const ordenar = (m: Map<string, Opcion>) => [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  return {
    total: filas.length,
    especialidades: ordenar(especialidades),
    municipios: ordenar(municipios),
    /** «¿Qué le preocupa?» con médicos que lo atienden, en el orden del catálogo. */
    necesidades: NECESIDADES_SALUD.filter(n => necesidades.has(n.id)).map(n => ({ id: n.id, texto: n.texto, corto: n.corto, icono: n.icono, total: necesidades.get(n.id)! })),
    combinaciones: [...pares].map(([k, total]) => {
      const [e, m] = k.split('|') as [string, string]
      return { especialidad: especialidades.get(e)!.slug, municipio: municipios.get(m)!.slug, total }
    }),
  }
}
export type FiltrosDirectorioDto = Awaited<ReturnType<typeof filtrosDirectorio>>

/**
 * Página de una especialidad, de un municipio o de ambos («Dermatología en Tuxtla Gutiérrez»):
 * los médicos que coinciden, sus consultorios para el mapa y enlaces a las páginas vecinas.
 * 404 si la especialidad o el municipio no existen o no tienen médicos publicados.
 */
export async function seccionDirectorio(slugs: { especialidad?: string, municipio?: string }) {
  const f = await filtrosDirectorio()
  const especialidad = slugs.especialidad ? f.especialidades.find(e => e.slug === slugs.especialidad) : null
  const municipio = slugs.municipio ? f.municipios.find(m => m.slug === slugs.municipio) : null
  const noHay = () => createError({ statusCode: 404, message: 'No hay médicos publicados en esta sección del directorio' })
  if (especialidad === undefined || municipio === undefined) throw noHay()

  const r = await buscarMedicos({ especialidadId: especialidad?.id, municipioId: municipio?.id, pagina: 1, porPagina: 500 })
  if (!r.total) throw noHay()

  const de = (o: Opcion | null | undefined) => (o ? { id: o.id, slug: o.slug, nombre: o.nombre } : null)
  // Vecinas: la misma especialidad en otros municipios (en la página de la especialidad sola, sus
  // municipios si son varios: con uno, la combinada repetiría esta) y otras especialidades del municipio.
  const otrosMunicipios = especialidad
    ? f.combinaciones.filter(c => c.especialidad === especialidad.slug && c.municipio !== municipio?.slug)
        .map(c => ({ ...de(f.municipios.find(m => m.slug === c.municipio))!, total: c.total }))
    : []
  if (!municipio && otrosMunicipios.length < 2) otrosMunicipios.length = 0
  const otrasEspecialidades = municipio
    ? f.combinaciones.filter(c => c.municipio === municipio.slug && c.especialidad !== especialidad?.slug)
        .map(c => ({ ...de(f.especialidades.find(e => e.slug === c.especialidad))!, total: c.total }))
    : f.especialidades.filter(e => e.slug !== especialidad?.slug).map(e => ({ ...de(e)!, total: e.total }))
  const porNombre = (a: { nombre: string }, b: { nombre: string }) => a.nombre.localeCompare(b.nombre, 'es')

  return {
    especialidad: de(especialidad),
    municipio: de(municipio),
    total: r.total,
    medicos: r.datos,
    puntos: r.puntos,
    otrosMunicipios: otrosMunicipios.sort(porNombre),
    otrasEspecialidades: otrasEspecialidades.sort(porNombre),
  }
}
export type SeccionDirectorioDto = Awaited<ReturnType<typeof seccionDirectorio>>

/** Fichas publicadas, para el mapa del sitio. */
export async function slugsMedicos() {
  const filas = await prisma.usuario.findMany({ where: PUBLICO, select: { perfil: { select: { slug: true, actualizadoEn: true } } } })
  return filas.flatMap(f => (f.perfil?.slug ? [{ slug: f.perfil.slug, actualizadoEn: f.perfil.actualizadoEn }] : []))
}

// --- Ficha propia (plataforma)

export async function obtenerMiFicha(usuarioId: string) {
  const p = await prisma.perfilProfesional.findUnique({
    where: { usuarioId },
    select: {
      slug: true, semblanza: true, servicios: true, sitioWeb: true, publicarDirectorio: true, estadoValidacion: true, directorioAprobadoEn: true,
      consultorios: { orderBy: { orden: 'asc' }, select: { ...SELECT_CONSULTORIO, municipioId: true } },
    },
  })
  const activa = await prisma.membresia.count({ where: { usuarioId, estado: 'ACTIVA' } })
    + await prisma.nombramiento.count({ where: { usuarioId, ...CARGO_FEDERACION } })
  return {
    slug: p?.slug ?? null,
    semblanza: p?.semblanza ?? null,
    servicios: p?.servicios ?? null,
    sitioWeb: p?.sitioWeb ?? null,
    consultorios: p?.consultorios ?? [],
    /** Qué falta para que la ficha se vea en el directorio público. */
    requisitos: {
      autorizo: !!p?.publicarDirectorio,
      validado: p?.estadoValidacion === 'VALIDADO',
      membresia: activa > 0 || !!p?.directorioAprobadoEn,
    },
  }
}
export type MiFichaDto = Awaited<ReturnType<typeof obtenerMiFicha>>

export async function guardarMiFicha(usuarioId: string, d: FichaMedicaDatos, ctx: ContextoAuditoria) {
  await prisma.$transaction(async (tx) => {
    const ids = [...new Set(d.consultorios.map(c => c.municipioId))]
    if (ids.length && (await tx.municipio.count({ where: { id: { in: ids } } })) !== ids.length) {
      throw createError({ statusCode: 400, message: 'Municipio no válido' })
    }
    const antes = await tx.perfilProfesional.findUnique({
      where: { usuarioId },
      select: { semblanza: true, servicios: true, sitioWeb: true, consultorios: { orderBy: { orden: 'asc' }, select: SELECT_CONSULTORIO } },
    })
    await tx.perfilProfesional.upsert({
      where: { usuarioId },
      create: { usuarioId, semblanza: d.semblanza, servicios: d.servicios, sitioWeb: d.sitioWeb },
      update: { semblanza: d.semblanza, servicios: d.servicios, sitioWeb: d.sitioWeb },
    })
    const fachadas = await fachadasPermitidas(tx, usuarioId, d.consultorios.map(c => c.fachadaId))
    await tx.consultorio.deleteMany({ where: { usuarioId } })
    if (d.consultorios.length) {
      await tx.consultorio.createMany({ data: d.consultorios.map((c, orden) => ({ ...c, usuarioId, orden })) })
    }
    // Lo que el médico guarda en su ficha es para publicarse: sus fachadas quedan públicas.
    if (fachadas.length) await tx.archivo.updateMany({ where: { id: { in: fachadas } }, data: { visibilidad: 'PUBLICO' } })
    await asegurarSlug(tx, usuarioId)
    await auditar(tx, ctx, {
      accion: 'ACTUALIZAR',
      entidad: 'PerfilProfesional.ficha',
      entidadId: usuarioId,
      antes: antes ?? null,
      despues: d,
    })
  })
  return obtenerMiFicha(usuarioId)
}

/**
 * Las fotos de fachada que trae la ficha deben ser del médico: de uno de sus consultorios o
 * subidas por él y aún sin consultorio. Una misma foto no puede ir en dos consultorios.
 */
async function fachadasPermitidas(tx: Tx, usuarioId: string, ids: (string | null)[]) {
  const pedidas = ids.filter((x): x is string => !!x)
  if (new Set(pedidas).size !== pedidas.length) throw createError({ statusCode: 400, message: 'La misma foto está en dos consultorios' })
  if (!pedidas.length) return []
  const propias = await tx.archivo.count({
    where: {
      id: { in: pedidas },
      OR: [{ fachadaDe: { is: { usuarioId } } }, { subidoPorId: usuarioId, fachadaDe: { is: null } }],
    },
  })
  if (propias !== pedidas.length) throw createError({ statusCode: 400, message: 'Foto de fachada no válida' })
  return pedidas
}
