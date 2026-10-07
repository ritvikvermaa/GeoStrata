import * as THREE from 'three'
import { COLONY_BOUNDS } from '../../data/colony'

/**
 * Builds the 3D ground from the same OpenStreetMap tiles the 2D map shows,
 * cropped exactly to the colony, so looking straight down the 3D scene reads
 * as the map you just clicked on.
 */

const ZOOM = 18
const TILE = 256
const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`

/** Web-Mercator world pixel coordinates at ZOOM. */
function worldPx(lat: number, lon: number): [number, number] {
  const n = TILE * 2 ** ZOOM
  const x = ((lon + 180) / 360) * n
  const s = Math.sin((lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n
  return [x, y]
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

let cached: Promise<THREE.CanvasTexture> | null = null

export function loadGroundTexture(): Promise<THREE.CanvasTexture> {
  if (cached) return cached
  cached = (async () => {
    const [x0, y0] = worldPx(COLONY_BOUNDS.north, COLONY_BOUNDS.west)
    const [x1, y1] = worldPx(COLONY_BOUNDS.south, COLONY_BOUNDS.east)
    const w = Math.round(x1 - x0)
    const h = Math.round(y1 - y0)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#e8e6df'
    ctx.fillRect(0, 0, w, h)

    const tiles: Promise<void>[] = []
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) {
      for (let ty = Math.floor(y0 / TILE); ty <= Math.floor(y1 / TILE); ty++) {
        tiles.push(
          loadImage(TILE_URL(ZOOM, tx, ty)).then((img) => {
            if (img) ctx.drawImage(img, tx * TILE - x0, ty * TILE - y0)
          }),
        )
      }
    }
    await Promise.all(tiles)

    // Soften the basemap a touch so the buildings standing on it carry the colour.
    ctx.globalCompositeOperation = 'saturation'
    ctx.fillStyle = 'hsl(0, 0%, 50%)'
    ctx.globalAlpha = 0.35
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  })()
  return cached
}
