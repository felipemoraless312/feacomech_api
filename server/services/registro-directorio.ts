// Registro público en el directorio médico. Un médico llena /medicos/registro (sin cuenta); la
// solicitud queda PENDIENTE hasta que la Federación la revisa. Al aprobarla se crea (o completa,
// si el correo ya tenía cuenta) su usuario con perfil validado y consultorios. Si pidió aparecer
// en el directorio, su ficha se publica en /medicos sólo con los domicilios que eligió; si no,
// queda como registro en el padrón. RFC, CURP y certificaciones se quedan en la solicitud.
import { randomBytes } from 'node:crypto'
import { createError } from 'h3'
import type { z } from 'zod'
import type { Prisma } from '../generated/prisma/client'
import type { EstadoSolicitudDirectorio } from '../generated/prisma/enums'
import type { RegistroDirectorioDatos } from '../../shared/schemas/registro-directorio'
import { MAX_BYTES_FOTO_REGISTRO, nombreRegimen } from '../../shared/schemas/registro-directorio'
import type { solicitudesDirectorioQuery } from '../../shared/schemas/registro-directorio-admin'
import { COLEGIOS_AFILIADOS } from '../../shared/colegios'
import { prisma, type Tx } from '../utils/prisma'
import { auditar, type ContextoAuditoria } from '../utils/auditoria'
import { guardarArchivo, IMAGENES } from '../utils/almacen'
import { hashContrasena } from '../utils/contrasenas'
import { asegurarSlug } from './directorio-medico'

const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

// -- Catálogos del formulario (públicos) --------------------------------------------------

export async function catalogosRegistro() {
  const [especialidades, municipios] = await Promise.all([
    prisma.especialidad.findMany({
      where: { activo: true, padreId: null },
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, subespecialidades: { where: { activo: true }, orderBy: { nombre: 'asc' }, select: { id: true, nombre: true } } },
    }),
    prisma.municipio.findMany({ orderBy: { nombre: 'asc' }, select: { id: true, nombre: true } }),
  ])
  const colegios = COLEGIOS_AFILIADOS.map(c => ({ slug: c.slug, nombre: c.nombre }))
  return { especialidades, municipios, colegios }
}
export type CatalogosRegistroDto = Awaited<ReturnType<typeof catalogosRegistro>>

// -- Envío (público) ------------------------------------------------------------------------

/** Comprueba que los ids de catálogo existan (el navegador podría mandar cualquier cosa). */
async function validarCatalogos(d: RegistroDirectorioDatos) {
  const municipios = [...new Set([...d.consultorios.map(c => c.municipioId), d.municipioTrabajoId].filter((x): x is string => !!x))]
  if (municipios.length && await prisma.municipio.count({ where: { id: { in: municipios } } }) !== municipios.length) {
    throw createError({ statusCode: 400, message: 'Municipio no válido' })
  }
  if (d.especialidadId) {
    const esp = await prisma.especialidad.findFirst({ where: { id: d.especialidadId, activo: true, padreId: null } })
    if (!esp) throw createError({ statusCode: 400, message: 'Especialidad no válida' })
    if (d.subespecialidadId && !await prisma.especialidad.findFirst({ where: { id: d.subespecialidadId, padreId: esp.id, activo: true } })) {
      throw createError({ statusCode: 400, message: 'Subespecialidad no válida' })
    }
  }
  if (d.colegio && !COLEGIOS_AFILIADOS.some(c => c.slug === d.colegio)) throw createError({ statusCode: 400, message: 'Colegio no válido' })
}

/**
 * Guarda la solicitud. Si el mismo correo ya tiene una pendiente, la reemplaza (así corregir un
 * dato es volver a enviar el formulario, sin duplicar).
 */
