// Registro público en el directorio médico (/medicos/registro): lo llena el propio médico desde
// un enlace, sin cuenta. La Federación revisa la solicitud y, al aprobarla, se publica su ficha.
import { z } from 'zod'
import { opcional, requerido, telefono } from './comunes'
import { consultorioSchema, MAX_CONSULTORIOS, MAX_SERVICIOS, sitioWebSchema } from './directorio-medico'

/** Foto de la ficha: el navegador la recorta a un JPEG cuadrado antes de subirla. */
export const MAX_BYTES_FOTO_REGISTRO = 2 * 1024 * 1024

/** Regímenes fiscales del SAT que usan los médicos (clave del catálogo c_RegimenFiscal). */
export const REGIMENES_FISCALES = [
  { clave: '612', nombre: 'Actividades empresariales y profesionales' },
  { clave: '626', nombre: 'Régimen Simplificado de Confianza (RESICO)' },
  { clave: '605', nombre: 'Sueldos y salarios' },
  { clave: '601', nombre: 'General de ley, personas morales' },
  { clave: '616', nombre: 'Sin obligaciones fiscales' },
] as const
export const nombreRegimen = (clave: string | null | undefined) => REGIMENES_FISCALES.find(r => r.clave === clave)?.nombre ?? null

/** RFC: 4 letras (persona física) o 3 (persona moral), fecha AAMMDD y homoclave de 3. */
export const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/
export const limpiarRfc = (v: string) => v.toUpperCase().replace(/[^A-ZÑ&\d]/g, '')

const celular = z.string().trim()
  .transform(v => v.replace(/\D/g, ''))
  .refine(v => /^\d{10}$/.test(v), 'Escriba los 10 dígitos de su celular')

const cedulaRequerida = z.string().trim()
  .transform(v => v.replace(/\s/g, ''))
  .refine(v => /^\d{7,8}$/.test(v), 'La cédula tiene 7 u 8 dígitos')

const cedulaOpcional = z.string().trim().optional().nullable()
  .transform(v => (v ? v.replace(/\s/g, '') : null))
  .refine(v => !v || /^\d{7,8}$/.test(v), 'La cédula tiene 7 u 8 dígitos')

const uuidOpcional = z.string().optional().nullable()
  .transform(v => (v ? v : null))
  .refine(v => !v || z.uuid().safeParse(v).success, 'Opción no válida')

/** CURP: 4 letras, fecha AAMMDD, sexo (H, M o X), estado, 3 consonantes, homoclave y dígito. */
export const CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/
export const limpiarCurp = (v: string) => v.toUpperCase().replace(/[^A-Z\d]/g, '')

/** Fecha AAAA-MM-DD (campo date del navegador), opcional. */
const fechaOpcional = z.string().trim().optional().nullable()
  .transform(v => (v ? v : null))
  .refine(v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), 'Fecha no válida')

/**
 * Campos del formulario (sin las reglas entre campos): permite validar paso por paso con .pick().
 * El orden es el de captura: nombre, RFC, CURP, cédulas, certificaciones, contacto y domicilio
 * de trabajo; después, si quiere aparecer en el directorio, su ficha (servicios, semblanza). El
 * colegio es obligatorio para todos: la Federación sólo registra a médicos colegiados.
 */
