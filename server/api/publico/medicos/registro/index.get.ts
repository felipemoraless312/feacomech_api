import { catalogosRegistro } from '~~/server/services/registro-directorio'

/** Catálogos del formulario público de registro: especialidades, municipios y colegios. */
export default defineEventHandler(() => catalogosRegistro())
