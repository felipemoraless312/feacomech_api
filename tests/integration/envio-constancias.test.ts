import { describe, expect, it } from 'vitest'
import { cancelarCola, encolar, listarEnvios } from '../../server/services/envio-constancias'
import { prisma } from '../../server/utils/prisma'
import { JORNADAS_2026 } from '../../shared/jornadas2026'
import { unico } from './helpers'

const EVENTO = JORNADAS_2026.slug

async function participacion(tipo: 'CARTEL' | 'EVALUADOR', nombre: string, correo: string) {
  const u = unico()
  return prisma.participacionEvento.create({ data: { eventoSlug: EVENTO, tipo, nombre, correo, folio: `PRB-${u}`, codigo: `prb-${u}` } })
}

const lista = (q: string, tipo: 'TODOS' | 'CARTEL' | 'EVALUADOR') => listarEnvios({ q, estado: 'TODOS', tipo })

describe('envío de constancias por tipo', () => {
  it('con un tipo elegido sólo cuenta y encola esas constancias, sin mezclar las demás', async () => {
    const correo = `evaluador.${unico()}@prueba.mx`
    const soloCartel = `cartel.${unico()}@prueba.mx`
    const cartel = await participacion('CARTEL', 'Eva Evaluadora', correo)
    const evaluacion = await participacion('EVALUADOR', 'Eva Evaluadora', correo)
    await participacion('CARTEL', 'Carlos Cartel', soloCartel)

    // Vista de evaluadores: sólo ella y sólo su constancia de evaluación.
    const ev = await lista(correo, 'EVALUADOR')
    expect(ev.lista).toHaveLength(1)
    expect(ev.lista[0]!.constancias.map(c => c.folio)).toEqual([evaluacion.folio])
    expect((await lista(soloCartel, 'EVALUADOR')).lista).toHaveLength(0)
    expect(ev.tipos.EVALUADOR).toBeGreaterThanOrEqual(1)

    // Encolar «pendientes» de evaluadores no toca al autor de cartel.
    await encolar({ correos: [correo, soloCartel], tipo: 'EVALUADOR' })
    expect(await prisma.envioConstancia.findUnique({ where: { eventoSlug_correo: { eventoSlug: EVENTO, correo: soloCartel } } })).toBeNull()
    const fila = await prisma.envioConstancia.findUniqueOrThrow({ where: { eventoSlug_correo: { eventoSlug: EVENTO, correo } } })
    expect(fila).toMatchObject({ estado: 'EN_COLA', tipo: 'EVALUADOR' })

    // En la vista de carteles su constancia de cartel sigue sin enviar (la cola es de evaluación).
    expect((await lista(correo, 'CARTEL')).lista[0]).toMatchObject({ estado: 'PENDIENTE' })
    expect((await lista(correo, 'EVALUADOR')).lista[0]).toMatchObject({ estado: 'EN_COLA' })

    // Como si hubiera salido el correo de evaluación: evaluación enviada, cartel pendiente.
    await prisma.envioConstancia.update({ where: { id: fila.id }, data: { estado: 'ENVIADO', enviadoEn: new Date(), folios: [evaluacion.folio], tipo: null } })
    expect((await lista(correo, 'EVALUADOR')).lista[0]).toMatchObject({ estado: 'ENVIADO' })
    expect((await lista(correo, 'CARTEL')).lista[0]).toMatchObject({ estado: 'PENDIENTE', nuevasSinEnviar: true })
    expect((await lista(correo, 'TODOS')).lista[0]).toMatchObject({ estado: 'PENDIENTE' })

    // Después se manda la de cartel: los folios se acumulan y todo queda enviado.
    await encolar({ correos: [correo], tipo: 'CARTEL' })
    await prisma.envioConstancia.update({ where: { id: fila.id }, data: { estado: 'ENVIADO', folios: [evaluacion.folio, cartel.folio], tipo: null } })
    expect((await lista(correo, 'TODOS')).lista[0]).toMatchObject({ estado: 'ENVIADO' })

    await cancelarCola([correo, soloCartel])
  })
})
