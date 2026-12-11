// Textos de las constancias de las Jornadas 2026, según el tipo de participación.
// La redacción sigue el diseño oficial (CONSTANCIAS.ai): sólo cambia el párrafo bajo el nombre.

export type TipoParticipacion = 'ASISTENTE' | 'PONENTE' | 'TALLER' | 'CARTEL' | 'COORDINADOR' | 'ORGANIZADOR' | 'EVALUADOR' | 'PRESENTADOR' | 'STAFF'

/** Renglones del evento, tal como se cortan en el diseño. */
const E = ['JORNADAS MÉDICAS FEACOMECH &', 'SIMPOSIO DE DERMATOLOGÍA 2026,', 'realizado el 26, 27 y 28 de noviembre del 2026 en', 'Tuxtla Gutiérrez, Chiapas.']
const [E1, ...RESTO] = E
const mayus = (d: string | null) => (d ?? '').trim().replace(/[.\s]+$/, '').toLocaleUpperCase('es-MX')

/** `renglones`: el párrafo bajo el nombre, un elemento por renglón (los largos se parten solos). */
export const PARTICIPACION: Record<TipoParticipacion, { documento: string, etiqueta: string, icono: string, renglones: (detalle: string | null) => string[] }> = {
  ASISTENTE: {
    documento: 'Constancia',
    etiqueta: 'Asistente',
    icono: 'i-lucide-user-check',
    renglones: () => ['por haber asistido a:', ...E],
  },
  PONENTE: {
    documento: 'Constancia',
    etiqueta: 'Ponente',
    icono: 'i-lucide-mic',
    renglones: () => ['por haber participado como PONENTE', `en las ${E1}`, ...RESTO],
  },
  TALLER: {
    documento: 'Constancia',
    etiqueta: 'Taller',
    icono: 'i-lucide-hand',
    renglones: d => [d ? `por haber participado en el taller: ${mayus(d)}.` : 'por haber participado en un taller', `Impartido durante las ${E1}`, ...RESTO],
  },
  CARTEL: {
    documento: 'Constancia',
    etiqueta: 'Cartel científico',
    icono: 'i-lucide-presentation',
    renglones: d => [d ? `por haber presentado el cartel científico: ${mayus(d)},` : 'por haber presentado un cartel científico', `en las ${E1}`, ...RESTO],
  },
  COORDINADOR: {
    documento: 'Constancia',
    etiqueta: 'Coordinación',
    icono: 'i-lucide-users',
    renglones: () => ['por haber participado como COORDINADOR', `en las ${E1}`, ...RESTO],
  },
  ORGANIZADOR: {
    documento: 'Constancia',
    etiqueta: 'Mesa directiva y organización',
    icono: 'i-lucide-award',
    renglones: () => ['por haber participado como', 'MIEMBRO DE LA MESA DIRECTIVA Y ORGANIZADOR', `de las ${E1}`, ...RESTO],
  },
  EVALUADOR: {
    documento: 'Constancia',
    etiqueta: 'Evaluación de carteles',
    icono: 'i-lucide-clipboard-check',
    renglones: () => ['por haber participado en la evaluación de Carteles Científicos', `durante las ${E1}`, ...RESTO],
  },
  // Una por cartel: el nombre lleva a todos sus autores, separados por comas.
  PRESENTADOR: {
    documento: 'Constancia',
    etiqueta: 'Presentación de cartel',
    icono: 'i-lucide-presentation',
    renglones: () => ['por haber participado como presentador de Carteles Científicos', `durante las ${E1}`, ...RESTO],
  },
  STAFF: {
    documento: 'Constancia',
    etiqueta: 'Staff',
    icono: 'i-lucide-hard-hat',
    renglones: () => ['por haber participado como STAFF', `en las ${E1}`, ...RESTO],
  },
}

/** Los nombres de una constancia con varias personas (presentadores de un cartel). */
export const nombresConstancia = (nombre: string) => nombre.split(/\s*,\s*/).filter(Boolean)

/**
 * QR del IESCH que trae el diseño oficial en algunas constancias (curso con aval académico).
 * Va en su lugar original, a la derecha; el de validación de la FEACOMECH se mueve a la izquierda.
 */
export function qrIesch(tipo: TipoParticipacion, detalle: string | null): string | null {
  const base = 'https://ieschiapas.edu.mx/medicina/cursos/'
  if (tipo === 'ASISTENTE') return `${base}_3a.html`
  if (tipo === 'TALLER' && /electrocardio/i.test(detalle ?? '')) return `${base}_1.html`
  if (tipo === 'TALLER' && /acceso/i.test(detalle ?? '')) return `${base}_2.html`
  return null
}
