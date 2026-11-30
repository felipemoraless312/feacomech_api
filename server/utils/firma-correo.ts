// Firma de los correos con los datos institucionales de Configuración.
// Separado de correo.ts para que la plantilla no dependa de la base de datos.
import { esPorConfirmar } from '../../shared/parametros'
import { FIRMA_BASE, type Firma } from './correo'
import { obtenerParametro } from './parametros'

/**
 * Firma con los datos institucionales de Configuración (lo marcado «por confirmar» se omite).
 * Si la base de datos no responde, devuelve la firma base: el correo sale de todas formas.
 */
export async function firmaInstitucional(): Promise<Firma> {
  try {
    const d = await obtenerParametro('institucion')
    const v = (x: string | undefined, base: string) => (x && !esPorConfirmar(x) ? x : base)
    return {
      nombre: v(d.nombre, FIRMA_BASE.nombre),
      siglas: v(d.siglas, FIRMA_BASE.siglas),
      lema: v(d.lema, FIRMA_BASE.lema),
      ciudad: v(d.ciudad, FIRMA_BASE.ciudad),
      direccion: v(d.direccion, ''),
      telefono: v(d.telefono, ''),
      email: v(d.email, ''),
      sitioWeb: v(d.sitioWeb, ''),
      facebook: v(d.facebook, FIRMA_BASE.facebook),
    }
  }
  catch {
    return FIRMA_BASE
  }
}