export const registroDirectorioBase = z.object({
  // 1. Datos personales
  titulo: z.enum(['Dr.', 'Dra.']),
  nombre: requerido(80),
  apellidoPaterno: requerido(60),
  apellidoMaterno: opcional(60),
  rfc: z.string().trim().transform(limpiarRfc).refine(v => RFC.test(v), 'Revise su RFC: 13 caracteres, como GORL900101AB1'),
  curp: z.string().trim().transform(limpiarCurp).refine(v => CURP.test(v), 'Revise su CURP: 18 caracteres, como GORL900101MCSNPR09'),
  // 2. Cédulas y certificaciones
  cedula: cedulaRequerida,
  especialidadId: uuidOpcional,
  /** Si su especialidad no está en la lista. */
  especialidadOtra: opcional(100),
  subespecialidadId: uuidOpcional,
  cedulaEspecialidad: cedulaOpcional,
  /** Certificación vigente del consejo de su especialidad (o de medicina general). */
  certConsejo: z.boolean().default(false),
  certConsejoNombre: opcional(150),
  certConsejoFolio: opcional(60),
  certConsejoVigencia: fechaOpcional,
  /** Certificación del CMM. */
  certCmm: z.boolean().default(false),
  certCmmFolio: opcional(60),
  certCmmVigencia: fechaOpcional,
  // 3. Contacto
  correo: z.string().trim().toLowerCase().pipe(z.email('Correo no válido').max(160)),
  celular,
  /** WhatsApp para pacientes, si es otro número que el celular. */
  whatsapp: telefono,
  // 4. Domicilio de trabajo: hospital o institución y/o consultorio particular
  institucion: opcional(150),
  cargo: opcional(120),
  municipioTrabajoId: uuidOpcional,
  direccionTrabajo: opcional(200),
  coloniaTrabajo: opcional(120),
  codigoPostalTrabajo: z.string().trim().optional().nullable().transform(v => (v ? v : null))
    .refine(v => !v || /^\d{5}$/.test(v), 'El código postal tiene 5 dígitos'),
  consultorios: z.array(consultorioSchema).max(MAX_CONSULTORIOS, `Máximo ${MAX_CONSULTORIOS} consultorios`).default([]),
  // Directorio médico: si quiere aparecer y con qué domicilios
  apareceDirectorio: z.boolean({ error: 'Indique si quiere aparecer en el directorio' }),
  /** Domicilio del hospital o institución en su ficha pública. */
  mostrarInstitucion: z.boolean().default(false),
  /** Índices de los consultorios que se publican. */
  consultoriosPublicos: z.array(z.number().int().min(0).max(MAX_CONSULTORIOS - 1)).default([]),
  /** Colegio de la Federación al que pertenece (slug). Obligatorio: lo confirma su presidencia. */
  colegio: opcional(120),
  // 5. Su ficha (sólo si aparece en el directorio)
  servicios: z.array(z.string().trim().min(1).max(80, 'Cada servicio con un máximo de 80 caracteres'))
    .max(MAX_SERVICIOS, `Máximo ${MAX_SERVICIOS} servicios`).default([])
    .transform(l => [...new Set(l.map(s => s.replace(/^[-•·*]\s*/, '')).filter(Boolean))]),
  semblanza: opcional(1500),
  /** Sitio web propio o de su clínica (en su ficha). No confundir con «sitioWeb», la trampa para robots. */
  paginaWeb: sitioWebSchema,
  /** Solicitudes anteriores: régimen y C.P. fiscal ya no se piden, pero se conservan si vienen. */
  regimenFiscal: z.string().optional().nullable().transform(v => (v ? v : null))
    .refine(v => !v || REGIMENES_FISCALES.some(r => r.clave === v), 'Régimen no válido'),
  codigoPostalFiscal: z.string().trim().optional().nullable().transform(v => (v ? v : null))
    .refine(v => !v || /^\d{5}$/.test(v), 'El código postal tiene 5 dígitos'),
  // Consentimientos
  aceptaAviso: z.literal(true, 'Debe aceptar el aviso de privacidad'),
  autorizaPublicar: z.boolean().default(false),
  /** Trampa para robots: un campo oculto que una persona nunca llena. */
  sitioWeb: z.string().max(0).optional(),
})

