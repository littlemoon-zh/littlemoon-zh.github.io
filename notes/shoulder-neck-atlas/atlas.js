import { byId, exercises, lessons, sources, structures } from './library.js'
import { plate } from './poses.js'
import { icon, $, $$, pad, smooth, stageName } from './ui.js'
import { setup } from './coach.js'

const small = matchMedia('(max-width: 960px)')
const panel = $('#panel'),
  box = $('#body'),
  workspace = $('#workspace')
const library = document.createElement('div')
let current = exercises[0],
  phase = 0,
  frame = 0,
  filter = '全部',
  saved = [],
  local = true
try {
  saved = JSON.parse(localStorage.getItem('atlas-saved') || '[]').filter((id) => byId.has(id))
} catch {
  local = false
}
const refs = (ids) =>
  ids
    .map(
      (id) =>
        `<a class="reference" href="${sources[id][1]}" target="_blank" rel="noopener noreferrer">${sources[id][0]} ${icon('open')}</a>`,
    )
    .join('')
const link = (id) => `<a class="jump" href="#${id}">${byId.get(id).name}${icon('next')}</a>`
const model = (query, text) =>
  `<a class="model" href="anatomy.html?${query}&amp;from=${current.id}">${icon('box')}${text}${icon('open')}</a>`
for (const i of $$('[data-icon]')) i.outerHTML = icon(i.dataset.icon)
function show(title, html) {
  stop()
  $('#ptitle').textContent = title
  box.innerHTML = html
  if (!panel.open) panel.showModal()
  $('.sheet').scrollTop = 0
}
function safety() {
  show(
    '练习前先判断',
    `<div class="reading">
 <h3 class="risk">出现这些变化，立即寻求急救</h3>
 <p>新出现走路困难、大小便失控、突然手脚不协调，或口角歪斜、说话困难、不能同时举起双臂，请立即呼叫当地急救服务。</p>
 <h3>这些情况应尽快就医</h3>
 <p>突然剧烈或迅速加重的颈痛，新发或加重的肢体麻木、无力，颈臂痛伴针刺感，外伤后明显疼痛，肩痛伴发热或手臂无法活动，都应暂停练习，及时就医。</p>
 <h3>严重、反复或影响生活时，先评估</h3>
 <p>请医生或康复治疗师评估症状，逐项确认动作、幅度、阻力和次数。近期外伤、手术或有限制活动的医嘱时，遵循医嘱。图谱供学习，不能判断病因或代替检查。</p>
 <h3>确认适合后再开始</h3>
 <p>先看演示，选一个获准的动作，轻松热身后从小幅度开始。组数、次数、保持时长和训练频率以专业建议为准。图中箭头只表示方向，计时只用于提示节奏。</p>
 <p>不强扳颈部、不憋气。出现疼痛、放射痛、麻木、头晕或无力，立即停止。若练后或次日症状加重，暂停并复评。弹力带要检查破损和固定点，避开回弹路径。</p>
 <h3>把手机放稳</h3><p>坐姿把屏幕放在视线附近。趴着或撑地时先熟悉动作，使用口令或自行控制节奏，别扭头盯着屏幕。</p>
 ${refs(['urgent', 'shoulder', 'control', 'aaos'])}</div>`,
  )
}
library.className = 'library'
library.innerHTML = `<div class="libTitle"><h2>动作库 <small>${exercises.length}</small></h2><button id="favorites">${icon('saved')}收藏</button></div>
<label class="search">${icon('search')}<input type="search" aria-label="搜索动作或肌肉" placeholder="搜索动作、肌肉、器械"></label>
<div class="filters">${['全部', '重点 7 项', ...lessons.map((l) => l[0])].map((f) => `<button data-filter="${f}">${f}</button>`).join('')}</div>
<div id="results"></div>`
$('#rail').append(library)
const input = $('.search input')
function visible() {
  const word = input.value.toLowerCase().trim().replace(/\s/g, '')
  return exercises.filter(
    (e, i) =>
      (filter === '全部' ||
        filter === e.group ||
        (filter === '收藏' && saved.includes(e.id)) ||
        (filter === '重点 7 项' && i < 7)) &&
      [e.name, e.en, e.focus, e.group, e.gear, e.level, ...e.parts.map((k) => structures[k])]
        .join('')
        .toLowerCase()
        .replace(/\s/g, '')
        .includes(word),
  )
}
const thumbs = new Map(exercises.map((e) => [e.id, plate(e.id, 2, false)]))
function results() {
  for (const b of $$('[data-filter]')) b.setAttribute('aria-pressed', b.dataset.filter === filter)
  $('#favorites').setAttribute('aria-pressed', filter === '收藏')
  const rows = visible()
  $('#results').innerHTML =
    (filter === '收藏'
      ? `<p class="note">${local ? '仅保存在本浏览器' : '本次打开期间有效'} · ${rows.length} 项</p>`
      : '') +
    (rows
      .map(
        (e) =>
          `<a class="result" href="#${e.id}" ${current === e ? 'aria-current="true"' : ''}><span class="thumb">${thumbs.get(e.id)}</span><span><b>${e.name}</b><small>${e.focus}</small></span>${icon(saved.includes(e.id) ? 'saved' : 'next', saved.includes(e.id))}</a>`,
      )
      .join('') ||
      `<div class="empty">${filter === '收藏' && !saved.length ? '点动作名称旁的书签，即可收藏。' : '未找到匹配动作。'}<button data-filter="全部">查看全部</button></div>`)
}
function focusLibrary() {
  if (small.matches) {
    show('选择动作', '')
    box.append(library)
    results()
  } else {
    input.focus()
  }
}
function restoreLibrary() {
  $('#rail').append(library)
}
panel.addEventListener('close', restoreLibrary)
panel.onclick = (e) => {
  if (e.target === panel || e.target.closest('[data-close]')) panel.close()
}
small.onchange = () => {
  if (!small.matches && box.contains(library)) panel.close()
}
input.oninput = results
library.onclick = (e) => {
  const chip = e.target.closest('[data-filter]')
  if (chip || e.target.closest('#favorites')) {
    filter = chip ? chip.dataset.filter : filter === '收藏' ? '全部' : '收藏'
    input.value = ''
    results()
    $('#results').scrollTop = 0
  }
}
function setPhase(i) {
  phase = i
  for (const b of $$('[data-phase]')) b.setAttribute('aria-pressed', Number(b.dataset.phase) === i)
  $('#cue').innerHTML = `<strong>${current.steps[i][0]}</strong><p>${current.steps[i][1]}</p>`
  $('#position').textContent = pad(i + 1) + ' / 04'
}
function draw(s) {
  $('#drawing').innerHTML = plate(current.id, s)
}
function playState() {
  const b = $('#demo')
  if (b) b.innerHTML = frame ? icon('pause', true) + '暂停' : icon('play', true) + '播放分解'
}
function stop() {
  cancelAnimationFrame(frame)
  frame = 0
  playState()
}
function preview() {
  if (frame) {
    stop()
    return
  }
  const started = performance.now()
  let last = -100,
    pose = -1
  function advance(now) {
    const elapsed = (now - started) % 10000
    const i = Math.floor(elapsed / 2500)
    if (phase !== i) setPhase(i)
    if (now - last >= 40) {
      const t = Math.min(1, (elapsed % 2500) / 1750)
      const next = i === 0 ? 0 : i - 1 + smooth(t)
      if (next !== pose) {
        draw(next)
        pose = next
      }
      last = now
    }
    frame = requestAnimationFrame(advance)
  }
  advance(started)
  playState()
}
function saveButton() {
  const on = saved.includes(current.id)
  $('#save').innerHTML = icon('saved', on) + '<span>' + (on ? '已收藏' : '收藏') + '</span>'
  $('#save').setAttribute('aria-label', on ? '取消收藏' : '收藏动作')
  $('#save').setAttribute('aria-pressed', on)
}
function render() {
  const e = current,
    n = exercises.indexOf(e)
  $('nav a').href = 'anatomy.html?from=' + e.id
  document.title = e.name + ' · 肩颈运动图谱'
  workspace.innerHTML = `<div class="heading">
 <div><div class="eyebrow"><b>${pad(n + 1)} / ${exercises.length}</b> <span></span> ${e.group}　·　${e.level}</div>
 <h1>${e.name}</h1><p class="meta">${e.gear}${e.side ? ' · 双侧' : ''} <span>·</span> ${e.focus}</p></div><button id="save"></button></div>
 <div class="lesson">
 <section class="visual">
 <div class="paper"><div class="plateTop"><span>${e.en}</span><span id="position"></span></div><div id="drawing" role="img" aria-label="${e.name}动作示意，各步说明见动作分解"></div></div>
 <div class="transport"><button id="demo"></button><div class="bars">${stageName.map((k, i) => `<button data-phase="${i}" aria-label="第 ${i + 1} 步 ${k}">${k}</button>`).join('')}</div></div>
 </section>
 <section class="breakdown"><h2>动作分解 ${e.side ? '<small>左右两侧</small>' : ''}</h2>
 ${e.steps.map(([title, desc], i) => `<button class="step" data-phase="${i}"><i>${pad(i + 1)}</i><span><strong>${title}</strong><span>${desc}</span></span></button>`).join('')}
 <div id="cue"></div>
 </section></div>
 <div class="actionLine"><button class="warning" data-safe>${icon('shield')}严重或反复不适请先就医评估，疼痛即停。${icon('next')}</button>
 <div class="dock"><button id="choose">${icon('list')}动作库</button><button id="start" class="primary">${icon('play', true)}单项跟练</button><button id="next">下一项${icon('next')}</button></div></div>
 <section class="explain">
 <article><h2>为什么这样做</h2><p>${e.why}</p>
 <div class="models">${e.parts.map((k) => model('part=' + k, structures[k])).join('')}${e.model ? model('move=' + e.model, '3D 看' + byId.get(e.model).name) : ''}</div>
 <p class="note">3D 模型展示相关结构和基础运动。图示幅度与节拍仅作参考。</p></article>
 <article><h2>做对了吗？</h2><p><b>感受</b>${e.check}</p><p><b>纠错</b>${e.fix}</p><p><b>简化</b>${e.easier}</p>${e.easy ? link(e.easy) : ''}</article>
 </section>
 <div class="pair"><span>对照学习</span>${link(e.compare)}<button data-learn>查看原理课 ${icon('next')}</button></div>
 <details><summary>动作与原理参考</summary>${refs(e.refs)}<p class="note">根据上述资料归纳。图解、提示节奏与简化方法为教学设计，各资料涉及的训练对象和剂量不同。</p></details>`
  setPhase(['plus', 'prone-y', 'prone-t', 'isometric'].includes(e.id) ? 2 : 1)
  draw(phase)
  playState()
  saveButton()
  $('#save').onclick = () => {
    const id = current.id
    saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]
    try {
      localStorage.setItem('atlas-saved', JSON.stringify(saved))
    } catch {
      local = false
    }
    saveButton()
    results()
  }
  $('#demo').onclick = preview
  $('#choose').onclick = focusLibrary
  $('#next').onclick = () => {
    const rows = visible(),
      i = rows.indexOf(current)
    location.hash = (
      i !== -1 && rows.length > 1 ? rows[(i + 1) % rows.length] : exercises[(n + 1) % exercises.length]
    ).id
  }
  $('#start').onclick = () => {
    stop()
    setup(e, safety)
  }
}
function learn() {
  show(
    '肩颈原理课',
    `<div class="reading lessons"><p>先看哪里在动，再看哪里要稳。按主题对照图示即可，不必一次练完。</p>
 ${lessons.map(([topic, title, why, think, ids], i) => `<section><div class="eyebrow">${pad(i + 1)}　${topic}</div><h3>${title}</h3><p>${why}</p><p class="think">${think}</p><div>${ids.map(link).join('')}</div></section>`).join('')}
 <h3>怎样安排练习？</h3><p>先让专业人员根据症状和检查结果选动作。确认无痛、动作稳定且练后没有加重，再讨论是否增加负荷。一次只改一个条件，便于发现哪种变化不适合自己。</p>
 <button data-safe class="jump">查看安全提示 ${icon('next')}</button>${refs(['control', 'rhythm', 'aaos'])}</div>`,
  )
}
function route() {
  stop()
  if ($('#coach').open) $('#coach').close()
  if (panel.open) panel.close()
  const id = location.hash.slice(1)
  current = byId.get(id) || exercises[0]
  render()
  results()
  window.scrollTo(0, 0)
  if (id === 'learn') learn()
  else if (id === 'safety') safety()
  else if (id === 'library') focusLibrary()
}
document.onclick = (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (a && !e.metaKey && !e.ctrlKey) {
    if (panel.open) panel.close()
    if (location.hash === a.hash) route()
  }
  const step = e.target.closest('[data-phase]')
  if (step) {
    stop()
    setPhase(Number(step.dataset.phase))
    draw(phase)
  }
  if (e.target.closest('[data-safe],#safe')) safety()
  if (e.target.closest('[data-learn],#learn')) learn()
}
$('#browse').onclick = focusLibrary
window.addEventListener('hashchange', route)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop()
})
window.addEventListener('pagehide', stop)
route()
