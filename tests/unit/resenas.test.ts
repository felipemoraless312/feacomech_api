import { describe, expect, it } from 'vitest'
import { moderarResenaSchema, nuevaResenaSchema } from '../../shared/schemas/resenas'

const base = { nombre: 'María G.', correo: 'Maria@Example.com', calificacion: 5, acepto: true, abiertoEn: Date.now() - 60_000 }
const errorEn = (datos: object) => {
  const r = nuevaResenaSchema.safeParse(datos)
  return r.success ? null : r.error.issues.map(i => i.path.join('.'))
}

describe('nuevaResenaSchema', () => {
  it('acepta una opinión sólo con calificación y normaliza el correo', () => {
    const r = nuevaResenaSchema.parse(base)
    expect(r.correo).toBe('maria@example.com')
    expect(r.trato ?? null).toBeNull()
  })

  it('acepta aspectos y comentario', () => {
    expect(errorEn({ ...base, trato: 4, puntualidad: 3, claridad: null, comentario: 'Me explicó con calma el tratamiento.' })).toBeNull()
  })

  it('pide calificación de 1 a 5', () => {
    expect(errorEn({ ...base, calificacion: 0 })).toContain('calificacion')
    expect(errorEn({ ...base, calificacion: 6 })).toContain('calificacion')
    expect(errorEn({ ...base, calificacion: 4.5 })).toContain('calificacion')
  })

  it('exige aceptar el aviso de privacidad', () => {
    expect(errorEn({ ...base, acepto: false })).toContain('acepto')
  })

  it('rechaza teléfonos, correos y enlaces en el comentario', () => {
    expect(errorEn({ ...base, comentario: 'Llamen al 961 123 4567 para cita' })).toContain('comentario')
    expect(errorEn({ ...base, comentario: 'Escríbanle a doctora@correo.com' })).toContain('comentario')
    expect(errorEn({ ...base, comentario: 'Más en https://ejemplo.com' })).toContain('comentario')
  })

  it('no confunde años o precios con teléfonos', () => {
    expect(errorEn({ ...base, comentario: 'Desde 2019 me atiende; la consulta fue de 800 pesos.' })).toBeNull()
  })
})

describe('moderarResenaSchema', () => {
  it('retirar pide motivo; publicar no', () => {
    expect(moderarResenaSchema.safeParse({ accion: 'publicar' }).success).toBe(true)
    expect(moderarResenaSchema.safeParse({ accion: 'retirar', motivo: '' }).success).toBe(false)
    expect(moderarResenaSchema.safeParse({ accion: 'retirar', motivo: 'Contiene datos de otra persona' }).success).toBe(true)
  })
})
