export interface SceneColors {
  bg: string
  fog: string
  ground: string
  grid: string
  accent: string
  road: string
  path: string
}

/** Read the scene-* CSS custom properties for the active theme. */
export function readSceneColors(): SceneColors {
  if (typeof window === 'undefined') {
    return {
      bg: '#eef2f7',
      fog: '#e2e8f0',
      ground: '#dbe2ea',
      grid: '#c2cdd9',
      accent: '#2563eb',
      road: '#9ea8b4',
      path: '#d8cdb8',
    }
  }
  const s = getComputedStyle(document.documentElement)
  const get = (n: string, fallback: string) => s.getPropertyValue(n).trim() || fallback
  return {
    bg: get('--scene-bg', '#eef2f7'),
    fog: get('--scene-fog', '#e2e8f0'),
    ground: get('--scene-ground', '#dbe2ea'),
    grid: get('--scene-grid', '#c2cdd9'),
    accent: get('--scene-accent', '#2563eb'),
    road: get('--scene-road', '#9ea8b4'),
    path: get('--scene-path', '#d8cdb8'),
  }
}
