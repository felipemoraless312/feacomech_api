// Memoria fotográfica de las VII Jornadas Académicas FEACOMECH y Simposio de Dermatología 2026.
// Fotografías del evento (Polyforum Chiapas, 26 al 28 de noviembre de 2026), en el orden en que
// se cuentan en /jornadas-2026/memoria. Los textos describen sólo lo que se ve en cada foto o lo
// que consta en los documentos oficiales: sin nombres de personas ni hechos supuestos.
//
// Archivos en public/jornadas/memoria: <archivo>-sm.webp (lado mayor 800 px) y <archivo>-lg.webp
// (lado mayor 1600 px). `w`/`h` son las medidas de la versión grande; `color`, el tono medio de
// la foto, se muestra mientras carga. Los originales no se publican.

export interface FotoMemoria {
  archivo: string
  w: number
  h: number
  color: string
  alt: string
}

export interface CapituloMemoria {
  id: string
  titulo: string
  texto: string
  fotos: FotoMemoria[]
}

export const RUTA_MEMORIA = '/jornadas/memoria'
export const fotoChica = (f: FotoMemoria) => `${RUTA_MEMORIA}/${f.archivo}-sm.webp`
export const fotoGrande = (f: FotoMemoria) => `${RUTA_MEMORIA}/${f.archivo}-lg.webp`
export const srcsetFoto = (f: FotoMemoria) => `${fotoChica(f)} ${Math.round(f.w * 800 / Math.max(f.w, f.h))}w, ${fotoGrande(f)} ${f.w}w`

