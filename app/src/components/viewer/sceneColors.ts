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
      bg: '#e6e9e3',
      fog: '#dde1da',
      ground: '#d5dad2',
      grid: '#bcc4bb',
      accent: '#0b6b6f',
      road: '#9aa39c',
      path: '#d8cdb8',
    }
  }
  const s = getComputedStyle(document.documentElement)
  const get = (n: string, fallback: string) => s.getPropertyValue(n).trim() || fallback
  return {
    bg: get('--scene-bg', '#e6e9e3'),
    fog: get('--scene-fog', '#dde1da'),
    ground: get('--scene-ground', '#d5dad2'),
    grid: get('--scene-grid', '#bcc4bb'),
    accent: get('--scene-accent', '#0b6b6f'),
    road: get('--scene-road', '#9aa39c'),
    path: get('--scene-path', '#d8cdb8'),
  }
}
