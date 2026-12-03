// Envío de correo (SMTP con nodemailer).
// Se configura con variables de entorno, no con runtimeConfig, para que los servicios
// funcionen igual dentro de Nitro y en las pruebas:
//   NUXT_SMTP_HOST, NUXT_SMTP_PORT, NUXT_SMTP_USER, NUXT_SMTP_PASS, NUXT_SMTP_SECURE,
//   NUXT_SMTP_FROM, NUXT_URL_PUBLICA
// Sin NUXT_SMTP_HOST los correos no salen: se guardan en `bandejaLocal` (pruebas) y se
// registran en la consola, y quien los dispara puede ofrecer el enlace manualmente.
import { createTransport, type Transporter } from 'nodemailer'

export interface Correo {
  para: string
  asunto: string
  html: string
  texto: string
}

/** Correos no enviados por falta de SMTP (los últimos 50); útil en pruebas. */
export const bandejaLocal: Correo[] = []

let transporte: Transporter | undefined

export function smtpConfigurado(): boolean {
  return !!process.env.NUXT_SMTP_HOST
}

function obtenerTransporte(): Transporter {
  transporte ??= createTransport({
    host: process.env.NUXT_SMTP_HOST,
    port: Number(process.env.NUXT_SMTP_PORT ?? 587),
    secure: process.env.NUXT_SMTP_SECURE === 'true',
    auth: process.env.NUXT_SMTP_USER ? { user: process.env.NUXT_SMTP_USER, pass: process.env.NUXT_SMTP_PASS } : undefined,
  })
  return transporte
}

/** URL pública de la plataforma para los enlaces de los correos (nunca el Host de la petición). */
export function urlPublica(ruta: string): string {
  const base = (process.env.NUXT_URL_PUBLICA || 'http://localhost:3001').replace(/\/$/, '')
  return `${base}${ruta}`
}

/** Envía el correo. Devuelve `false` si no hay SMTP configurado o si el envío falló. */
export async function enviarCorreo(c: Correo): Promise<boolean> {
  return (await enviarCorreoConDetalle(c)).ok
}

/** Como `enviarCorreo`, pero con el motivo del fallo (respuesta del servidor de correo). */
export async function enviarCorreoConDetalle(c: Correo): Promise<{ ok: true } | { ok: false, error: string }> {
  if (!smtpConfigurado()) {
    bandejaLocal.push(c)
    if (bandejaLocal.length > 50) bandejaLocal.shift()
    if (!process.env.VITEST) console.info(`[correo sin SMTP] Para: ${c.para} · ${c.asunto}\n${c.texto}`)
    return { ok: false, error: 'El correo saliente (SMTP) no está configurado en el servidor.' }
  }
  try {
    await obtenerTransporte().sendMail({
      from: process.env.NUXT_SMTP_FROM || 'FEACOMECH <no-responder@feacomech.local>',
      to: c.para,
      subject: c.asunto,
      html: c.html,
      text: c.texto,
    })
    return { ok: true }
  }
  catch (e) {
    const error = (e as Error).message
    console.error('[correo] No se pudo enviar:', error)
    return { ok: false, error }
  }
}

const escapar = (s: string) => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[ch]!)

/** Datos de la firma institucional que cierra todos los correos. */
export interface Firma {
  nombre: string
  siglas: string
  lema: string
  ciudad: string
  direccion: string
  telefono: string
  email: string
  sitioWeb: string
  facebook: string
}

/** Firma con los datos oficiales conocidos; se usa si no se pueden leer los de Configuración. */
export const FIRMA_BASE: Firma = {
  nombre: 'Federación de Asociaciones y Colegios Médicos del Estado de Chiapas, A.C.',
  siglas: 'FEACOMECH',
  lema: 'Por la dignificación y unión profesional',
  ciudad: 'Tuxtla Gutiérrez, Chiapas',
  direccion: '',
  telefono: '',
  email: '',
  sitioWeb: '',
  facebook: 'https://www.facebook.com/feacomech/',
}

const MORADO = '#402858'
const COBRE = '#b5703a'
const GRIS = '#6e6e73'
const sinEsquema = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

