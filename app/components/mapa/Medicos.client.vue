<!-- Mapa del directorio médico: un pin por consultorio con la foto del médico (o sus iniciales si
     no tiene), la ubicación del paciente y, si se
     permite, tocar el mapa para buscar «en esta zona». Leaflet con el mapa blanco de Esri
     (sin clave ni costo; ver app/utils/mosaicosMapa.ts); sólo se carga en el navegador. -->
<template>
  <div ref="contenedor" class="mapa-medicos mapa-claro size-full" role="region" aria-label="Mapa de consultorios" />
</template>

<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import { CHIAPAS } from '#shared/schemas/directorio-medico'

export interface PuntoMapa {
  id: string, lat: number, lng: number, slug: string, medico: string
  especialidad: string | null, nombre: string | null, direccion: string, municipio: string
  /** Foto pública del médico (va dentro del pin). */
  fotoId?: string | null
  /** Nombre del médico para las iniciales, si `medico` trae otro texto (p. ej. el consultorio). */
  nombreMedico?: string
}

const props = withDefaults(defineProps<{
  puntos: PuntoMapa[]
  yo?: [number, number] | null
  seleccionado?: string | null
  /** Médico que el paciente señala en la lista (cursor encima): su pin se agranda y pasa al frente. */
  resaltado?: string | null
  /** Tocar el mapa fija «mi zona» (emite `zona`). */
  permitirZona?: boolean
  /** Sin enlaces a la ficha en las ventanas (en la propia ficha del médico). */
  sinEnlaces?: boolean
  /** Ventana sobre el pin al tocarlo. En el celular el directorio muestra su propia tarjeta. */
  globos?: boolean
}>(), { yo: null, seleccionado: null, resaltado: null, permitirZona: false, sinEnlaces: false, globos: true })
const emit = defineEmits<{ zona: [[number, number]], seleccionar: [string] }>()

const contenedor = useTemplateRef<HTMLDivElement>('contenedor')
let L: typeof Leaflet
let mapa: Leaflet.Map | null = null
let capaPuntos: Leaflet.LayerGroup | null = null
let capaYo: Leaflet.LayerGroup | null = null
const marcadores = new Map<string, Leaflet.Marker[]>()

const escapar = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c]!)

/** «Ana María López Ruiz» → «AL» (nombre y primer apellido; se saltan Dr., Dra., de, del…). */
function iniciales(nombre: string) {
  const palabras = nombre.split(/\s+/).filter(w => w && !/^(dra?\.?|de|del|la|las|los|y)$/i.test(w))
  const [a, b] = [palabras[0], palabras.length > 2 ? palabras.at(-2) : palabras[1]]
  return `${a?.[0] ?? ''}${b?.[0] ?? ''}`.toUpperCase() || '·'
}

/** Cara del médico: su foto, o sus iniciales si no tiene (o si la foto no carga). */
function cara(p: PuntoMapa, clase: string) {
  const ini = `<span class="${clase} ${clase}-iniciales">${escapar(iniciales(p.nombreMedico ?? p.medico))}</span>`
  if (!p.fotoId) return ini
  return `<img src="/api/archivos/${encodeURIComponent(p.fotoId)}" alt="" class="${clase}" data-iniciales="${escapar(iniciales(p.nombreMedico ?? p.medico))}" loading="lazy" decoding="async">`
}

/** Si una foto no carga, se cambia por las iniciales (los errores de <img> no burbujean: captura). */
function fotoRota(e: Event) {
  const img = e.target
  if (!(img instanceof HTMLImageElement) || !img.dataset.iniciales) return
  const span = document.createElement('span')
  span.className = `${img.className} ${img.className}-iniciales`
  span.textContent = img.dataset.iniciales
  img.replaceWith(span)
}

function ventana(p: PuntoMapa) {
  const lugar = [p.nombre, p.direccion, p.municipio].filter(Boolean).map(t => escapar(t!)).join('<br>')
  return `<div class="ventana-medico">
    ${cara(p, 'ventana-cara')}
    <div class="min-w-0 space-y-1">
      <p class="font-semibold text-highlighted">${escapar(p.medico)}</p>
      ${p.especialidad ? `<p class="text-primary">${escapar(p.especialidad)}</p>` : ''}
      <p class="text-muted">${lugar}</p>
      ${props.sinEnlaces ? '' : `<a href="/medicos/${encodeURIComponent(p.slug)}" class="ver-ficha">Ver ficha →</a>`}
    </div>
  </div>`
}

