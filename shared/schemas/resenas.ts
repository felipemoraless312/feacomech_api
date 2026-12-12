// Reseñas de pacientes en el directorio médico (ver server/services/resenas.ts).
import { z } from 'zod'
import { textoNoPermitido } from '../muro-jornadas'
import { paginacion } from './comunes'

/** Reportes de visitantes con que una reseña se oculta hasta que la Federación la revise. */
export const REPORTES_PARA_REVISAR = 3
export const MAX_COMENTARIO_RESENA = 1000
/** Segundos mínimos entre abrir el formulario y enviarlo (los robots lo llenan al instante). */
export const SEGUNDOS_MINIMOS_RESENA = 4

/** Aspectos que el paciente puede calificar además de la calificación general. */
export const ASPECTOS_RESENA = [
  { clave: 'trato', texto: 'Trato' },
  { clave: 'puntualidad', texto: 'Puntualidad' },
  { clave: 'claridad', texto: 'Explica con claridad' },
] as const

const estrellas = z.coerce.number().int().min(1, 'Elija de 1 a 5 estrellas').max(5)
const aspecto = z.coerce.number().int().min(1).max(5).optional().nullable().transform(v => v ?? null)

/** Ni enlaces, ni correos, ni teléfonos dentro del comentario (spam y datos personales). */
function datosNoPermitidos(t: string): string | null {
  if (/https?:\/\/|www\.|\.(com|mx|net|org)\b/i.test(t)) return 'No incluya enlaces en su opinión.'
  if (/\S+@\S+\.\S+/.test(t)) return 'No incluya correos en su opinión.'
  if ((t.match(/\d/g)?.length ?? 0) >= 8 && /\d[\d\s().-]{7,}\d/.test(t)) return 'No incluya teléfonos en su opinión.'
  return null
}

export const nuevaResenaSchema = z.object({
  nombre: z.string().trim().min(2, 'Escriba su nombre').max(60, 'Máximo 60 caracteres')
    .superRefine((v, ctx) => {
      const e = textoNoPermitido(v)
      if (e) ctx.addIssue({ code: 'custom', message: e })
    }),
  correo: z.string().trim().toLowerCase().max(254).pipe(z.email('Correo no válido')),
  calificacion: estrellas,
  trato: aspecto,
  puntualidad: aspecto,
  claridad: aspecto,
  comentario: z.string().trim().max(MAX_COMENTARIO_RESENA, `Máximo ${MAX_COMENTARIO_RESENA} caracteres`).optional().nullable()
    .transform(v => (v ? v : null))
    .superRefine((v, ctx) => {
      const e = v && (textoNoPermitido(v) ?? datosNoPermitidos(v))
      if (e) ctx.addIssue({ code: 'custom', message: e })
    }),
  acepto: z.literal(true, 'Acepte el aviso de privacidad para enviar su opinión'),
  /** Campo trampa: las personas no lo ven; los robots lo llenan. */
  sitioWeb: z.string().max(200).optional(),
  /** Momento en que se abrió el formulario (ms). */
  abiertoEn: z.coerce.number().int().positive(),
})
export type NuevaResena = z.input<typeof nuevaResenaSchema>

export const confirmarResenaSchema = z.object({ token: z.string().trim().min(20).max(100) })

export const resenasPublicasQuery = z.object({ ...paginacion, porPagina: z.coerce.number().int().min(1).max(30).default(10) })

export const ESTADOS_RESENA = ['SIN_CONFIRMAR', 'PUBLICADA', 'EN_REVISION', 'RETIRADA'] as const
export type EstadoResena = (typeof ESTADOS_RESENA)[number]

export const resenasModeracionQuery = z.object({
  estado: z.enum(['EN_REVISION', 'REPORTADAS', 'PUBLICADA', 'RETIRADA']).default('EN_REVISION'),
  ...paginacion,
})

export const moderarResenaSchema = z.discriminatedUnion('accion', [
  z.object({ accion: z.literal('publicar') }),
  z.object({ accion: z.literal('retirar'), motivo: z.string().trim().min(3, 'Escriba el motivo').max(500) }),
])
