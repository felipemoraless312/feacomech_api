import { ROLES_SOLO_REGISTRO, type Alcance, type Permiso, type PermisosEfectivos } from '#shared/permisos'

export interface AccesoSesion {
  roles: { clave: string, nombre: string, organizacion: { id: string, nombre: string } | null }[]
  permisos: PermisosEfectivos
  /** Para permisos con alcance ORGANIZACION: en qué organizaciones aplican. */
  organizaciones: Partial<Record<Permiso, string[]>>
}

/**
 * Roles y permisos del usuario en el cliente, para mostrar u ocultar menús y botones.
 * El servidor valida siempre: ocultar un botón no protege la operación.
 * Se cargan de /api/auth/sesion al entrar a la plataforma (middleware auth.global).
 */
export function usePermisos() {
  const acceso = useState<AccesoSesion | null>('acceso', () => null)

  async function cargar(forzar = false): Promise<AccesoSesion> {
    if (acceso.value && !forzar) return acceso.value
    const r = await $fetch('/api/auth/sesion')
    acceso.value = { roles: r.roles, permisos: r.permisos, organizaciones: r.organizaciones }
    return acceso.value
  }

  /** ¿Tiene el permiso sobre esa organización? (alcance total, o es una de las suyas) */
  function puedeEn(permiso: Permiso, organizacionId: string) {
    const a = acceso.value?.permisos[permiso]
    return a === 'TOTAL' || (a === 'ORGANIZACION' && !!acceso.value?.organizaciones[permiso]?.includes(organizacionId))
  }

  return {
    acceso,
    cargar,
    limpiar: () => { acceso.value = null },
    puede: (permiso: Permiso) => !!acceso.value?.permisos[permiso],
    puedeEn,
    /** ¿Tiene el rol con alcance global (no sólo en una organización)? */
    tieneRol: (clave: string) => !!acceso.value?.roles.some(r => r.clave === clave && !r.organizacion),
    /** Sólo tiene roles de acceso limitado (presidencias): ve únicamente el registro de médicos. */
    soloRegistro: computed(() => !!acceso.value?.roles.length && acceso.value.roles.every(r => ROLES_SOLO_REGISTRO.includes(r.clave))),
    alcance: (permiso: Permiso): Alcance | null => acceso.value?.permisos[permiso] ?? null,
  }
}
