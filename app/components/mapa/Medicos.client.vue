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

<style>
.mapa-medicos { z-index: 0; }
.mapa-medicos .leaflet-container, .mapa-medicos.leaflet-container { font: inherit; }
.mapa-medicos.permitir-zona { cursor: crosshair; }
/* Mapa blanco en grises neutros: la base trae manzanas gris 239 y calles blancas, casi iguales
   al blanco de la página. Brillo y contraste separan ambas (calles blancas, manzanas ~ gris 225),
   sin teñir. Los nombres van en otra capa y no se alteran. */
.mapa-claro.leaflet-container { background: #e6e6e6; }
.mapa-claro .leaflet-tile-pane { filter: brightness(0.75) contrast(2); }
/* Modo oscuro: el mismo mapa invertido, en grises oscuros; los nombres, en claro. */
.dark .mapa-claro.leaflet-container { background: #1f1f22; }
.dark .mapa-claro .leaflet-tile-pane { filter: invert(1) brightness(0.8) contrast(1.4); }
.dark .mapa-claro .leaflet-overlay-pane .leaflet-layer { filter: invert(1) brightness(1.1); }
.pin-medico {
  position: relative; display: block; width: 30px; height: 30px;
  border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
  background: var(--ui-primary); border: 3px solid #fff;
  box-shadow: 0 4px 10px -2px rgb(0 0 0 / 0.35);
}
.pin-medico > span {
  position: absolute; inset: 7px; border-radius: 9999px; background: #fff;
}
.mapa-medicos .leaflet-popup-content { margin: 12px 14px; font-size: 13px; line-height: 1.4; }
.mapa-medicos .leaflet-popup-content p { margin: 0; }
.mapa-medicos .ver-ficha { display: inline-block; margin-top: 4px; font-weight: 600; color: var(--ui-primary); }
/* Controles discretos, acordes al sitio */
.mapa-medicos .leaflet-control-zoom { border: 0 !important; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 14px -4px rgb(64 40 88 / 0.3); }
.mapa-medicos .leaflet-control-zoom a { width: 38px; height: 38px; line-height: 38px; color: var(--color-marca-800); border-color: var(--ui-border) !important; }
.mapa-medicos .leaflet-control-attribution { font-size: 10px; background: rgb(255 255 255 / 0.75); border-top-left-radius: 6px; }
.mapa-medicos .leaflet-popup-content-wrapper { border-radius: 14px; box-shadow: 0 12px 32px -8px rgb(64 40 88 / 0.35); }
</style>
