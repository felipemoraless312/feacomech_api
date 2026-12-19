// Registro público en el directorio médico. Un médico llena /medicos/registro (sin cuenta); la
// solicitud queda PENDIENTE hasta que la presidencia de su colegio le da el visto bueno
// (VALIDADA_COLEGIO). El colegio es obligatorio; sólo solicitudes anteriores sin colegio pasan
// directo a la Federación. Quien revisa lo
// decide el permiso registro.revisar: con alcance ORGANIZACION, el colegio; con alcance TOTAL,
// la Federación, que da la aprobación final. Al aprobarla se crea (o completa,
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
import { MAX_BYTES_FACHADA } from '../../shared/schemas/directorio-medico'
import type { solicitudesDirectorioQuery, VistaSolicitudDirectorio } from '../../shared/schemas/registro-directorio-admin'
import { COLEGIOS_AFILIADOS } from '../../shared/colegios'
import { prisma, type Tx } from '../utils/prisma'
import { auditar, type ContextoAuditoria } from '../utils/auditoria'
import { guardarArchivo, IMAGENES } from '../utils/almacen'
import { hashContrasena } from '../utils/contrasenas'
import { asegurarSlug } from './directorio-medico'
import { notificar } from './notificaciones'
import { incluye, usuariosConPermisoTotal, type Ambito } from './permisos'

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
 * Guarda la solicitud. Si el mismo correo ya tiene una en revisión, la reemplaza (así corregir un
 * dato es volver a enviar el formulario, sin duplicar) y vuelve a empezar por su colegio.
 */
export async function enviarSolicitud(d: RegistroDirectorioDatos, foto: Buffer | null, fachadas: (Buffer | null)[], ip: string | null) {
  await validarCatalogos(d)
  const { aceptaAviso: _a, autorizaPublicar: _p, sitioWeb: _s, ...resto } = d
  // La fachada de cada consultorio es sólo la que se adjuntó ahora: nunca un id que mande el navegador.
  const datos = { ...resto, consultorios: d.consultorios.map(c => ({ ...c, fachadaId: null as string | null })) }
  // El colegio se elige del catálogo fijo; su organización la crea el seed de datos reales.
  const organizacion = d.colegio ? await prisma.organizacion.findUnique({ where: { slug: d.colegio }, select: { id: true } }) : null
  return prisma.$transaction(async (tx) => {
    const archivo = foto
      ? await guardarArchivo(tx, { datos: foto, nombreOriginal: 'foto-directorio.jpg', permitidos: IMAGENES, maxBytes: MAX_BYTES_FOTO_REGISTRO, visibilidad: 'RESTRINGIDO', subidoPorId: null })
      : null
    for (const [i, f] of fachadas.entries()) {
      if (!f || !datos.consultorios[i]) continue
      const a = await guardarArchivo(tx, { datos: f, nombreOriginal: `fachada-consultorio-${i + 1}.jpg`, permitidos: IMAGENES, maxBytes: MAX_BYTES_FACHADA, visibilidad: 'RESTRINGIDO', subidoPorId: null })
      datos.consultorios[i]!.fachadaId = a.id
    }
    const columnas = {
      nombre: d.nombre, apellidoPaterno: d.apellidoPaterno, apellidoMaterno: d.apellidoMaterno,
      correo: d.correo, telefono: d.celular, cedula: d.cedula, datos: datos as unknown as Prisma.InputJsonValue, ip,
      organizacionId: organizacion?.id ?? null,
    }
    const previa = await tx.solicitudDirectorio.findFirst({ where: { correo: d.correo, estado: { in: EN_REVISION } }, select: { id: true, fotoId: true } })
    if (previa) {
      await tx.solicitudDirectorio.update({
        where: { id: previa.id },
        data: {
          ...columnas, creadoEn: new Date(), estado: 'PENDIENTE', colegioRevisadaEn: null, colegioRevisadaPorId: null,
          ...(archivo ? { fotoId: archivo.id } : {}),
        },
      })
      return { id: previa.id, actualizada: true }
    }
    const s = await tx.solicitudDirectorio.create({ data: { ...columnas, fotoId: archivo?.id ?? null }, select: { id: true } })
    return { id: s.id, actualizada: false }
  })
}

// -- Revisión (colegio y Federación) ----------------------------------------------------------

const EN_REVISION: EstadoSolicitudDirectorio[] = ['PENDIENTE', 'VALIDADA_COLEGIO']

/** Lo que le toca resolver a cada quien: al colegio, las pendientes; a la Federación, las ya filtradas. */
function porRevisar(ambito: Ambito): Prisma.SolicitudDirectorioWhereInput {
  return ambito.todas
    ? { OR: [{ estado: 'VALIDADA_COLEGIO' }, { estado: 'PENDIENTE', organizacionId: null }] }
    : { estado: 'PENDIENTE' }
}

