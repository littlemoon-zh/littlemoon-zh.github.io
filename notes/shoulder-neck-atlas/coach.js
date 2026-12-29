import { $, icon, pad, stageName, smooth } from './ui.js?v=3'
import { coachPose } from './lab.js'

const modal = $('#coach')
const speech = window.speechSynthesis
const chinese = () => speech?.getVoices().find((v) => v.localService && /^zh[-_](CN|Hans)/i.test(v.lang))
let session = null,
  lock = null
const band = (e) => e.side && e.gear === '弹力带'
const pair = (e) => e.id === 'dead-bug' || e.id === 'bird-dog'
function sideName(e, i) {
  if (!e.side) return ''
  return pair(e) ? (i % 2 ? '左手 · 右腿' : '右手 · 左腿') : i % 2 ? '左侧' : '右侧'
}
function silence() {
  if (session?.voice) speech.cancel()
}
function say(text) {
  if (!session?.voice) return
  silence()
  const cue = new SpeechSynthesisUtterance(text)
  cue.voice = session.voice
  cue.lang = cue.voice.lang
  speech.speak(cue)
}
async function keepAwake() {
  const s = session
  try {
    const token = await navigator.wakeLock?.request('screen')
    if (session !== s || s.paused || s.done) await token?.release()
    else lock = token
  } catch {
    /* The OS may deny a wake lock in low power mode. */
  }
}
function release() {
  lock?.release().catch(() => {})
  lock = null
}
function stop() {
  if (!session) return
  cancelAnimationFrame(session.frame)
  release()
  silence()
  session = null
}
function pause() {
  const s = session
  if (!s || s.done || s.paused) return
  s.paused = true
  cancelAnimationFrame(s.frame)
  release()
  silence()
  $('#pause').innerHTML = icon('play', true) + '继续'
  $('#signal').textContent = '已暂停'
}
function finish() {
  const s = session
  s.done = true
  release()
  say('本次节拍结束，请休息')
  modal.innerHTML = `<div class="config"><div class="eyebrow">节拍结束</div><h2>${s.e.name}</h2><p>已播放${s.e.side ? '每侧' : ''} ${s.reps} 次。放松，留意现在和次日的反应。若症状加重，请暂停并请专业人员复评。</p><button class="primary" id="end">返回动作</button></div>`
  $('#end').onclick = () => modal.close()
}
function tick(now) {
  const s = session
  if (!s || s.paused || s.done) return
  s.elapsed += Math.max(0, Math.min(now - s.last, 500))
  s.last = now
  const passed = s.elapsed - 6000,
    t = s.seconds * 1000
  const round = passed < 0 ? 0 : Math.floor(passed / (t * 4))
  if (round >= s.total) {
    finish()
    return
  }
  const i = passed < 0 ? -1 : Math.floor(passed / t) % 4
  const fraction = i === -1 ? 0 : (passed % t) / t
  const e = s.e
  const other = !!e.side && (band(e) ? round >= s.reps : round % 2 === 1)
  const number = band(e) ? round % s.reps : Math.floor(round / (e.side ? 2 : 1))
  const side = sideName(e, other ? 1 : 0)
  if (band(e) && other && !s.switched) {
    s.switched = true
    s.elapsed = 6000 + 4 * t * s.reps
    pause()
    $('#rep').textContent = '右侧结束'
    $('#command').textContent = '换到左侧'
    $('#direction').textContent = '先让带子松弛，转身换手。检查固定点和站位，准备好再继续。'
    $('#seconds').parentElement.hidden = true
    coachPose(e.id, 0, true)
    say('请换到左侧，准备好再点继续')
    return
  }
  const key = round * 4 + i
  if (s.prev !== key) {
    s.prev = key
    const step = e.steps[Math.max(0, i)]
    $('#rep').textContent = (side ? side + '　' : '') + pad(number + 1) + ' / ' + pad(s.reps)
    $('#signal').textContent = i < 0 ? '准备就位' : stageName[i]
    $('#command').textContent = i < 0 ? '先摆好姿势' : step[0]
    $('#direction').textContent = step[1]
    say(i < 0 ? '准备，' + step[0] : i === 0 ? side + '，' + step[0] : step[0])
  }
  $('#seconds').parentElement.hidden = false
  const remaining = String(Math.ceil(i < 0 ? -passed / 1000 : s.seconds * (1 - fraction)))
  if ($('#seconds').textContent !== remaining) $('#seconds').textContent = remaining
  $('#fill').style.transform = 'scaleX(' + (i < 0 ? 1 + passed / 6000 : (i + fraction) / 4) + ')'
  const position = i <= 0 ? 0 : i - 1 + smooth(Math.min(1, fraction * 1.2))
  if ((s.pose !== position || s.round !== round) && (!s.drawn || now - s.drawn >= 40)) {
    coachPose(e.id, position, other)
    s.pose = position
    s.round = round
    s.drawn = now
  }
  s.frame = requestAnimationFrame(tick)
}
function run(e, reps, seconds, voice) {
  stop()
  session = { e, reps, voice, seconds, total: e.side ? reps * 2 : reps, elapsed: 0, last: performance.now() }
  modal.className = 'active'
  modal.innerHTML = `<div class="player">
 <div class="playerHead"><strong>${e.name}</strong><button id="end" aria-label="结束跟练">${icon('x')}</button></div>
 <div class="paper"><div id="coachFig"></div></div>
 <div class="track"><div id="fill"></div></div>
 <div class="instruction"><div class="rep"><span id="rep"></span><span id="signal"></span><span><b id="seconds"></b> 秒</span></div>
 <h2 id="command" aria-live="polite"></h2><p id="direction"></p></div>
 <div class="controls"><small>疼痛、麻木、头晕或无力时立即停止</small>
 <div><button id="quit">结束</button><button class="primary" id="pause">${icon('pause', true)}暂停</button></div></div></div>`
  $('#quit').onclick = $('#end').onclick = () => modal.close()
  $('#pause').onclick = () => {
    if (!session.paused) {
      pause()
      return
    }
    session.paused = false
    session.last = performance.now()
    session.prev = null
    $('#pause').innerHTML = icon('pause', true) + '暂停'
    keepAwake()
    tick(session.last)
  }
  keepAwake()
  tick(session.last)
}
export function setup(e, safety) {
  stop()
  modal.className = ''
  modal.innerHTML = `<div class="config">
 <div class="sheetHead"><h2>单项跟练</h2><button id="end" aria-label="关闭">${icon('x')}</button></div>
 <h3>${e.name}</h3>
 <p>先确认专业人员已评估并同意此动作。严重或加重的症状请先就医。疼痛、麻木、头晕或无力时立即停下。<button class="inline" id="read">查看安全提示</button></p>
 <div class="setting"><label for="count">${e.side ? '每侧次数' : '播放次数'}</label><div><button id="minus" aria-label="减少一次">${icon('minus')}</button><output id="count">1</output><button id="add" aria-label="增加一次">${icon('more')}</button></div></div>
 <label class="setting">每步节拍<select id="pace"><option value="3">3 秒</option><option value="4" selected>4 秒</option><option value="5">5 秒</option><option value="6">6 秒</option></select></label>
 <label class="setting"><span id="spoken">本机中文口令</span><input type="checkbox" id="voice"></label>
 <p class="note" id="duration"></p>
 <label class="consent"><input type="checkbox" id="ready">已确认适合此动作，并了解停止条件</label>
 <button class="primary" id="go" disabled>${icon('play', true)}开始 · 6 秒准备</button></div>`
  modal.showModal()
  const voice = $('#voice')
  const updateVoices = () => {
    const supported = !!chinese()
    voice.disabled = !supported
    $('#spoken').textContent = supported ? '本机中文口令' : '本机无中文语音，仅看图示'
  }
  updateVoices()
  speech?.addEventListener('voiceschanged', updateVoices)
  modal.addEventListener('close', () => speech?.removeEventListener('voiceschanged', updateVoices), {
    once: true,
  })
  let reps = 1
  const refresh = () => {
    $('#count').textContent = reps
    $('#minus').disabled = reps === 1
    $('#add').disabled = reps === 12
    $('#duration').textContent =
      (band(e)
        ? '先做右侧，暂停后换左侧。换侧休息另计。'
        : e.side
          ? pair(e)
            ? '右手配左腿先，交替换边。'
            : '右侧先，交替换边。'
          : '') +
      '含准备共 ' +
      (6 + reps * Number($('#pace').value) * 4 * (e.side ? 2 : 1)) +
      ' 秒。节拍供参考，次数和幅度请遵医嘱。'
  }
  $('#add').onclick = () => {
    reps++
    refresh()
  }
  $('#minus').onclick = () => {
    reps--
    refresh()
  }
  $('#pace').onchange = refresh
  refresh()
  $('#read').onclick = () => {
    modal.close()
    safety()
  }
  $('#end').onclick = () => modal.close()
  $('#ready').onchange = () => {
    $('#go').disabled = !$('#ready').checked
  }
  $('#go').onclick = () => {
    speech?.removeEventListener('voiceschanged', updateVoices)
    run(e, reps, Number($('#pace').value), voice.checked ? chinese() : null)
  }
}
modal.addEventListener('close', () => {
  stop()
  if (!modal.open) modal.replaceChildren()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('pagehide', pause)