function dibujarPuntos(encuadrar: boolean) {
  if (!mapa || !capaPuntos) return
  capaPuntos.clearLayers()
  marcadores.clear()
  for (const p of props.puntos) {
    const m = L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: '', html: `<span class="pin-medico">${cara(p, 'pin-cara')}</span>`, iconSize: [46, 54], iconAnchor: [23, 52], popupAnchor: [0, -48] }),
      title: p.medico,
      keyboard: true,
    })
    if (props.globos) m.bindPopup(ventana(p), { maxWidth: 280 })
    m.on('click', () => emit('seleccionar', p.slug))
    m.addTo(capaPuntos)
    marcadores.set(p.slug, [...(marcadores.get(p.slug) ?? []), m])
  }
  if (encuadrar) encuadrarTodo()
}

function encuadrarTodo() {
  if (!mapa) return
  // Con ubicación del paciente: se centra en él y en los 5 consultorios más cercanos.
  const puntos = props.yo
    ? [props.yo, ...[...props.puntos].sort((a, b) => dist2(a) - dist2(b)).slice(0, 5).map(p => [p.lat, p.lng] as [number, number])]
    : props.puntos.map(p => [p.lat, p.lng] as [number, number])
  if (!puntos.length) mapa.setView(CHIAPAS.centro, 7)
  else if (puntos.length === 1) mapa.setView(puntos[0]!, 14)
  else mapa.fitBounds(L.latLngBounds(puntos), { padding: [40, 40], maxZoom: 15 })
}
const dist2 = (p: PuntoMapa) => (p.lat - props.yo![0]) ** 2 + (p.lng - props.yo![1]) ** 2

function dibujarYo() {
  if (!mapa || !capaYo) return
  capaYo.clearLayers()
  if (!props.yo) return
  L.circleMarker(props.yo, { radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }).bindTooltip('Usted está aquí').addTo(capaYo)
  L.circle(props.yo, { radius: 1500, color: '#2563eb', weight: 1, fillOpacity: 0.06 }).addTo(capaYo)
}

onMounted(async () => {
  L = await import('leaflet')
  if (!contenedor.value) return
  contenedor.value.addEventListener('error', fotoRota, true)
  mapa = L.map(contenedor.value, { center: CHIAPAS.centro, zoom: 7, scrollWheelZoom: true, zoomControl: true })
  for (const c of MAPA_CLARO) L.tileLayer(c.url, c.opciones).addTo(mapa)
  capaPuntos = L.layerGroup().addTo(mapa)
  capaYo = L.layerGroup().addTo(mapa)
  mapa.on('click', (e: Leaflet.LeafletMouseEvent) => {
    if (props.permitirZona) emit('zona', [e.latlng.lat, e.latlng.lng])
  })
  dibujarYo()
  dibujarPuntos(true)
  // El contenedor puede cambiar de tamaño u ocultarse (Lista/Mapa en el celular): si el mapa
  // nació oculto (tamaño cero), al mostrarse se recalcula y se vuelve a encuadrar.
  let oculto = contenedor.value.clientWidth === 0
  new ResizeObserver(() => {
    if (!mapa || !contenedor.value) return
    const ahoraOculto = contenedor.value.clientWidth === 0
    mapa.invalidateSize()
    if (oculto && !ahoraOculto) encuadrarTodo()
    oculto = ahoraOculto
  }).observe(contenedor.value)
})

onBeforeUnmount(() => {
  mapa?.remove()
  mapa = null
})

const firma = computed(() => props.puntos.map(p => p.id).join(','))
watch(firma, () => dibujarPuntos(true))
watch(() => props.globos, () => dibujarPuntos(false))
watch(() => props.yo, () => {
  dibujarYo()
  encuadrarTodo()
})
watch(() => props.seleccionado, (slug) => {
  const m = slug ? marcadores.get(slug)?.[0] : null
  if (m && mapa) {
    mapa.setView(m.getLatLng(), Math.max(mapa.getZoom(), 14), { animate: true })
    m.openPopup()
  }
})

watch(() => props.resaltado, (slug, antes) => {
  for (const m of (antes ? marcadores.get(antes) : null) ?? []) {
    m.getElement()?.classList.remove('pin-resaltado')
    m.setZIndexOffset(0)
  }
  for (const m of (slug ? marcadores.get(slug) : null) ?? []) {
    m.getElement()?.classList.add('pin-resaltado')
    m.setZIndexOffset(1000)
  }
})

defineExpose({ encuadrarTodo })
</script>
