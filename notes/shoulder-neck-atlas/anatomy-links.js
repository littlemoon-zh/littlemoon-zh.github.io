import { byId, structures, exercises } from './library.js'

const query = new URLSearchParams(location.search)
const from = byId.get(query.get('from'))
if (from) document.querySelector('#training').href = './#' + from.id

// Use the standalone viewer's public controls after its WebGL initialization.
const loading = document.querySelector('#loading')
const observer = new MutationObserver(openTarget)
function openTarget() {
  if (!loading.hidden) return
  observer.disconnect()
  const move = query.get('move'),
    part = query.get('part')
  const target = document.createElement('button')
  if (move && exercises.some((e) => e.model === move)) target.dataset.move = move
  else if (Object.hasOwn(structures, part)) target.dataset.part = part
  else return
  target.hidden = true
  document.body.append(target)
  target.click()
  target.remove()
}
observer.observe(loading, { attributes: true, attributeFilter: ['hidden'] })
openTarget()
