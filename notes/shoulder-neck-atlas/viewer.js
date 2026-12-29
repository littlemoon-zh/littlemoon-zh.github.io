import * as T from './vendor/three.js'
import { bodyMesh } from './anatomy-mesh.js'
import { v, pose, prone, neck } from './kinematics.js'
import { study, landmarks, names } from './motion-spec.js'

const radians = Math.PI / 180
const yAxis = v(0, 1, 0)
const point = (p, key) =>
  p.joints[key] || p.joints[['knee', 'ankle'].includes(key) ? -p.active : p.active][key]
function rigCamera(id, other) {
  const info = study(id)
  const [x, y, z, width, height] = info.window
  return {
    info,
    center: v(other ? -x : x, y, z),
    width,
    height,
    yaw: info.camera[0] * (other ? -1 : 1),
    pitch: info.camera[1],
  }
}
export async function createViewer() {
  const human = await bodyMesh()
  const canvas = document.createElement('canvas')
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', '三维示范。单指旋转、双指缩放或平移，也可以使用方向键和加减键。')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 10, 8000)
  const controls = new T.OrbitControls(camera, canvas)
  controls.minZoom = 0.43
  controls.maxZoom = 5.2
  controls.rotateSpeed = 0.75
  controls.zoomSpeed = 0.86
  controls.minPolarAngle = 0.025
  controls.maxPolarAngle = Math.PI - 0.025
  const labels = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  labels.classList.add('callouts')
  labels.setAttribute('aria-hidden', 'true')
  const props = new T.Group()
  scene.add(human.mesh, props)
  let watch,
    shot,
    host,
    config,
    id,
    other = false,
    layer = 'surface',
    focus = '',
    small = false,
    showLabels = true
  let width = 0,
    height = 0,
    p,
    track = [],
    phase = 0,
    scale = 1
  function bar(color, alpha = 1, box = false) {
    const obj = new T.Mesh(
      box ? new T.BoxGeometry(1, 1, 1) : new T.CylinderGeometry(1, 1, 1, 18),
      new T.MeshBasicMaterial({ color, opacity: alpha, transparent: alpha < 1, depthWrite: alpha === 1 }),
    )
    props.add(obj)
    return obj
  }
  const rods = Array.from({ length: 3 }, () => bar(0xffb752))
  const planes = Array.from({ length: 4 }, () => bar(0xa7dfd8, 0.15, true))
  const tails = Array.from({ length: 2 }, () => bar(0xd9efe9, 0.28))
  function propsForPose() {
    for (const o of props.children) o.visible = false
    for (const [i, { start, end, radius, type }] of p.props.entries()) {
      const m = rods[i],
        dir = end.clone().sub(start)
      m.material.color.set(type === 'band' ? 0xffbf58 : type === 'bar' ? 0xc4d3dd : 0x94a6b0)
      m.quaternion.setFromUnitVectors(yAxis, dir.clone().normalize())
      m.position.lerpVectors(start, end, 0.5)
      m.scale.set(radius, dir.length(), radius)
      m.visible = true
      if (type === 'band') {
        const anchor = tails[i]
        anchor.visible = true
        anchor.position.copy(end)
        anchor.scale.set(12, 1470, 12)
      }
    }
    function plane(i, x, y, z, w, h, d) {
      const o = planes[i]
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.visible = true
    }
    if (id === 'plus' || id === 'slide') plane(0, 0, -425, id === 'plus' ? 758 : 489, 735, 2000, 12)
    if (prone(id) || id === 'bird-dog' || id === 'dead-bug') {
      const floor = id === 'bird-dog' ? -542 : id === 'dead-bug' ? -132 : -126
      plane(0, 0, floor, id === 'dead-bug' ? 337 : -380, 794, 12, 2240)
      if (prone(id)) plane(1, 0, -112, 219, 171, 23, 78)
    }
    if (id === 'extend' || id === 'twist' || id === 'pulldown' || neck(id)) {
      plane(0, 0, -631, 70, 382, 22, 365)
      if (id === 'extend' || id === 'twist') plane(1, 0, -443, -127, 370, 370, 20)
      plane(2, 0, -853, 45, 33, 452, 33)
      plane(3, 0, -1080, 45, 355, 20, 355)
      if (id === 'pulldown') plane(1, 0, -465, 251, 400, 51, 64)
    }
    props.visible = !focus
  }
  function view(yaw = config.yaw, pitch = config.pitch, reset = false) {
    const c = controls.target
    if (reset) {
      c.copy(config.center)
      camera.zoom = 1
    }
    const az = yaw * radians,
      el = pitch * radians
    camera.position
      .copy(c)
      .addScaledVector(v(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), 3400)
    camera.updateProjectionMatrix()
    controls.update()
    paint()
  }
  function project(pos) {
    const pt = pos.clone().project(camera)
    return [((pt.x + 1) * width) / 2, ((1 - pt.y) * height) / 2]
  }
  function drawLabels() {
    if (!showLabels || small || !p) {
      labels.innerHTML = ''
      return
    }
    const item = focus ? human.center(focus, subject(), p) : point(p, watch)
    const [x, y] = project(item)
    if (x < 0 || y < 0 || x > width || y > height) {
      labels.innerHTML = ''
      return
    }
    const left = x > width * 0.5
    const lx = left ? 14 : width - 14,
      ly = Math.max(42, Math.min(height - 21, y - 57))
    const n = focus ? names[focus] : landmarks[watch]
    const pointer = left ? lx + n.length * 13 + 11 : lx - n.length * 13 - 11
    const d = focus ? '' : track.map((u) => project(u).join(',')).join(' ')
    labels.innerHTML = `
  <polyline points="${d}" fill="none" stroke="#f6d479" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 4"/>
  <path d="M${x} ${y} L${(pointer + x) * 0.5} ${ly} H${pointer}" fill="none" stroke="#d6eae9" stroke-width="1.1"/>
  <circle cx="${x}" cy="${y}" r="7" fill="#11283990" stroke="#aaeee1" stroke-width="1.3"/>
  <circle cx="${x}" cy="${y}" r="3" fill="#abffea"/>
  <text x="${lx}" y="${ly + 4}" text-anchor="${left ? 'start' : 'end'}" fill="#e4fffa" stroke="#112130" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-size="13" font-weight="600">${n}</text>`
    if (id === 'isometric' && phase > 0 && phase < 3) {
      const [fx, fy] = project(v(0, 212, 90))
      const k = Math.min(phase, 3 - phase, 1)
      labels.innerHTML += `<g fill="#ffd37c" opacity="${k}" transform="translate(${fx} ${fy})"><path d="M-46 -2H-16V-6L-6 0L-16 6V2H-46ZM46 -2H16V-6L6 0L16 6V2H46Z"/></g>`
    }
  }
  function paint() {
    if (!width || !height || !host?.isConnected || !p) return
    renderer.render(scene, camera)
    drawLabels()
  }
  function size() {
    if (!host?.isConnected) return
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    width = w
    height = h
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2.25, 1650 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    const ar = w / h
    scale = Math.max(config.width / ar, config.height) * 0.5
    camera.left = -ar * scale
    camera.right = ar * scale
    camera.top = scale
    camera.bottom = -scale
    camera.updateProjectionMatrix()
    paint()
  }
  function setPose(s, opposite = other) {
    phase = s
    const swap = opposite !== other
    if (swap) {
      other = opposite
      if (!small) {
        camera.position.x *= -1
        controls.target.x *= -1
        if (shot) {
          shot.target.x *= -1
          shot.position.x *= -1
        }
      }
      config = rigCamera(id, other)
      changeTrack()
      human.color(layer, config.info, other ? 1 : -1, focus)
    }
    p = pose(id, s, other)
    human.apply(p)
    propsForPose()
    if (swap && !small) controls.update()
    if (swap && focus) isolate()
    paint()
  }
  function changeTrack() {
    const key = watch
    track = Array.from({ length: 45 }, (_, i) => point(pose(id, i / 22, other), key))
  }
  const observer = new ResizeObserver(size)
  function mount(el, key, s, coach = false, opposite = false) {
    observer.disconnect()
    host = el
    id = key
    other = opposite
    small = coach
    config = rigCamera(key, other)
    watch = config.info.point
    shot = null
    layer = 'surface'
    focus = ''
    showLabels = true
    host.replaceChildren(canvas, labels)
    host.classList.add('ready3d')
    width = 0
    height = 0
    observer.observe(el)
    changeTrack()
    human.color(layer, config.info, other ? 1 : -1, focus)
    setPose(s)
    view(config.yaw, config.pitch, true)
    size()
  }
  controls.addEventListener('change', paint)
  function zoom(delta) {
    camera.zoom = Math.max(0.43, Math.min(5.2, camera.zoom * delta))
    camera.updateProjectionMatrix()
    paint()
  }
  canvas.onkeydown = (e) => {
    const keys = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }
    if (e.key === '+' || e.key === '=') zoom(1.2)
    else if (e.key === '-') zoom(1 / 1.2)
    else if (keys[e.key]) {
      const [az, el] = keys[e.key]
      view(
        controls.getAzimuthalAngle() / radians + az,
        Math.max(-88, Math.min(88, 90 - controls.getPolarAngle() / radians + el)),
      )
    } else return
    e.preventDefault()
  }
  canvas.addEventListener('webglcontextrestored', paint)
  function subject() {
    return (id === 'turn' && focus === 'scm') || (id === 'bird-dog' && ['glute', 'serr'].includes(focus))
      ? -p.active
      : p.active
  }
  function isolate() {
    const side = subject()
    const [az, el, span] = {
      infra: [152, 9, 345],
      minor: [141, 6, 332],
      supra: [155, 38, 341],
      subsc: [52, 5, 381],
      delt: [96, 6, 420],
      pec: [32, 7, 492],
      pecS: [31, 5, 386],
      serr: [88, 3, 455],
      scm: [37, 7, 340],
      scal: [62, 3, 342],
      deep: [13, 1, 328],
      subocc: [165, 2, 277],
      splen: [139, 0, 360],
      oblique: [44, 0, 678],
      innerAbs: [24, 0, 720],
      abs: [15, 4, 699],
      glute: [148, 6, 580],
      lat: [157, 10, 831],
      spinal: [172, 1, 808],
      erect: [163, 8, 810],
      biceps: [39, 8, 511],
      triceps: [140, 8, 497],
      trapU: [165, 5, 425],
      trapL: [169, 3, 469],
      trapM: [171, 3, 424],
      rhom: [171, 0, 383],
    }[focus] || [165, 5, 490]
    const center = human.center(focus, side, p)
    controls.target.copy(center)
    const direction = v(
      Math.sin(az * side * radians) * Math.cos(el * radians),
      Math.sin(el * radians),
      Math.cos(az * radians) * Math.cos(el * radians),
    ).transformDirection(p.mats[1])
    camera.zoom = Math.max(0.55, Math.min(5.2, (scale * 2 * Math.min(1, width / height)) / span))
    camera.position.copy(center).addScaledVector(direction, 3400)
    camera.updateProjectionMatrix()
    controls.update()
    paint()
  }
  return {
    mount,
    setPose,
    zoom,
    size,
    view,
    trace(key) {
      watch = key || config.info.point
      showLabels = !!key
      changeTrack()
      drawLabels()
    },
    reset() {
      if (focus) {
        isolate()
        return
      }
      view(config.yaw, config.pitch, true)
    },
    snapshot() {
      return { target: controls.target.clone(), position: camera.position.clone(), zoom: camera.zoom, shot }
    },
    restore(state) {
      controls.target.copy(state.target)
      camera.position.copy(state.position)
      camera.zoom = state.zoom
      shot = state.shot
      camera.updateProjectionMatrix()
      controls.update()
      paint()
    },
    color(mode, key = '') {
      if (!focus && key)
        shot = { target: controls.target.clone(), position: camera.position.clone(), zoom: camera.zoom }
      const adjusting = focus !== key
      layer = mode
      focus = key
      human.color(mode, config.info, p.active, key)
      propsForPose()
      if (adjusting && key) {
        isolate()
        return
      }
      if (adjusting && shot) {
        controls.target.copy(shot.target)
        camera.position.copy(shot.position)
        camera.zoom = shot.zoom
        camera.updateProjectionMatrix()
        controls.update()
        shot = null
      }
      paint()
    },
    closeup() {
      const center = focus ? human.center(focus, subject(), p) : point(p, watch)
      const direction = camera.position.clone().sub(controls.target).normalize()
      controls.target.copy(center)
      camera.zoom = focus ? Math.min(5.2, camera.zoom * 1.3) : neck(id) ? 1.6 : 2.05

      camera.position.copy(center).addScaledVector(direction, 3400)
      camera.updateProjectionMatrix()
      controls.update()
      paint()
    },
  }
}