export async function enviarSolicitud(d: RegistroDirectorioDatos, foto: Buffer | null, ip: string | null) {
  await validarCatalogos(d)
  const { aceptaAviso: _a, autorizaPublicar: _p, sitioWeb: _s, ...datos } = d
  const columnas = {
    nombre: d.nombre, apellidoPaterno: d.apellidoPaterno, apellidoMaterno: d.apellidoMaterno,
    correo: d.correo, telefono: d.celular, cedula: d.cedula, datos: datos as unknown as Prisma.InputJsonValue, ip,
  }
  return prisma.$transaction(async (tx) => {
    const archivo = foto
      ? await guardarArchivo(tx, { datos: foto, nombreOriginal: 'foto-directorio.jpg', permitidos: IMAGENES, maxBytes: MAX_BYTES_FOTO_REGISTRO, visibilidad: 'RESTRINGIDO', subidoPorId: null })
      : null
    const previa = await tx.solicitudDirectorio.findFirst({ where: { correo: d.correo, estado: 'PENDIENTE' }, select: { id: true, fotoId: true } })
    if (previa) {
      await tx.solicitudDirectorio.update({
        where: { id: previa.id },
        data: { ...columnas, creadoEn: new Date(), ...(archivo ? { fotoId: archivo.id } : {}) },
      })
      return { id: previa.id, actualizada: true }
    }
    const s = await tx.solicitudDirectorio.create({ data: { ...columnas, fotoId: archivo?.id ?? null }, select: { id: true } })
    return { id: s.id, actualizada: false }
  })
}

// -- Revisión (Federación) ------------------------------------------------------------------

export async function listarSolicitudes(q: z.output<typeof solicitudesDirectorioQuery>) {
  const where: Prisma.SolicitudDirectorioWhereInput = {
    ...(q.estado ? { estado: q.estado as EstadoSolicitudDirectorio } : {}),
    ...(q.q
      ? { OR: [
          { nombre: { contains: q.q, mode: 'insensitive' } },
          { apellidoPaterno: { contains: q.q, mode: 'insensitive' } },
          { apellidoMaterno: { contains: q.q, mode: 'insensitive' } },
          { correo: { contains: q.q.toLowerCase() } },
          { cedula: { contains: q.q } },
        ] }
      : {}),
  }
  const [total, filas, pendientes] = await Promise.all([
    prisma.solicitudDirectorio.count({ where }),
    prisma.solicitudDirectorio.findMany({
      where,
      orderBy: [{ creadoEn: 'desc' }],
      skip: (q.pagina - 1) * q.porPagina,
      take: q.porPagina,
      select: { id: true, estado: true, nombre: true, apellidoPaterno: true, apellidoMaterno: true, correo: true, telefono: true, cedula: true, fotoId: true, creadoEn: true, datos: true },
    }),
    prisma.solicitudDirectorio.count({ where: { estado: 'PENDIENTE' } }),
  ])
  const esp = await nombresEspecialidad(filas.map(f => (f.datos as unknown as RegistroDirectorioDatos).especialidadId))
  return {
    total, pagina: q.pagina, porPagina: q.porPagina, pendientes,
    datos: filas.map(({ datos, ...f }) => {
      const d = datos as unknown as RegistroDirectorioDatos
      return { ...f, titulo: d.titulo, apareceDirectorio: apareceEn(d), especialidad: (d.especialidadId && esp.get(d.especialidadId)) || d.especialidadOtra || null, consultorios: d.consultorios.length }
    }),
  }
}
export type SolicitudesDirectorioDto = Awaited<ReturnType<typeof listarSolicitudes>>

/** Solicitudes anteriores al cambio no traían la pregunta: autorizaban aparecer con todo. */
const apareceEn = (d: RegistroDirectorioDatos) => d.apareceDirectorio !== false

/**
 * Domicilios que se publican en la ficha: los consultorios elegidos y, si lo pidió, el del
 * hospital o institución (se guarda como un consultorio más, con el nombre de la institución).
 */
function domiciliosPublicos(d: RegistroDirectorioDatos) {
  const elegidos = d.consultoriosPublicos ?? d.consultorios.map((_, i) => i)
  const lista = d.consultorios.filter((_, i) => elegidos.includes(i))
  if (d.mostrarInstitucion && d.institucion && d.direccionTrabajo && d.municipioTrabajoId) {
    lista.push({
      nombre: d.institucion, direccion: d.direccionTrabajo, colonia: d.coloniaTrabajo ?? null, codigoPostal: d.codigoPostalTrabajo ?? null,
      municipioId: d.municipioTrabajoId, telefono: null, whatsapp: null, horario: null, mapaUrl: null, latitud: null, longitud: null,
    })
  }
  return lista
}

async function nombresEspecialidad(ids: (string | null | undefined)[]) {
  const unicos = [...new Set(ids.filter((x): x is string => !!x))]
  const filas = unicos.length ? await prisma.especialidad.findMany({ where: { id: { in: unicos } }, select: { id: true, nombre: true } }) : []
  return new Map(filas.map(f => [f.id, f.nombre]))
}

