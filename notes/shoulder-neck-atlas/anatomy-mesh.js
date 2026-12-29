import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  Matrix4,
  Vector3,
} from './vendor/three.js'
import { sideIndex } from './kinematics.js'

// Meshes use two influences per vertex. The second value is the contribution
// of the moving insertion, with rigid transforms for bones and joint surfaces.
function fade(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function skin(k, name, s, u, y, z, center) {
  const i = sideIndex(s),
    c = fade(27, 153, y),
    trunk = fade(-473, -235, y)
  let f = u + y * 0.15 + z * 0.08
  switch (k) {
    case 'skull':
    case 'jaw':
      return [2, 2, 0, 0]
    case 'neck':
      return [1, 2, fade(31, 153, center), 0]
    case 'lumbar':
      return [0, 1, fade(-456, -260, center), 0]
    case 'spinal':
    case 'erect':
    case 'splen':
    case 'scal':
    case 'subocc':
    case 'deep':
    case 'scm':
    case 'lowBack':
      return y < -220 ? [0, 1, trunk, f] : [1, 2, c, f]
    case 'pelvis':
      return [0, 0, 0, 0]
    case 'trapU':
      return [i, 2, c, u + 0.45 * y - 0.29 * z]
    case 'trapM':
      return [1, i, fade(5, 139, u), y + 0.24 * u - 0.14 * z]
    case 'trapL':
      return [1, i, fade(6, 103, u), 0.48 * (y - 1.67 * u)]
    case 'lev':
      return [i, 2, fade(-41, 106, y), u + 0.37 * y]
    case 'rhom':
      return [1, i, fade(3, 68, u), y + u * 0.87]
    case 'serr':
      return [1, i, fade(10, 98, -z) * fade(160, 87, u), y - 0.4 * z]
    case 'pecS':
      return [1, i, fade(-113, -10, y), u - y * 0.51]
    case 'pec':
      return [1, i + 2, fade(83, 184, u), y - (y + 95) * u * 0.002 - 0.12 * z]
    case 'lat':
      return y < -209
        ? [0, 1, trunk, u - y]
        : [1, i + 2, fade(99, 181, u) * fade(-180, -48, y), 0.68 * (y - u)]
    case 'delt':
      return [i, i + 2, fade(8, -137, y), z + 0.35 * u - 0.02 * y]
    case 'infra':
    case 'supra':
    case 'minor':
    case 'major':
    case 'subsc':
      return [i, i + 2, fade(134, 180, u), y - u * (k === 'supra' ? -0.06 : 0.43)]
    case 'clavicle':
      return [i + 1, i + 1, 0, 0]
    case 'scapula':
      return [i, i, 0, 0]
    case 'humerus':
      return [i + 2, i + 2, 0, 0]
    case 'foreBone':
      return [i + 3, i + 3, 0, 0]
    case 'hand': {
      const fingers = name.includes('phalanx') && !name.includes('first finger')
      const offset = fingers ? (name.startsWith('Proximal') ? 5 : 9) : 4
      return [i + offset, i + offset, 0, 0]
    }
    case 'palm':
      return [i + 4, i + 5, fade(-606, -668, y), f]
    case 'biceps':
    case 'triceps':
    case 'brach':
      return y < -210 ? [i + 2, i + 3, fade(-245, -322, y), f] : [i, i + 2, fade(-4, -85, y), f]
    case 'foreM':
      return y < -564
        ? y < -643
          ? [i + 5, i + 9, fade(-644, -677, y), f]
          : [i + 4, i + 5, fade(-607, -642, y), f]
        : y < -480
          ? [i + 3, i + 4, fade(-503, -572, y), f]
          : [i + 2, i + 3, fade(-265, -353, y), f]
    case 'oblique':
    case 'innerAbs':
    case 'abs':
      return [0, 1, trunk, u - y * 0.44]
    case 'glute':
    case 'hip':
      return [0, i + 6, fade(-462, -654, y), y + 0.5 * u]
    case 'thigh':
      return y < -746 ? [i + 6, i + 7, fade(-903, -1036, y), f] : [0, i + 6, fade(-479, -651, y), f]
    case 'femur':
      return [i + 6, i + 6, 0, 0]
    case 'patella':
      return [i + 6, i + 7, 0.52, 0]
    case 'fibula':
    case 'tibia':
      return [i + 7, i + 7, 0, 0]
    case 'calf':
      return y < -1080 ? [i + 7, i + 8, fade(-1295, -1382, y), f] : [i + 6, i + 7, fade(-935, -1014, y), f]
    case 'footM':
    case 'foot':
      return [i + 8, i + 8, 0, f]
    default:
      return [1, 1, 0, y + z * 0.35]
  }
}
const vertexShader = `
uniform mat4 joints[23];
uniform vec4 pigment[128];
attribute vec4 rig;
attribute vec3 detail;
varying vec3 normalV;
varying vec4 vColor;
varying vec3 coord;
varying vec3 vDetail;
void main(){
 vColor=pigment[int(detail.z)];
 if(vColor.w<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 mat4 a=joints[int(rig.x)],b=joints[int(rig.y)];
 vec3 A=(a*vec4(position,1.)).xyz,B=(b*vec4(position,1.)).xyz;
 vec3 p=mix(A,B,rig.z);
 normalV=normalMatrix*mix(mat3(a)*normal,mat3(b)*normal,rig.z);
 vDetail=vec3(detail.xy,rig.w);
 coord=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragmentShader = `
varying vec3 normalV,coord,vDetail;
varying vec4 vColor;
float strand(float p){return sin(p)*(1.-smoothstep(1.3,3.1,fwidth(p)));}
void main(){
 vec3 n=normalize(normalV);
 if(!gl_FrontFacing)n=-n;
 float bone=float(vColor.a==0.);
 float lit=float(vColor.a>1.5);
 float k=clamp(.28+.78*dot(n,normalize(vec3(-.55,.84,.74))),0.,1.);
 float f=clamp(dot(n,normalize(vec3(.85,.33,.45))),0.,1.);
 float rim=pow(1.-abs(n.z),3.)*(.74+.26*n.y);
 float ao=1.-min(.89,vDetail.x)*mix(.72,.85,bone);
 float tendon=smoothstep(.05,.94,vDetail.y);
 float p=vDetail.z+.32*sin(.056*coord.y+.019*coord.x)+.27*sin(.068*coord.z+.025*coord.x);
 float fiber=.064*strand(3.6*p+sin(p*.61))+.047*strand(5.3*p)+.04*strand(1.13*p);
 vec3 c=mix(vColor.rgb,vec3(.87,.80,.7),tendon*(.58-.27*lit)*(1.-bone));
 c*=1.+fiber*(1.-bone);
 c*=(.42+.64*k+.22*f)*ao;
 c+=vec3(.29,.42,.48)*rim*(.32+.68*ao);
 c+=vec3(.12,.11,.105)*pow(max(0.,dot(n,normalize(vec3(-.56,.78,1.6)))),26.)*ao;
 c+=lit*vec3(.08,.024,.01);
 gl_FragColor=vec4(c,1.);
}`
export async function bodyMesh() {
  const response = await fetch(new URL('body.dat', import.meta.url))
  if (!response.ok) throw Error('模型加载失败')
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const size = new DataView(bytes).getUint32(0, true)
  const records = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)))
  let off = 4 + size + (size % 2),
    vertex = 0,
    triangle = 0
  const geometry = new BufferGeometry()
  const count = (col) => records.reduce((a, r) => a + r[col] * (1 + r[4]), 0)
  const n = count(2),
    positions = new Float32Array(n * 3),
    rig = new Float32Array(n * 4),
    detail = new Float32Array(n * 3),
    index = new Uint32Array(count(3) * 3)
  // Accumulate weighted rest positions. Their transformed mean follows the
  // selected muscle through a movement without reading any pixels from the GPU.
  const anchors = new Map()
  function addPoint(tag, joint, w, x, y, z) {
    if (!w) return
    if (!anchors.has(tag)) anchors.set(tag, new Map())
    const group = anchors.get(tag)
    if (!group.has(joint)) group.set(joint, { xyz: new Vector3(), weight: 0 })
    const a = group.get(joint)
    a.xyz.x += w * x
    a.xyz.y += w * y
    a.xyz.z += w * z
    a.weight += w
  }
  const palette = new Map()
  for (const [key, name, num, faces, paired, layer] of records) {
    const points = new Int16Array(bytes, off, 3 * num)
    off += 6 * num
    const attributes = new Uint8Array(bytes, off, 2 * num)
    off += 2 * num
    const indices = new Uint16Array(bytes, off, faces * 3)
    off += faces * 6
    let y = 0
    for (let t = 0; t < num; t++) y += points[t * 3 + 1] / 16
    for (const s of paired ? [1, -1] : [1]) {
      const tag = key + s
      if (!palette.has(tag)) palette.set(tag, { key, s, layer, code: palette.size })
      const code = palette.get(tag).code
      for (let t = 0; t < num; t++) {
        const p = t * 3,
          q = vertex + t,
          x = points[p] / 16,
          h = points[p + 1] / 16,
          z = points[p + 2] / 16
        positions[q * 3] = s * x
        positions[q * 3 + 1] = h
        positions[q * 3 + 2] = z
        const weights = skin(key, name, s, Math.abs(x), h, z, y / num)
        rig.set(weights, q * 4)
        if (layer) {
          addPoint(tag, weights[0], 1 - weights[2], s * x, h, z)
          addPoint(tag, weights[1], weights[2], s * x, h, z)
        }
        detail[q * 3] = attributes[t * 2] / 255
        detail[q * 3 + 1] = attributes[t * 2 + 1] / 255
        detail[q * 3 + 2] = code
      }
      for (let t = 0; t < faces * 3; t += 3) {
        index[triangle++] = vertex + indices[t]
        index[triangle++] = vertex + indices[t + (s === 1 ? 1 : 2)]
        index[triangle++] = vertex + indices[t + (s === 1 ? 2 : 1)]
      }
      vertex += num
    }
  }
  if (palette.size > 128 || off !== bytes.byteLength) throw Error('三维数据不匹配')
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('rig', new BufferAttribute(rig, 4))
  geometry.setAttribute('detail', new BufferAttribute(detail, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.computeVertexNormals()
  const pigment = new Float32Array(128 * 4)
  const uniforms = {
    joints: { value: Array.from({ length: 23 }, () => new Matrix4()) },
    pigment: { value: pigment },
  }
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: DoubleSide }),
  )
  mesh.frustumCulled = false
  function center(key, side, p) {
    const group = anchors.get(key + side) || anchors.get(key + 1)
    if (!group) return p.joints.sternum
    const result = new Vector3()
    let total = 0
    for (const [idx, { xyz, weight }] of group) {
      result.addScaledVector(xyz.clone().divideScalar(weight).applyMatrix4(p.mats[idx]), weight)
      total += weight
    }
    return result.divideScalar(total)
  }
  function color(mode, spec, side, focus) {
    for (const { key, s, layer, code } of palette.values()) {
      let match = !spec.one || s === side || !spec.one.includes(key)
      if (spec.id === 'bird-dog' && ['glute', 'serr'].includes(key)) match = s !== side
      if (spec.id === 'turn' && ['scm', 'splen'].includes(key))
        match = key === 'scm' ? s !== side : s === side
      const primary = match && spec.main.includes(key)
      const aid = match && spec.aid.includes(key)
      const solo = !!focus && key === focus && match
      const visible =
        layer === 0 ||
        (!focus && mode === 'surface') ||
        (mode === 'deep' && !focus && (layer === 1 || primary || aid)) ||
        solo
      let tint = [0.57, 0.54, 0.54, 1]
      if (!layer) tint = [0.94, 0.89, 0.8, 0]
      if (primary || aid || focus) {
        if (!layer) tint = [0.8, 0.78, 0.72, 0]
        if (aid) tint = [1, 0.71, 0.31, 2]
        if (primary || solo) tint = [1, 0.31, 0.16, 3]
      }
      if (!layer && !focus && mode === 'bone' && spec.bones.includes(key)) tint = [0.26, 0.91, 0.82, 2]
      if (!visible || (focus === 'subsc' && ['rib', 'sternum'].includes(key))) tint[3] = -1
      pigment.set(tint, code * 4)
    }
  }
  return {
    mesh,
    color,
    center,
    apply(p) {
      uniforms.joints.value = p.mats
    },
  }
}
