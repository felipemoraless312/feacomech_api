import { z } from 'zod'
import { correoSchema } from './auth'
import { opcional, paginacion, requerido, telefono } from './comunes'

export const TIPOS_NOTICIA = ['COMUNICADO', 'NOTICIA', 'ACTIVIDAD', 'PUBLICACION'] as const
export const ESTADOS_NOTICIA = ['BORRADOR', 'REVISION', 'PUBLICADA', 'RETIRADA'] as const
export const TIPOS_VINCULO = ['INSTITUCION', 'CONVENIO', 'ORGANISMO'] as const
export const ESTADOS_MENSAJE = ['NUEVO', 'ATENDIDO', 'ARCHIVADO'] as const

export const NOMBRE_NOTICIA: Record<(typeof TIPOS_NOTICIA)[number], string> = {
  COMUNICADO: 'Comunicado oficial',
  NOTICIA: 'Noticia',
  ACTIVIDAD: 'Actividad',
  PUBLICACION: 'Publicación',
}
export const NOMBRE_ESTADO_NOTICIA: Record<(typeof ESTADOS_NOTICIA)[number], string> = {
  BORRADOR: 'Borrador',
  REVISION: 'En revisión',
  PUBLICADA: 'Publicada',
  RETIRADA: 'Retirada',
}
export const NOMBRE_VINCULO: Record<(typeof TIPOS_VINCULO)[number], string> = {
  INSTITUCION: 'Institución colaboradora',
  CONVENIO: 'Convenio',
  ORGANISMO: 'Organismo relacionado',
}

const fechaOpcional = z.union([z.iso.date('Fecha no válida'), z.literal('')]).optional().nullable().transform(v => (v ? v : null))
const url = z.string().trim().max(300).optional().nullable()
  .transform(v => (v ? v : null))
  .refine(v => !v || /^https:\/\/\S+$/.test(v), 'Debe iniciar con https://')

export const noticiaSchema = z.object({
  tipo: z.enum(TIPOS_NOTICIA),
  titulo: requerido(200),
  resumen: opcional(400),
  contenido: z.string().trim().min(20, 'Escriba el contenido (mínimo 20 caracteres)').max(30_000),
  destacada: z.boolean().default(false),
  organizacionId: z.uuid().optional().nullable().transform(v => v ?? null),
})
export type NoticiaInput = z.input<typeof noticiaSchema>

export const noticiasQuery = z.object({
  q: z.string().trim().max(100).optional(),
  tipo: z.enum(TIPOS_NOTICIA).optional(),
  estado: z.enum(ESTADOS_NOTICIA).optional(),
  ...paginacion,
})

export const noticiasPublicasQuery = z.object({
  tipo: z.enum(TIPOS_NOTICIA).optional(),
  ...paginacion,
})

/** Transición de estado de una noticia. */
export const transicionNoticiaSchema = z.object({
  accion: z.enum(['ENVIAR_A_REVISION', 'DEVOLVER', 'PUBLICAR', 'RETIRAR']),
  motivo: opcional(500),
})

export const vinculoSchema = z.object({
  tipo: z.enum(TIPOS_VINCULO),
  nombre: requerido(200),
  descripcion: opcional(2000),
  sitioWeb: url,
  fechaFirma: fechaOpcional,
  vigenciaHasta: fechaOpcional,
  orden: z.number().int().min(0).max(999).default(0),
  publicado: z.boolean().default(false),
})
export type VinculoInput = z.input<typeof vinculoSchema>

/**
 * Asuntos del formulario de contacto: el visitante elige uno y, si es «Otro asunto», lo escribe.
 * `id` va en la dirección (/contacto?asunto=directorio-medico) para llegar con él ya elegido.
 * El formulario del directorio médico no es público: el médico lo pide aquí y la Federación le
 * manda el enlace por correo.
 */
export const ASUNTOS_CONTACTO = [
  { id: 'directorio-medico', icono: 'i-lucide-map-pinned', texto: 'Formulario del directorio médico', ayuda: 'Le enviaremos a su correo el enlace del formulario para aparecer en el directorio médico.', ejemplo: 'Soy médico(a) especialista en… y quisiera recibir el formulario para aparecer en el directorio médico.' },
  { id: 'colegio', icono: 'i-lucide-landmark', texto: 'Incorporar mi colegio a la Federación', ayuda: 'Cuéntenos el nombre del colegio o asociación y le enviaremos los requisitos.', ejemplo: 'Somos el colegio… y nos interesa incorporarnos a la Federación.' },
  { id: 'afiliacion', icono: 'i-lucide-stethoscope', texto: 'Afiliación como profesional de la salud', ayuda: 'Indique su profesión o especialidad y su municipio; le orientamos sobre el colegio que le corresponde.', ejemplo: 'Soy… en… y quisiera saber a qué colegio puedo afiliarme.' },
  { id: 'constancias', icono: 'i-lucide-award', texto: 'Constancias y eventos', ayuda: 'Si es sobre una constancia, incluya el nombre del evento y el folio si lo tiene.', ejemplo: 'Asistí a… y no encuentro mi constancia.' },
  { id: 'vinculacion', icono: 'i-lucide-handshake', texto: 'Vinculación institucional', ayuda: 'Cuéntenos de qué institución nos escribe y qué propone.', ejemplo: 'Le escribo de… para proponer…' },
  { id: 'otro', icono: 'i-lucide-message-circle-more', texto: 'Otro asunto', ayuda: '', ejemplo: 'Escriba aquí su mensaje.' },
] as const
export type AsuntoContactoId = (typeof ASUNTOS_CONTACTO)[number]['id']

/** Asunto con el que un médico pide el formulario del directorio: entonces se pide su colegio. */
export const ASUNTO_FORMULARIO_DIRECTORIO = ASUNTOS_CONTACTO[0].texto

/**
 * Formulario de contacto. `sitio` es un campo trampa: las personas lo dejan vacío. `colegio`:
 * el colegio al que está afiliado quien pide el formulario del directorio médico (obligatorio
 * sólo en ese asunto); se guarda al inicio del mensaje.
 */
export const contactoSchema = z.object({
  nombre: requerido(120),
  email: correoSchema,
  telefono,
  asunto: requerido(160),
  colegio: opcional(200),
  mensaje: z.string().trim().min(10, 'Escriba su mensaje (mínimo 10 caracteres)').max(5000),
  aceptaAviso: z.literal(true, 'Debe aceptar el aviso de privacidad'),
  sitio: z.string().max(0).optional(),
}).superRefine((d, ctx) => {
  if (d.asunto === ASUNTO_FORMULARIO_DIRECTORIO && !d.colegio) {
    ctx.addIssue({ code: 'custom', path: ['colegio'], message: 'Indique el colegio al que está afiliado' })
  }
})
export type ContactoInput = z.input<typeof contactoSchema>

export const mensajesQuery = z.object({
  estado: z.enum(ESTADOS_MENSAJE).optional(),
  ...paginacion,
})

export const atenderMensajeSchema = z.object({
  estado: z.enum(ESTADOS_MENSAJE),
  nota: opcional(1000),
})
