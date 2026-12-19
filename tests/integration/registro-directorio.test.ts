import { describe, expect, it } from 'vitest'
import { buscarMedicos, fichaMedico } from '../../server/services/directorio-medico'
import { aprobarSolicitud, detalleSolicitud, enviarSolicitud, fachadaSolicitud, listarSolicitudes, rechazarSolicitud, vistoBuenoColegio } from '../../server/services/registro-directorio'
import type { Ambito } from '../../server/services/permisos'
import { prisma } from '../../server/utils/prisma'
import { buscarMedicosQuery } from '../../shared/schemas/directorio-medico'
import { registroDirectorioSchema } from '../../shared/schemas/registro-directorio'
import { solicitudesDirectorioQuery } from '../../shared/schemas/registro-directorio-admin'
import { COLEGIOS_AFILIADOS } from '../../shared/colegios'
import { crearUsuarioPrueba, ctxPrueba, unico } from './helpers'

async function municipio() {
  const r = await prisma.region.create({ data: { numero: 1000 + Math.floor(Math.random() * 1_000_000), nombre: `Región ${unico()}` } })
  return prisma.municipio.create({ data: { nombre: `Municipio ${unico()}`, regionId: r.id }, select: { id: true, nombre: true } })
}

function datos(municipioId: string, extra: Record<string, unknown> = {}) {
  const s = unico()
  return registroDirectorioSchema.parse({
    titulo: 'Dra.', nombre: 'Registro', apellidoPaterno: `Prueba${s}`, apellidoMaterno: 'Directorio',
    correo: `Registro.${s}@Ejemplo.COM`, celular: '961 123 4567', cedula: '1234 5678',
    especialidadOtra: `Especialidad ${s}`,
    colegio: COLEGIOS_AFILIADOS[0]!.slug,
    consultorios: [{ direccion: 'Av. Central 10', municipioId, horario: 'Lunes a viernes de 9:00 a 14:00', latitud: 16.75, longitud: -93.11 }],
    servicios: ['- Control prenatal', 'Control prenatal', `Servicio ${s}`],
    rfc: 'perm-900101-ab1', curp: 'perm900101mcsnrr09',
    certConsejo: true, certConsejoNombre: 'Consejo Mexicano de Prueba', certConsejoVigencia: '2028-06-30',
    apareceDirectorio: true, consultoriosPublicos: [0],
    aceptaAviso: true, autorizaPublicar: true,
    ...extra,
  })
}

/** Una imagen JPEG mínima (basta la firma para el almacén). */
const JPEG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0xFF, 0xD9])

/** Federación (alcance total). */
const FED: Ambito = { todas: true }
const pendientes = (q: string) => listarSolicitudes(solicitudesDirectorioQuery.parse({ vista: 'TODAS', q }), FED)

