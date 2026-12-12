// Créditos de la plataforma web (página /desarrollo y tarjeta en /contacto): perfil profesional
// del desarrollador y su contacto. Fuentes: currículum y catálogo de servicios de Numma
// (noviembre de 2026), revisados y redactados para el portal. Sin precios ni paquetes.

export const DESARROLLADOR = {
  nombre: 'Ing. Luis Felipe Morales Gutiérrez',
  /** Línea corta (tarjeta en /contacto). */
  cargo: 'Ingeniero Biomédico · CEO de Numma',
  /** Titular bajo el nombre en /desarrollo. */
  titulo: 'Ingeniero Biomédico · Director general de Numma',
  foto: '/img/personas/luis-felipe-morales-gutierrez-rostro.jpg',
  retrato: '/img/personas/luis-felipe-morales-gutierrez.jpg',
  recorte: '/img/personas/recortes/luis-felipe-morales-gutierrez.webp?v=2',
  /** Datos generales, bajo el retrato. */
  ficha: [
    { etiqueta: 'Profesión', valor: 'Ingeniero Biomédico' },
    { etiqueta: 'Formación', valor: 'Universidad Politécnica de Chiapas' },
    { etiqueta: 'Especialidad', valor: 'Telecomunicaciones' },
    { etiqueta: 'Cargo actual', valor: 'Director general (CEO) de Numma' },
    { etiqueta: 'Residencia', valor: 'Chiapas, México' },
  ],
  /** Semblanza (párrafos): primero lo biomédico y hospitalario, luego lo empresarial. */
  resumen: [
    'Ingeniero biomédico por la Universidad Politécnica de Chiapas, con especialidad en telecomunicaciones. Su ejercicio profesional se centra en la ingeniería clínica: el mantenimiento de la tecnología médica, su integración a los sistemas de información en salud y la infraestructura que la sostiene.',
    'En el ámbito hospitalario ha atendido el mantenimiento de equipo médico crítico y trabaja en la integración de los datos de equipos médicos a plataformas digitales con el estándar de interoperabilidad clínica HL7. Su especialidad en telecomunicaciones complementa esta labor: diseña arquitecturas de red, instala cableado estructurado certificado y pone en operación sistemas de videovigilancia IP con monitoreo centralizado, experiencia que ha aplicado en sedes corporativas.',
    'Como director general (CEO) de Numma, empresa de tecnología clínica y telecomunicaciones, encabeza el desarrollo de soluciones para consultorios, clínicas, hospitales e instituciones de salud: expediente clínico electrónico, facturación electrónica y control de accesos, con un modelo de servicio que abarca la asesoría, la implementación, el mantenimiento y el soporte técnico. Ha ejercido además la docencia a nivel licenciatura en ingeniería biomédica y tecnología.',
  ],
  /** Áreas de trabajo, de la más afín al perfil a la más general. */
  especialidades: [
    { titulo: 'Ingeniería clínica y hospitalaria', icono: 'i-lucide-activity', texto: 'Mantenimiento de equipo médico crítico en entornos hospitalarios, integración de datos de equipos médicos a plataformas digitales e interoperabilidad clínica con HL7.' },
    { titulo: 'Sistemas de información en salud', icono: 'i-lucide-file-heart', texto: 'Expediente clínico electrónico con agenda y recetas, telesalud, procesamiento de imágenes biomédicas y plataformas para instituciones de salud.' },
    { titulo: 'Telecomunicaciones e infraestructura', icono: 'i-lucide-network', texto: 'Arquitectura de redes de datos, cableado estructurado certificado, videovigilancia IP con monitoreo centralizado, servidores y su seguridad.' },
    { titulo: 'Dirección y servicios empresariales', icono: 'i-lucide-briefcase-business', texto: 'Dirección de Numma; facturación electrónica CFDI 4.0, punto de venta y control de accesos para clínicas y empresas; asesoría, implementación, mantenimiento y soporte técnico.' },
  ],
  /** La plataforma de la Federación: se destaca en /desarrollo con lo que incluye. */
  plataforma: {
    texto: 'Diseño, desarrollo y soporte del portal institucional y de la plataforma de afiliados de la Federación, incluida la infraestructura y la seguridad del servidor que la aloja.',
    incluye: [
      { icono: 'i-lucide-globe', texto: 'Portal institucional' },
      { icono: 'i-lucide-map-pinned', texto: 'Directorio médico' },
      { icono: 'i-lucide-id-card', texto: 'Credencial digital' },
      { icono: 'i-lucide-badge-check', texto: 'Constancias verificables' },
      { icono: 'i-lucide-users-round', texto: 'Plataforma de afiliados' },
      { icono: 'i-lucide-server-cog', texto: 'Servidor y seguridad' },
    ],
  },
  /** Otros proyectos, con enlace a una fuente cuando la hay. */
  proyectos: [
    { titulo: 'BioKit Rural', texto: 'Maletín de telesalud que envía el expediente clínico a médicos especialistas para consulta a distancia.', enlace: 'https://alertachiapas.com/2026/04/23/jovenes-crean-dispositivo-para-facilitar-el-diagnostico-medico/', fuente: 'Alerta Chiapas' },
    { titulo: 'Campañas de mastografía', texto: 'Participación en campañas de detección oportuna de cáncer de mama, en conjunto con CEPREC.' },
    { titulo: 'Carrera del Día del Médico', texto: 'Plataforma de registro de participantes para la Carrera del Día del Médico en Chiapas.' },
  ],
  /**
   * Contacto profesional. Va en partes para que no aparezca completo en el HTML del servidor
   * (lo arma el navegador): así los robots que recolectan correos y teléfonos no lo encuentran.
   */
  contacto: {
    telefono: ['961', '610', '6469'],
    correo: ['numma.contact', 'gmail.com'],
    /** Sitio de Numma (éste sí va completo: es público). */
    web: 'numma.tech',
  },
} as const
