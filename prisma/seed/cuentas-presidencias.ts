// Cuentas de las presidencias para el registro de médicos (diciembre de 2026):
//   - una por colegio o asociación afiliada (rol PRESIDENTE_COLEGIO ligado a su organización):
//     da el visto bueno a los médicos que se registraron como integrantes de su colegio;
//   - presidencia@feacomech.com (rol REVISION_REGISTROS): aprobación final de la Federación.
// Por ahora sólo ven esa gestión (shared/permisos.ts → ROLES_SOLO_REGISTRO).
//
//   npm run db:cuentas-presidencias            crea las cuentas que falten
//   npm run db:cuentas-presidencias -- --generar  además crea la lista de contraseñas si no existe
//
// Las contraseñas viven fuera de git (prisma/seed/privado/cuentas-presidencias.json, ignorada) y
// se copian al servidor a mano; sin el archivo no se crea nada. Idempotente: a una cuenta que ya
// existe no se le cambia la contraseña (la pudo cambiar su titular); sólo se asegura su rol.
import 'dotenv/config'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../server/generated/prisma/client'
import { hashContrasena } from '../../server/utils/contrasenas'
import { colegioPorClave } from '../../shared/colegios'
import { MESA_DIRECTIVA_2026 } from '../../shared/jornadas2026-programa'
import { PRESIDENCIA_ACTUAL } from '../../shared/organizacion'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })

const DOMINIO = 'feacomech.com'

/** Usuario corto y fácil de dictar para cada colegio (clave de MESA_DIRECTIVA_2026.presidentes). */
const USUARIO: Record<string, string> = {
  'Anatomopatología': 'anatomopatologia',
  'Anestesiología': 'anestesiologia',
  'Angiología': 'angiologia',
  'Asociación Médica de Comitán': 'comitan',
  'Cirujanos Dentistas': 'dentistas',
  'Dermatología': 'dermatologia',
  'Ginecólogas/os y Obstetras': 'ginecologia',
  'Medicina Familiar': 'medicinafamiliar',
  'Medicina General': 'medicinageneral',
  'Neurociencias': 'neurociencias',
  'Oftalmología': 'oftalmologia',
  'Otorrinolaringología': 'otorrino',
  'Pediatría': 'pediatria',
  'Psicología': 'psicologia',
  'Químicos': 'quimicos',
  'Reumatología': 'reumatologia',
  'San Cristóbal de las Casas': 'sancristobal',
  'Trabajo Social': 'trabajosocial',
  'Traumatología': 'traumatologia',
  'Médicos Ecografistas de Chiapas': 'ecografistas',
  'Urgenciólogos': 'urgencias',
}

interface Cuenta {
  correo: string
  persona: string
  rol: 'PRESIDENTE_COLEGIO' | 'REVISION_REGISTROS'
  colegioSlug: string | null
  /** Prefijo de la contraseña (más 4 cifras al azar). */
  prefijo: string
}

const CUENTAS: Cuenta[] = [
  { correo: `presidencia@${DOMINIO}`, persona: PRESIDENCIA_ACTUAL.nombre, rol: 'REVISION_REGISTROS', colegioSlug: null, prefijo: 'Presidencia' },
  ...MESA_DIRECTIVA_2026.presidentes.map((p) => {
    const usuario = USUARIO[p.colegio]
    const colegio = colegioPorClave(p.colegio)
    if (!usuario || !colegio) throw new Error(`Falta el usuario o el colegio de «${p.colegio}»`)
    return { correo: `${usuario}@${DOMINIO}`, persona: p.nombre, rol: 'PRESIDENTE_COLEGIO' as const, colegioSlug: colegio.slug, prefijo: 'Colegio' }
  }),
]

/** «Dra. Iraís del Solar López» → nombre «Iraís», apellidos «del Solar» y «López». */
function partirNombre(completo: string) {
  const palabras = completo.replace(/^(Dra?|Psic|QFB|Mtra?|Lic)\.\s+/u, '').split(/\s+/)
  if (palabras.length <= 2) return { nombre: palabras[0]!, apellidoPaterno: palabras[1] ?? '', apellidoMaterno: null }
  const apellidoMaterno = palabras.pop()!
  let apellidoPaterno = palabras.pop()!
  while (palabras.length > 1 && /^(de|del|la|las|los|y)$/u.test(palabras.at(-1)!)) apellidoPaterno = `${palabras.pop()} ${apellidoPaterno}`
  return { nombre: palabras.join(' '), apellidoPaterno, apellidoMaterno }
}

const ARCHIVO = resolve(process.env.LISTA_PRESIDENCIAS ?? 'prisma/seed/privado/cuentas-presidencias.json')

function contrasenas(): Record<string, string> | null {
  if (existsSync(ARCHIVO)) return JSON.parse(readFileSync(ARCHIVO, 'utf8')) as Record<string, string>
  if (!process.argv.includes('--generar')) return null
  // Fáciles de dictar: «Colegio» o «Presidencia» y cuatro cifras al azar (cumple la política: 10+ caracteres, letra y número).
  const lista = Object.fromEntries(CUENTAS.map(c => [c.correo, `${c.prefijo}${String(crypto.getRandomValues(new Uint32Array(1))[0]! % 9000 + 1000)}`]))
  mkdirSync(dirname(ARCHIVO), { recursive: true })
  writeFileSync(ARCHIVO, `${JSON.stringify(lista, null, 2)}\n`)
  console.log(`  Contraseñas generadas en ${ARCHIVO}`)
  return lista
}

async function main() {
  const lista = contrasenas()
  if (!lista) {
    console.log('  Cuentas de presidencias: sin lista de contraseñas en este equipo, se omite.')
    return
  }
  const roles = new Map((await prisma.rol.findMany({ where: { clave: { in: ['PRESIDENTE_COLEGIO', 'REVISION_REGISTROS'] } } })).map(r => [r.clave, r.id]))
  let creadas = 0
  for (const c of CUENTAS) {
    const rolId = roles.get(c.rol)
    if (!rolId) throw new Error(`Falta el rol ${c.rol}: corra primero npm run db:seed`)
    const organizacion = c.colegioSlug ? await prisma.organizacion.findUnique({ where: { slug: c.colegioSlug }, select: { id: true } }) : null
    if (c.colegioSlug && !organizacion) {
      console.warn(`  ${c.correo}: el colegio ${c.colegioSlug} no está en la base (corra db:datos-reales), se omite.`)
      continue
    }
    let u = await prisma.usuario.findUnique({ where: { email: c.correo }, select: { id: true } })
    if (!u) {
      const password = lista[c.correo]
      if (!password) {
        console.warn(`  ${c.correo}: sin contraseña en la lista, se omite.`)
        continue
      }
      u = await prisma.usuario.create({
        data: { email: c.correo, passwordHash: await hashContrasena(password), ...partirNombre(c.persona), debeCambiarPassword: false },
        select: { id: true },
      })
      creadas++
    }
    const organizacionId = organizacion?.id ?? null
    if (!await prisma.usuarioRol.findFirst({ where: { usuarioId: u.id, rolId, organizacionId } })) {
      await prisma.usuarioRol.create({ data: { usuarioId: u.id, rolId, organizacionId } })
    }
  }
  console.log(`  Cuentas de presidencias: ${creadas} nuevas de ${CUENTAS.length}.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