describe('registro en el directorio médico', () => {
  it('valida y normaliza el formulario', () => {
    const m = '01a197b1-2eca-72df-88aa-f26e19062413'
    const d = datos(m)
    expect(d.correo).toMatch(/^registro\.[^A-Z]+@ejemplo\.com$/)
    expect(d.celular).toBe('9611234567')
    expect(d.cedula).toBe('12345678')
    expect(d.rfc).toBe('PERM900101AB1')
    expect(d.curp).toBe('PERM900101MCSNRR09')
    expect(() => datos(m, { curp: 'XYZ' })).toThrow()
    expect(() => datos(m, { certConsejoVigencia: null })).toThrow()
    expect(() => datos(m, { consultoriosPublicos: [] })).toThrow()
    expect(() => datos(m, { autorizaPublicar: false })).toThrow()
    // Sin directorio no se piden domicilio público ni autorización, pero el colegio sí: todos deben estar colegiados.
    expect(datos(m, { apareceDirectorio: false, consultoriosPublicos: [], autorizaPublicar: false }).apareceDirectorio).toBe(false)
    expect(() => datos(m, { apareceDirectorio: false, colegio: null, consultoriosPublicos: [], autorizaPublicar: false })).toThrow()
    // Institución: con nombre exige municipio y domicilio.
    expect(() => datos(m, { institucion: 'IMSS' })).toThrow()
    expect(d.servicios).toHaveLength(2)
    expect(() => datos(m, { rfc: 'XYZ' })).toThrow()
    expect(() => datos(m, { aceptaAviso: false })).toThrow()
    expect(() => datos(m, { sitioWeb: 'spam' })).toThrow()
    expect(() => datos(m, { colegio: '' })).toThrow()
  })

  it('un mismo correo reemplaza su solicitud pendiente en lugar de duplicarla', async () => {
    const m = await municipio()
    const d = datos(m.id)
    const a = await enviarSolicitud(d, null, [], null)
    const b = await enviarSolicitud({ ...d, cedula: '7654321' }, null, [], null)
    expect(b).toEqual({ id: a.id, actualizada: true })
    const lista = await pendientes(d.correo)
    expect(lista.datos).toHaveLength(1)
    expect(lista.datos[0]).toMatchObject({ cedula: '7654321' })
  })

  it('al aprobar crea la cuenta, publica la ficha y no expone los datos fiscales', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id)
    const { id } = await enviarSolicitud(d, null, [], '127.0.0.1')

    const det = await detalleSolicitud(id, FED)
    expect(det).toMatchObject({ especialidad: d.especialidadOtra, cuentaExistente: null, curp: 'PERM900101MCSNRR09', apareceDirectorio: true })

    const r = await aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: revisor.id })
    expect(r.slug).toBeTruthy()
    const u = await prisma.usuario.findUniqueOrThrow({ where: { email: d.correo }, include: { perfil: true } })
    expect(u.perfil).toMatchObject({ cedulaProfesional: '12345678', estadoValidacion: 'VALIDADO', publicarDirectorio: true })
    expect(u.perfil?.directorioAprobadoEn).toBeInstanceOf(Date)

    // Aparece en el directorio sin membresía en un colegio.
    const busqueda = await buscarMedicos(buscarMedicosQuery.parse({ q: d.apellidoPaterno }))
    expect(busqueda.datos.map(x => x.slug)).toEqual([r.slug])
    const f = await fichaMedico(r.slug!)
    expect(f.consultorios).toHaveLength(1)
    const texto = JSON.stringify(f)
    expect(texto).not.toContain('PERM900101AB1')
    expect(texto).not.toContain('9611234567')
    expect(texto).not.toContain('PERM900101MCSNRR09')

    await expect(aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: revisor.id })).rejects.toMatchObject({ statusCode: 409 })
  })

  it('al aprobar con un correo que ya tiene cuenta, completa su perfil sin crear otra', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const existente = await crearUsuarioPrueba()
    const d = datos(m.id, { correo: existente.email })
    const { id } = await enviarSolicitud(d, null, [], null)
    expect((await detalleSolicitud(id, FED)).cuentaExistente).not.toBeNull()
    const r = await aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: revisor.id })
    expect(r.usuarioId).toBe(existente.id)
    expect(await prisma.usuario.count({ where: { email: existente.email } })).toBe(1)
  })

  it('publica sólo los domicilios elegidos, incluida la institución', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id, {
      consultorios: [
        { direccion: 'Calle Uno 1', municipioId: m.id },
        { direccion: 'Calle Dos 2', municipioId: m.id },
      ],
      consultoriosPublicos: [1],
      institucion: 'Hospital de Prueba', municipioTrabajoId: m.id, direccionTrabajo: 'Blvd. Central 100', mostrarInstitucion: true,
    })
    const { id } = await enviarSolicitud(d, null, [], null)
    const r = await aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: revisor.id })
    const f = await fichaMedico(r.slug!)
    expect(f.consultorios.map(c => c.direccion).sort()).toEqual(['Blvd. Central 100', 'Calle Dos 2'])
  })

  it('sin directorio, aprobar valida el registro pero no publica ficha', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id, { apareceDirectorio: false, consultoriosPublicos: [], autorizaPublicar: false })
    const { id } = await enviarSolicitud(d, null, [], null)
    // Aunque no aparezca en el directorio, su solicitud va a su colegio.
    expect((await pendientes(d.correo)).datos[0]).toMatchObject({ apareceDirectorio: false, colegio: expect.any(String) })
    await aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: revisor.id })
    const u = await prisma.usuario.findUniqueOrThrow({ where: { email: d.correo }, include: { perfil: true } })
    expect(u.perfil).toMatchObject({ cedulaProfesional: '12345678', estadoValidacion: 'VALIDADO', publicarDirectorio: false, directorioAprobadoEn: null })
    const busqueda = await buscarMedicos(buscarMedicosQuery.parse({ q: d.apellidoPaterno }))
    expect(busqueda.datos).toHaveLength(0)
  })

  it('rechazar deja el motivo y no publica nada', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id)
    const { id } = await enviarSolicitud(d, null, [], null)
    await rechazarSolicitud(id, 'Cédula no encontrada en la SEP', FED, { ...ctxPrueba, usuarioId: revisor.id })
    expect(await detalleSolicitud(id, FED)).toMatchObject({ estado: 'RECHAZADA', motivoRechazo: 'Cédula no encontrada en la SEP' })
    expect(await prisma.usuario.findUnique({ where: { email: d.correo } })).toBeNull()
  })

  it('el colegio da el visto bueno a sus integrantes y la Federación aprueba', async () => {
    const c = COLEGIOS_AFILIADOS[0]!
    const org = await prisma.organizacion.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug, nombre: c.nombre, tipo: c.tipo } })
    const otro = await prisma.organizacion.create({ data: { slug: `colegio-${unico()}`, nombre: `Otro colegio ${unico()}`, tipo: 'COLEGIO' } })
    const colegio: Ambito = { todas: false, ids: [org.id] }
    const ajeno: Ambito = { todas: false, ids: [otro.id] }
    const presidente = await crearUsuarioPrueba()
    const federacion = await crearUsuarioPrueba()
    const m = await municipio()
    const d = datos(m.id)
    const { id } = await enviarSolicitud(d, null, [], null)
    const vista = (v: string, a: Ambito) => listarSolicitudes(solicitudesDirectorioQuery.parse({ vista: v, q: d.correo }), a)

    // Primero la ve su colegio; la Federación la ve «en revisión del colegio» y otro colegio no la ve.
    expect((await vista('POR_REVISAR', colegio)).datos.map(x => x.id)).toEqual([id])
    expect((await vista('POR_REVISAR', FED)).datos).toHaveLength(0)
    expect((await vista('EN_ESPERA', FED)).datos.map(x => x.id)).toEqual([id])
    expect((await vista('TODAS', ajeno)).datos).toHaveLength(0)
    await expect(detalleSolicitud(id, ajeno)).rejects.toMatchObject({ statusCode: 404 })
    expect((await detalleSolicitud(id, colegio)).acciones).toMatchObject({ vistoBueno: true, aprobar: false, rechazar: true })

    // El colegio no puede dar la aprobación final ni otro colegio el visto bueno.
    await expect(aprobarSolicitud(id, colegio, { ...ctxPrueba, usuarioId: presidente.id })).rejects.toMatchObject({ statusCode: 403 })
    await expect(vistoBuenoColegio(id, ajeno, { ...ctxPrueba, usuarioId: presidente.id })).rejects.toMatchObject({ statusCode: 404 })

    await vistoBuenoColegio(id, colegio, { ...ctxPrueba, usuarioId: presidente.id })
    expect((await vista('EN_ESPERA', colegio)).datos.map(x => x.id)).toEqual([id])
    expect((await vista('POR_REVISAR', FED)).datos.map(x => x.id)).toEqual([id])
    await expect(rechazarSolicitud(id, 'Ya no', colegio, { ...ctxPrueba, usuarioId: presidente.id })).rejects.toMatchObject({ statusCode: 409 })

    // Al aprobar queda como integrante activo de su colegio.
    const r = await aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: federacion.id })
    const membresia = await prisma.membresia.findFirstOrThrow({ where: { usuarioId: r.usuarioId, organizacionId: org.id } })
    expect(membresia).toMatchObject({ estado: 'ACTIVA', solicitadaPorId: presidente.id, resueltaPorId: federacion.id })
    expect(await detalleSolicitud(id, colegio)).toMatchObject({ estado: 'APROBADA', colegioRevisadaPor: expect.any(String) })
  })

  it('volver a enviar el formulario regresa la solicitud a su colegio', async () => {
    const c = COLEGIOS_AFILIADOS[0]!
    const org = await prisma.organizacion.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug, nombre: c.nombre, tipo: c.tipo } })
    const presidente = await crearUsuarioPrueba()
    const m = await municipio()
    const d = datos(m.id)
    const { id } = await enviarSolicitud(d, null, [], null)
    await vistoBuenoColegio(id, { todas: false, ids: [org.id] }, { ...ctxPrueba, usuarioId: presidente.id })
    expect(await enviarSolicitud({ ...d, cedula: '7654321' }, null, [], null)).toEqual({ id, actualizada: true })
    expect(await detalleSolicitud(id, FED)).toMatchObject({ estado: 'PENDIENTE', colegioRevisadaEn: null, cedula: '7654321' })
  })

  it('la foto de la fachada se revisa restringida y se publica sólo con el consultorio elegido', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const ajena = await prisma.archivo.create({ data: { nombreOriginal: 'x.jpg', mime: 'image/jpeg', tamano: 4, ruta: `pruebas/${unico()}.jpg`, sha256: 'x', visibilidad: 'RESTRINGIDO' } })
    const d = datos(m.id, {
      consultorios: [
        // Un id que mande el navegador se ignora: la fachada es sólo la que se adjunta.
        { direccion: 'Calle Uno 1', municipioId: m.id, fachadaId: ajena.id },
        { direccion: 'Calle Dos 2', municipioId: m.id },
        { direccion: 'Calle Tres 3', municipioId: m.id },
      ],
      consultoriosPublicos: [1, 2],
    })
    const { id } = await enviarSolicitud(d, null, [JPEG, JPEG, null], null)
    const det = await detalleSolicitud(id, FED)
    const [uno, dos, tres] = det.consultorios.map(c => c.fachadaId)
    expect(uno).not.toBe(ajena.id)
    expect(uno).toBeTruthy()
    expect(dos).toBeTruthy()
    expect(tres).toBeNull()
    expect(await prisma.archivo.findUniqueOrThrow({ where: { id: dos! } })).toMatchObject({ visibilidad: 'RESTRINGIDO' })
    expect(await fachadaSolicitud(id, 1, FED)).toMatchObject({ mime: 'image/jpeg' })
    await expect(fachadaSolicitud(id, 2, FED)).rejects.toMatchObject({ statusCode: 404 })

    const r = await aprobarSolicitud(id, FED, { ...ctxPrueba, usuarioId: revisor.id })
    const f = await fichaMedico(r.slug!)
    expect(f.consultorios.map(c => [c.direccion, c.fachadaId])).toEqual([['Calle Dos 2', dos], ['Calle Tres 3', null]])
    expect(await prisma.archivo.findUniqueOrThrow({ where: { id: dos! } })).toMatchObject({ visibilidad: 'PUBLICO' })
    // La del consultorio que no se publica sigue restringida.
    expect(await prisma.archivo.findUniqueOrThrow({ where: { id: uno! } })).toMatchObject({ visibilidad: 'RESTRINGIDO' })
    expect(await prisma.archivo.findUniqueOrThrow({ where: { id: ajena.id } })).toMatchObject({ visibilidad: 'RESTRINGIDO' })
  })
})
