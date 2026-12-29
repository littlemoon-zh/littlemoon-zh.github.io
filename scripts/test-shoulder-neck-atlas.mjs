/** Run with node --test scripts/test-shoulder-neck-atlas.mjs on Node 22+. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { exercises } from '../content/sites/shoulder-neck-atlas/library.js'
import { pose } from '../content/sites/shoulder-neck-atlas/kinematics.js'
import { study, names, landmarks } from '../content/sites/shoulder-neck-atlas/motion-spec.js'

const bytes = gunzipSync(
  readFileSync(new URL('../content/sites/shoulder-neck-atlas/body.dat', import.meta.url)),
)
const headerSize = bytes.readUInt32LE()
const groups = JSON.parse(bytes.subarray(4, 4 + headerSize).toString())
const keys = new Set(groups.map((row) => row[0]))
test('All geometry records are present', () => {
  const expected = groups.reduce(
    (n, [, , vertices, triangles]) => n + vertices * 8 + triangles * 6,
    4 + headerSize + (headerSize % 2),
  )
  assert.equal(bytes.length, expected)
})
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, `${x} differs from ${y}`)
for (const { id, side } of exercises)
  test(id, () => {
    const spec = study(id)
    for (const key of [...spec.main, ...spec.aid, ...spec.bones]) {
      assert.ok(keys.has(key) && names[key], key)
    }
    for (const other of side ? [false, true] : [false]) {
      const start = pose(id, 0, other)
      for (const name of spec.points)
        assert.ok(landmarks[name] && (start.joints[name] || start.joints[1][name]), name)
      let previous = start
      // Sample each interval independently of playback speed or dwell time.
      for (let i = 0; i <= 180; i++) {
        const frame = pose(id, i / 60, other)
        frame.mats.forEach((mat, j) => {
          near(mat.determinant(), 1)
          const rotation = mat.clone().multiply(previous.mats[j].clone().invert()).elements
          assert.ok(
            rotation[0] + rotation[5] + rotation[10] > 1 + 2 * Math.cos(Math.PI / 18),
            'Sudden joint rotation',
          )
          if (i === 180) mat.elements.forEach((n, k) => near(n, start.mats[j].elements[k]))
        })
        for (const sign of [-1, 1]) {
          const j = frame.joints[sign],
            first = start.joints[sign]
          for (const [a, b] of [
            ['shoulder', 'elbow'],
            ['elbow', 'wrist'],
            ['hip', 'knee'],
            ['knee', 'ankle'],
          ]) {
            near(j[a].distanceTo(j[b]), first[a].distanceTo(first[b]))
          }
          if (id === 'plus') near(j.wrist.distanceTo(first.wrist), 0)
          if (id === 'slide') near(j.wrist.z, first.wrist.z)
          if (['band-in', 'band-out', 'out'].includes(id)) near(j.elbow.distanceTo(first.elbow), 0)
          if (id === 'isometric') near(frame.joints.chin.distanceTo(start.joints.chin), 0)
          if (['bird-dog', 'dead-bug'].includes(id)) {
            const support = sign === frame.active ? 'ankle' : 'wrist'
            near(j[support].distanceTo(first[support]), 0)
          }
        }
        previous = frame
      }
    }
  })
