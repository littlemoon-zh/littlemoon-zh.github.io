// Coordinates are in a 400 × 250 plate. s runs from the starting pose (0)
// through the action (1) and check (2) to the release (3).
const ink = '#173d40',
  cloth = '#309487',
  shade = '#146b65',
  light = '#82c9b4',
  pants = '#244751',
  skin = '#f1be92',
  tan = '#d99772',
  hot = '#df5426'
const line = (d, c = ink, w = 1.8, extra = '') =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" ${extra}/>`
const path = (d, c, w = 1.7, border = ink) =>
  `<path d="${d}" fill="${c}" stroke="${border}" stroke-width="${w}"/>`
const oval = (x, y, rx, ry, c = skin, border = ink, w = 1.6) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${border}" stroke-width="${w}"/>`
const group = (t, svg) => `<g transform="${t}">${svg}</g>`
const place = (x, y, a, svg) => group(`translate(${x} ${y}) rotate(${a})`, svg)
const shadow = (x, y, rx, ry = 5) => oval(x, y, rx, ry, '#184e4620', 'none')
const sides = (fn) => [-1, 1].map(fn).join('')
const reflect = (x, svg) => group(`translate(${x} 0) scale(-1 1) translate(${-x} 0)`, svg)
const rad = Math.PI / 180
const polar = ([x, y], l, a) => [x + Math.cos(a * rad) * l, y + Math.sin(a * rad) * l]
const angle = ([x, y], [a, b]) => Math.atan2(b - y, a - x) / rad
const arrow = (x, y, a, b, bend = 0) => {
  const h = (x + a) / 2 + (bend * (b - y)) / 100,
    k = (y + b) / 2 - (bend * (a - x)) / 100
  return (
    line(`M${x} ${y} Q${h} ${k} ${a} ${b}`, hot, 3.2) +
    place(a, b, angle([h, k], [a, b]), path('M1 0L-9 -5L-7 0L-9 5Z', hot, 1, hot))
  )
}
const guide = (d) => line(d, '#638882', 1.4, 'stroke-dasharray="4 5"')
function label(x, y, a, b, caption) {
  const end = x + (x > a ? -6 : 6)
  return (
    line(`M${a} ${b} L${(end + a) / 2} ${y} H${end}`, '#497770', 1.2) +
    oval(a, b, 3.7, 3.7, hot, 'white', 1.25) +
    `<text x="${x}" y="${y + 4.5}" fill="#224d48" text-anchor="${x > a ? 'start' : 'end'}" font-size="14" font-weight="600">${caption}</text>`
  )
}
function limb(a, b, r, t, color = skin) {
  const length = Math.hypot(a[0] - b[0], a[1] - b[1])
  return place(
    ...a,
    angle(a, b),
    path(
      `M0 -${r} Q${length * 0.36} -${r * 1.15} ${length} -${t} a${t} ${t} 0 0 1 0 ${2 * t} Q${length * 0.37} ${r * 1.06} 0 ${r} a${r} ${r} 0 0 1 0 -${2 * r}Z`,
      color,
      1.45,
    ) +
      line(
        `M0 ${r * 0.57} Q${length * 0.35} ${r * 0.72} ${length} ${t * 0.66}`,
        '#132e3722',
        Math.min(r, t) * 0.42,
      ),
  )
}
function hand(w, a, kind = 'hand', color = skin) {
  if (kind === 'grip')
    return place(
      ...w,
      a,
      path('M-4 -5L1 -10Q4 -12 10 -10L13 -6L12 4Q9 9 0 7L-4 5', color) +
        line('M1 -7Q10 -5 6 -1H2M9 1h3M8 4h3', ink, 1),
    )
  if (kind === 'palm')
    return place(
      ...w,
      a,
      path('M-5 -5L1 -7L3 -21Q4 -24 7 -22L9 -7L9 5Q6 10 -4 5', color) + line('M5 -14L5 -5', ink, 1),
    )
  if (kind === 'forehead')
    return place(...w, 0, path('M4 -4L-1 -20Q-5 -25 -7 -20L-7 -5Q-12 6 -2 6L3 5', color))
  if (kind === 'thumb')
    return place(...w, a, path('M-4 -5L1 -7L4 -14Q8 -16 8 -12L7 -7L14 -6L14 4Q11 8 1 6L-4 5', color))
  return place(
    ...w,
    a,
    path('M-3 -5L5 -7L18 -4Q23 -2 18 1L7 5L-3 5', color, 1.35) + line('M10 -2L17 -1', ink, 1),
  )
}
function arm(a, b, w, { far = false, kind = 'hand', turn, scale = 1, active = false } = {}) {
  const c = far ? tan : skin
  return (
    limb(a, b, 12 * scale, 8 * scale, c) +
    limb(b, w, 8 * scale, 5 * scale, c) +
    oval(...b, 7.6 * scale, 7.6 * scale, c, 'none') +
    (active ? line(`M${a}L${b}L${w}`, hot, 3) : '') +
    hand(w, turn ?? angle(b, w), kind, c)
  )
}
function profile() {
  return (
    path('M-16 8Q-27 -18 -7 -24Q18 -30 20 -8L19 -4L24 4L19 6L18 15Q18 21 11 21L1 20L-12 16Z', skin) +
    path(
      'M-17 11Q-29 2 -24 -14L-27 -14Q-24 -23 -15 -24Q-11 -32 3 -28Q17 -34 24 -22Q28 -14 16 -13L5 -15Q6 -5 -3 0L-8 -1L-10 9Z',
      ink,
    ) +
    line('M-20 -14Q-14 -23 0 -22M-14 -14Q-7 -20 3 -19', '#497273', 1.5) +
    path('M-3 -1C-13 -10 -14 8 -5 8', skin, 1.3) +
    line('M-8 1L-6 4M10 -6l6 -1M14 -2h1M13 11l5 -1', ink, 1.5)
  )
}
function face(yaw = 0, back = false) {
  const k = yaw * 13
  return (
    path('M-20 -8Q-19 -29 0 -27Q20 -26 20 -6L19 6Q18 17 ' + k + ' 23Q-17 19 -20 6Z', skin) +
    sides((i) => oval(19 * i, 1, 3, 6, skin)) +
    path(
      back
        ? 'M-19 1Q-25 -15 -15 -23L-19 -24Q-11 -30 -4 -28Q7 -33 18 -23Q25 -15 19 2L13 14L-14 14Z'
        : 'M-19 1Q-26 -12 -17 -23L-20 -24Q-11 -30 -5 -28Q3 -33 17 -26Q26 -20 20 0L16 -10Q4 -16 -7 -12L-15 -13Z',
      ink,
    ) +
    line('M-14 -19Q-6 -26 6 -23M-10 -17Q-4 -21 1 -20', '#497273', 1.6) +
    (back
      ? ''
      : group(
          `translate(${k} 0) scale(${1 - Math.abs(yaw) * 0.5} 1)`,
          line('M-12 -5h6M6 -5h6M-10 -1h2M8 -1h2M0 0l-1 5h3M-4 12h8', ink, 1.6),
        ))
  )
}
function sideBody(dx = 0, nod = 0) {
  return (
    path('M-12 -8L' + (dx - 10) + ' -34L' + (dx + 9) + ' -31L10 -10L22 0L-8 10Z', skin) +
    place(dx, -43, nod, profile()) +
    path('M-15 -13Q2 -8 10 -15Q37 0 33 31L25 54L24 90Q-7 98 -30 88L-26 61Q-42 7 -15 -13Z', cloth) +
    path('M-24 0Q-26 58 -6 65L-19 70L-11 73L-8 92L-29 88L-26 61Q-39 17 -24 0Z', shade, 0) +
    line('M-15 -10Q-4 -4 10 -12M24 3Q31 14 29 25', light, 2.6) +
    line('M-28 83Q-5 89 22 85M-26 74l16 3', '#1d5c5b', 1.4) +
    path('M-30 88Q-5 95 24 90L32 176H-37Z', pants) +
    line('M-20 97L-23 160', '#50717a', 2.8)
  )
}
function torso(back = false, spread = 0) {
  const r = 42 + spread
  return (
    path('M-12 -41L-12 -21L-29 -11L0 8L29 -11L12 -21L12 -41Z', skin) +
    path(
      `M-17 -17Q0 -4 17 -17L${r} -6Q${r + 4} 24 30 60L31 94Q0 100 -31 94L-30 60Q-${r + 4} 24 -${r} -6Z`,
      cloth,
    ) +
    sides((i) =>
      group(
        `scale(${i} 1)`,
        path(`M${r} -4Q28 34 19 57L28 61L20 72L22 95L31 94L30 60Z`, shade, 0) +
          line(`M${r - 4} -2Q${r - 19} 24 ${r - 5} 35`, light, 2.5),
      ),
    ) +
    line('M-28 88Q0 94 28 88M-18 -14Q0 1 18 -14', light, 2) +
    (back
      ? line('M0 -4V62M-15 63l-12 5M17 63l10 4', shade, 1.6)
      : path('M-16 26l10 -5l-3 5l-9 4Z', '#ecf5d8', 0)) +
    path('M-31 94Q0 100 31 94L42 180H-42Z', pants) +
    line('M0 174L-1 122M-25 102l-5 42', '#54757d', 2)
  )
}
const anchor = (x, y) =>
  line(`M${x + 6} 11V240`, '#95b2aa', 5) +
  line(`M${x} ${y - 13}v26`, ink, 6) +
  oval(x - 4, y, 5, 5, '#f6bf6b')
