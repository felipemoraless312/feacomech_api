// Constancias de carteles científicos y de evaluadores de las Jornadas 2026.
// Fuente: «RELACIÓN PARA CONSTANCIAS DE EVALUADORES Y TRABAJOS JORNADAS FEACOMECH» (4 dic 2026).
//   npm run db:jornadas-carteles   (también corre en cada despliegue, junto con las migraciones)
//
// - Cartel: una constancia por autor, todas al correo del cartel; el panel de envío agrupa por
//   correo, así que cada cartel sale en un solo correo con las constancias de sus autores.
// - Evaluador: una constancia por persona, a su propio correo.
// - Presentador (9 dic 2026): una constancia por cartel, a nombre de todos sus autores (separados
//   por comas), al correo del cartel.
// - Staff (10 dic 2026): una constancia por persona, a su propio correo.
// Folios fijos por el orden de esta lista (JCC-26-NNNN carteles, JEV-26-NNNN evaluadores,
// JPC-26-NNNN presentadores, JST-26-NNNN staff).
// Idempotente: sólo crea los folios que faltan; nunca modifica los existentes (así se respetan
// las correcciones de nombre hechas en el panel). Para agregar más, súmelos al final de la lista.
import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../server/generated/prisma/client'
import { JORNADAS_2026 as J } from '../../shared/jornadas2026'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) })
const codigo = () => randomBytes(18).toString('base64url')
const EMISION = new Date('2026-11-28T18:00:00-06:00')

interface Lista {
  /** Carteles presentados: título, autores (en orden) y el correo de contacto del cartel. */
  carteles: { titulo: string, autores: string[], correo: string }[]
  /** Evaluadores de carteles científicos. */
  evaluadores: { nombre: string, correo: string }[]
  /** Staff de apoyo durante las Jornadas (opcional en listas anteriores). */
  staff?: { nombre: string, correo: string }[]
}

// La lista lleva correos personales: vive fuera de git (prisma/seed/privado/, ignorada) y se
// copia al servidor a mano. Sin el archivo no se carga nada y el despliegue sigue normal.
const ARCHIVO = resolve(process.env.LISTA_CARTELES ?? 'prisma/seed/privado/jornadas-carteles-evaluadores.json')
if (!existsSync(ARCHIVO)) {
  console.log('  Constancias de carteles y evaluadores: sin lista en este equipo, se omite.')
  process.exit(0)
}
const { carteles: CARTELES_2026, evaluadores: EVALUADORES_2026, staff: STAFF_2026 = [] } = JSON.parse(readFileSync(ARCHIVO, 'utf8')) as Lista

const folio = (prefijo: string, n: number) => `${prefijo}-26-${String(n).padStart(4, '0')}`

const filas = [
  ...CARTELES_2026.flatMap(c => c.autores.map(nombre => ({ tipo: 'CARTEL' as const, nombre, correo: c.correo, detalle: c.titulo })))
    .map((f, i) => ({ ...f, folio: folio('JCC', i + 1) })),
  ...EVALUADORES_2026.map((e, i) => ({ tipo: 'EVALUADOR' as const, nombre: e.nombre, correo: e.correo, detalle: null, folio: folio('JEV', i + 1) })),
  ...CARTELES_2026.map((c, i) => ({ tipo: 'PRESENTADOR' as const, nombre: c.autores.join(', '), correo: c.correo, detalle: c.titulo, folio: folio('JPC', i + 1) })),
  ...STAFF_2026.map((s, i) => ({ tipo: 'STAFF' as const, nombre: s.nombre, correo: s.correo, detalle: null, folio: folio('JST', i + 1) })),
]

async function main() {
  const existentes = new Set((await prisma.participacionEvento.findMany({
    where: { folio: { in: filas.map(f => f.folio) } },
    select: { folio: true },
  })).map(f => f.folio))
  const nuevas = filas.filter(f => !existentes.has(f.folio))
  if (nuevas.length) {
    await prisma.participacionEvento.createMany({
      data: nuevas.map(f => ({ eventoSlug: J.slug, folio: f.folio, codigo: codigo(), tipo: f.tipo, nombre: f.nombre, correo: f.correo, detalle: f.detalle, emitidaEn: EMISION })),
    })
  }
  console.log(`  Constancias de carteles, presentadores, evaluadores y staff: ${nuevas.length} nueva(s), ${existentes.size} ya cargada(s).`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
