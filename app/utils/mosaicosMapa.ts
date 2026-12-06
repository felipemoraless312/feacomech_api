import type { TileLayerOptions } from 'leaflet'

// Mosaicos de los mapas del sitio (Leaflet). Públicos y sin clave (servicios de Esri).
// (CARTO dejó de servir sin clave: muestra «API KEY REQUIRED»; Google Maps exige clave con
// facturación.) Esri sirve las coordenadas en orden {z}/{y}/{x}.

const ATRIBUCION = 'Mapa &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services'

interface Capa { url: string, opciones: TileLayerOptions }

/**
 * Mapa blanco (Esri «Light Gray Canvas»): fondo claro y calles blancas para que destaquen los
 * pines morados del directorio. Dos capas: la base y, encima, los nombres. El detalle llega al
 * zoom 16 (cuadra); más cerca se amplía la misma imagen.
 */
export const MAPA_CLARO: Capa[] = [
  { url: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, opciones: { maxNativeZoom: 16, maxZoom: 18, attribution: ATRIBUCION } },
  { url: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, opciones: { maxNativeZoom: 16, maxZoom: 18, pane: 'overlayPane' } },
]

/**
 * Mapa de calles con todos los nombres (Esri «World Street Map»), hasta el zoom 19: para que el
 * médico marque con precisión su consultorio en «Mi ficha».
 */
export const MAPA_CALLES: Capa[] = [
  { url: `${ESRI}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`, opciones: { maxZoom: 19, attribution: ATRIBUCION } },
]
