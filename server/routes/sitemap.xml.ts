// Mapa del sitio para buscadores: páginas fijas del portal y el contenido público
// (noticias publicadas, eventos publicados, colegios afiliados y fichas del directorio médico).
import { PERSONAS } from '~~/shared/organizacion'
import { urlPublica } from '~~/server/utils/correo'
import { filtrosDirectorio, slugsMedicos } from '~~/server/services/directorio-medico'

const FIJAS = [
  '/', '/organizacion', '/federacion', '/expresidentes', '/admision', '/beneficios', '/directorio',
  '/directorio/mesa-directiva', '/directorio/consejo-consultivo', '/medicos',
  '/vinculacion', '/noticias', '/eventos', '/documentos', '/constancias', '/contacto',
  '/jornadas-2026', '/jornadas-2026/memoria', '/aviso-de-privacidad', '/politica-de-cookies', '/desarrollo',
]

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export default defineEventHandler(async (event) => {
  const [noticias, eventos, organizaciones, medicos, directorio] = await Promise.all([
    prisma.noticia.findMany({ where: { estado: 'PUBLICADA' }, select: { slug: true, actualizadoEn: true }, orderBy: { publicadaEn: 'desc' } }),
    prisma.evento.findMany({ where: { estado: 'PUBLICADO' }, select: { slug: true, actualizadoEn: true }, orderBy: { inicio: 'desc' } }),
    prisma.organizacion.findMany({ where: { estadoAfiliacion: 'AFILIADA', publica: true }, select: { slug: true, actualizadoEn: true }, orderBy: { nombre: 'asc' } }),
    slugsMedicos(),
    filtrosDirectorio(),
  ])

  const urls: { ruta: string, fecha?: Date }[] = [
    ...FIJAS.map(ruta => ({ ruta })),
    // Integrantes con reseña curricular (página propia).
    ...PERSONAS.filter(p => p.resena).map(p => ({ ruta: `/organizacion/${p.slug}` })),
    ...noticias.map(n => ({ ruta: `/noticias/${n.slug}`, fecha: n.actualizadoEn })),
    ...eventos.map(e => ({ ruta: `/eventos/${e.slug}`, fecha: e.actualizadoEn })),
    ...organizaciones.map(o => ({ ruta: `/directorio/${o.slug}`, fecha: o.actualizadoEn })),
    ...medicos.map(m => ({ ruta: `/medicos/${m.slug}`, fecha: m.actualizadoEn })),
    // Páginas del directorio por especialidad, por municipio y por ambos (sólo las que tienen médicos).
    ...directorio.especialidades.map(e => ({ ruta: `/medicos/especialidad/${e.slug}` })),
    ...directorio.municipios.map(m => ({ ruta: `/medicos/municipio/${m.slug}` })),
    // La combinada sólo si la especialidad está en varios municipios; si no, repetiría la de la especialidad.
    ...directorio.combinaciones
      .filter(c => directorio.combinaciones.filter(o => o.especialidad === c.especialidad).length > 1)
      .map(c => ({ ruta: `/medicos/especialidad/${c.especialidad}/${c.municipio}` })),
  ]

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${escapar(urlPublica(u.ruta))}</loc>${u.fecha ? `<lastmod>${u.fecha.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`
})
