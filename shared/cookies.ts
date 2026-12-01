// Inventario de cookies y almacenamiento del navegador que usa el sitio, y de los servicios de
// terceros incrustados. Lo muestran /politica-de-cookies y el aviso de cookies (SitioAvisoCookies).
// Al agregar o quitar una cookie o una llave de localStorage/sessionStorage, actualizar esta lista
// y COOKIES_ACTUALIZADO; si cambia lo que se le informa al usuario, subir COOKIES_VERSION para que
// el aviso vuelva a mostrarse.

export const COOKIES_ACTUALIZADO = '1 de diciembre de 2026'
export const COOKIES_VERSION = '2026-12-01'
/** Llave de localStorage donde se recuerda que el usuario ya vio el aviso (guarda COOKIES_VERSION). */
export const LLAVE_AVISO_COOKIES = 'feacomech-aviso-cookies'

export type TipoAlmacen = 'Cookie' | 'Almacenamiento local' | 'Almacenamiento de sesión'

export interface ElementoAlmacen {
  nombre: string
  tipo: TipoAlmacen
  finalidad: string
  duracion: string
  /** Dónde se usa, cuando no es en todo el sitio. */
  ambito?: string
}

/** Todo es propio y técnico: necesario para el funcionamiento o para recordar una elección del usuario. */
export const ALMACEN_PROPIO: ElementoAlmacen[] = [
  { nombre: 'feacomech-sesion', tipo: 'Cookie', finalidad: 'Mantiene iniciada su sesión en la plataforma de afiliados. Va cifrada y sellada, y el navegador no permite leerla a ningún programa de la página (HttpOnly).', duracion: '12 horas', ambito: 'Plataforma de afiliados' },
  { nombre: 'feacomech-acceso', tipo: 'Cookie', finalidad: 'Habilita el acceso a la plataforma de afiliados desde este navegador. Es una medida de seguridad (HttpOnly).', duracion: 'Hasta 400 días', ambito: 'Plataforma de afiliados' },
  { nombre: 'feacomech-afiliado', tipo: 'Cookie', finalidad: 'Muestra en el portal el enlace a la plataforma a quienes ya tienen acceso. No contiene datos personales.', duracion: 'Hasta 400 días' },
  { nombre: 'feacomech-tema', tipo: 'Almacenamiento local', finalidad: 'Recuerda si eligió el tema claro u oscuro.', duracion: 'Hasta que la borre' },
  { nombre: LLAVE_AVISO_COOKIES, tipo: 'Almacenamiento local', finalidad: 'Recuerda que ya leyó el aviso de cookies, para no mostrárselo en cada visita.', duracion: 'Hasta que la borre' },
  { nombre: 'fea-intro', tipo: 'Almacenamiento de sesión', finalidad: 'Evita repetir la animación de bienvenida en la misma visita.', duracion: 'Se borra al cerrar la pestaña' },
  { nombre: 'feacomech-jornadas-2026-pase', tipo: 'Almacenamiento local', finalidad: 'Guarda su pase de asistencia (código, nombre y días registrados) para mostrárselo de nuevo los días siguientes sin volver a escribir su correo.', duracion: 'Hasta que la borre', ambito: 'Registro de asistencia de las Jornadas' },
  { nombre: 'muro-jornadas-nombre', tipo: 'Almacenamiento local', finalidad: 'Recuerda el nombre que escribió para firmar sus publicaciones.', duracion: 'Hasta que la borre', ambito: 'Muro de las Jornadas' },
  { nombre: 'muro-jornadas-megusta', tipo: 'Almacenamiento local', finalidad: 'Recuerda las publicaciones que marcó con «me gusta».', duracion: 'Hasta que la borre', ambito: 'Muro de las Jornadas' },
]

export interface Tercero {
  nombre: string
  donde: string
  descripcion: string
  politica: string
}

/** Contenido de terceros incrustado. Ninguno se usa para publicidad ni para medir audiencias. */
export const TERCEROS: Tercero[] = [
  {
    nombre: 'Google Maps',
    donde: 'Mapa de la sede en la página de las Jornadas',
    descripcion: 'El mapa sólo se carga si usted pulsa «Mostrar mapa». A partir de ese momento Google recibe su dirección IP y puede usar sus propias cookies, conforme a su política.',
    politica: 'https://policies.google.com/technologies/cookies?hl=es',
  },
  {
    nombre: 'OpenStreetMap',
    donde: 'Mapa de ubicación en la página de Contacto',
    descripcion: 'Para dibujar el mapa, la Fundación OpenStreetMap recibe su dirección IP. No usa cookies de publicidad ni de rastreo.',
    politica: 'https://osmfoundation.org/wiki/Privacy_Policy',
  },
]
