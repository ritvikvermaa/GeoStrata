import * as THREE from 'three'

/**
 * Camera controls that behave like Google Maps in 3D:
 *
 *  - left-drag            grab the ground and drag it; the grabbed point stays under the cursor
 *  - right-drag / ctrl- or shift-drag   rotate (horizontal) and tilt (vertical) around the view centre
 *  - mouse wheel          zoom toward whatever is under the cursor
 *  - trackpad             two-finger swipe pans; pinch open / closed zooms at the cursor;
 *                         shift + two-finger swipe rotates (sideways) and tilts (up / down);
 *                         twist rotates where the browser reports it (Safari)
 *  - double-click         zoom in on that point (shift: zoom out)
 *  - one finger           pan
 *  - two fingers          pinch to zoom, twist to rotate, drag up/down together to tilt
 *  - arrow keys           pan; shift + arrows rotate and tilt; + / − zoom
 *
 * Pans keep their momentum after release and zooms ease in. The camera always
 * looks at `target`, the point the view orbits; it lives on the plane the user
 * last grabbed, so rotating pivots on what is in the middle of the screen.
 *
 * Fires 'start' when the user takes control (so a scripted flight can yield)
 * and 'change' whenever the view moves.
 */

type Events = { start: object; change: object }

const UP = new THREE.Vector3(0, 1, 0)
// Never quite straight down: at exactly 0 the heading is undefined and the view
// (and compass) would spin on tiny movements. One degree is indistinguishable by eye.
export const MIN_TILT = THREE.MathUtils.degToRad(1)
const MAX_TILT = THREE.MathUtils.degToRad(82)

export interface MapsControlsOptions {
  minDistance: number
  maxDistance: number
  /** the target is kept within this many metres of the origin on x and z */
  bounds: { x: number; z: number }
  /** objects whose surfaces can be grabbed (the ground plane at y = 0 always can) */
  pickables: () => THREE.Object3D[]
}

export class MapsControls extends THREE.EventDispatcher<Events> {
  readonly target = new THREE.Vector3()
  enabled = true

  private readonly camera: THREE.PerspectiveCamera
  private readonly dom: HTMLElement
  private readonly opts: MapsControlsOptions
  private readonly raycaster = new THREE.Raycaster()

  private pointers = new Map<number, { x: number; y: number }>()
  private mode: 'none' | 'pan' | 'rotate' | 'touch' = 'none'
  /** plane the pan is dragging along, at the height of the grabbed point */
  private panPlane = new THREE.Plane()
  private grabbed = new THREE.Vector3()
  private last = { x: 0, y: 0 }
  private touch = { dist: 0, angle: 0, midX: 0, midY: 0 }

  /** pan momentum, world metres per second */
  private velocity = new THREE.Vector3()
  private lastMoveTime = 0
  /** zoom still to apply, as a log scale factor, and where it is anchored */
  private pendingZoom = 0
  private zoomAnchor = new THREE.Vector3()
  /** heading animation, for the compass */
  private headingGoal: number | null = null
  /** wheel events until this time are treated as trackpad gestures */
  private trackpadUntil = 0
  /** last Safari pinch scale and twist, for incremental zoom and rotation */
  private gestureScale = 1
  private gestureRotation = 0
  /** tilt animation, for the 2D / 3D toggle */
  private tiltGoal: number | null = null

  constructor(camera: THREE.PerspectiveCamera, dom: HTMLElement, opts: MapsControlsOptions) {
    super()
    this.camera = camera
    this.dom = dom
    this.opts = opts
    dom.style.touchAction = 'none'
    if (!dom.hasAttribute('tabindex')) dom.tabIndex = 0
    dom.addEventListener('pointerdown', this.onPointerDown)
    dom.addEventListener('pointermove', this.onPointerMove)
    dom.addEventListener('pointerup', this.onPointerUp)
    dom.addEventListener('pointercancel', this.onPointerUp)
    dom.addEventListener('wheel', this.onWheel, { passive: false })
    dom.addEventListener('dblclick', this.onDoubleClick)
    dom.addEventListener('contextmenu', this.onContextMenu)
    dom.addEventListener('keydown', this.onKeyDown)
    // Safari reports trackpad pinches as gesture events rather than ctrl+wheel
    dom.addEventListener('gesturestart', this.onGestureStart as EventListener)
    dom.addEventListener('gesturechange', this.onGestureChange as EventListener)
  }

