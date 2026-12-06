// Datos de DEMOSTRACIÓN para ver la plataforma con contenido en desarrollo.
//   npm run db:demo
// Todo va marcado: organizaciones con "[DEMO]", personas con "(demo)" y correos
// @demo.feacomech.local. No son datos de la Federación. Nunca se carga en producción.
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../server/generated/prisma/client'
import { hashContrasena } from '../../server/utils/contrasenas'

if (process.env.NODE_ENV === 'production') {
  console.error('Los datos de demostración no se cargan en producción.')
  process.exit(1)
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })
const CONTRASENA = 'Demo-Feacomech-2026'
const fecha = (iso: string) => new Date(`${iso}T00:00:00Z`)

const ORGANIZACIONES = [
  { slug: 'demo-colegio-a', tipo: 'COLEGIO', nombre: '[DEMO] Colegio Médico de Ejemplo A', siglas: 'DEMO-A', municipio: 'Tuxtla Gutiérrez', estado: 'AFILIADA', desde: '2021-03-01' },
  { slug: 'demo-colegio-b', tipo: 'COLEGIO', nombre: '[DEMO] Colegio Médico de Ejemplo B', siglas: 'DEMO-B', municipio: 'Tapachula', estado: 'AFILIADA', desde: '2022-08-15' },
  { slug: 'demo-asociacion-c', tipo: 'ASOCIACION', nombre: '[DEMO] Asociación de Especialistas de Ejemplo C', siglas: 'DEMO-C', municipio: 'San Cristóbal de las Casas', estado: 'EN_TRAMITE', desde: '2026-09-01' },
] as const