function filtroVista(vista: VistaSolicitudDirectorio, ambito: Ambito): Prisma.SolicitudDirectorioWhereInput {
  switch (vista) {
    case 'POR_REVISAR': return porRevisar(ambito)
    // Colegio: ya enviadas a la Federación. Federación: siguen esperando a su colegio.
    case 'EN_ESPERA': return ambito.todas ? { estado: 'PENDIENTE', organizacionId: { not: null } } : { estado: 'VALIDADA_COLEGIO' }
    case 'APROBADA': return { estado: 'APROBADA' }
    case 'RECHAZADA': return { estado: 'RECHAZADA' }
    case 'TODAS': return {}
  }
}

/** Un colegio sólo ve las solicitudes de los médicos que lo eligieron. */
const delAmbito = (ambito: Ambito): Prisma.SolicitudDirectorioWhereInput =>
  ambito.todas ? {} : { organizacionId: { in: ambito.ids } }

function exigirAmbito(ambito: Ambito, organizacionId: string | null) {
  if (ambito.todas || (organizacionId && incluye(ambito, organizacionId))) return
  throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
}

export async function listarSolicitudes(q: z.output<typeof solicitudesDirectorioQuery>, ambito: Ambito) {
  const where: Prisma.SolicitudDirectorioWhereInput = {
    AND: [delAmbito(ambito), filtroVista(q.vista, ambito)],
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
      select: {
        id: true, estado: true, nombre: true, apellidoPaterno: true, apellidoMaterno: true, correo: true, telefono: true, cedula: true, fotoId: true, creadoEn: true, datos: true,
        organizacion: { select: { nombre: true, siglas: true } },
      },
    }),
    prisma.solicitudDirectorio.count({ where: { AND: [delAmbito(ambito), porRevisar(ambito)] } }),
  ])
  const esp = await nombresEspecialidad(filas.map(f => (f.datos as unknown as RegistroDirectorioDatos).especialidadId))
  // Colegios de quien revisa (para el encabezado de la bandeja de una presidencia de colegio).
  const colegios = ambito.todas
    ? null
    : (await prisma.organizacion.findMany({ where: { id: { in: ambito.ids } }, select: { nombre: true }, orderBy: { nombre: 'asc' } })).map(o => o.nombre)
  return {
    total, pagina: q.pagina, porPagina: q.porPagina, pendientes,
    federacion: ambito.todas, colegios,
    datos: filas.map(({ datos, organizacion, ...f }) => {
      const d = datos as unknown as RegistroDirectorioDatos
      return {
        ...f, titulo: d.titulo, apareceDirectorio: apareceEn(d),
        especialidad: (d.especialidadId && esp.get(d.especialidadId)) || d.especialidadOtra || null,
        consultorios: d.consultorios.length,
        colegio: organizacion ? organizacion.siglas || organizacion.nombre : null,
      }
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
      municipioId: d.municipioTrabajoId, telefono: null, whatsapp: null, horario: null, mapaUrl: null, latitud: null, longitud: null, fachadaId: null,
    })
  }
  return lista
}

async function nombresEspecialidad(ids: (string | null | undefined)[]) {
  const unicos = [...new Set(ids.filter((x): x is string => !!x))]
  const filas = unicos.length ? await prisma.especialidad.findMany({ where: { id: { in: unicos } }, select: { id: true, nombre: true } }) : []
  return new Map(filas.map(f => [f.id, f.nombre]))
}

const nombrePersona = (u: { nombre: string, apellidoPaterno: string } | null) => u ? `${u.nombre} ${u.apellidoPaterno}` : null

