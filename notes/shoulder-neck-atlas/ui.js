const icons = {
  prevFrame: 'M5 5V19M19 5 9 12 19 19Z',
  nextFrame: 'M19 5V19M5 5 15 12 5 19Z',
  trace: 'M7 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 14C7 3 17 3 19 14M15 12l4 4 3-5',
  expand: 'M9 4H4V9M15 4h5V9M9 20H4V15M15 20H20V15',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.4M3 12h.4M3 18h.4',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  box: 'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10',
  shield: 'M12 2Q8 5 3 5v6q0 7 9 11 9-4 9-11V5q-5 0-9-3ZM8 12l3 3 5-6',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  x: 'M5 5l14 14M5 19 19 5',
  play: 'M6 3L20 12 6 21Z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  saved: 'M5 4Q5 3 7 3H17Q19 3 19 5V21L12 16L5 21Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  open: 'M7 17 18 6M7 6h11v11',
  down: 'M5 9l7 7 7-7',
  more: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  check: 'M4 12l5 5L20 6',
  repeat: 'M3 11a9 9 0 1 1 3 8M3 4v7h7',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
}
export const icon = (k, solid = false) =>
  `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="${solid ? 'currentColor' : 'none'}"><path d="${icons[k]}"/></svg>`
export const $ = (sel) => document.querySelector(sel)
export const $$ = (sel) => [...document.querySelectorAll(sel)]
export const pad = (n) => String(n).padStart(2, '0')
export const reduced = matchMedia('(prefers-reduced-motion:reduce)')
export function smooth(n) {
  return reduced.matches ? Math.round(n) : (1 - Math.cos(Math.PI * n)) / 2
}
export const stageName = ['准备', '动作', '控制', '还原']