/** Correo institucional: encabezado con el escudo, título, párrafos, botón opcional y firma. */
export function plantillaCorreo(o: { titulo: string, saludo?: string, parrafos: string[], boton?: { texto: string, url: string }, pie?: string, firma?: Firma }): Pick<Correo, 'html' | 'texto'> {
  const f = o.firma ?? FIRMA_BASE
  const sitio = f.sitioWeb || urlPublica('/')
  const escudo = urlPublica('/img/marca/escudo-160.png')
  const aviso = urlPublica('/aviso-de-privacidad')
  const lugar = [f.direccion, f.ciudad].filter(Boolean).join(', ')

  const saludoHtml = o.saludo ? `<p style="margin:0 0 16px;line-height:1.6">${escapar(o.saludo)}</p>` : ''
  const parrafosHtml = o.parrafos.map(p => `<p style="margin:0 0 16px;line-height:1.6">${escapar(p)}</p>`).join('')
  const boton = o.boton
    ? `<p style="margin:24px 0"><a href="${escapar(o.boton.url)}" style="background:${MORADO};color:#fff;padding:12px 24px;border-radius:4px;text-decoration:none;font-weight:600;display:inline-block">${escapar(o.boton.texto)}</a></p>
       <p style="margin:0 0 16px;font-size:13px;color:${GRIS}">Si el botón no funciona, copie este enlace en su navegador:<br><span style="word-break:break-all">${escapar(o.boton.url)}</span></p>`
    : ''

  const enlace = (url: string, texto: string) => `<a href="${escapar(url)}" style="color:${MORADO};text-decoration:none">${escapar(texto)}</a>`
  const contacto = [
    lugar && escapar(lugar),
    f.telefono && `Tel. ${enlace(`tel:${f.telefono.replace(/[^\d+]/g, '')}`, f.telefono)}`,
    f.email && enlace(`mailto:${f.email}`, f.email),
    [enlace(sitio, sinEsquema(sitio)), f.facebook && enlace(f.facebook, 'Facebook')].filter(Boolean).join(' &nbsp;·&nbsp; '),
  ].filter(Boolean).map(l => `<div style="margin:0 0 2px">${l}</div>`).join('')

  const firmaHtml = `
    <div style="margin-top:28px;border-top:1px solid #e5e5ea;padding-top:20px">
      <p style="margin:0 0 14px;line-height:1.6">Atentamente,</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="vertical-align:top;padding-right:14px"><img src="${escapar(escudo)}" width="46" height="51" alt="Escudo de la ${escapar(f.siglas)}" style="display:block;border:0"></td>
        <td style="vertical-align:top;border-left:2px solid ${COBRE};padding-left:14px">
          <div style="font-weight:700;color:${MORADO};font-size:15px;letter-spacing:.04em">${escapar(f.siglas)}</div>
          <div style="font-size:13px;color:#2c2c2e;margin:2px 0 4px;line-height:1.4">${escapar(f.nombre)}</div>
          ${f.lema ? `<div style="font-size:12px;color:${COBRE};font-style:italic;margin:0 0 8px">«${escapar(f.lema)}»</div>` : ''}
          <div style="font-size:12px;color:${GRIS};line-height:1.5">${contacto}</div>
        </td>
      </tr></table>
    </div>`

  const pie = o.pie ?? 'Este mensaje fue enviado de forma automática por la plataforma institucional de la Federación; le pedimos no responder a este correo.'
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f2f7;font-family:Inter,Segoe UI,Arial,sans-serif;color:#2c2c2e">
<div style="max-width:580px;margin:0 auto;padding:32px 16px">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr>
    <td style="vertical-align:middle;padding-right:12px"><img src="${escapar(escudo)}" width="36" height="40" alt="" style="display:block;border:0"></td>
    <td style="vertical-align:middle"><div style="font-weight:700;letter-spacing:.06em;color:${MORADO};font-size:16px">${escapar(f.siglas)}</div>
      <div style="font-size:11px;color:${GRIS};letter-spacing:.02em">${escapar(f.nombre)}</div></td>
  </tr></table>
  <div style="background:#fff;border-top:3px solid ${MORADO};border-radius:2px;padding:32px 28px">
    <h1 style="margin:0 0 18px;font-size:20px;line-height:1.35;color:#1d1d1f">${escapar(o.titulo)}</h1>
    ${saludoHtml}${parrafosHtml}${boton}${firmaHtml}
  </div>
  <p style="margin:20px 4px 6px;font-size:12px;line-height:1.5;color:#86868b">${escapar(pie)}</p>
  <p style="margin:0 4px;font-size:11px;line-height:1.5;color:#a1a1a6">La información de este mensaje es confidencial y está dirigida únicamente a su destinatario. El tratamiento de sus datos personales se rige por nuestro <a href="${escapar(aviso)}" style="color:#86868b">Aviso de privacidad</a>.</p>
</div></body></html>`

  const firmaTexto = [
    'Atentamente,', '', f.siglas, f.nombre, ...(f.lema ? [`«${f.lema}»`] : []),
    ...[lugar, f.telefono && `Tel. ${f.telefono}`, f.email, sitio, f.facebook].filter(Boolean),
  ]
  const texto = [
    o.titulo, '', ...(o.saludo ? [o.saludo, ''] : []), ...o.parrafos.flatMap(p => [p, '']),
    ...(o.boton ? [`${o.boton.texto}: ${o.boton.url}`, ''] : []),
    '—', ...firmaTexto, '', pie, `Aviso de privacidad: ${aviso}`,
  ].join('\n')
  return { html, texto }
}