  dispose() {
    const d = this.dom
    d.removeEventListener('pointerdown', this.onPointerDown)
    d.removeEventListener('pointermove', this.onPointerMove)
    d.removeEventListener('pointerup', this.onPointerUp)
    d.removeEventListener('pointercancel', this.onPointerUp)
    d.removeEventListener('wheel', this.onWheel)
    d.removeEventListener('dblclick', this.onDoubleClick)
    d.removeEventListener('contextmenu', this.onContextMenu)
    d.removeEventListener('keydown', this.onKeyDown)
    d.removeEventListener('gesturestart', this.onGestureStart as EventListener)
    d.removeEventListener('gesturechange', this.onGestureChange as EventListener)
  }

  /** Zoom in (factor < 1) or out (> 1) about the centre of the view, eased. */
  zoomBy(factor: number) {
    this.start()
    this.zoomAnchor.copy(this.target)
    this.pendingZoom += Math.log(factor)
  }

  /** Rotate (dTheta) and tilt (dPhi) by an amount, around whatever is in the middle of the view. */
  rotateBy(dTheta: number, dPhi = 0) {
    this.start()
    this.recentrePivot()
    this.rotate(dTheta, dPhi)
    this.update()
  }

  /** Current tilt away from straight down, radians. */
  get tilt(): number {
    return new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.target)).phi
  }

  /** Smoothly tilt to `phi` radians from straight down (clamped to the allowed range). */
  tiltTo(phi: number) {
    this.start()
    this.recentrePivot()
    this.tiltGoal = THREE.MathUtils.clamp(phi, MIN_TILT, MAX_TILT)
  }

  /** Where north points on screen, in radians clockwise from straight up. */
  get heading(): number {
    const o = this.camera.position.clone().sub(this.target)
    return Math.atan2(o.x, o.z)
  }

  /** Smoothly turn the view back to north-up. */
  resetNorth() {
    // take the view first, so a scripted flight still in progress doesn't fight the turn
    this.start()
    this.headingGoal = 0
    this.velocity.set(0, 0, 0)
  }

  /** Re-aim the camera at the target; call after moving either from outside. */
  update() {
    this.camera.lookAt(this.target)
    this.dispatchEvent({ type: 'change' })
  }

  /** Advance momentum, eased zoom and heading animation. Call once per frame. */
  tick(dt: number) {
    dt = Math.min(dt, 0.05)
    let moved = false

    if (this.mode === 'none' && this.velocity.lengthSq() > 1e-4) {
      this.translate(this.velocity.clone().multiplyScalar(dt))
      this.velocity.multiplyScalar(Math.exp(-4.5 * dt))
      moved = true
    }

    if (Math.abs(this.pendingZoom) > 1e-4) {
      const step = this.pendingZoom * (1 - Math.exp(-14 * dt))
      this.pendingZoom -= step
      this.zoomAbout(this.zoomAnchor, Math.exp(step))
      moved = true
    }

    if (this.headingGoal !== null) {
      let d = this.headingGoal - this.heading
      d = Math.atan2(Math.sin(d), Math.cos(d))
      if (Math.abs(d) < 0.002) this.headingGoal = null
      else {
        // heading is the orbit angle itself, so turn by the remaining difference
        this.rotate(d * (1 - Math.exp(-8 * dt)), 0)
        moved = true
      }
    }

    if (this.tiltGoal !== null) {
      const d = this.tiltGoal - this.tilt
      if (Math.abs(d) < 0.002) this.tiltGoal = null
      else {
        this.rotate(0, d * (1 - Math.exp(-7 * dt)))
        moved = true
      }
    }

    if (moved) this.update()
  }

  /* ------------------------------------------------------------ geometry */

  private ndc(x: number, y: number): THREE.Vector2 {
    const r = this.dom.getBoundingClientRect()
    return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
  }

  /** The first surface under a screen point: a pickable object, else the ground. */
  private pick(x: number, y: number): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.ndc(x, y), this.camera)
    // solid surfaces only: building outlines are lines and would catch the ray first
    const hit = this.raycaster
      .intersectObjects(this.opts.pickables(), true)
      .find((h) => h.object.visible && (h.object as THREE.Mesh).isMesh)
    if (hit) return hit.point.clone()
    return this.rayOnPlane(x, y, new THREE.Plane(UP, 0))
  }

  private rayOnPlane(x: number, y: number, plane: THREE.Plane): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.ndc(x, y), this.camera)
    return this.raycaster.ray.intersectPlane(plane, new THREE.Vector3())
  }

  /** Move camera and target together, keeping the target inside the colony. */
  private translate(delta: THREE.Vector3) {
    const b = this.opts.bounds
    const t = this.target.clone().add(delta)
    t.x = THREE.MathUtils.clamp(t.x, -b.x, b.x)
    t.z = THREE.MathUtils.clamp(t.z, -b.z, b.z)
    const applied = t.sub(this.target)
    this.target.add(applied)
    this.camera.position.add(applied)
  }

  /** Scale the camera's distance by `factor`, keeping `anchor` fixed on screen. */
  private zoomAbout(anchor: THREE.Vector3, factor: number) {
    const dist = this.camera.position.distanceTo(this.target)
    const next = THREE.MathUtils.clamp(dist * factor, this.opts.minDistance, this.opts.maxDistance)
    const f = next / dist
    if (Math.abs(f - 1) < 1e-6) return
    // shrinking everything toward the anchor keeps the anchor where it was on screen
    this.camera.position.sub(anchor).multiplyScalar(f).add(anchor)
    this.target.sub(anchor).multiplyScalar(f).add(anchor)
    // keep the orbit pivot on its own height so tilting still feels anchored
    if (this.camera.position.y < 2) this.camera.position.y = 2
  }

  /** Orbit around the target: `dTheta` turns the heading, `dPhi` tilts. */
  private rotate(dTheta: number, dPhi: number) {
    const offset = this.camera.position.clone().sub(this.target)
    const s = new THREE.Spherical().setFromVector3(offset)
    s.theta += dTheta
    s.phi = THREE.MathUtils.clamp(s.phi + dPhi, MIN_TILT, MAX_TILT)
    offset.setFromSpherical(s)
    this.camera.position.copy(this.target).add(offset)
  }

  /** Move the orbit pivot to the ground under the screen centre, without moving the camera. */
  private recentrePivot() {
    const r = this.dom.getBoundingClientRect()
    const p = this.pick(r.left + r.width / 2, r.top + r.height / 2)
    if (p && p.distanceTo(this.camera.position) > this.opts.minDistance) this.target.copy(p)
  }

  /* ------------------------------------------------------------ input */

  private beginPan(x: number, y: number) {
    const p = this.pick(x, y)
    if (!p) return false
    this.grabbed.copy(p)
    this.panPlane.setFromNormalAndCoplanarPoint(UP, p)
    this.velocity.set(0, 0, 0)
    return true
  }

  private dragPan(x: number, y: number, now: number) {
    const hit = this.rayOnPlane(x, y, this.panPlane)
    if (!hit) return
    // Moving the camera by (grabbed - hit) puts the grabbed point back under the cursor.
    const delta = this.grabbed.clone().sub(hit)
    delta.y = 0
    // cap single-frame jumps near the horizon, where a pixel is a long way
    const maxStep = this.camera.position.distanceTo(this.target) * 0.5
    if (delta.length() > maxStep) delta.setLength(maxStep)
    this.translate(delta)
    const dt = Math.max((now - this.lastMoveTime) / 1000, 1 / 240)
    this.velocity.lerp(delta.clone().divideScalar(dt), 0.5)
    this.lastMoveTime = now
  }

  private start() {
    this.headingGoal = null
    this.tiltGoal = null
    this.pendingZoom = 0
    this.dispatchEvent({ type: 'start' })
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.enabled) return
    this.dom.focus({ preventScroll: true })
    this.dom.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.start()

    if (this.pointers.size === 2) {
      this.mode = 'touch'
      this.velocity.set(0, 0, 0)
      this.readTouch(true)
      return
    }
    if (this.pointers.size > 2) return

    this.last = { x: e.clientX, y: e.clientY }
    const wantsRotate = e.button === 2 || e.ctrlKey || e.shiftKey || e.metaKey
    if (wantsRotate) {
      this.mode = 'rotate'
      this.recentrePivot()
      this.dom.style.cursor = 'move'
    } else if (e.button === 0 && this.beginPan(e.clientX, e.clientY)) {
      this.mode = 'pan'
      this.lastMoveTime = performance.now()
      this.dom.style.cursor = 'grabbing'
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (this.mode === 'pan') {
      this.dragPan(e.clientX, e.clientY, performance.now())
    } else if (this.mode === 'rotate') {
      const r = this.dom.getBoundingClientRect()
      const dx = e.clientX - this.last.x
      const dy = e.clientY - this.last.y
      // a full drag across the view turns the camera once around
      this.rotate((-dx / r.width) * Math.PI * 2, (-dy / r.height) * Math.PI)
      this.last = { x: e.clientX, y: e.clientY }
    } else if (this.mode === 'touch') {
      this.readTouch(false)
    } else return
    this.update()
  }

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return
    this.pointers.delete(e.pointerId)
    if (this.dom.hasPointerCapture(e.pointerId)) this.dom.releasePointerCapture(e.pointerId)

    if (this.mode === 'pan') {
      // only keep momentum if the pointer was still moving when it let go
      if (performance.now() - this.lastMoveTime > 80) this.velocity.set(0, 0, 0)
    }
    if (this.pointers.size === 1 && this.mode === 'touch') {
      // one finger left: carry on panning with it
      const [p] = [...this.pointers.values()]
      this.mode = this.beginPan(p.x, p.y) ? 'pan' : 'none'
      this.lastMoveTime = performance.now()
      return
    }
    if (this.pointers.size === 0) {
      this.mode = 'none'
      this.dom.style.cursor = ''
    }
  }

  /** Two-finger gesture: pinch zooms, twist rotates, a shared vertical drag tilts, the midpoint pans. */
  private readTouch(reset: boolean) {
    const [a, b] = [...this.pointers.values()]
    const dist = Math.hypot(b.x - a.x, b.y - a.y)
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    const midX = (a.x + b.x) / 2
    const midY = (a.y + b.y) / 2
    if (reset) {
      this.touch = { dist, angle, midX, midY }
      this.beginPan(midX, midY)
      return
    }
    const t = this.touch
    const dMidY = midY - t.midY
    const pinch = Math.abs(dist - t.dist)
    const tilting = Math.abs(dMidY) > 2 * pinch && Math.abs(dMidY) > Math.abs(midX - t.midX)

    if (tilting) {
      const r = this.dom.getBoundingClientRect()
      this.recentrePivot()
      this.rotate(0, (-dMidY / r.height) * Math.PI)
    } else {
      this.dragPan(midX, midY, performance.now())
      const anchor = this.pick(midX, midY)
      if (anchor && dist > 0) this.zoomAbout(anchor, t.dist / dist)
      let dA = angle - t.angle
      dA = Math.atan2(Math.sin(dA), Math.cos(dA))
      // twisting the fingers clockwise turns the map clockwise with them
      this.rotate(dA, 0)
      this.beginPan(midX, midY)
    }
    this.touch = { dist, angle, midX, midY }
  }

  /**
   * Browsers report a mouse wheel and a two-finger trackpad swipe as the same
   * event, so tell them apart by their signature:
   *
   *  - deltaMode in lines or pages: only wheels do that (Firefox).
   *  - any sideways movement: a trackpad.
   *  - Chromium's legacy wheelDeltaY: a wheel notch is always a multiple of 120,
   *    whatever deltaY says after display scaling; trackpads report small
   *    arbitrary values. This is what catches a straight up/down swipe on a
   *    Windows precision touchpad, which otherwise looks exactly like a wheel.
   *  - a Mac mouse wheel steps in multiples of 4.000244 px (the test Mapbox uses).
   *  - with no legacy value: fractional or small deltas mean a trackpad.
   *
   * Once a stream is recognised as trackpad it stays so while events keep coming,
   * so one gesture never flips to zooming halfway through.
   */
  private isTrackpad(e: WheelEvent): boolean {
    if (e.deltaMode !== 0) return false
    const now = performance.now()
    if (now < this.trackpadUntil) {
      this.trackpadUntil = now + 250
      return true
    }
    const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY
    const macWheel = e.deltaY !== 0 && Math.abs(e.deltaY) % 4.000244140625 === 0
    let trackpad: boolean
    if (e.deltaX !== 0) trackpad = true
    else if (macWheel) trackpad = false
    else if (legacy !== undefined && legacy !== 0) trackpad = legacy % 120 !== 0
    else trackpad = !Number.isInteger(e.deltaY) || Math.abs(e.deltaY) < 50
    if (trackpad) this.trackpadUntil = now + 250
    return trackpad
  }

  private onWheel = (e: WheelEvent) => {
    if (!this.enabled) return
    e.preventDefault()
    this.start()
    this.velocity.set(0, 0, 0)

    // Trackpad pinch (Chrome, Edge, Firefox send it as ctrl+wheel): zoom now, at the cursor,
    // so the scene tracks the fingers instead of trailing behind them.
    if (e.ctrlKey) {
      const anchor = this.pick(e.clientX, e.clientY)
      if (!anchor) return
      this.zoomAbout(anchor, Math.exp(THREE.MathUtils.clamp(e.deltaY, -50, 50) * 0.012))
      this.update()
      return
    }

    // Shift + two-finger swipe: rotate and tilt, as shift-drag does with a mouse. (Shift +
    // mouse wheel arrives as a sideways scroll, so it rotates too.)
    if (e.shiftKey && (this.isTrackpad(e) || e.deltaX !== 0)) {
      const r = this.dom.getBoundingClientRect()
      this.recentrePivot()
      // fingers moving right turn the view as a rightward drag would
      this.rotate((e.deltaX / r.width) * Math.PI * 1.5, (e.deltaY / r.height) * Math.PI)
      this.update()
      return
    }

    // Two-finger swipe: pan, moving the ground with the fingers like a drag would.
    if (this.isTrackpad(e)) {
      this.panByPixels(e.clientX, e.clientY, -e.deltaX, -e.deltaY)
      this.update()
      return
    }

    // Mouse wheel: eased zoom toward the cursor.
    const anchor = this.pick(e.clientX, e.clientY)
    if (!anchor) return
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY
    this.pendingZoom = THREE.MathUtils.clamp(this.pendingZoom + px * 0.0025, -2, 2)
    this.zoomAnchor.copy(anchor)
  }

  /** Slide the ground so the point under (x, y) moves by (dx, dy) screen pixels. */
  private panByPixels(x: number, y: number, dx: number, dy: number) {
    const p = this.pick(x, y)
    if (!p) return
    this.panPlane.setFromNormalAndCoplanarPoint(UP, p)
    const hit = this.rayOnPlane(x - dx, y - dy, this.panPlane)
    if (!hit) return
    // the camera moves opposite to the content: what was under (x - dx, y - dy) comes to (x, y)
    const delta = hit.sub(p)
    delta.y = 0
    const maxStep = this.camera.position.distanceTo(this.target) * 0.5
    if (delta.length() > maxStep) delta.setLength(maxStep)
    this.translate(delta)
  }

  private onGestureStart = (e: Event & { scale?: number; rotation?: number }) => {
    e.preventDefault()
    this.gestureScale = e.scale ?? 1
    this.gestureRotation = e.rotation ?? 0
    this.start()
  }

  private onGestureChange = (
    e: Event & { scale?: number; rotation?: number; clientX?: number; clientY?: number },
  ) => {
    e.preventDefault()
    const scale = e.scale ?? 1
    const r = this.dom.getBoundingClientRect()
    const anchor = this.pick(e.clientX ?? r.left + r.width / 2, e.clientY ?? r.top + r.height / 2)
    if (anchor && scale > 0) this.zoomAbout(anchor, this.gestureScale / scale)
    this.gestureScale = scale
    // twist: Safari reports degrees, clockwise positive; the map turns with the fingers
    const rot = e.rotation ?? 0
    const dRot = THREE.MathUtils.degToRad(rot - this.gestureRotation)
    this.gestureRotation = rot
    if (dRot !== 0) {
      this.recentrePivot()
      this.rotate(dRot, 0)
    }
    this.update()
  }

  private onDoubleClick = (e: MouseEvent) => {
    if (!this.enabled) return
    const anchor = this.pick(e.clientX, e.clientY)
    if (!anchor) return
    this.start()
    this.zoomAnchor.copy(anchor)
    this.pendingZoom = e.shiftKey ? Math.log(2) : Math.log(0.45)
  }

  private onContextMenu = (e: Event) => e.preventDefault()

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled) return
    const dist = this.camera.position.distanceTo(this.target)
    const fwd = this.target.clone().sub(this.camera.position).setY(0)
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1).applyAxisAngle(UP, this.heading)
    fwd.normalize()
    const right = new THREE.Vector3().crossVectors(fwd, UP)
    const step = dist * 0.15
    let handled = true
    if (e.shiftKey && e.key === 'ArrowLeft') this.rotate(0.12, 0)
    else if (e.shiftKey && e.key === 'ArrowRight') this.rotate(-0.12, 0)
    else if (e.shiftKey && e.key === 'ArrowUp') this.rotate(0, -0.08)
    else if (e.shiftKey && e.key === 'ArrowDown') this.rotate(0, 0.08)
    else if (e.key === 'ArrowUp') this.translate(fwd.multiplyScalar(step))
    else if (e.key === 'ArrowDown') this.translate(fwd.multiplyScalar(-step))
    else if (e.key === 'ArrowLeft') this.translate(right.multiplyScalar(-step))
    else if (e.key === 'ArrowRight') this.translate(right.multiplyScalar(step))
    else if (e.key === '+' || e.key === '=') {
      this.zoomAnchor.copy(this.target)
      this.pendingZoom += Math.log(0.7)
    } else if (e.key === '-' || e.key === '_') {
      this.zoomAnchor.copy(this.target)
      this.pendingZoom += Math.log(1 / 0.7)
    } else handled = false
    if (!handled) return
    e.preventDefault()
    this.start()
    this.update()
  }
}