export async function detalleSolicitud(id: string, ambito: Ambito) {
  const s = await prisma.solicitudDirectorio.findUnique({
    where: { id },
    include: {
      revisadaPor: { select: { nombre: true, apellidoPaterno: true } },
      colegioRevisadaPor: { select: { nombre: true, apellidoPaterno: true } },
      organizacion: { select: { nombre: true } },
    },
  })
  if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
  exigirAmbito(ambito, s.organizacionId)
  const d = s.datos as unknown as RegistroDirectorioDatos
  const esp = await nombresEspecialidad([d.especialidadId, d.subespecialidadId])
  const munIds = [...new Set([...d.consultorios.map(c => c.municipioId), d.municipioTrabajoId].filter((x): x is string => !!x))]
  const municipios = new Map((await prisma.municipio.findMany({ where: { id: { in: munIds } }, select: { id: true, nombre: true } })).map(m => [m.id, m.nombre]))
  // ¿Ya existe una cuenta con ese correo? (al aprobar se completa en lugar de crear otra)
  const cuenta = await prisma.usuario.findUnique({ where: { email: s.correo }, select: { id: true, perfil: { select: { slug: true, estadoValidacion: true } } } })
  return {
    id: s.id, estado: s.estado, creadoEn: s.creadoEn, revisadaEn: s.revisadaEn, motivoRechazo: s.motivoRechazo, fotoId: s.fotoId,
    revisadaPor: nombrePersona(s.revisadaPor),
    colegioRevisadaEn: s.colegioRevisadaEn,
    colegioRevisadaPor: nombrePersona(s.colegioRevisadaPor),
    ...d,
    correo: s.correo,
    especialidad: (d.especialidadId && esp.get(d.especialidadId)) || d.especialidadOtra || null,
    subespecialidad: (d.subespecialidadId && esp.get(d.subespecialidadId)) || null,
    colegioNombre: s.organizacion?.nombre ?? COLEGIOS_AFILIADOS.find(c => c.slug === d.colegio)?.nombre ?? null,
    /** Qué puede hacer quien la está viendo. */
    acciones: {
      vistoBueno: !ambito.todas && s.estado === 'PENDIENTE',
      aprobar: ambito.todas && EN_REVISION.includes(s.estado),
      rechazar: ambito.todas ? EN_REVISION.includes(s.estado) : s.estado === 'PENDIENTE',
      /** La Federación la aprobaría sin el visto bueno de su colegio. */
      sinColegio: ambito.todas && s.estado === 'PENDIENTE' && !!s.organizacionId,
    },
    municipioTrabajo: d.municipioTrabajoId ? municipios.get(d.municipioTrabajoId) ?? null : null,
    regimenNombre: nombreRegimen(d.regimenFiscal),
    consultorios: d.consultorios.map((c, i) => ({ ...c, municipio: municipios.get(c.municipioId) ?? null, publico: apareceEn(d) && (d.consultoriosPublicos ?? [i]).includes(i) })),
    apareceDirectorio: apareceEn(d),
    cuentaExistente: cuenta ? { slug: cuenta.perfil?.slug ?? null } : null,
  }
}
export type DetalleSolicitudDto = Awaited<ReturnType<typeof detalleSolicitud>>

/** Foto de una solicitud (RESTRINGIDA): sólo para quien revisa. */
export async function fotoSolicitud(id: string, ambito: Ambito) {
  const s = await prisma.solicitudDirectorio.findUnique({ where: { id }, select: { organizacionId: true, foto: { select: { ruta: true, mime: true } } } })
  if (s) exigirAmbito(ambito, s.organizacionId)
  if (!s?.foto) throw createError({ statusCode: 404, message: 'Sin foto' })
  return s.foto
}

/** Foto de la fachada de un consultorio de la solicitud (RESTRINGIDA hasta que se aprueba). */
export async function fachadaSolicitud(id: string, indice: number, ambito: Ambito) {
  const s = await prisma.solicitudDirectorio.findUnique({ where: { id }, select: { organizacionId: true, datos: true } })
  if (s) exigirAmbito(ambito, s.organizacionId)
  const fachadaId = s ? (s.datos as unknown as RegistroDirectorioDatos).consultorios[indice]?.fachadaId : null
  const a = fachadaId ? await prisma.archivo.findUnique({ where: { id: fachadaId }, select: { ruta: true, mime: true } }) : null
  if (!a) throw createError({ statusCode: 404, message: 'Sin foto' })
  return a
}

async function especialidadPorNombre(tx: Tx, nombre: string) {
  const todas = await tx.especialidad.findMany({ where: { padreId: null } })
  return todas.find(e => sinAcentos(e.nombre) === sinAcentos(nombre))
    ?? await tx.especialidad.create({ data: { nombre: nombre.trim() } })
}

/**
 * Visto bueno del colegio: la presidencia confirma que el médico es integrante y la solicitud
 * pasa a la Federación (a quien se avisa).
 */
export async function vistoBuenoColegio(id: string, ambito: Ambito, ctx: ContextoAuditoria & { usuarioId: string }) {
  await prisma.$transaction(async (tx) => {
    const s = await tx.solicitudDirectorio.findUnique({ where: { id }, select: { estado: true, organizacionId: true, nombre: true, apellidoPaterno: true, organizacion: { select: { nombre: true } } } })
    if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
    if (ambito.todas) throw createError({ statusCode: 400, message: 'El visto bueno lo da la presidencia del colegio; la Federación aprueba directamente' })
    exigirAmbito(ambito, s.organizacionId)
    if (s.estado !== 'PENDIENTE') throw createError({ statusCode: 409, message: 'La solicitud ya fue revisada' })
    await tx.solicitudDirectorio.update({ where: { id }, data: { estado: 'VALIDADA_COLEGIO', colegioRevisadaEn: new Date(), colegioRevisadaPorId: ctx.usuarioId } })
    await auditar(tx, ctx, { accion: 'VALIDAR', entidad: 'SolicitudDirectorio.colegio', entidadId: id })
    for (const u of await usuariosConPermisoTotal(tx, 'registro.revisar')) {
      await notificar(tx, u.id, {
        tipo: 'AFILIACION',
        titulo: `Registro listo para aprobar: ${s.nombre} ${s.apellidoPaterno}`,
        cuerpo: `${s.organizacion?.nombre ?? 'Su colegio'} dio el visto bueno.`,
        enlace: '/plataforma/directorio-solicitudes',
      })
    }
  })
}

