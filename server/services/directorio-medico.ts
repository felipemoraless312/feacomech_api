// Directorio médico público (/medicos): buscador para pacientes y ficha de cada médico con sus
// consultorios. Cada médico captura su ficha en la plataforma; sólo se publica si autorizó
// aparecer en el directorio, la Federación validó su cédula y tiene una membresía activa.
// Nunca se publican correo, teléfono personal ni número de cédula.
import { createError } from 'h3'
import type { z } from 'zod'
import { Prisma } from '../generated/prisma/client'
import { distanciaKm, type buscarMedicosQuery, type FichaMedicaDatos } from '../../shared/schemas/directorio-medico'
import { slugPersona } from '../../shared/organizacion'
import { auditar, type ContextoAuditoria } from '../utils/auditoria'
import { prisma, type Tx } from '../utils/prisma'

/** Cargo vigente en un órgano de la propia Federación (mesa directiva, consejo consultivo…). */
const CARGO_FEDERACION: Prisma.NombramientoWhereInput = { estado: 'VIGENTE', cargo: { organo: { organizacionId: null } } }

/**
 * Quiénes aparecen en el directorio médico: perfil validado y publicado, y afiliación a la
 * Federación por un colegio (membresía activa) o por un cargo vigente en ella.
 */
const PUBLICO: Prisma.UsuarioWhereInput = {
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
  latitud: true, longitud: true,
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
  if (q.municipioId) {
    and.push({ perfil: { is: { OR: [{ consultorios: { some: { municipioId: q.municipioId } } }, { municipioId: q.municipioId }] } } })
  }

  const filas = await prisma.usuario.findMany({
    where: { AND: and },
    orderBy: [{ apellidoPaterno: 'asc' }, { apellidoMaterno: 'asc' }, { nombre: 'asc' }],
    take: 2000,
    select: {
      nombre: true, apellidoPaterno: true, apellidoMaterno: true, profesion: true,
      perfil: {
        select: {
          slug: true, fotoId: true, servicios: true, sitioWeb: true,
          especialidad: { select: { nombre: true } }, subespecialidad: { select: { nombre: true } },
          municipio: { select: { nombre: true } },
          consultorios: {
            orderBy: { orden: 'asc' },
            select: { id: true, nombre: true, direccion: true, telefono: true, whatsapp: true, latitud: true, longitud: true, municipio: { select: { nombre: true } } },
          },
        },
      },
      membresias: COLEGIOS,
    },
  })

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
    return {
      slug: p.slug!,
      nombre: nombreDe(u),
      fotoId: p.fotoId,
      profesion: u.profesion,
      especialidad,
      subespecialidad: p.subespecialidad?.nombre ?? null,
      municipios: municipios.length ? municipios : (p.municipio ? [p.municipio.nombre] : []),
      servicios: (p.servicios?.split('\n') ?? []).slice(0, 4),
      consultorios: consultorios.length,
      sitioWeb: p.sitioWeb,
      /** Consultorio más cercano al paciente (si compartió su ubicación y el consultorio tiene la suya). */
      cercano: cercano ? { nombre: cercano.nombre, direccion: cercano.direccion, municipio: cercano.municipio.nombre, distanciaKm: Math.round(cercano.distanciaKm! * 10) / 10 } : null,
      telefono: contacto?.telefono ?? null,
      whatsapp: contacto?.whatsapp ?? null,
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
      nombre: true, apellidoPaterno: true, apellidoMaterno: true, profesion: true,
      perfil: {
        select: {
          slug: true, fotoId: true, semblanza: true, servicios: true, sitioWeb: true, validadoEn: true, actualizadoEn: true,
          mostrarInstitucion: true, institucionTrabajo: true, cedulaEspecialidad: true,
          especialidad: { select: { id: true, nombre: true } }, subespecialidad: { select: { nombre: true } },
          municipio: { select: { nombre: true } },
          consultorios: { orderBy: { orden: 'asc' }, select: SELECT_CONSULTORIO },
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
    consultorios: p.consultorios,
    colegios: u.membresias.map(m => ({ nombre: m.organizacion.nombre, siglas: m.organizacion.siglas, slug: m.organizacion.slug })),
    actualizadoEn: p.actualizadoEn,
  }
}
export type FichaMedicoDto = Awaited<ReturnType<typeof fichaMedico>>

/** Especialidades y municipios con al menos un médico publicado (para los filtros). */
export async function filtrosDirectorio() {
  const filas = await prisma.usuario.findMany({
    where: PUBLICO,
    select: {
      perfil: {
        select: {
          especialidad: { select: { id: true, nombre: true } },
          municipio: { select: { id: true, nombre: true } },
          consultorios: { select: { municipio: { select: { id: true, nombre: true } } } },
        },
      },
    },
  })
  const especialidades = new Map<string, { id: string, nombre: string, total: number }>()
  const municipios = new Map<string, { id: string, nombre: string, total: number }>()
  const sumar = (m: typeof especialidades, x: { id: string, nombre: string }) => {
    const e = m.get(x.id)
    if (e) e.total++
    else m.set(x.id, { ...x, total: 1 })
  }
  for (const { perfil: p } of filas) {
    if (!p) continue
    if (p.especialidad) sumar(especialidades, p.especialidad)
    const ms = p.consultorios.length ? p.consultorios.map(c => c.municipio) : (p.municipio ? [p.municipio] : [])
    for (const m of new Map(ms.map(x => [x.id, x])).values()) sumar(municipios, m)
  }
  const ordenar = (m: typeof especialidades) => [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  return { total: filas.length, especialidades: ordenar(especialidades), municipios: ordenar(municipios) }
}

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
    await tx.consultorio.deleteMany({ where: { usuarioId } })
    if (d.consultorios.length) {
      await tx.consultorio.createMany({ data: d.consultorios.map((c, orden) => ({ ...c, usuarioId, orden })) })
    }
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
