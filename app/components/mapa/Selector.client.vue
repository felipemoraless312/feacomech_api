<!-- Marcar la ubicación de un consultorio: tocar el mapa coloca el pin y se puede arrastrar. -->
<template>
  <div ref="contenedor" class="mapa-medicos size-full permitir-zona" role="application" aria-label="Mapa para marcar la ubicación del consultorio" />
</template>

<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import { CHIAPAS } from '#shared/schemas/directorio-medico'

const ubicacion = defineModel<[number, number] | null>({ default: null })
/** Punto al que acercar el mapa cuando aún no hay pin (p. ej. el municipio elegido). */
const props = defineProps<{ centro?: [number, number] | null, zoomCentro?: number }>()

const contenedor = useTemplateRef<HTMLDivElement>('contenedor')
let L: typeof Leaflet
let mapa: Leaflet.Map | null = null
let pin: Leaflet.Marker | null = null

function colocar(p: [number, number] | null, centrar: boolean) {
  if (!mapa) return
  if (!p) {
    pin?.remove()
    pin = null
    return
  }
  if (!pin) {
    pin = L.marker(p, {
      draggable: true,
      icon: L.divIcon({ className: '', html: '<span class="pin-medico"><span></span></span>', iconSize: [30, 40], iconAnchor: [15, 38] }),
      title: 'Ubicación del consultorio (arrastre para ajustar)',
    }).addTo(mapa)
    pin.on('dragend', () => {
      const { lat, lng } = pin!.getLatLng()
      ubicacion.value = [lat, lng]
    })
  }
  else {
    pin.setLatLng(p)
  }
  if (centrar) mapa.flyTo(p, Math.max(mapa.getZoom(), 17), { duration: 0.6 })
}

onMounted(async () => {
  L = await import('leaflet')
  if (!contenedor.value) return
  mapa = L.map(contenedor.value, { center: ubicacion.value ?? props.centro ?? CHIAPAS.centro, zoom: ubicacion.value ? 17 : props.centro ? props.zoomCentro ?? 14 : 7 })
  for (const c of MAPA_CALLES) L.tileLayer(c.url, c.opciones).addTo(mapa)
  mapa.on('click', (e: Leaflet.LeafletMouseEvent) => (ubicacion.value = [e.latlng.lat, e.latlng.lng]))
  colocar(ubicacion.value, false)
  new ResizeObserver(() => mapa?.invalidateSize()).observe(contenedor.value)
})

onBeforeUnmount(() => {
  mapa?.remove()
  mapa = null
})

// Cambio desde fuera (botón «mi ubicación» o enlace de Google Maps): se centra ahí.
let ultimo = ''
watch(ubicacion, (p) => {
  const clave = p ? p.join(',') : ''
  if (clave === ultimo) return
  ultimo = clave
  colocar(p, true)
})

watch(() => props.centro, (c) => {
  if (c && mapa && !pin) mapa.flyTo(c, props.zoomCentro ?? 14, { duration: 0.6 })
})
</script>
