// Directorio médico: fichas de integrantes de la mesa directiva y del consejo consultivo con
// consultorio público, recopiladas de directorios en internet (diciembre de 2026) y dadas de
// alta por la Federación.
//   npm run db:directorio-real
//
// - Cada médico queda con una cuenta sin acceso (correo interno *.invalid y contraseña
//   aleatoria): cuando se registre en la plataforma, la Federación le cambia el correo y él
//   corrige o completa su ficha desde «Mi ficha».
// - Aparece en el directorio por su cargo vigente en la Federación (nombramiento no publicado:
//   el organigrama del portal sigue saliendo de shared/organizacion.ts).
// - Se toma la dirección más reciente de cada fuente (la de opiniones más nuevas o la única).
// - Idempotente: si la persona ya tiene cuenta (por nombre), sólo completa lo que falte; nunca
//   sobrescribe consultorios que el médico ya capturó.
//
// Fuentes:
//  [DK] Doctoralia, Dra. Fanny Kramsky Soto — doctoralia.com.mx/perfil/fanny-kramsky-soto-2 (opinión más reciente: nov 2024)
//  [DL] Doctoralia, Dra. Liliana Ivett Hernández Cruz — doctoralia.com.mx/perfil/liliana-ivett-hernandez-cruz (dic 2024)
//  [DH] Doctoralia, Dr. Hernán León Velasco — doctoralia.com.mx/hernan-leon-velasco (sep 2026, información confirmada)
//  [TD] TocDoc, Dr. Didier Gómez Trujillo — tocdoc.com/doctor/dr-didier-gomez-trujillo
//  [SA] Sección Amarilla, médicos internistas — seccionamarilla.com.mx/resultados/medicos-internistas/9
//  [MC] Clínica de Maternidad Santa Cecilia (dato de la Federación); dirección y teléfono en Yelp, Guiatel y Cylex
//       (yelp.com/biz/clinica-de-maternidad-santa-cecilia-tuxtla-guti%C3%A9rrez, guiatel.com.mx); Planeta México la
//       registra a nombre de Hernández Rojas Humberto Ildefonso.
import 'dotenv/config'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../server/generated/prisma/client'
import { hashContrasena } from '../../server/utils/contrasenas'
import { slugPersona } from '../../shared/organizacion'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })

interface ConsultorioReal {
  nombre?: string
  direccion: string
  colonia?: string
  cp?: string
  telefono?: string
  /** Sin coordenadas el consultorio sale en la lista pero no en el mapa. */
  lat?: number
  lng?: number
}
interface MedicoReal {
  titulo: 'Dr.' | 'Dra.'
  nombre: string
  apellidoPaterno: string
  apellidoMaterno: string
  /** Sin especialidad, la ficha muestra la profesión. */
  especialidad?: string
  /** Subespecialidad, hija de la especialidad. */
  sub?: string
  organo: 'MESA_DIRECTIVA' | 'CONSEJO_CONSULTIVO'
  /** Cargo en el órgano (se crea si el órgano aún no lo tiene). */
  cargo: string
  /** Colegio afiliado al que pertenece (por slug), si consta. */
  colegio?: string
  servicios: string[]
  /** Foto de rostro del sitio (public/img/personas), la misma de la mesa directiva / consejo. */
  foto: string
  consultorio: ConsultorioReal
  fuente: string
}

