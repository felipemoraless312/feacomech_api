import { describe, expect, it } from 'vitest'
import { buscarMedicos, fichaMedico } from '../../server/services/directorio-medico'
import { aprobarSolicitud, detalleSolicitud, enviarSolicitud, listarSolicitudes, rechazarSolicitud } from '../../server/services/registro-directorio'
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

const pendientes = (q: string) => listarSolicitudes(solicitudesDirectorioQuery.parse({ estado: 'PENDIENTE', q }))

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
    // Sin directorio no se piden colegio, domicilio público ni autorización.
    expect(datos(m, { apareceDirectorio: false, colegio: null, consultoriosPublicos: [], autorizaPublicar: false }).apareceDirectorio).toBe(false)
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
    const a = await enviarSolicitud(d, null, null)
    const b = await enviarSolicitud({ ...d, cedula: '7654321' }, null, null)
    expect(b).toEqual({ id: a.id, actualizada: true })
    const lista = await pendientes(d.correo)
    expect(lista.datos).toHaveLength(1)
    expect(lista.datos[0]).toMatchObject({ cedula: '7654321' })
  })

  it('al aprobar crea la cuenta, publica la ficha y no expone los datos fiscales', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id)
    const { id } = await enviarSolicitud(d, null, '127.0.0.1')

    const det = await detalleSolicitud(id)
    expect(det).toMatchObject({ especialidad: d.especialidadOtra, cuentaExistente: null, curp: 'PERM900101MCSNRR09', apareceDirectorio: true })

    const r = await aprobarSolicitud(id, { ...ctxPrueba, usuarioId: revisor.id })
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

    await expect(aprobarSolicitud(id, { ...ctxPrueba, usuarioId: revisor.id })).rejects.toMatchObject({ statusCode: 409 })
  })

  it('al aprobar con un correo que ya tiene cuenta, completa su perfil sin crear otra', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const existente = await crearUsuarioPrueba()
    const d = datos(m.id, { correo: existente.email })
    const { id } = await enviarSolicitud(d, null, null)
    expect((await detalleSolicitud(id)).cuentaExistente).not.toBeNull()
    const r = await aprobarSolicitud(id, { ...ctxPrueba, usuarioId: revisor.id })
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
    const { id } = await enviarSolicitud(d, null, null)
    const r = await aprobarSolicitud(id, { ...ctxPrueba, usuarioId: revisor.id })
    const f = await fichaMedico(r.slug!)
    expect(f.consultorios.map(c => c.direccion).sort()).toEqual(['Blvd. Central 100', 'Calle Dos 2'])
  })

  it('sin directorio, aprobar valida el registro pero no publica ficha', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id, { apareceDirectorio: false, colegio: null, consultoriosPublicos: [], autorizaPublicar: false })
    const { id } = await enviarSolicitud(d, null, null)
    expect((await pendientes(d.correo)).datos[0]).toMatchObject({ apareceDirectorio: false })
    await aprobarSolicitud(id, { ...ctxPrueba, usuarioId: revisor.id })
    const u = await prisma.usuario.findUniqueOrThrow({ where: { email: d.correo }, include: { perfil: true } })
    expect(u.perfil).toMatchObject({ cedulaProfesional: '12345678', estadoValidacion: 'VALIDADO', publicarDirectorio: false, directorioAprobadoEn: null })
    const busqueda = await buscarMedicos(buscarMedicosQuery.parse({ q: d.apellidoPaterno }))
    expect(busqueda.datos).toHaveLength(0)
  })

  it('rechazar deja el motivo y no publica nada', async () => {
    const m = await municipio()
    const revisor = await crearUsuarioPrueba()
    const d = datos(m.id)
    const { id } = await enviarSolicitud(d, null, null)
    await rechazarSolicitud(id, 'Cédula no encontrada en la SEP', { ...ctxPrueba, usuarioId: revisor.id })
    expect(await detalleSolicitud(id)).toMatchObject({ estado: 'RECHAZADA', motivoRechazo: 'Cédula no encontrada en la SEP' })
    expect(await prisma.usuario.findUnique({ where: { email: d.correo } })).toBeNull()
  })
})