export const registroDirectorioSchema = registroDirectorioBase
  .superRefine((d, ctx) => {
    const falta = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
    if (d.subespecialidadId && !d.especialidadId && !d.especialidadOtra) falta('subespecialidadId', 'Elija primero la especialidad')
    if (d.certConsejo && !d.certConsejoNombre) falta('certConsejoNombre', 'Escriba el nombre del consejo')
    if (d.certConsejo && !d.certConsejoVigencia) falta('certConsejoVigencia', 'Indique hasta cuándo está vigente')
    if (d.certCmm && !d.certCmmVigencia) falta('certCmmVigencia', 'Indique hasta cuándo está vigente')
    if (d.institucion) {
      if (!d.municipioTrabajoId) falta('municipioTrabajoId', 'Elija el municipio')
      if (!d.direccionTrabajo) falta('direccionTrabajo', 'Escriba la calle y el número')
    }
    if (!d.institucion && !d.consultorios.length) falta('institucion', 'Indique al menos un domicilio de trabajo')
    if (!d.colegio) falta('colegio', 'Elija su colegio')
    if (d.consultoriosPublicos.some(i => i >= d.consultorios.length)) falta('consultoriosPublicos', 'Consultorio no válido')
    if (d.apareceDirectorio) {
      if (!d.consultoriosPublicos.length && !(d.mostrarInstitucion && d.institucion)) falta('consultoriosPublicos', 'Elija qué domicilio aparecerá en el directorio')
      if (!d.autorizaPublicar) falta('autorizaPublicar', 'Debe autorizar la publicación de su ficha')
    }
  })

export type RegistroDirectorioInput = z.input<typeof registroDirectorioSchema>
export type RegistroDirectorioDatos = z.output<typeof registroDirectorioSchema>

// -- Horario de atención ------------------------------------------------------------------

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const
export const DIAS_CORTOS = ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'] as const

export interface Turno { de: string, a: string }

/** «09:00» → «9:00»; «14:00» → «14:00». */
const hora = (h: string) => h.replace(/^0(\d)/, '$1')