export const CAPITULOS_MEMORIA: CapituloMemoria[] = [
  {
    id: 'llegada',
    titulo: 'Llegada',
    texto: 'Los pasillos y el auditorio del Polyforum se llenaron de médicos, estudiantes y profesionales de la salud.',
    fotos: [
      { archivo: 'j26-097', w: 1280, h: 720, color: '#726b62', alt: 'El auditorio lleno durante una conferencia, visto detrás de los arreglos florales del estrado' },
      { archivo: 'j26-094', w: 1280, h: 960, color: '#645d58', alt: 'Asistentes recorren el vestíbulo junto a las mesas de registro y los módulos de expositores' },
      { archivo: 'j26-095', w: 960, h: 1280, color: '#6e6a64', alt: 'Vista desde lo alto del vestíbulo del Polyforum, lleno de asistentes' },
      { archivo: 'j26-099', w: 1280, h: 712, color: '#78767f', alt: 'Panorámica del salón de conferencias con el público sentado frente a las pantallas' },
    ],
  },
  {
    id: 'estrado',
    titulo: 'Mesa de honor',
    texto: 'Mensajes desde el estrado y la fotografía de la mesa de honor, frente a la imagen de las Jornadas y los escudos de los colegios asociados.',
    fotos: [
      { archivo: 'j26-093', w: 1280, h: 960, color: '#817671', alt: 'Integrantes de la mesa de honor reunidos para la fotografía oficial frente a la imagen de las Jornadas 2026' },
      { archivo: 'j26-091', w: 960, h: 1280, color: '#5e5f8a', alt: 'Una integrante de la mesa de honor dirige un mensaje desde el atril' },
      { archivo: 'j26-092', w: 960, h: 1280, color: '#636691', alt: 'Un integrante de la mesa de honor habla al micrófono desde el atril' },
      { archivo: 'j26-090', w: 1280, h: 960, color: '#645e86', alt: 'Mensaje desde el atril, con los patrocinadores y colegios asociados al fondo' },
      { archivo: 'j26-046', w: 1280, h: 853, color: '#796051', alt: 'Saludo cordial entre invitados frente al estrado' },
    ],
  },
  {
    id: 'conferencias',
    titulo: 'Conferencias',
    texto: 'Ponentes de los colegios de la Federación y especialistas invitados presentaron sus temas durante los tres días; el sábado, el Simposio de Dermatología.',
    fotos: [
      { archivo: 'j26-025', w: 1600, h: 1066, color: '#8c666a', alt: 'El estrado de las Jornadas con un ponente en el atril, entre arreglos florales' },
      { archivo: 'j26-052', w: 1600, h: 1066, color: '#b98aa1', alt: 'Un ponente presenta su conferencia desde el atril' },
      { archivo: 'j26-069', w: 1600, h: 1066, color: '#8c647d', alt: 'Una ponente expone frente al micrófono' },
      { archivo: 'j26-063', w: 1066, h: 1600, color: '#937373', alt: 'Un ponente se dirige al público desde el estrado' },
      { archivo: 'j26-048', w: 1600, h: 1066, color: '#886880', alt: 'Conferencia en el atril de las Jornadas Académicas FEACOMECH y Simposio de Dermatología' },
      { archivo: 'j26-083', w: 1066, h: 1600, color: '#89656f', alt: 'Dos ponentes comparten el atril durante su presentación' },
      { archivo: 'j26-070', w: 1600, h: 1066, color: '#9a6e7e', alt: 'Un ponente con guayabera blanca presenta desde el atril' },
      { archivo: 'j26-032', w: 1600, h: 1066, color: '#605259', alt: 'Presentación del Colegio de Medicina Familiar en el segundo día' },
      { archivo: 'j26-068', w: 1066, h: 1600, color: '#8a6253', alt: 'Un ponente en el atril, rodeado de arreglos florales' },
      { archivo: 'j26-036', w: 1066, h: 1600, color: '#978984', alt: 'Un ponente expone de pie, con micrófono, frente a la pantalla' },
      { archivo: 'j26-071', w: 1600, h: 1066, color: '#8f678b', alt: 'Una ponente en el atril frente a la imagen de las Jornadas' },
      { archivo: 'j26-061', w: 1066, h: 1600, color: '#81656c', alt: 'Una ponente en el estrado, vista desde un costado del escenario' },
      { archivo: 'j26-082', w: 1066, h: 1600, color: '#997367', alt: 'Un ponente en el atril, con la mesa de moderadores al fondo' },
      { archivo: 'j26-066', w: 1600, h: 1066, color: '#635658', alt: 'Apertura del Simposio de Dermatología del Colegio de Chiapas de Dermatología' },
      { archivo: 'j26-029', w: 1066, h: 1600, color: '#c99c99', alt: 'Un ponente en el atril con la lista de patrocinadores al fondo' },
    ],
  },
  {
    id: 'carteles',
    titulo: 'Carteles científicos',
    texto: 'En el vestíbulo de cristal, los autores presentaron sus trabajos de investigación y conversaron con evaluadores y asistentes.',
    fotos: [
      { archivo: 'j26-011', w: 1600, h: 1066, color: '#849085', alt: 'Vista desde lo alto de la exposición de carteles científicos en el vestíbulo de cristal' },
      { archivo: 'j26-001', w: 1600, h: 1066, color: '#938f8a', alt: 'Una autora junto a su cartel científico' },
      { archivo: 'j26-004', w: 1600, h: 1066, color: '#889387', alt: 'Una autora presenta su cartel sobre un reporte de caso pediátrico' },
      { archivo: 'j26-003', w: 1066, h: 1600, color: '#7a817a', alt: 'Una autora de pie junto a su cartel de investigación' },
      { archivo: 'j26-005', w: 1066, h: 1600, color: '#7e8781', alt: 'Un autor explica su cartel sobre depresión y estado funcional en el adulto mayor' },
      { archivo: 'j26-000', w: 1600, h: 1066, color: '#8b938a', alt: 'Conversación frente a un cartel científico' },
      { archivo: 'j26-008', w: 1600, h: 1066, color: '#6e6c65', alt: 'Un autor presenta su cartel a una evaluadora con bata blanca' },
      { archivo: 'j26-007', w: 1066, h: 1600, color: '#6c756d', alt: 'Una evaluadora escucha con atención la explicación de un autor' },
      { archivo: 'j26-009', w: 1600, h: 1066, color: '#8e9189', alt: 'Dos asistentes conversan junto a los carteles' },
      { archivo: 'j26-010', w: 1066, h: 1600, color: '#8b8780', alt: 'Un grupo recorre la exposición de carteles' },
      { archivo: 'j26-015', w: 1600, h: 1066, color: '#979f95', alt: 'Asistentes observan un cartel científico' },
      { archivo: 'j26-006', w: 1600, h: 1066, color: '#898a86', alt: 'Una evaluadora conversa con una autora, con su hoja de evaluación en la mano' },
    ],
  },
  {
    id: 'expositores',
    titulo: 'Expositores',
    texto: 'Laboratorios, empresas e instituciones acompañaron las Jornadas con módulos de información para los asistentes.',
    fotos: [
      { archivo: 'j26-012', w: 1600, h: 1066, color: '#86827b', alt: 'Módulo de uniformes médicos con batas en exhibición' },
      { archivo: 'j26-014', w: 1600, h: 1066, color: '#9a9288', alt: 'Un expositor muestra un folleto informativo a una asistente' },
      { archivo: 'j26-013', w: 1066, h: 1600, color: '#948d87', alt: 'Un expositor atiende su módulo de productos dermatológicos' },
      { archivo: 'j26-024', w: 1600, h: 1066, color: '#8c8582', alt: 'Módulo de un laboratorio de tamizaje con su equipo de atención' },
      { archivo: 'j26-027', w: 1600, h: 1066, color: '#6f7579', alt: 'Módulo de un laboratorio de análisis clínicos' },
      { archivo: 'j26-026', w: 1600, h: 1066, color: '#74828b', alt: 'Expositores en su módulo farmacéutico' },
      { archivo: 'j26-022', w: 1600, h: 1066, color: '#746e69', alt: 'Módulo de una fundación de apoyo psicosocial' },
      { archivo: 'j26-020', w: 1600, h: 1066, color: '#a7afae', alt: 'Una expositora sonríe durante una conversación en su módulo' },
      { archivo: 'j26-021', w: 1600, h: 1066, color: '#a49d99', alt: 'Un expositor conversa con una asistente' },
      { archivo: 'j26-019', w: 1066, h: 1600, color: '#a39d97', alt: 'Módulo de equipo médico con su personal' },
      { archivo: 'j26-017', w: 1600, h: 1066, color: '#7f7f7e', alt: 'Productos dermatológicos en exhibición' },
      { archivo: 'j26-018', w: 1600, h: 1066, color: '#676864', alt: 'Muestras de productos de hidratación para la piel' },
    ],
  },
  {
    id: 'reconocimientos',
    titulo: 'Reconocimientos',
    texto: 'Al concluir sus conferencias, los ponentes recibieron una constancia como reconocimiento a su participación.',
    fotos: [
      { archivo: 'j26-062', w: 1600, h: 1066, color: '#6d626b', alt: 'Entrega de constancia frente a la pantalla del Simposio de Dermatología' },
      { archivo: 'j26-031', w: 1066, h: 1600, color: '#979199', alt: 'Un ponente muestra su constancia de reconocimiento' },
      { archivo: 'j26-030', w: 1066, h: 1600, color: '#65565a', alt: 'Entrega de constancia a un ponente del segundo día' },
      { archivo: 'j26-037', w: 1066, h: 1600, color: '#a39493', alt: 'Entrega de constancia frente a la imagen de la Federación' },
      { archivo: 'j26-042', w: 1066, h: 1600, color: '#806c6a', alt: 'Una ponente recibe su constancia' },
      { archivo: 'j26-049', w: 1600, h: 1066, color: '#71656a', alt: 'Entrega de constancia durante el Simposio de Dermatología' },
      { archivo: 'j26-051', w: 1600, h: 1066, color: '#6f636a', alt: 'Un ponente recibe su constancia y la muestra a la cámara' },
      { archivo: 'j26-055', w: 1600, h: 1066, color: '#7e7372', alt: 'Entrega de constancia a un ponente, frente a la pantalla de su conferencia' },
      { archivo: 'j26-056', w: 1066, h: 1600, color: '#95848c', alt: 'Una ponente del Simposio de Dermatología recibe su constancia' },
      { archivo: 'j26-059', w: 1600, h: 1066, color: '#7a6e69', alt: 'Entrega de constancia junto a la pantalla de la sesión' },
      { archivo: 'j26-060', w: 1600, h: 1066, color: '#6f625c', alt: 'Un ponente sostiene su constancia junto a los organizadores' },
      { archivo: 'j26-067', w: 1066, h: 1600, color: '#8d7b7e', alt: 'Una ponente muestra su constancia' },
    ],
  },
  {
    id: 'rifa',
    titulo: 'Gran Rifa',
    texto: 'Entre los asistentes se rifaron obsequios; quienes resultaron ganadores pasaron al frente por su premio.',
    fotos: [
      { archivo: 'j26-043', w: 1600, h: 1066, color: '#5e505e', alt: 'La ruleta de la Gran Rifa en la pantalla del salón' },
      { archivo: 'j26-039', w: 1066, h: 1600, color: '#74646f', alt: 'Una ganadora recibe su premio frente a la pantalla de la rifa' },
      { archivo: 'j26-041', w: 1600, h: 1066, color: '#aa8fa2', alt: 'Anuncio de un ganador desde la mesa' },
      { archivo: 'j26-044', w: 1600, h: 1066, color: '#9a7794', alt: 'Entrega de una canasta de regalo a una ganadora' },
      { archivo: 'j26-077', w: 1066, h: 1600, color: '#997e83', alt: 'Una ganadora posa con su premio frente a la pantalla' },
      { archivo: 'j26-079', w: 1066, h: 1600, color: '#745d5d', alt: 'Un ganador recibe su premio' },
      { archivo: 'j26-081', w: 1066, h: 1600, color: '#957277', alt: 'Una ganadora con su obsequio' },
      { archivo: 'j26-089', w: 1066, h: 1600, color: '#876f81', alt: 'Un ganador posa con su premio junto a una organizadora' },
      { archivo: 'j26-080', w: 1066, h: 1600, color: '#77656e', alt: 'Tres ganadoras con sus obsequios' },
      { archivo: 'j26-045', w: 1600, h: 1066, color: '#bd9db0', alt: 'Ganadores con sus premios en el estrado' },
    ],
  },
  {
    id: 'comunidad',
    titulo: 'Comunidad',
    texto: 'Colegas, organizadores y ponentes, reunidos para la fotografía del recuerdo.',
    fotos: [
      { archivo: 'j26-054', w: 1600, h: 1066, color: '#a6846f', alt: 'Grupo de colegas reunidos en el salón al terminar una sesión' },
      { archivo: 'j26-065', w: 1600, h: 1066, color: '#ad8d94', alt: 'Fotografía de grupo frente a la imagen de las Jornadas' },
      { archivo: 'j26-073', w: 1600, h: 1066, color: '#a28688', alt: 'Integrantes del Simposio de Dermatología en una fotografía de grupo' },
      { archivo: 'j26-087', w: 1600, h: 1066, color: '#917f83', alt: 'Tres integrantes de la organización frente al estrado' },
      { archivo: 'j26-088', w: 1066, h: 1600, color: '#6b5e6c', alt: 'Dos asistentes posan frente a la pantalla del tercer día' },
      { archivo: 'j26-078', w: 1600, h: 1066, color: '#815c68', alt: 'Vista del estrado con la mesa de honor completa' },
    ],
  },
]

/** Todas las fotografías, en orden, para recorrerlas seguidas en el visor. */
export const FOTOS_MEMORIA = CAPITULOS_MEMORIA.flatMap(c => c.fotos.map(f => ({ ...f, capitulo: c.titulo })))
