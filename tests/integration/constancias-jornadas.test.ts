import { describe, expect, it } from 'vitest'
import { buscarConstancias, codigoAsistencia, constanciaPorCodigo } from '../../server/services/participaciones'
import { prisma } from '../../server/utils/prisma'
import { unico } from './helpers'

/** Evento propio de cada prueba: el folio de asistencia depende del orden de registro. */
async function registro(eventoSlug: string, nombre: string, dias: number) {
  const r = await prisma.registroAsistente.create({
    data: { eventoSlug, nombre, correo: `${unico()}@prueba.mx`, categoria: 'COLEGIADO', codigo: unico() + unico() },
  })
  for (let d = 0; d < dias; d++) {
    await prisma.ingresoAsistente.create({ data: { registroId: r.id, fecha: new Date(Date.UTC(2026, 10, 26 + d)) } })
  }
  return r
}

describe('constancias de asistencia generadas desde el registro', () => {
  it('quien marcó ingreso la encuentra por correo y por folio, y el QR la valida', async () => {
    const evento = `prueba-${unico()}`
    const a = await registro(evento, 'Ana Asistente', 2)
    const b = await registro(evento, 'Beto Asistente', 3)

    const porCorreo = await buscarConstancias(evento, a.correo.toUpperCase())
    expect(porCorreo).toMatchObject([{ tipo: 'ASISTENTE', nombre: 'Ana Asistente', folio: 'JAA-26-0001', revocada: false }])

    expect(await buscarConstancias(evento, 'jaa-26-0002')).toMatchObject([{ nombre: 'Beto Asistente', codigo: codigoAsistencia(b.id) }])

    const c = await constanciaPorCodigo(porCorreo[0]!.codigo)
    expect(c).toMatchObject({ tipo: 'ASISTENTE', nombre: 'Ana Asistente', folio: 'JAA-26-0001', revocadaEn: null })
  })

  it('sin ingreso en sede no hay constancia, y un código alterado no valida', async () => {
    const evento = `prueba-${unico()}`
    const sinIngreso = await registro(evento, 'Sin Ingreso', 0)
    expect(await buscarConstancias(evento, sinIngreso.correo)).toEqual([])
    await expect(constanciaPorCodigo(codigoAsistencia(sinIngreso.id))).rejects.toMatchObject({ statusCode: 404 })

    const con = await registro(evento, 'Con Ingreso', 1)
    const codigo = codigoAsistencia(con.id)
    const alterado = codigo.slice(0, -1) + (codigo.endsWith('A') ? 'B' : 'A')
    await expect(constanciaPorCodigo(alterado)).rejects.toMatchObject({ statusCode: 404 })
  })
})
