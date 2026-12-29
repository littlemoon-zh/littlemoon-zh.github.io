import { icon, $, $$, stageName } from './ui.js?v=3'
import { study, names, landmarks } from './motion-spec.js'
import { plate } from './poses.js'

// The player and study page share one GPU context and one copy of the geometry.
let viewer, loading
function init() {
  if (!loading)
    loading = import('./viewer.js')
      .then((mod) => mod.createViewer())
      .then((v) => {
        viewer = v
        return v
      })
      .catch(() => null)
  return loading
}
export function coachPose(id, phase, other) {
  const target = $('#coachFig')
  if (!target) return
  if (!viewer) target.innerHTML = plate(id, phase, false, other)
  else if (!target.querySelector('canvas')) viewer.mount(target, id, phase, true, other)
  else viewer.setPose(phase, other)
}

const layers = [
  ['surface', '肌肉'],
  ['deep', '深层'],
  ['bone', '骨骼'],
]
const phases = ['plus', 'prone-y', 'prone-t', 'isometric']
const controls = (side) => `<div class="angle" role="group" aria-label="切换视角">
<button data-view="home" title="回到默认视角">${icon('repeat')}复位</button>
<button data-view="front">正面</button><button data-view="rear">背面</button>
<button data-view="side">侧面</button><button data-view="top">俯视</button>
<button data-view="detail">${icon('target')}特写</button>${side ? '<button id="swap" title="切换左右侧"></button>' : ''}
</div>`
export function layout(e) {
  const spec = study(e.id)
  const peak = phases.includes(e.id) ? 120 : 89
  const subject = spec.muscle === 'thorax' ? spec.main[0] : spec.muscle
  const best = ['band-out', 'band-in', 'out'].includes(e.id)
    ? 'top'
    : ['chin', 'nod', 'extend', 'isometric', 'cross', 'bird-dog', 'dead-bug'].includes(e.id)
      ? 'side'
      : ['prone-t', 'prone-y'].includes(e.id)
        ? 'top'
        : 'rear'
  return `<section class="visual" aria-label="${e.name}逐帧演示">
 <div class="studio">
 <div class="tools">
 <div class="layer" role="group" aria-label="解剖图层">${layers.map(([k, t]) => `<button data-layer="${k}">${t}</button>`).join('')}</div>
 <label class="traceBtn">${icon('trace')}轨迹${icon('down')}
 <select id="trace" aria-label="选择追踪部位">${spec.points.map((k) => `<option value="${k}">${landmarks[k]}</option>`).join('')}<option value="">隐藏标注</option></select></label>
 <button id="expand" aria-label="全屏查看" title="全屏查看">${icon('expand')}</button></div>
 <div class="viewport"><span class="gesture">拖动旋转 · 双指缩放</span>
 <div id="drawing" aria-label="${e.name}动作示意"><div class="loading" role="status">正在载入三维图谱 · 2.8 MB</div></div>
 <div class="zoom"><button id="closer" aria-label="放大">${icon('more')}</button><button id="farther" aria-label="缩小">${icon('minus')}</button></div>
 <div id="soloInfo" hidden><button id="clearSolo"></button></div>
 </div>
 ${controls(e.side)}
 </div>
 <div class="playback">
 <div class="scrubber"><input id="scrub" type="range" min="0" max="180" step="1" aria-label="逐帧查看"><output id="countFrame" for="scrub"></output></div>
 <div class="playerBtns">
 <button id="demo"></button>
 <button id="prevFrame" aria-label="上一帧" title="上一帧">${icon('prevFrame')}<span>上一帧</span></button>
 <button id="nextFrame" aria-label="下一帧" title="下一帧">${icon('nextFrame')}<span>下一帧</span></button>
 <select id="speed" aria-label="播放速度"><option value="1">1×</option><option value="0.5">0.5×</option><option value="0.25">0.25×</option></select>
 </div></div>
 <div class="bars">${stageName.map((k, i) => `<button data-phase="${i}" aria-label="第 ${i + 1} 步 ${k}">${k}</button>`).join('')}</div>
 <div id="cue"></div><div id="fullCue"></div>
 <div class="legend">
 <div id="tissue" aria-label="单独观察肌肉"></div><p id="key"></p>
 </div>
 </section>
 <dialog id="wide" aria-label="全屏观察${e.name}"></dialog>
 <section class="breakdown"><h2>动作分解 ${e.side ? '<small>左右两侧</small>' : ''}</h2>
 ${e.steps.map(([t, d], i) => `<button class="step" data-phase="${i}"><i>0${i + 1}</i><span><strong>${t}</strong><span>${d}</span></span></button>`).join('')}

 <div class="viewTip"><strong>${icon('box')}观察${spec.action}</strong><p>${spec.watch}</p>
  <div class="presets"><a href="#${e.id}/${peak}/${subject}">${icon('target')}${names[subject]}特写</a><a href="#${e.id}/${peak}/bone/${best}">${icon('box')}骨骼对照</a></div></div>
 </section>`
}
export const attribution = `<details><summary>三维模型的来源与局限</summary>
<p>本页使用开放解剖网格和手工设计的关节运动。逐帧展示的是教学动画，没有使用真人动作捕捉、影像测量或肌电数据。肌肉颜色区分观察重点与相关结构，不能说明用力大小、肌肉是否薄弱或疼痛来源。</p>
<p>选取的骨骼和肌肉经过简化、镜像、重新分组、着色与绑定。肩胛滑动、脊柱各节段、手指握持、接触和软组织形变为近似表达。不要照搬模型的角度、幅度或节奏。严重或反复不适请先就医评估。</p>
<p>Gauthier Kervyn · <a href="https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97">Z-Anatomy – The libre 3D atlas of anatomy</a> · CC BY-SA 4.0</p>
<p>Kousaku Okubo · <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html">BodyParts3D – The Database Center for Life Science</a> · CC BY-SA 2.1 Japan</p>
<p><a href="body.dat" download>改编后的模型数据</a>同样采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。<a href="vendor/Z-ANATOMY-CREDITS.txt">原始署名</a> · <a href="vendor/Z-ANATOMY-LICENSE.txt">上游许可</a> · <a href="vendor/three-LICENSE.txt">Three.js MIT</a></p></details>`