const band = (a, b) => line(`M${a}L${b}`, '#a33920', 5) + line(`M${a}L${b}`, '#ff8350', 2.5)
const wall =
  line('M341 10V250', '#b5cfc6', 15) +
  line('M333 10V250', ink, 2) +
  Array.from({ length: 16 }, (_, i) => line(`M334 ${24 + i * 15}l13 -10`, '#7fa799', 1)).join('')
function row(p, hints) {
  const x = 151 - p * 7,
    b = [194 - 83 * p, 143 + 7 * p],
    w = [255 - 78 * p, 132 + 9 * p]
  return (
    anchor(338, 133) +
    band([334, 131], [w[0] + 15, w[1] - 10]) +
    arm([174, 95], [b[0] + 30, b[1] - 9], [w[0] + 17, w[1] - 10], { far: true, kind: 'grip' }) +
    place(151, 91, 0, sideBody()) +
    path('M132 82Q111 92 122 124L137 112L151 93Z', '#ef8050', 1.2, '#a83e22') +
    line('M128 92l-6 14M134 93l-9 20', '#ffd5a1', 1.7) +
    band([334, 137], [w[0] + 5, w[1]]) +
    arm([x, 96], b, w, { kind: 'grip', turn: 0 }) +
    (hints
      ? guide('M114 165L201 160L254 145') +
        arrow(105, 151, 52, 151, 1) +
        label(82, 62, 127, 95, '肩胛后收') +
        label(270, 89, w[0] + 5, w[1] - 3, '手腕平直')
      : '')
  )
}
function atWall(id, p, q, hints) {
  const plus = id === 'plus',
    bend = p - q
  const x = plus ? 203 + 40 * bend : 217 + 15 * p,
    y = plus ? 91 + 9 * bend : 116 - 7 * p
  const extra = plus ? 13 * Math.max(0, 3 * q - 2) : 0
  const w = [324, plus ? 93 : 123 - p * 77]
  const dist = Math.hypot(w[0] - x, w[1] - y)
  const height = Math.sqrt(Math.max(0, 61 ** 2 - (dist / 2) ** 2))
  const b = [(x + w[0]) / 2 - (height * (w[1] - y)) / dist, (y + w[1]) / 2 + (height * (w[0] - x)) / dist]
  return (
    wall +
    arm([x + 11, y - 3], [b[0] + 9, b[1] - 10], [324, w[1] - 9], { kind: 'palm', turn: 0, far: true }) +
    place(x - extra, y, plus ? 11 + 11 * bend - extra * 0.25 : p * 5, sideBody()) +
    arm([x, y], b, w, { kind: 'palm', turn: 0 }) +
    (hints
      ? plus
        ? arrow(173, 128, 131, 128) +
          label(110, 64, x - extra - 24, y + 12, '肩胛滑开') +
          label(112, 161, b[0], b[1], '肘不锁死')
        : arrow(365, 149, 365, 49) +
          label(114, 80, x - 19, y, '肩随臂转') +
          label(110, 166, x + 14, y + 54, '肋骨别翘')
      : '')
  )
}
function neck(id, p, hints) {
  const front = ['turn', 'tilt'].includes(id),
    iso = id === 'isometric'
  const dx = id === 'chin' ? 12 - 16 * p : 0
  const body = front
    ? sides((i) => limb([i * 39, 5], [i * 56, 92], 14, 10)) +
      torso() +
      place(id === 'tilt' ? -12 * p : 0, -46, id === 'tilt' ? -18 * p : 0, face(id === 'turn' ? -p : 0))
    : sideBody(dx, id === 'nod' ? 13 * p : 0) +
      (iso ? arm([0, 4], [62, 16], [27, -42], { kind: 'forehead', turn: 0 }) : limb([0, 5], [1, 81], 14, 9))
  const note = {
    chin: guide('M225 90H339') + arrow(149, 96, 96, 96) + label(289, 61, 218, 88, '平视'),
    nod: arrow(264, 65, 263, 114, 38) + label(100, 150, 192, 123, '小幅点头'),
    turn:
      arrow(150, 77, 87, 85, -25) + label(294, 109, 227, 96, '转头') + label(304, 207, 199, 192, '胸口朝前'),
    tilt:
      arrow(143, 30, 100, 87, 47) +
      label(285, 88, 211, 120, '轻轻拉长') +
      label(304, 198, 263, 164, '放松肩膀'),
    isometric: arrow(97, 80, 145, 80) + arrow(335, 80, 283, 80) + label(99, 165, 202, 136, '头不动'),
  }
  return (
    place(196, 158, 0, group('scale(1.58)', body)) +
    (hints ? note[id] : iso && p > 0 ? arrow(354, 80, 344 - 61 * p, 80) + arrow(80, 80, 91 + 54 * p, 80) : '')
  )
}
function standing(id, p, hints) {
  const back = id === 'close' || id === 'open',
    cross = id === 'cross',
    lat = id === 'pulldown'
  const spread = back ? (id === 'close' ? -8 : 8) * p : 0
  const y = lat ? 116 : 94
  const base = place(200, y, 0, torso(back, spread) + place(0, -46, 0, face(0, back)))
  const blade = back
    ? sides((i) =>
        group(
          `translate(${200 + i * (22 + spread)} ${y + 20}) scale(${i} 1)`,
          path('M-10 -8Q3 -19 13 -11L-3 19Q-10 15 -10 -8Z', '#9ad5bc', 1.3, '#164e49') +
            line('M-9 -1L10 -8', '#297468', 2),
        ),
      )
    : ''
  if (cross) {
    const b = [176 + 63 * p, 131 - 22 * p],
      w = [213 + 78 * p, 119 - 22 * p]
    return (
      base +
      arm([160, y + 6], b, w) +
      arm([240, y + 6], [245, 161], [b[0] - 10, b[1] + 8], { turn: -90 }) +
      (hints ? arrow(107, 74, 164, 74, -10) + label(98, 155, 160, 102, '肩后侧') : '')
    )
  }
  let equipment = '',
    marks = '',
    arms = ''
  for (const i of [-1, 1]) {
    const a = [200 + i * (40 + spread), y + 8]
    let b = [200 + i * (51 + spread), y + 66],
      w = [200 + i * (56 + spread), y + 121],
      kind = 'hand',
      turn
    if (id === 'raise') {
      b = polar(a, 56, 90 - i * (9 + p * 60))
      w = polar(b, 54, 90 - i * (9 + p * 65))
      marks += arrow(200 + i * 97, 209, 200 + i * 148, 146, -28 * i)
    } else if (back) {
      const d = id === 'open' ? 1 : -1
      marks += arrow(200 + i * (d === 1 ? 73 : 128), 118, 200 + i * (d === 1 ? 128 : 73), 118)
    } else if (lat) {
      w = [200 + i * 76, 18 + p * 116]
      b = [200 + i * (84 + 12 * Math.sin(Math.PI * p) - 6 * p), 82 + p * 103]
      kind = 'grip'
      turn = 90
      marks += arrow(200 + i * 126, 51, 200 + i * 126, 146)
      const barY = w[1] + 6
      equipment =
        line(`M200 0V${barY}`, '#4d716b', 2) +
        line(`M104 ${barY + 6}L128 ${barY}H272L296 ${barY + 6}`, ink, 5) +
        oval(200, barY, 5, 5, '#9ebcb6')
    } else {
      const both = id === 'out',
        inside = id === 'band-in',
        m = inside ? 1 - p : p
      kind = 'grip'
      turn = -90
      w = [b[0] + i * ((both ? 0 : -24) + m * (both ? 48 : 66)), b[1] - 26 + 10 * m]
      if (!both && i === 1) {
        w = [252, y + 120]
        kind = 'hand'
        turn = 90
      } else {
        if (!both) {
          const fix = inside ? 38 : 362
          equipment = (inside ? reflect(38, anchor(38, 141)) : anchor(362, 141)) + band([fix, 141], w)
        }
        const start = both ? b[0] : b[0] + 24,
          end = b[0] + i * 53
        marks += arrow(inside ? end : start, 102, inside ? start : end, 102, 17 * i)
      }
    }
    arms += arm(a, b, w, { kind, turn })
  }
  if (back) marks += label(113, 51, 182, 108, id === 'close' ? '向内靠拢' : '向外滑开')
  else if (lat) marks += label(71, 202, 122, 185, '肘朝下')
  else if (id !== 'raise') marks += label(92, 198, 149, 160, '肘贴身')
  const stool = lat
    ? line('M135 241H265', ink, 13) +
      sides((i) => limb([200 + i * 20, 220], [200 + i * 35, 253], 18, 17, pants)) +
      line('M146 228H254', '#68918a', 13)
    : ''
  return base + blade + equipment + arms + stool + (hints ? marks : '')
}
function chair(id, p, hints) {
  const twist = id === 'twist'
  const cross = arm([-40, 4], [-39, 59], [22, 8]) + arm([40, 4], [40, 59], [-21, 8])
  if (twist)
    return (
      line('M127 219H273M137 219V251M263 219V251', '#648984', 8) +
      group(
        `translate(200 93) scale(${1 - p * 0.2} 1) skewY(${p * 5})`,
        torso() + place(-9 * p, -46, 0, face(-p)) + group(`translate(${-p * 13} 0)`, cross),
      ) +
      sides((i) => limb([200 + i * 23, 200], [200 + i * 33, 260], 21, 16, pants)) +
      (hints
        ? arrow(129, 101, 73, 147, 59) +
          label(291, 76, 204, 94, '胸口领转') +
          label(291, 204, 228, 218, '膝朝前')
        : '')
    )
  return (
    line('M154 132V252M154 222H286M274 222V250', '#628981', 8) +
    place(193, 191, -p * 16, place(0, -92, 0, sideBody() + arm([0, 5], [18, 54], [31, 5], { turn: 205 }))) +
    limb([193, 195], [279, 200], 23, 19, pants) +
    limb([279, 202], [281, 255], 19, 14, pants) +
    (hints
      ? arrow(115, 110, 95, 50, 27) +
        label(92, 169, 154, 132, '中背支点') +
        label(281, 70, 215 - p * 22, 121, '胸口上提')
      : '')
  )
}
function prone(id, p, q, hints) {
  const y = id === 'prone-y',
    x = 200
  const wing = (i) => {
    const a = [x + i * 37, 113 - q * 3],
      b = [x + i * (89 + 3 * p), 112 - (y ? 35 : 0) - q * 10],
      w = [x + i * (143 + 4 * p), 111 - (y ? 64 : 0) - q * 19]
    const raised = arm(a, b, w, { kind: 'thumb', turn: y ? -25 : 0 })
    return (
      shadow(w[0], w[1] + 8 + q * 20, 20, 6) +
      (i === 1
        ? raised
        : reflect(
            x,
            arm([400 - a[0], a[1]], [400 - b[0], b[1]], [400 - w[0], w[1]], {
              kind: 'thumb',
              turn: y ? -25 : 0,
            }),
          ))
    )
  }
  return (
    shadow(200, 151, 65, 91) +
    path('M171 37H229L235 87H164Z', '#c3d8cd', 1.5, '#678d84') +
    place(200, 102, 0, torso(true) + place(0, -42, 0, face(0, true))) +
    sides(wing) +
    sides((i) =>
      group(
        `translate(200 110) scale(${i} 1)`,
        path(y ? 'M1 56L1 13L31 1Z' : 'M2 18V0L34 -3L17 13Z', '#f38b58', 1.25, '#ae4328'),
      ),
    ) +
    (hints
      ? sides((i) => arrow(200 + i * 125, y ? 105 : 155, 200 + i * 125, y ? 68 : 118)) +
        label(110, 197, 184, 135, y ? '斜上方' : '肩胛后收') +
        label(291, 168, 251, 112, '轻轻离垫')
      : '')
  )
}
function floorPose(id, p, hints, other) {
  const bird = id === 'bird-dog',
    hip = [bird ? 226 : 247, bird ? 125 : 185],
    sh = [bird ? 139 : 146, bird ? 123 : 188]
  // The visible side changes when turning from prone to supine.
  const nearArm = bird ? other : !other
  const cuff = (a, b, t) =>
    place(
      ...polar(a, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.76, angle(a, b)),
      angle(a, b),
      path(`M-4 -${t}h8v${2 * t}h-8Z`, '#ff7845', 1.1, '#933519'),
    )
  function leg(lift, far) {
    const t = lift ? p : 0
    const base = [hip[0] + (far ? 5 : -4), hip[1]]
    const knee = polar(base, bird ? 82 : 59, bird ? 90 - 90 * t : -90 + 65 * t)
    const foot = polar(knee, bird ? 60 : 62, bird ? 4 * (1 - t) : 4 * t)
    return (
      limb(base, knee, 18, 13, far ? '#365861' : pants) +
      limb(knee, foot, 13, 8, far ? '#506f76' : pants) +
      place(...foot, bird ? 1 : -62, path('M-4 -7L22 -5Q34 4 24 8H-5Z', far ? tan : skin)) +
      (lift ? cuff(knee, foot, 10) : '')
    )
  }
  function reach(lift, far) {
    const t = lift ? p : 0,
      ang = bird ? 90 + 90 * t : -90 - 65 * t
    const base = [sh[0] + (far ? -6 : 5), sh[1] + (bird ? -4 : 2)]
    const b = polar(base, bird ? 46 : 54, ang),
      w = polar(b, bird ? 46 : 53, ang)
    return arm(base, b, w, { turn: bird ? 177 : ang, far, scale: 0.87 }) + (lift ? cuff(b, w, 6) : '')
  }
  const mat = path('M18 220H383L395 235H6Z', '#b3d6c9', 1, '#799e90') + shadow(203, 225, 164)
  return (
    mat +
    leg(nearArm, true) +
    reach(!nearArm, true) +
    limb(hip, sh, 24, 29, cloth) +
    line(`M152 ${sh[1] + 20}L${hip[0] - 12} ${hip[1] + 17}`, shade, 5) +
    limb([140, sh[1]], [108, sh[1]], 13, 12) +
    place(bird ? 92 : 99, sh[1] + (bird ? 4 : 0), bird ? 90 : -90, profile()) +
    leg(!nearArm, false) +
    reach(nearArm, false) +
    (hints
      ? bird
        ? arrow(105, 63, 39, 63) + arrow(305, 75, 365, 75) + label(194, 32, 228, 107, '骨盆放平')
        : arrow(104, 98, 39, 126, 23) + arrow(331, 87, 373, 136, 23) + label(222, 49, 203, 184, '腰背贴垫')
      : '')
  )
}
const clamp = (n) => Math.min(1, Math.max(0, n))
export function plate(id, s = 2, hints = true, other = false) {
  const p = clamp(s) - clamp(s - 2),
    q = clamp(s - 1) - clamp(s - 2)
  hints = hints && s > 0 && s <= 2 && !other
  let art
  if (id === 'row') art = row(p, hints)
  else if (id === 'plus' || id === 'slide') art = atWall(id, p, q, hints)
  else if (['chin', 'turn', 'tilt', 'isometric', 'nod'].includes(id)) art = neck(id, p, hints)
  else if (id === 'twist' || id === 'extend') art = chair(id, p, hints)
  else if (id.startsWith('prone')) art = prone(id, p, q, hints)
  else if (id === 'bird-dog' || id === 'dead-bug') art = floorPose(id, p, hints, other)
  else art = standing(id, p, hints)
  if (other && !['bird-dog', 'dead-bug'].includes(id)) art = reflect(200, art)
  return `<svg class="figure" aria-hidden="true" viewBox="0 0 400 250" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`
}
