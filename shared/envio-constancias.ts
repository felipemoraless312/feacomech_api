// Envío por correo de las constancias de las Jornadas (panel de la plataforma).
import { z } from 'zod'

/** Estado mostrado en el panel. PENDIENTE = aún no se ha pedido su envío. */
export type EstadoEnvio = 'PENDIENTE' | 'EN_COLA' | 'ENVIANDO' | 'ENVIADO' | 'ERROR'

export const ESTADO_ENVIO: Record<EstadoEnvio, { etiqueta: string, color: 'neutral' | 'info' | 'warning' | 'success' | 'error', icono: string }> = {
  PENDIENTE: { etiqueta: 'Sin enviar', color: 'neutral', icono: 'i-lucide-circle-dashed' },
  EN_COLA: { etiqueta: 'En cola', color: 'info', icono: 'i-lucide-clock' },
  ENVIANDO: { etiqueta: 'Enviando', color: 'info', icono: 'i-lucide-loader' },
  ENVIADO: { etiqueta: 'Enviado', color: 'success', icono: 'i-lucide-mail-check' },
  ERROR: { etiqueta: 'Con error', color: 'error', icono: 'i-lucide-mail-x' },
}

/** Pausa entre un correo y el siguiente (el proveedor limita los envíos por hora). */
export const PAUSA_ENTRE_CORREOS_MS = 6_000

/** Filtro por tipo de constancia: con uno elegido, la lista y los correos llevan sólo ese tipo. */
export const TIPOS_ENVIO = ['TODOS', 'ASISTENTE', 'TALLER', 'PONENTE', 'CARTEL', 'PRESENTADOR', 'EVALUADOR', 'COORDINADOR', 'ORGANIZADOR', 'STAFF'] as const
export type TipoEnvio = (typeof TIPOS_ENVIO)[number]
const tipo = z.enum(TIPOS_ENVIO).default('TODOS')

const correo = z.string().trim().toLowerCase().email('Correo no válido').max(200)

export const filtroEnvioSchema = z.object({
  q: z.string().trim().max(100).default(''),
  estado: z.enum(['TODOS', 'PENDIENTE', 'EN_COLA', 'ENVIADO', 'ERROR']).default('TODOS'),
  tipo,
})

/** Encolar: correos concretos, o todos los de un estado (pendientes / con error). */
export const encolarSchema = z.union([
  z.object({ correos: z.array(correo).min(1).max(2000), tipo }),
  z.object({ estado: z.enum(['PENDIENTE', 'ERROR']), tipo }),
])

export const cancelarSchema = z.object({ correos: z.array(correo).max(2000).optional() })

/** Correo de prueba: las constancias de `correo`, enviadas a `para`. */
export const pruebaSchema = z.object({ correo, para: correo, tipo })

export const vistaPreviaSchema = z.object({ correo, tipo })

export const nombreConstancia = z.string().trim().min(3, 'Escriba el nombre completo').max(300)

/** Corrección de nombres: cada constancia tiene el suyo (registro de asistencia o participación). */
export const editarNombresSchema = z.object({
  cambios: z.array(z.object({
    origen: z.enum(['REGISTRO', 'PARTICIPACION']),
    id: z.uuid(),
    nombre: nombreConstancia,
  })).min(1).max(20),
})
