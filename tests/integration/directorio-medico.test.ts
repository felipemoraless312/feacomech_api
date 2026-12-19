import { describe, expect, it } from 'vitest'
import { buscarMedicos, fichaMedico, guardarMiFicha, obtenerMiFicha } from '../../server/services/directorio-medico'
import { actualizarPerfil } from '../../server/services/perfil'
import { prisma } from '../../server/utils/prisma'
import { buscarMedicosQuery, fichaMedicaSchema } from '../../shared/schemas/directorio-medico'
import { perfilSchema } from '../../shared/schemas/perfil'
import { crearUsuarioPrueba, ctxPrueba, unico } from './helpers'

async function municipio() {
  const r = await prisma.region.create({ data: { numero: 1000 + Math.floor(Math.random() * 1_000_000), nombre: `Región ${unico()}` } })
  return prisma.municipio.create({ data: { nombre: `Municipio ${unico()}`, regionId: r.id }, select: { id: true, nombre: true } })
}

/** Médico con cuenta; por omisión cumple todo para aparecer en el directorio. */
async function medico(opts: { publicar?: boolean, validado?: boolean, membresia?: boolean, nombre?: string, apellido?: string } = {}) {
  const u = await crearUsuarioPrueba()
  if (opts.nombre || opts.apellido) {
    await prisma.usuario.update({ where: { id: u.id }, data: { nombre: opts.nombre ?? u.nombre, apellidoPaterno: opts.apellido ?? u.apellidoPaterno } })
  }
  const ctx = { ...ctxPrueba, usuarioId: u.id }
  await actualizarPerfil(u.id, perfilSchema.parse({ telefono: '9619999999', cedulaProfesional: '1234567', publicarDirectorio: opts.publicar ?? true }), ctx)
  if (opts.validado ?? true) await prisma.perfilProfesional.update({ where: { usuarioId: u.id }, data: { estadoValidacion: 'VALIDADO', validadoEn: new Date() } })
  if (opts.membresia ?? true) {
    const s = unico()
    const org = await prisma.organizacion.create({ data: { tipo: 'COLEGIO', nombre: `Colegio Directorio ${s}`, slug: `colegio-directorio-${s}`, estadoAfiliacion: 'AFILIADA' } })
    await prisma.membresia.create({ data: { usuarioId: u.id, organizacionId: org.id, estado: 'ACTIVA', desde: new Date() } })
  }
  return { ...u, ctx }
}

const ficha = (d: Parameters<typeof fichaMedicaSchema.parse>[0]) => fichaMedicaSchema.parse(d)
const buscar = (d: Record<string, unknown>) => buscarMedicos(buscarMedicosQuery.parse({ porPagina: 48, ...d }))