export async function detalleSolicitud(id: string) {
  const s = await prisma.solicitudDirectorio.findUnique({
    where: { id },
    include: { revisadaPor: { select: { nombre: true, apellidoPaterno: true } } },
  })
  if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
  const d = s.datos as unknown as RegistroDirectorioDatos
  const esp = await nombresEspecialidad([d.especialidadId, d.subespecialidadId])
  const munIds = [...new Set([...d.consultorios.map(c => c.municipioId), d.municipioTrabajoId].filter((x): x is string => !!x))]
  const municipios = new Map((await prisma.municipio.findMany({ where: { id: { in: munIds } }, select: { id: true, nombre: true } })).map(m => [m.id, m.nombre]))
  // ¿Ya existe una cuenta con ese correo? (al aprobar se completa en lugar de crear otra)
  const cuenta = await prisma.usuario.findUnique({ where: { email: s.correo }, select: { id: true, perfil: { select: { slug: true, estadoValidacion: true } } } })
  return {
    id: s.id, estado: s.estado, creadoEn: s.creadoEn, revisadaEn: s.revisadaEn, motivoRechazo: s.motivoRechazo, fotoId: s.fotoId,
    revisadaPor: s.revisadaPor ? `${s.revisadaPor.nombre} ${s.revisadaPor.apellidoPaterno}` : null,
    ...d,
    correo: s.correo,
    especialidad: (d.especialidadId && esp.get(d.especialidadId)) || d.especialidadOtra || null,
    subespecialidad: (d.subespecialidadId && esp.get(d.subespecialidadId)) || null,
    colegioNombre: COLEGIOS_AFILIADOS.find(c => c.slug === d.colegio)?.nombre ?? null,
    municipioTrabajo: d.municipioTrabajoId ? municipios.get(d.municipioTrabajoId) ?? null : null,
    regimenNombre: nombreRegimen(d.regimenFiscal),
    consultorios: d.consultorios.map((c, i) => ({ ...c, municipio: municipios.get(c.municipioId) ?? null, publico: apareceEn(d) && (d.consultoriosPublicos ?? [i]).includes(i) })),
    apareceDirectorio: apareceEn(d),
    cuentaExistente: cuenta ? { slug: cuenta.perfil?.slug ?? null } : null,
  }
}
export type DetalleSolicitudDto = Awaited<ReturnType<typeof detalleSolicitud>>

/** Foto de una solicitud (RESTRINGIDA): sólo para quien revisa. */
export async function fotoSolicitud(id: string) {
  const s = await prisma.solicitudDirectorio.findUnique({ where: { id }, select: { foto: { select: { ruta: true, mime: true } } } })
  if (!s?.foto) throw createError({ statusCode: 404, message: 'Sin foto' })
  return s.foto
}

async function especialidadPorNombre(tx: Tx, nombre: string) {
  const todas = await tx.especialidad.findMany({ where: { padreId: null } })
  return todas.find(e => sinAcentos(e.nombre) === sinAcentos(nombre))
    ?? await tx.especialidad.create({ data: { nombre: nombre.trim() } })
}