const MEDICOS: MedicoReal[] = [
  {
    titulo: 'Dra.', nombre: 'Fanny', apellidoPaterno: 'Kramsky', apellidoMaterno: 'Soto',
    especialidad: 'Dermatología', organo: 'MESA_DIRECTIVA', cargo: 'Presidencia',
    foto: 'fanny-kramsky-rostro.jpg',
    servicios: ['Dermatología cosmética', 'Enfermedades del cabello y de las uñas', 'Infecciones de la piel', 'Consulta en línea'],
    consultorio: { nombre: 'Clínica Dermatológica Dermathelia', direccion: 'Boulevard San Cristóbal 139', colonia: 'Moctezuma', cp: '29030', lat: 16.7557983, lng: -93.1285934 },
    fuente: 'DK',
  },
  {
    titulo: 'Dra.', nombre: 'Liliana Ivett', apellidoPaterno: 'Hernández', apellidoMaterno: 'Cruz',
    especialidad: 'Medicina interna', sub: 'Reumatología', organo: 'MESA_DIRECTIVA', cargo: 'Prosecretaría Administrativa', colegio: 'colegio-de-reumatologia',
    foto: 'liliana-hernandez-cruz-rostro.jpg',
    servicios: ['Enfermedades autoinmunes', 'Osteoporosis', 'Conectivopatías', 'Enfermedades de las articulaciones', 'Segunda opinión médica'],
    consultorio: { nombre: 'Plaza Marfil, local 12', direccion: '16a Poniente Norte 132', colonia: 'Las Arboledas', cp: '29030', lat: 16.7553635, lng: -93.1315613 },
    fuente: 'DL',
  },
  {
    titulo: 'Dr.', nombre: 'Hernán', apellidoPaterno: 'León', apellidoMaterno: 'Velasco',
    especialidad: 'Urología', organo: 'CONSEJO_CONSULTIVO', cargo: 'Consejero(a)',
    foto: 'hernan-leon-velasco-rostro.jpg',
    servicios: ['Litiasis (piedras en riñón y vías urinarias)', 'Urología oncológica', 'Cirugía urológica', 'Disfunción eréctil'],
    consultorio: { direccion: 'Av. Central Poniente 1033', colonia: 'El Cerrito', cp: '29000', telefono: '961 612 0024', lat: 16.7547092, lng: -93.1242981 },
    fuente: 'DH',
  },
  {
    titulo: 'Dr.', nombre: 'Didier', apellidoPaterno: 'Gómez', apellidoMaterno: 'Trujillo',
    especialidad: 'Traumatología y ortopedia', organo: 'CONSEJO_CONSULTIVO', cargo: 'Consejero(a)',
    foto: 'didier-gomez-trujillo-rostro.jpg',
    servicios: ['Traumatología', 'Ortopedia'],
    // La fuente no da calle ni número: sale en la lista, no en el mapa, hasta que él lo marque.
    consultorio: { nombre: 'CME Centro Médico Elena', direccion: 'Centro Médico Elena', colonia: 'San Roque' },
    fuente: 'TD',
  },
  {
    titulo: 'Dr.', nombre: 'Eddie Enrique', apellidoPaterno: 'Alfaro', apellidoMaterno: 'Coutiño',
    especialidad: 'Medicina interna', organo: 'CONSEJO_CONSULTIVO', cargo: 'Consejero(a)',
    foto: 'eddie-enrique-alfaro-coutino-rostro.jpg',
    servicios: ['Medicina interna', 'Diabetes mellitus'],
    // Ubicación aproximada sobre la 7a Norte Oriente (cuadra del 100 al 200 oriente).
    consultorio: { direccion: '7a Norte Oriente 175', colonia: 'Guadalupe', cp: '29000', telefono: '961 611 0355', lat: 16.75992, lng: -93.11365 },
    fuente: 'SA',
  },
  {
    titulo: 'Dr.', nombre: 'Humberto', apellidoPaterno: 'Hernández', apellidoMaterno: 'Rojas',
    organo: 'MESA_DIRECTIVA', cargo: 'Protesorería',
    foto: 'humberto-hernandez-rojas-rostro.jpg',
    servicios: ['Atención materna', 'Atención del parto'],
    consultorio: { nombre: 'Clínica de Maternidad Santa Cecilia', direccion: 'Calle 7a Sur Oriente 458', colonia: 'Centro (barrio de Santa Cecilia)', cp: '29000', telefono: '961 611 1326', lat: 16.74759, lng: -93.11425 },
    fuente: 'MC',
  },
]

const sinAcentos = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '')

async function especialidad(nombre: string, padreId: string | null = null) {
  const todas = await prisma.especialidad.findMany({ where: { padreId } })
  return todas.find(e => sinAcentos(e.nombre).toLowerCase() === sinAcentos(nombre).toLowerCase())
    ?? await prisma.especialidad.create({ data: { nombre, padreId } })
}