describe('directorio médico', () => {
  it('publica la ficha con consultorios sólo si autorizó, está validado y tiene membresía activa', async () => {
    const m = await municipio()
    const servicio = `Padecimiento ${unico()}`
    const casos = await Promise.all([medico(), medico({ publicar: false }), medico({ validado: false }), medico({ membresia: false })])
    for (const u of casos) {
      await guardarMiFicha(u.id, ficha({ servicios: servicio, consultorios: [{ direccion: 'Av. Central 1', municipioId: m.id, whatsapp: '961 123 4567' }] }), u.ctx)
    }
    const r = await buscar({ q: servicio })
    expect(r.datos.map(d => d.slug)).toEqual([(await obtenerMiFicha(casos[0].id)).slug])
    expect(r.datos[0]).toMatchObject({ municipios: [m.nombre], whatsapp: '961 123 4567', consultorios: 1 })

    const f = await fichaMedico(r.datos[0].slug)
    expect(f.consultorios).toHaveLength(1)
    // Nunca el correo, el teléfono personal ni el número de cédula.
    const texto = JSON.stringify(f)
    expect(texto).not.toContain('@feacomech.test')
    expect(texto).not.toContain('9619999999')
    expect(texto).not.toContain('1234567')

    const oculta = await obtenerMiFicha(casos[1].id)
    expect(oculta.requisitos).toEqual({ autorizo: false, validado: true, membresia: true })
    await expect(fichaMedico(oculta.slug!)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('busca sin distinguir acentos ni mayúsculas y filtra por municipio', async () => {
    const [m1, m2] = [await municipio(), await municipio()]
    const clave = unico()
    const u = await medico()
    await guardarMiFicha(u.id, ficha({ servicios: `Atención de vesícula ${clave}`, consultorios: [{ direccion: 'Calle 2', municipioId: m1!.id }] }), u.ctx)

    expect((await buscar({ q: `VESICULA ${clave}` })).total).toBe(1)
    expect((await buscar({ q: `vesícula ${clave}`, municipioId: m1!.id })).total).toBe(1)
    expect((await buscar({ q: `vesicula ${clave}`, municipioId: m2!.id })).total).toBe(0)
    // Comodines de LIKE se buscan como texto.
    expect((await buscar({ q: `%${clave}` })).total).toBe(0)
  })

  it('asigna direcciones únicas a homónimos y reemplaza los consultorios al guardar', async () => {
    const apellido = `Homonimo${unico()}`
    const a = await medico({ nombre: 'José', apellido })
    const b = await medico({ nombre: 'José', apellido })
    const base = `jose-${apellido.toLowerCase()}`
    expect((await obtenerMiFicha(a.id)).slug).toBe(base)
    expect((await obtenerMiFicha(b.id)).slug).toBe(`${base}-2`)

    const m = await municipio()
    await guardarMiFicha(a.id, ficha({ consultorios: [{ direccion: 'Uno', municipioId: m.id }, { direccion: 'Dos', municipioId: m.id }] }), a.ctx)
    const f = await guardarMiFicha(a.id, ficha({ consultorios: [{ direccion: 'Tres', municipioId: m.id }] }), a.ctx)
    expect(f.consultorios.map(c => c.direccion)).toEqual(['Tres'])
    expect(await prisma.auditoria.count({ where: { entidad: 'PerfilProfesional.ficha', entidadId: a.id } })).toBe(2)
  })

  it('con la ubicación del paciente ordena por cercanía y devuelve los puntos del mapa', async () => {
    const m = await municipio()
    const clave = `Cercania ${unico()}`
    const [lejos, cerca, sinPin] = [await medico(), await medico(), await medico()]
    await guardarMiFicha(lejos.id, ficha({ servicios: clave, consultorios: [{ direccion: 'Tapachula', municipioId: m.id, latitud: 14.9075, longitud: -92.2626 }] }), lejos.ctx)
    await guardarMiFicha(cerca.id, ficha({ servicios: clave, consultorios: [
      { direccion: 'Comitán', municipioId: m.id, latitud: 16.2511, longitud: -92.1342 },
      { direccion: 'Tuxtla', municipioId: m.id, latitud: 16.7536, longitud: -93.1251, whatsapp: '9611112233' },
    ] }), cerca.ctx)
    await guardarMiFicha(sinPin.id, ficha({ servicios: clave, consultorios: [{ direccion: 'Sin pin', municipioId: m.id }] }), sinPin.ctx)

    const slug = async (u: { id: string }) => (await obtenerMiFicha(u.id)).slug
    const r = await buscar({ q: clave, lat: 16.75, lng: -93.12 })
    expect(r.datos.map(d => d.slug)).toEqual([await slug(cerca), await slug(lejos), await slug(sinPin)])
    // El consultorio que cuenta es el más cercano (Tuxtla), con su contacto.
    expect(r.datos[0]!.cercano).toMatchObject({ direccion: 'Tuxtla' })
    expect(r.datos[0]!.cercano!.distanciaKm).toBeLessThan(1)
    expect(r.datos[0]!.whatsapp).toBe('9611112233')
    expect(r.datos[2]!.cercano).toBeNull()
    expect(r.puntos).toHaveLength(3)
  })

  it('rechaza ubicaciones fuera de Chiapas o incompletas', () => {
    const c = { direccion: 'X', municipioId: '01a198ce-58d1-7179-b706-3d62c78c979b' }
    expect(fichaMedicaSchema.safeParse({ consultorios: [{ ...c, latitud: 19.43, longitud: -99.13 }] }).success).toBe(false)
    expect(fichaMedicaSchema.safeParse({ consultorios: [{ ...c, latitud: 16.75 }] }).success).toBe(false)
    expect(fichaMedicaSchema.parse({ consultorios: [{ ...c, latitud: 16.7536123456, longitud: -93.1251 }] }).consultorios[0]!.latitud).toBe(16.753612)
  })

  it('el esquema limpia servicios y limita consultorios', () => {
    expect(ficha({ servicios: '- Diabetes\n• Hipertensión\n\nDiabetes\n' }).servicios).toBe('Diabetes\nHipertensión')
    const c = { direccion: 'X', municipioId: '01a198ce-58d1-7179-b706-3d62c78c979b' }
    expect(fichaMedicaSchema.safeParse({ consultorios: [c, c, c, c] }).success).toBe(false)
    expect(fichaMedicaSchema.safeParse({ consultorios: [{ ...c, mapaUrl: 'https://otro.com/maps/x' }] }).success).toBe(false)
    expect(fichaMedicaSchema.safeParse({ consultorios: [{ ...c, mapaUrl: 'https://maps.app.goo.gl/abc' }] }).success).toBe(true)
  })

  it('la fachada del consultorio: sólo fotos propias, se publica al guardar y se conserva', async () => {
    const m = await municipio()
    const u = await medico()
    const otro = await medico()
    const foto = (subidoPorId: string) => prisma.archivo.create({ data: { nombreOriginal: 'f.jpg', mime: 'image/jpeg', tamano: 4, ruta: `pruebas/${unico()}.jpg`, sha256: 'x', visibilidad: 'RESTRINGIDO', subidoPorId } })
    const propia = await foto(u.id)
    const ajena = await foto(otro.id)

    await expect(guardarMiFicha(u.id, ficha({ consultorios: [{ direccion: 'Uno', municipioId: m.id, fachadaId: ajena.id }] }), u.ctx)).rejects.toMatchObject({ statusCode: 400 })
    await expect(guardarMiFicha(u.id, ficha({ consultorios: [
      { direccion: 'Uno', municipioId: m.id, fachadaId: propia.id },
      { direccion: 'Dos', municipioId: m.id, fachadaId: propia.id },
    ] }), u.ctx)).rejects.toMatchObject({ statusCode: 400 })

    await guardarMiFicha(u.id, ficha({ consultorios: [{ direccion: 'Uno', municipioId: m.id, fachadaId: propia.id }] }), u.ctx)
    expect(await prisma.archivo.findUniqueOrThrow({ where: { id: propia.id } })).toMatchObject({ visibilidad: 'PUBLICO' })
    const mia = await obtenerMiFicha(u.id)
    expect(mia.consultorios[0]!.fachadaId).toBe(propia.id)
    expect((await fichaMedico(mia.slug!)).consultorios[0]!.fachadaId).toBe(propia.id)

    // Guardar de nuevo (otro orden, otro consultorio) conserva la foto; otro médico no puede tomarla.
    await guardarMiFicha(u.id, ficha({ consultorios: [{ direccion: 'Cero', municipioId: m.id }, { direccion: 'Uno', municipioId: m.id, fachadaId: propia.id }] }), u.ctx)
    expect((await obtenerMiFicha(u.id)).consultorios.map(c => c.fachadaId)).toEqual([null, propia.id])
    await expect(guardarMiFicha(otro.id, ficha({ consultorios: [{ direccion: 'X', municipioId: m.id, fachadaId: propia.id }] }), otro.ctx)).rejects.toMatchObject({ statusCode: 400 })
  })
})
