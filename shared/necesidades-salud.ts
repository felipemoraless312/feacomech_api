// «¿Qué le preocupa?» del directorio médico: el paciente elige lo que siente, en sus palabras, y el
// directorio busca a los médicos de las especialidades (o subespecialidades) que lo atienden.
// Sólo se ofrecen las que tienen médicos publicados (ver filtrosDirectorio).

export interface NecesidadSalud {
  id: string
  /** Como lo diría el paciente. */
  texto: string
  /** Versión corta para los chips del celular. */
  corto: string
  icono: string
  /** Nombres de especialidad o subespecialidad del catálogo que la atienden. */
  especialidades: string[]
}

export const NECESIDADES_SALUD: NecesidadSalud[] = [
  { id: 'chequeo', texto: 'Chequeo general o malestar común', corto: 'Chequeo general', icono: 'i-lucide-stethoscope', especialidades: ['Medicina general', 'Medicina familiar', 'Medicina interna'] },
  { id: 'diabetes-presion', texto: 'Diabetes, presión alta o colesterol', corto: 'Diabetes y presión', icono: 'i-lucide-activity', especialidades: ['Medicina interna', 'Medicina familiar'] },
  { id: 'piel', texto: 'Manchas, acné, lunares o caída del cabello', corto: 'Piel y cabello', icono: 'i-lucide-scan-face', especialidades: ['Dermatología'] },
  { id: 'huesos', texto: 'Golpes, fracturas, columna o rodillas', corto: 'Huesos y lesiones', icono: 'i-lucide-bone', especialidades: ['Traumatología y ortopedia'] },
  { id: 'articulaciones', texto: 'Articulaciones inflamadas, artritis o lupus', corto: 'Articulaciones', icono: 'i-lucide-hand', especialidades: ['Reumatología'] },
  { id: 'urinarias', texto: 'Riñón, próstata o molestias al orinar', corto: 'Vías urinarias', icono: 'i-lucide-droplet', especialidades: ['Urología'] },
  { id: 'corazon', texto: 'Corazón, palpitaciones o falta de aire', corto: 'Corazón', icono: 'i-lucide-heart-pulse', especialidades: ['Cardiología'] },
  { id: 'ninos', texto: 'Consulta para niñas y niños', corto: 'Niñas y niños', icono: 'i-lucide-baby', especialidades: ['Pediatría'] },
  { id: 'mujer', texto: 'Embarazo y salud de la mujer', corto: 'Salud de la mujer', icono: 'i-lucide-flower-2', especialidades: ['Ginecología y obstetricia'] },
  { id: 'ojos', texto: 'Vista, ojos rojos o irritados', corto: 'Ojos', icono: 'i-lucide-eye', especialidades: ['Oftalmología'] },
  { id: 'animo', texto: 'Ansiedad, tristeza o problemas para dormir', corto: 'Salud emocional', icono: 'i-lucide-brain', especialidades: ['Psiquiatría'] },
  { id: 'cirugia', texto: 'Hernias, vesícula o una cirugía programada', corto: 'Cirugía', icono: 'i-lucide-scissors', especialidades: ['Cirugía general'] },
]

export const necesidadPorId = (id: string | undefined) => NECESIDADES_SALUD.find(n => n.id === id)
