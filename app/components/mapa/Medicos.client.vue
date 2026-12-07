<!-- Mapa del directorio médico: un pin por consultorio, la ubicación del paciente y, si se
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
}

const props = withDefaults(defineProps<{
  puntos: PuntoMapa[]
  yo?: [number, number] | null
  seleccionado?: string | null
  /** Tocar el mapa fija «mi zona» (emite `zona`). */
  permitirZona?: boolean
  /** Sin enlaces a la ficha en las ventanas (en la propia ficha del médico). */
  sinEnlaces?: boolean
}>(), { yo: null, seleccionado: null, permitirZona: false, sinEnlaces: false })
const emit = defineEmits<{ zona: [[number, number]], seleccionar: [string] }>()

const contenedor = useTemplateRef<HTMLDivElement>('contenedor')
let L: typeof Leaflet
let mapa: Leaflet.Map | null = null
let capaPuntos: Leaflet.LayerGroup | null = null
let capaYo: Leaflet.LayerGroup | null = null
const marcadores = new Map<string, Leaflet.Marker[]>()

const escapar = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c]!)

function ventana(p: PuntoMapa) {
  const lugar = [p.nombre, p.direccion, p.municipio].filter(Boolean).map(t => escapar(t!)).join('<br>')
  return `<div class="space-y-1">
    <p class="font-semibold text-highlighted">${escapar(p.medico)}</p>
    ${p.especialidad ? `<p class="text-primary">${escapar(p.especialidad)}</p>` : ''}
    <p class="text-muted">${lugar}</p>
    ${props.sinEnlaces ? '' : `<a href="/medicos/${encodeURIComponent(p.slug)}" class="ver-ficha">Ver ficha →</a>`}
  </div>`
}

function dibujarPuntos(encuadrar: boolean) {
  if (!mapa || !capaPuntos) return
  capaPuntos.clearLayers()
  marcadores.clear()
  for (const p of props.puntos) {
    const m = L.marker([p.lat, p.lng], {
      icon: L.divIcon({ className: '', html: '<span class="pin-medico"><span></span></span>', iconSize: [30, 40], iconAnchor: [15, 38], popupAnchor: [0, -34] }),
      title: p.medico,
      keyboard: true,
    }).bindPopup(ventana(p), { maxWidth: 260 })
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

defineExpose({ encuadrarTodo })
</script>