/** Agrupa días seguidos: [0,1,2,3,4,5] → «Lunes a sábado»; [0,2,4] → «Lunes, miércoles y viernes». */
export function textoDias(dias: number[]): string {
  const orden = [...new Set(dias)].filter(d => d >= 0 && d < 7).sort((a, b) => a - b)
  if (!orden.length) return ''
  const tramos: number[][] = []
  for (const d of orden) {
    const ultimo = tramos.at(-1)
    if (ultimo && d === ultimo.at(-1)! + 1) ultimo.push(d)
    else tramos.push([d])
  }
  const partes = tramos.flatMap(t => (t.length >= 3 ? [`${DIAS[t[0]!]} a ${DIAS[t.at(-1)!]}`] : t.map(d => DIAS[d]!)))
  const texto = (partes.length === 1 ? partes[0]! : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`).toLowerCase()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** «Lunes a viernes de 9:00 a 14:00 y de 16:00 a 20:00». */
export function textoHorario(dias: number[], turnos: Turno[]): string {
  const d = textoDias(dias)
  const t = turnos.filter(x => x.de && x.a).map(x => `de ${hora(x.de)} a ${hora(x.a)}`)
  if (!d) return ''
  return t.length ? `${d} ${t.join(' y ')}` : d
}

/** Horario capturado con botones (días y turnos) más una nota libre. */
export interface HorarioForm { dias: number[], turnos: Turno[], notas: string }

/** Texto final del horario (lo que se guarda en el consultorio). */
export function horarioTexto(h: HorarioForm): string {
  return [textoHorario(h.dias, h.turnos), h.notas.trim()].filter(Boolean).join('. ').slice(0, 300)
}

// -- Sugerencias de servicios ---------------------------------------------------------------

const GENERALES = ['Consulta general', 'Certificado médico', 'Control de diabetes', 'Control de hipertensión', 'Chequeo preventivo', 'Consulta a domicilio']

/** Servicios frecuentes por especialidad (se busca por palabra clave en el nombre). */
const POR_ESPECIALIDAD: [RegExp, string[]][] = [
  [/pediatr/i, ['Control del niño sano', 'Vacunación', 'Valoración del recién nacido', 'Infecciones respiratorias', 'Control de peso y talla', 'Alergias en niños']],
  [/ginec|obstet/i, ['Control prenatal', 'Ultrasonido obstétrico', 'Papanicolaou', 'Colposcopía', 'Planificación familiar', 'Menopausia', 'Atención del parto']],
  [/cardio/i, ['Electrocardiograma', 'Ecocardiograma', 'Prueba de esfuerzo', 'Holter', 'Hipertensión arterial', 'Arritmias', 'Valoración preoperatoria']],
  [/dermat/i, ['Acné', 'Revisión de lunares', 'Dermatitis', 'Caída del cabello', 'Enfermedades de las uñas', 'Biopsia de piel']],
  [/trauma|ortop/i, ['Fracturas', 'Esguinces', 'Lesiones deportivas', 'Dolor de rodilla', 'Dolor de columna', 'Infiltraciones', 'Artroscopía']],
  [/urolog/i, ['Próstata', 'Cálculos renales', 'Infecciones urinarias', 'Vasectomía', 'Disfunción eréctil', 'Incontinencia urinaria']],
  [/interna/i, ['Diabetes', 'Hipertensión arterial', 'Enfermedades de la tiroides', 'Colesterol alto', 'Valoración preoperatoria', 'Chequeo integral']],
  [/reumat/i, ['Artritis reumatoide', 'Lupus', 'Gota', 'Osteoartritis', 'Fibromialgia', 'Osteoporosis']],
  [/cirug.*general|^cirug/i, ['Hernias', 'Vesícula biliar', 'Apendicitis', 'Cirugía laparoscópica', 'Retiro de lipomas y quistes']],
  [/oftalm/i, ['Examen de la vista', 'Cataratas', 'Glaucoma', 'Retinopatía diabética', 'Cirugía refractiva']],
  [/psiqui/i, ['Depresión', 'Ansiedad', 'Trastornos del sueño', 'TDAH', 'Adicciones']],
  [/neurol/i, ['Migraña', 'Epilepsia', 'Parkinson', 'Demencias', 'Neuropatía']],
  [/otorrino/i, ['Sinusitis', 'Amigdalitis', 'Pérdida de audición', 'Vértigo', 'Ronquido y apnea del sueño']],
  [/gastro/i, ['Endoscopía', 'Colonoscopía', 'Gastritis y reflujo', 'Colitis', 'Hígado graso']],
  [/endocrin/i, ['Diabetes', 'Tiroides', 'Obesidad', 'Osteoporosis', 'Trastornos hormonales']],
  [/neumo/i, ['Asma', 'EPOC', 'Espirometría', 'Apnea del sueño', 'Tos crónica']],
  [/nefro/i, ['Enfermedad renal crónica', 'Hemodiálisis', 'Diálisis peritoneal', 'Hipertensión arterial']],
  [/anest/i, ['Valoración preanestésica', 'Clínica del dolor', 'Bloqueos', 'Sedación']],
  [/plást/i, ['Cirugía estética', 'Cirugía reconstructiva', 'Quemaduras', 'Cicatrices']],
  [/oncolog/i, ['Quimioterapia', 'Detección oportuna de cáncer', 'Segunda opinión', 'Cuidados paliativos']],
  [/geriatr/i, ['Valoración geriátrica', 'Demencias', 'Caídas', 'Polifarmacia']],
  [/famili/i, ['Consulta familiar', 'Control de enfermedades crónicas', 'Chequeo preventivo', 'Planificación familiar']],
  [/urgenc/i, ['Atención de urgencias', 'Suturas', 'Curaciones', 'Consulta a domicilio']],
]

export function sugerenciasServicios(especialidad: string | null | undefined): string[] {
  const propias = especialidad ? POR_ESPECIALIDAD.find(([r]) => r.test(especialidad))?.[1] ?? [] : []
  return [...new Set([...propias, ...GENERALES])]
}