export async function aprobarSolicitud(id: string, ctx: ContextoAuditoria & { usuarioId: string }) {
  return prisma.$transaction(async (tx) => {
    const s = await tx.solicitudDirectorio.findUnique({ where: { id } })
    if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
    if (s.estado !== 'PENDIENTE') throw createError({ statusCode: 409, message: 'La solicitud ya fue revisada' })
    const d = s.datos as unknown as RegistroDirectorioDatos
    const ahora = new Date()

    // Cuenta: la existente con ese correo o una nueva (entra con «¿Olvidó su contraseña?»).
    let u = await tx.usuario.findUnique({ where: { email: s.correo }, include: { perfil: true } })
    if (!u) {
      u = await tx.usuario.create({
        data: {
          email: s.correo,
          passwordHash: await hashContrasena(randomBytes(24).toString('base64url')),
          nombre: d.nombre, apellidoPaterno: d.apellidoPaterno, apellidoMaterno: d.apellidoMaterno,
          telefono: d.celular, profesion: 'Médico cirujano',
        },
        include: { perfil: true },
      })
    }
    else if (!u.telefono) {
      await tx.usuario.update({ where: { id: u.id }, data: { telefono: d.celular } })
    }

    const especialidadId = d.especialidadId ?? (d.especialidadOtra ? (await especialidadPorNombre(tx, d.especialidadOtra)).id : null)
    const p = u.perfil
    // Identidad profesional: completa lo vacío (no pisa lo que la Federación ya validó).
    const identidad = {
      cedulaProfesional: p?.cedulaProfesional ?? d.cedula,
      especialidadId: p?.especialidadId ?? especialidadId,
      subespecialidadId: p?.subespecialidadId ?? (p?.especialidadId ? null : d.subespecialidadId),
      cedulaEspecialidad: p?.cedulaEspecialidad ?? d.cedulaEspecialidad,
      municipioId: p?.municipioId ?? d.municipioTrabajoId ?? d.consultorios[0]?.municipioId ?? null,
      institucionTrabajo: p?.institucionTrabajo ?? d.institucion,
      cargoInstitucional: p?.cargoInstitucional ?? d.cargo,
    }
    // Ficha pública: lo que el médico acaba de enviar (si no quiere aparecer, sólo se valida).
    const aparece = apareceEn(d)
    const validacion = { estadoValidacion: 'VALIDADO' as const, validadoPorId: ctx.usuarioId, validadoEn: ahora, motivoRechazo: null }
    const ficha = aparece
      ? {
          ...validacion,
          mostrarInstitucion: d.mostrarInstitucion,
          semblanza: d.semblanza,
          servicios: d.servicios.length ? d.servicios.join('\n') : null,
          publicarDirectorio: true,
          consentimientoEn: s.creadoEn,
          directorioAprobadoEn: ahora,
        }
      : { ...validacion, mostrarInstitucion: false, publicarDirectorio: false }
    await tx.perfilProfesional.upsert({
      where: { usuarioId: u.id },
      create: { usuarioId: u.id, ...identidad, ...ficha },
      update: { ...identidad, ...ficha },
    })

    // Foto: la de la solicitud pasa a pública si el perfil no tenía una.
    if (aparece && s.fotoId && !p?.fotoId) {
      await tx.archivo.update({ where: { id: s.fotoId }, data: { visibilidad: 'PUBLICO' } })
      await tx.solicitudDirectorio.update({ where: { id }, data: { fotoId: null } })
      await tx.perfilProfesional.update({ where: { usuarioId: u.id }, data: { fotoId: s.fotoId } })
    }

    // En la ficha sólo quedan los domicilios que eligió publicar; sin directorio se guardan sus
    // consultorios (no se ven mientras la ficha no esté publicada).
    const domicilios = aparece ? domiciliosPublicos(d) : d.consultorios
    if (domicilios.length) {
      await tx.consultorio.deleteMany({ where: { usuarioId: u.id } })
      await tx.consultorio.createMany({ data: domicilios.map((c, orden) => ({ ...c, usuarioId: u.id, orden })) })
    }
    await asegurarSlug(tx, u.id)

    await tx.solicitudDirectorio.update({ where: { id }, data: { estado: 'APROBADA', revisadaEn: ahora, revisadaPorId: ctx.usuarioId, usuarioId: u.id } })
    await auditar(tx, ctx, { accion: 'VALIDAR', entidad: 'SolicitudDirectorio', entidadId: id, despues: { usuarioId: u.id, correo: s.correo } })
    const perfil = await tx.perfilProfesional.findUniqueOrThrow({ where: { usuarioId: u.id }, select: { slug: true } })
    return { usuarioId: u.id, slug: perfil.slug }
  })
}

export async function rechazarSolicitud(id: string, motivo: string, ctx: ContextoAuditoria & { usuarioId: string }) {
  await prisma.$transaction(async (tx) => {
    const s = await tx.solicitudDirectorio.findUnique({ where: { id }, select: { estado: true } })
    if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
    if (s.estado !== 'PENDIENTE') throw createError({ statusCode: 409, message: 'La solicitud ya fue revisada' })
    await tx.solicitudDirectorio.update({ where: { id }, data: { estado: 'RECHAZADA', revisadaEn: new Date(), revisadaPorId: ctx.usuarioId, motivoRechazo: motivo } })
    await auditar(tx, ctx, { accion: 'RECHAZAR', entidad: 'SolicitudDirectorio', entidadId: id, motivo })
  })
}