/** Aprobación final (Federación). Puede aprobar aunque el colegio aún no la haya revisado. */
export async function aprobarSolicitud(id: string, ambito: Ambito, ctx: ContextoAuditoria & { usuarioId: string }) {
  if (!ambito.todas) throw createError({ statusCode: 403, message: 'La aprobación final la da la Federación' })
  return prisma.$transaction(async (tx) => {
    const s = await tx.solicitudDirectorio.findUnique({ where: { id } })
    if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
    if (!EN_REVISION.includes(s.estado)) throw createError({ statusCode: 409, message: 'La solicitud ya fue revisada' })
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
          // Solicitudes anteriores no traen sitio web: no se borra el que ya tuviera.
          ...(d.paginaWeb ? { sitioWeb: d.paginaWeb } : {}),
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
      await tx.consultorio.createMany({ data: domicilios.map((c, orden) => ({ ...c, fachadaId: c.fachadaId ?? null, usuarioId: u.id, orden })) })
      // Las fotos de las fachadas se publican con la ficha; sin directorio siguen restringidas.
      const fachadas = domicilios.map(c => c.fachadaId).filter((x): x is string => !!x)
      if (aparece && fachadas.length) await tx.archivo.updateMany({ where: { id: { in: fachadas } }, data: { visibilidad: 'PUBLICO' } })
    }
    await asegurarSlug(tx, u.id)

    // Queda como integrante de su colegio (membresía activa), si no lo era ya.
    if (s.organizacionId) {
      const abierta = await tx.membresia.findFirst({ where: { usuarioId: u.id, organizacionId: s.organizacionId, estado: { in: ['SOLICITADA', 'ACTIVA'] } } })
      const alta = { estado: 'ACTIVA' as const, desde: ahora, resueltaPorId: ctx.usuarioId, resueltaEn: ahora }
      if (!abierta) {
        await tx.membresia.create({
          data: { usuarioId: u.id, organizacionId: s.organizacionId, ...alta, solicitadaPorId: s.colegioRevisadaPorId, comentario: 'Registro de médicos (formulario público)' },
        })
      }
      else if (abierta.estado === 'SOLICITADA') {
        await tx.membresia.update({ where: { id: abierta.id }, data: alta })
      }
    }

    await tx.solicitudDirectorio.update({ where: { id }, data: { estado: 'APROBADA', revisadaEn: ahora, revisadaPorId: ctx.usuarioId, usuarioId: u.id } })
    await auditar(tx, ctx, { accion: 'VALIDAR', entidad: 'SolicitudDirectorio', entidadId: id, despues: { usuarioId: u.id, correo: s.correo } })
    const perfil = await tx.perfilProfesional.findUniqueOrThrow({ where: { usuarioId: u.id }, select: { slug: true } })
    return { usuarioId: u.id, slug: perfil.slug }
  })
}

/** El colegio rechaza las suyas pendientes; la Federación, cualquiera en revisión. */
export async function rechazarSolicitud(id: string, motivo: string, ambito: Ambito, ctx: ContextoAuditoria & { usuarioId: string }) {
  await prisma.$transaction(async (tx) => {
    const s = await tx.solicitudDirectorio.findUnique({ where: { id }, select: { estado: true, organizacionId: true } })
    if (!s) throw createError({ statusCode: 404, message: 'Solicitud no encontrada' })
    exigirAmbito(ambito, s.organizacionId)
    if (!(ambito.todas ? EN_REVISION.includes(s.estado) : s.estado === 'PENDIENTE')) throw createError({ statusCode: 409, message: 'La solicitud ya fue revisada' })
    await tx.solicitudDirectorio.update({ where: { id }, data: { estado: 'RECHAZADA', revisadaEn: new Date(), revisadaPorId: ctx.usuarioId, motivoRechazo: motivo } })
    await auditar(tx, ctx, { accion: 'RECHAZAR', entidad: 'SolicitudDirectorio', entidadId: id, motivo })
  })
}