// The player holds the peak pose without duplicating the still pose on the timeline.
// Hash links pin a teaching frame without persisting any health or practice data.
export function connect(e, [frame, selection, direction] = []) {
  const spec = study(e.id),
    visual = $('.visual'),
    host = $('#drawing'),
    wide = $('#wide')
  const two = phases.includes(e.id)
  const marks = two ? [0, 60, 120, 180] : [0, 89, 90, 180]
  let f = 0,
    phase = -1,
    s = 0,
    other = false,
    raf = 0,
    ready = false,
    failed = false,
    mode = layers.some(([key]) => key === selection) ? selection : 'surface',
    solo = [...spec.main, ...spec.aid].includes(selection) ? selection : '',
    tracing = spec.point
  const range = $('#scrub'),
    prev = $('#prevFrame'),
    next = $('#nextFrame'),
    demo = $('#demo')
  function showFrame(n) {
    f = n
    const i = n === 0 ? 0 : n <= marks[1] ? 1 : n <= marks[2] ? 2 : 3
    if (i !== phase) {
      phase = i
      for (const b of $$('[data-phase]')) b.setAttribute('aria-pressed', Number(b.dataset.phase) === i)
      const [title, desc] = e.steps[i]
      $('#cue').innerHTML = `<strong>${title}</strong><p>${desc}</p>`
      $('#fullCue').innerHTML = `<b>${e.name} · ${title}</b> <span>${desc}</span>`
    }
    s = i ? i - 1 + (n - marks[i - 1]) / (marks[i] - marks[i - 1]) : 0
    range.value = n
    range.style.setProperty('--progress', n / 1.8 + '%')
    $('#countFrame').textContent = String(n).padStart(3, '0') + ' / 180 帧'
    range.setAttribute('aria-valuetext', `第 ${n} 帧，${stageName[i]}`)
    prev.disabled = n === 0
    next.disabled = n === 180
    if (ready) viewer.setPose(s, other)
    else if (failed) host.innerHTML = plate(e.id, s, true, other)
  }
  function playState() {
    demo.innerHTML = raf ? icon('pause', true) + '暂停' : icon('play', true) + (f === 180 ? '重播' : '播放')
  }
  function pause() {
    cancelAnimationFrame(raf)
    raf = 0
    playState()
  }
  function seek(n) {
    pause()
    showFrame(n)
    playState()
  }
  function play() {
    if (raf) {
      pause()
      return
    }
    if (f === 180) showFrame(0)
    let last = performance.now(),
      current = f,
      hold = 0
    function advance(now) {
      const elapsed = Math.min(now - last, 100) * Number($('#speed').value)
      if (hold > 0) hold -= elapsed
      else {
        const old = current
        current += elapsed * 0.025
        if (!two && old < 90 && current >= 90) {
          current = 90
          hold = 970
        }
      }
      last = now
      const tick = Math.min(180, Math.floor(current))
      if (tick !== f) showFrame(tick)
      if (tick === 180) {
        pause()
        return
      }
      raf = requestAnimationFrame(advance)
    }
    raf = requestAnimationFrame(advance)
    playState()
  }
  function updateSide() {
    if (!e.side) return
    $('#swap').textContent = other ? '左侧' : '右侧'
    $('#swap').setAttribute('aria-label', other ? '当前左侧，切换到右侧' : '当前右侧，切换到左侧')
  }
  const tissue = $('#tissue')
  function legend() {
    const bone = mode === 'bone' && !solo
    for (const b of $$('[data-layer]')) b.setAttribute('aria-pressed', !solo && mode === b.dataset.layer)
    for (const b of $$('[data-muscle]')) b.setAttribute('aria-pressed', b.dataset.muscle === solo)
    tissue.hidden = bone
    $('#soloInfo').hidden = !solo
    $('#clearSolo').innerHTML = solo ? '单看 · ' + names[solo] + icon('x') : ''
    $('#key').textContent = bone
      ? '青色骨骼 · ' + spec.bones.map((k) => names[k]).join('、')
      : solo
        ? solo === 'subsc'
          ? '已隐藏肋骨与胸骨，便于观察肩胛下肌'
          : '再次点肌肉名，回到先前视角'
        : '红色重点 · 橙色相关　点肌肉名可单独看'
    if (ready) viewer.color(mode, solo)
  }
  function mount() {
    if (!host.isConnected || $('#coach[open] #coachFig')) return
    viewer.mount(host, e.id, s, false, other)
    ready = true
    host.onpointerdown = () => visual.classList.add('explored')
    viewer.trace(tracing)
    legend()
  }
  function expand() {
    if (wide.open) {
      wide.close()
      return
    }
    wide.append(visual)
    $('#expand').innerHTML = icon('x')
    $('#expand').setAttribute('aria-label', '退出全屏')
    $('#expand').title = '退出全屏'
    wide.showModal()
    $('#expand').focus({ preventScroll: true })
    if (ready) viewer.size()
  }
  wide.onclose = () => {
    if (!wide.isConnected) return
    wide.before(visual)
    $('#expand').innerHTML = icon('expand')
    $('#expand').setAttribute('aria-label', '全屏查看')
    $('#expand').title = '全屏查看'
    if (ready) viewer.size()
    $('#expand').focus({ preventScroll: true })
  }
  tissue.innerHTML = [...spec.main, ...spec.aid]
    .map(
      (k) =>
        `<button class="${spec.main.includes(k) ? 'mainMuscle' : 'aidMuscle'}" data-muscle="${k}">${names[k]}</button>`,
    )
    .join('')
  $('#expand').onclick = expand
  $('#trace').onchange = () => {
    tracing = $('#trace').value
    if (solo) {
      solo = ''
      legend()
    }
    if (ready) viewer.trace(tracing)
  }
  const floor = ['prone-y', 'prone-t', 'bird-dog', 'dead-bug'].includes(e.id)
  function orient(key) {
    if (!ready) return
    const side = other ? 1 : -1
    if (key === 'home') {
      viewer.reset()
      return
    }
    if (key === 'detail') {
      viewer.closeup()
      return
    }
    const angles = floor
      ? {
          front: [0, e.id === 'dead-bug' ? 88 : -88],
          rear: [180, e.id === 'dead-bug' ? -88 : 88],
          side: [90 * side, 0],
          top: [90 * side, 88],
        }
      : { front: [0, 0], rear: [180, 0], side: [90 * side, 0], top: [0, 86] }
    viewer.view(...angles[key])
  }
  for (const b of $$('[data-view]')) b.onclick = () => orient(b.dataset.view)
  $('#closer').onclick = () => {
    if (ready) viewer.zoom(1.24)
  }
  $('#farther').onclick = () => {
    if (ready) viewer.zoom(1 / 1.24)
  }
  for (const b of $$('[data-layer]'))
    b.onclick = () => {
      mode = b.dataset.layer
      solo = ''
      legend()
    }
  for (const b of $$('[data-muscle]'))
    b.onclick = () => {
      solo = solo === b.dataset.muscle ? '' : b.dataset.muscle
      legend()
    }
  $('#clearSolo').onclick = () => {
    solo = ''
    legend()
  }
  if (e.side)
    $('#swap').onclick = () => {
      other = !other
      updateSide()
      showFrame(f)
    }
  range.oninput = () => {
    seek(Number(range.value))
  }
  range.onpointerdown = pause
  prev.onclick = () => {
    seek(f - 1)
  }
  next.onclick = () => {
    seek(f + 1)
  }
  demo.onclick = play
  function choose(i) {
    seek(marks[i])
  }
  updateSide()
  legend()
  showFrame(/^\d{1,3}$/.test(frame) && Number(frame) <= 180 ? Number(frame) : 0)
  playState()
  init().then((v) => {
    if (!host.isConnected) return
    if (v) {
      mount()
      if (!solo && ['front', 'side', 'rear', 'top'].includes(direction)) orient(direction)
      return
    }
    failed = true
    visual.classList.add('flat')
    showFrame(f)
    $('#key').textContent = '无法载入 3D，当前显示平面分解。请检查网络及浏览器 WebGL 支持。'
  })
  let savedView
  return {
    pause,
    choose,
    remember() {
      savedView = ready ? viewer.snapshot() : null
    },
    restore() {
      if (viewer && !host.querySelector('canvas')) {
        mount()
        if (savedView) viewer.restore(savedView)
      }
      savedView = null
    },
  }
}