const MEDICOS = [
  { nombre: 'Andrea', apellido: 'Ruiz', esp: 'Pediatría', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
  { nombre: 'Carlos', apellido: 'Méndez', esp: 'Cardiología', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
  { nombre: 'Daniela', apellido: 'Torres', esp: 'Medicina familiar', org: 'demo-colegio-a', estado: 'ACTIVA', publica: false },
  { nombre: 'Ernesto', apellido: 'López', esp: 'Cirugía general', org: 'demo-colegio-b', estado: 'ACTIVA', publica: true },
  { nombre: 'Fernanda', apellido: 'Cruz', esp: 'Ginecología y obstetricia', org: 'demo-colegio-b', estado: 'ACTIVA', publica: false },
  { nombre: 'Gabriel', apellido: 'Hernández', esp: 'Anestesiología', org: 'demo-colegio-a', estado: 'SOLICITADA', publica: false },
  { nombre: 'Hilda', apellido: 'Pérez', esp: 'Medicina interna', org: 'demo-asociacion-c', estado: 'SOLICITADA', publica: false },
  { nombre: 'Isabel', apellido: 'Gómez', esp: 'Pediatría', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
  { nombre: 'Jorge', apellido: 'Santiago', esp: 'Ginecología y obstetricia', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
  { nombre: 'Karla', apellido: 'Ozuna', esp: 'Dermatología', org: 'demo-colegio-b', estado: 'ACTIVA', publica: true },
  { nombre: 'Luis', apellido: 'Vázquez', esp: 'Medicina familiar', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
  { nombre: 'Mariana', apellido: 'Solís', esp: 'Oftalmología', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
  { nombre: 'Nicolás', apellido: 'Aguilar', esp: 'Traumatología y ortopedia', org: 'demo-colegio-a', estado: 'ACTIVA', publica: true },
] as const

interface ConsultorioDemo { nombre?: string, direccion: string, colonia: string, cp: string, municipio: string, telefono?: string, whatsapp?: string, horario: string, lat: number, lng: number }
// Fichas del directorio médico (/medicos) para los médicos que autorizan aparecer. Ubicaciones
// aproximadas en zonas reales de cada ciudad; direcciones y teléfonos ficticios.
const FICHAS: Record<string, { semblanza: string, servicios: string[], consultorios: ConsultorioDemo[] }> = {
  Andrea: {
    semblanza: 'Pediatra con doce años de experiencia en la atención de recién nacidos, niñas, niños y adolescentes. (Ficha de demostración.)',
    servicios: ['Control del niño sano', 'Vacunación', 'Asma infantil', 'Alergias', 'Infecciones respiratorias'],
    consultorios: [
      { nombre: 'Torre Médica de Ejemplo, consultorio 204', direccion: 'Av. Central Poniente 1000', colonia: 'Centro', cp: '29000', municipio: 'Tuxtla Gutiérrez', telefono: '961 000 0001', whatsapp: '961 000 0001', horario: 'Lunes a viernes de 9 a 14 h y de 16 a 20 h\nSábados de 9 a 13 h', lat: 16.7536, lng: -93.1251 },
      { direccion: 'Calle Real de Guadalupe 50', colonia: 'Barrio de Guadalupe', cp: '29230', municipio: 'San Cristóbal de Las Casas', telefono: '967 000 0001', horario: 'Jueves de 10 a 15 h', lat: 16.7372, lng: -92.6334 },
    ],
  },
  Carlos: {
    semblanza: 'Cardiólogo dedicado a la prevención y el control de enfermedades del corazón. (Ficha de demostración.)',
    servicios: ['Hipertensión arterial', 'Electrocardiograma', 'Ecocardiograma', 'Arritmias', 'Valoración preoperatoria'],
    consultorios: [
      { direccion: 'Blvd. Belisario Domínguez 2000', colonia: 'Moctezuma', cp: '29030', municipio: 'Tuxtla Gutiérrez', whatsapp: '961 000 0002', horario: 'Lunes, miércoles y viernes de 16 a 20 h', lat: 16.7581, lng: -93.1452 },
    ],
  },
  Ernesto: {
    semblanza: 'Cirujano general con práctica en cirugía laparoscópica. (Ficha de demostración.)',
    servicios: ['Vesícula biliar', 'Hernias', 'Apendicitis', 'Cirugía laparoscópica'],
    consultorios: [
      { nombre: 'Clínica de Ejemplo del Soconusco', direccion: '4a Av. Norte 30', colonia: 'Centro', cp: '30700', municipio: 'Tapachula', telefono: '962 000 0003', whatsapp: '962 000 0003', horario: 'Lunes a sábado de 10 a 14 h', lat: 14.9075, lng: -92.2626 },
    ],
  },
  Isabel: {
    semblanza: 'Pediatra y neonatóloga; acompaña a las familias desde el nacimiento. (Ficha de demostración.)',
    servicios: ['Recién nacidos', 'Lactancia materna', 'Control del niño sano', 'Desarrollo infantil'],
    consultorios: [
      { direccion: 'Calle Novena Sur Oriente 300', colonia: 'Terán', cp: '29050', municipio: 'Tuxtla Gutiérrez', whatsapp: '961 000 0004', horario: 'Lunes a viernes de 10 a 18 h', lat: 16.7436, lng: -93.1008 },
    ],
  },
  Jorge: {
    semblanza: 'Ginecólogo obstetra con atención de embarazo y salud de la mujer. (Ficha de demostración.)',
    servicios: ['Control prenatal', 'Ultrasonido obstétrico', 'Papanicolaou', 'Planificación familiar', 'Menopausia'],
    consultorios: [
      { nombre: 'Centro Médico de Ejemplo', direccion: 'Libramiento Norte Oriente 500', colonia: 'Las Palmas', cp: '29040', municipio: 'Tuxtla Gutiérrez', telefono: '961 000 0005', whatsapp: '961 000 0005', horario: 'Lunes a viernes de 9 a 13 h y de 17 a 20 h', lat: 16.7685, lng: -93.1049 },
      { direccion: 'Av. 5 de Febrero 20', colonia: 'Centro', cp: '29160', municipio: 'Chiapa de Corzo', horario: 'Sábados de 9 a 14 h', lat: 16.7072, lng: -93.0127 },
    ],
  },
  Karla: {
    semblanza: 'Dermatóloga: enfermedades de la piel, el cabello y las uñas en todas las edades. (Ficha de demostración.)',
    servicios: ['Acné', 'Manchas en la piel', 'Dermatitis', 'Revisión de lunares', 'Caída del cabello'],
    consultorios: [
      { direccion: 'Calle Central Oriente 15', colonia: 'Centro', cp: '30700', municipio: 'Tapachula', whatsapp: '962 000 0006', horario: 'Martes a sábado de 10 a 15 h', lat: 14.9022, lng: -92.2569 },
    ],
  },
  Luis: {
    semblanza: 'Médico familiar: atención integral de adultos y niños, enfermedades crónicas y prevención. (Ficha de demostración.)',
    servicios: ['Diabetes', 'Hipertensión arterial', 'Certificados médicos', 'Chequeo general'],
    consultorios: [
      { direccion: '1a Calle Sur Poniente 40', colonia: 'Centro', cp: '30000', municipio: 'Comitán de Domínguez', telefono: '963 000 0007', whatsapp: '963 000 0007', horario: 'Lunes a sábado de 8 a 14 h', lat: 16.2511, lng: -92.1342 },
    ],
  },
  Mariana: {
    semblanza: 'Oftalmóloga: salud visual, cataratas y glaucoma. (Ficha de demostración.)',
    servicios: ['Examen de la vista', 'Cataratas', 'Glaucoma', 'Retinopatía diabética'],
    consultorios: [
      { direccion: 'Av. 14 de Septiembre Poniente 800', colonia: 'Penipak', cp: '29060', municipio: 'Tuxtla Gutiérrez', telefono: '961 000 0008', horario: 'Lunes a viernes de 9 a 17 h', lat: 16.7519, lng: -93.1558 },
    ],
  },
  Nicolás: {
    semblanza: 'Traumatólogo y ortopedista: lesiones deportivas, fracturas y dolor de articulaciones. (Ficha de demostración.)',
    servicios: ['Fracturas', 'Lesiones deportivas', 'Dolor de rodilla', 'Dolor de espalda', 'Artroscopia'],
    consultorios: [
      { direccion: 'Blvd. Ángel Albino Corzo 1500', colonia: 'Las Arboledas', cp: '29030', municipio: 'Tuxtla Gutiérrez', whatsapp: '961 000 0009', horario: 'Lunes a viernes de 16 a 21 h', lat: 16.7458, lng: -93.0929 },
    ],
  },
}

async function main() {
  console.log('Cargando datos de demostración…')
  const passwordHash = await hashContrasena(CONTRASENA)
  const especialidades = new Map((await prisma.especialidad.findMany({ where: { padreId: null } })).map(e => [e.nombre, e.id]))
  const rolAfiliado = await prisma.rol.findUnique({ where: { clave: 'MEDICO_AFILIADO' } })
  const rolRepresentante = await prisma.rol.findUnique({ where: { clave: 'REPRESENTANTE_COLEGIO' } })

  const municipios = new Map((await prisma.municipio.findMany({ select: { id: true, nombre: true } })).map(m => [m.nombre, m.id]))
  const orgs = new Map<string, string>()
  for (const o of ORGANIZACIONES) {
    const existente = await prisma.organizacion.findUnique({ where: { slug: o.slug } })
    const org = existente ?? await prisma.organizacion.create({
      data: {
        slug: o.slug,
        tipo: o.tipo,
        nombre: o.nombre,
        siglas: o.siglas,
        municipio: o.municipio,
        descripcion: 'Organización de DEMOSTRACIÓN para probar la plataforma. No corresponde a ninguna organización real.',
        estadoAfiliacion: o.estado,
        afiliaciones: { create: { estado: o.estado, desde: fecha(o.desde), motivo: 'Datos de demostración' } },
      },
    })
    orgs.set(o.slug, org.id)
  }

  for (const [i, m] of MEDICOS.entries()) {
    const email = `${m.nombre.toLowerCase()}.${m.apellido.toLowerCase()}@demo.feacomech.local`
    if (await prisma.usuario.findUnique({ where: { email } })) continue
    const activa = m.estado === 'ACTIVA'
    await prisma.usuario.create({
      data: {
        email,
        passwordHash,
        nombre: m.nombre,
        apellidoPaterno: `${m.apellido} (demo)`,
        debeCambiarPassword: false,
        ultimoAcceso: activa ? new Date() : null,
        perfil: {
          create: {
            cedulaProfesional: String(9000000 + i),
            especialidadId: especialidades.get(m.esp) ?? null,
            publicarDirectorio: m.publica,
            consentimientoEn: m.publica ? new Date() : null,
            ...(m.publica ? fichaDe(m.nombre, m.apellido, municipios) : {}),
          },
        },
        membresias: {
          create: {
            organizacionId: orgs.get(m.org)!,
            estado: m.estado,
            desde: activa ? fecha(`2026-0${1 + (i % 9)}-15`) : null,
            comentario: activa ? null : 'Solicitud de demostración',
          },
        },
        ...(activa && rolAfiliado ? { roles: { create: { rolId: rolAfiliado.id } } } : {}),
      },
    })
  }

  // Representante del colegio A, para probar la vista con alcance de organización.
  const repEmail = 'representante@demo.feacomech.local'
  if (rolRepresentante && !(await prisma.usuario.findUnique({ where: { email: repEmail } }))) {
    await prisma.usuario.create({
      data: {
        email: repEmail,
        passwordHash,
        nombre: 'Representante',
        apellidoPaterno: 'Colegio A (demo)',
        debeCambiarPassword: false,
        roles: { create: { rolId: rolRepresentante.id, organizacionId: orgs.get('demo-colegio-a')! } },
      },
    })
  }

  console.log(`Listo. Usuarios de demostración con contraseña "${CONTRASENA}":`)
  console.log(`  ${repEmail} (representante del Colegio A)`)
  console.log('  andrea.ruiz@demo.feacomech.local (médica afiliada)')
}

function fichaDe(nombre: string, apellido: string, municipios: Map<string, string>) {
  const f = FICHAS[nombre]
  return {
    estadoValidacion: 'VALIDADO' as const,
    validadoEn: new Date(),
    slug: `${nombre}-${apellido}-demo`.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, ''),
    ...(f
      ? {
          semblanza: f.semblanza,
          servicios: f.servicios.join('\n'),
          consultorios: {
            create: f.consultorios
              .filter(c => municipios.has(c.municipio))
              .map((c, orden) => ({ orden, nombre: c.nombre ?? null, direccion: c.direccion, colonia: c.colonia, codigoPostal: c.cp, municipioId: municipios.get(c.municipio)!, telefono: c.telefono ?? null, whatsapp: c.whatsapp ?? null, horario: c.horario, latitud: c.lat, longitud: c.lng })),
          },
        }
      : {}),
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