async function main() {
  const tuxtla = await prisma.municipio.findUniqueOrThrow({ where: { nombre: 'Tuxtla Gutiérrez' } })
  let altas = 0

  // La primera carga lo registró como «Humberto Ildefonso»; en la Federación figura como
  // «Dr. Humberto Hernández Rojas» (mesa directiva). Se corrige nombre, dirección y correo.
  const previo = await prisma.usuario.findFirst({ where: { nombre: 'Humberto Ildefonso', apellidoPaterno: 'Hernández', apellidoMaterno: 'Rojas', email: { endsWith: '@directorio.feacomech.invalid' } } })
  if (previo) {
    await prisma.usuario.update({ where: { id: previo.id }, data: { nombre: 'Humberto', email: 'ficha.humberto-hernandez-rojas@directorio.feacomech.invalid' } })
    await prisma.perfilProfesional.updateMany({ where: { usuarioId: previo.id, slug: 'humberto-ildefonso-hernandez-rojas' }, data: { slug: null } })
    await prisma.nombramiento.updateMany({ where: { usuarioId: previo.id }, data: { nombrePersona: 'Dr. Humberto Hernández Rojas' } })
  }

  for (const m of MEDICOS) {
    const esp = m.especialidad ? await especialidad(m.especialidad) : null
    const sub = m.sub && esp ? await especialidad(m.sub, esp.id) : null
    const nombreCompleto = `${m.titulo} ${m.nombre} ${m.apellidoPaterno} ${m.apellidoMaterno}`

    let u = await prisma.usuario.findFirst({
      where: { nombre: { equals: m.nombre, mode: 'insensitive' }, apellidoPaterno: { equals: m.apellidoPaterno, mode: 'insensitive' }, apellidoMaterno: { equals: m.apellidoMaterno, mode: 'insensitive' } },
      include: { perfil: { include: { consultorios: true } } },
    })
    if (!u) {
      const slug = slugPersona(`${m.nombre} ${m.apellidoPaterno} ${m.apellidoMaterno}`)
      u = await prisma.usuario.create({
        data: {
          email: `ficha.${slug}@directorio.feacomech.invalid`,
          passwordHash: await hashContrasena(randomBytes(24).toString('base64url')),
          nombre: m.nombre,
          apellidoPaterno: m.apellidoPaterno,
          apellidoMaterno: m.apellidoMaterno,
          profesion: 'Médico cirujano',
        },
        include: { perfil: { include: { consultorios: true } } },
      })
      altas++
    }

    const ahora = new Date()
    const datosFicha = {
      especialidadId: esp?.id ?? null,
      subespecialidadId: sub?.id ?? null,
      municipioId: tuxtla.id,
      publicarDirectorio: true,
      consentimientoEn: ahora,
      estadoValidacion: 'VALIDADO' as const,
      validadoEn: ahora,
      servicios: m.servicios.join('\n'),
    }
    if (!u.perfil) {
      await prisma.perfilProfesional.create({ data: { usuarioId: u.id, ...datosFicha } })
    }
    else {
      // Sólo completa lo vacío: no pisa lo que el médico o la Federación ya capturaron.
      const p = u.perfil
      await prisma.perfilProfesional.update({
        where: { usuarioId: u.id },
        data: {
          especialidadId: p.especialidadId ?? datosFicha.especialidadId,
          subespecialidadId: p.subespecialidadId ?? datosFicha.subespecialidadId,
          municipioId: p.municipioId ?? datosFicha.municipioId,
          servicios: p.servicios ?? datosFicha.servicios,
          ...(p.estadoValidacion === 'VALIDADO' && p.publicarDirectorio ? {} : { publicarDirectorio: true, consentimientoEn: ahora, estadoValidacion: 'VALIDADO', validadoEn: ahora }),
        },
      })
    }
    // Dirección pública /medicos/<slug> (misma regla que la plataforma).
    const perfil = await prisma.perfilProfesional.findUniqueOrThrow({ where: { usuarioId: u.id }, include: { consultorios: true } })
    if (!perfil.slug) {
      const base = slugPersona(`${m.nombre} ${m.apellidoPaterno} ${m.apellidoMaterno}`)
      const ocupados = new Set((await prisma.perfilProfesional.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map(x => x.slug))
      let slug = base
      for (let n = 2; ocupados.has(slug); n++) slug = `${base}-${n}`
      await prisma.perfilProfesional.update({ where: { usuarioId: u.id }, data: { slug } })
    }

    if (!perfil.fotoId) {
      const fotoId = await guardarFoto(m.foto)
      await prisma.perfilProfesional.update({ where: { usuarioId: u.id }, data: { fotoId } })
    }

    if (!perfil.consultorios.length) {
      const c = m.consultorio
      await prisma.consultorio.create({
        data: {
          usuarioId: u.id, orden: 0, nombre: c.nombre ?? null, direccion: c.direccion, colonia: c.colonia ?? null, codigoPostal: c.cp ?? null,
          municipioId: tuxtla.id, telefono: c.telefono ?? null, latitud: c.lat ?? null, longitud: c.lng ?? null,
        },
      })
    }

    // Cargo vigente en la Federación (lo que lo hace aparecer en el directorio).
    const cargoId = await cargoDe(m.organo, m.cargo)
    if (!await prisma.nombramiento.findFirst({ where: { cargoId, usuarioId: u.id, estado: 'VIGENTE' } })) {
      await prisma.nombramiento.create({
        data: { cargoId, usuarioId: u.id, nombrePersona: nombreCompleto, inicio: new Date('2026-11-01T00:00:00Z'), estado: 'VIGENTE', publicado: false, descripcion: `Alta en el directorio médico (fuente: ${m.fuente}).` },
      })
    }

    // Colegio afiliado, si consta (p. ej. quien lo preside).
    if (m.colegio) {
      const org = await prisma.organizacion.findUnique({ where: { slug: m.colegio } })
      if (org && !await prisma.membresia.findFirst({ where: { usuarioId: u.id, organizacionId: org.id } })) {
        await prisma.membresia.create({ data: { usuarioId: u.id, organizacionId: org.id, estado: 'ACTIVA', desde: new Date('2026-11-01T00:00:00Z'), comentario: 'Registrada por la Federación (presidencia del colegio).' } })
      }
    }
    console.log(`  ${nombreCompleto}: listo.`)
  }
  console.log(`Directorio médico: ${MEDICOS.length} fichas (${altas} cuenta(s) nueva(s)).`)
}

/** Guarda la foto como archivo público (en disco o en la base, según el despliegue) y devuelve su id. */
async function guardarFoto(nombre: string) {
  const enBase = process.env.NUXT_ALMACEN === 'db' || (!process.env.NUXT_ALMACEN && !!process.env.VERCEL)
  const carpeta = resolve(process.env.NUXT_DIR_ALMACEN || join(process.cwd(), 'almacen'))
  const datos = await readFile(join(import.meta.dirname, '..', '..', 'public', 'img', 'personas', nombre))
  const id = randomUUID()
  const ruta = `${id.slice(0, 2)}/${id}.jpg`
  if (enBase) await prisma.contenidoArchivo.create({ data: { ruta, datos: new Uint8Array(datos) } })
  else {
    await mkdir(dirname(join(carpeta, ruta)), { recursive: true })
    await writeFile(join(carpeta, ruta), datos, { flag: 'wx' })
  }
  const archivo = await prisma.archivo.create({
    data: { nombreOriginal: nombre, mime: 'image/jpeg', tamano: datos.length, ruta, sha256: createHash('sha256').update(datos).digest('hex'), visibilidad: 'PUBLICO' },
  })
  return archivo.id
}

/** Cargo del órgano de la Federación por nombre; si la estructura aún no lo tiene, se agrega al final. */
async function cargoDe(tipo: 'MESA_DIRECTIVA' | 'CONSEJO_CONSULTIVO', nombre: string) {
  const organo = await prisma.organo.findFirst({ where: { organizacionId: null, tipo }, include: { cargos: true } })
  if (!organo) throw new Error('Falta la estructura base: ejecute npm run db:seed')
  const existente = organo.cargos.find(c => sinAcentos(c.nombre).toLowerCase() === sinAcentos(nombre).toLowerCase())
  if (existente) return existente.id
  const orden = Math.max(0, ...organo.cargos.map(c => c.orden)) + 1
  return (await prisma.cargo.create({ data: { organoId: organo.id, nombre, orden } })).id
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
