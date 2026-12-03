// Generic architectural products: one continuous 3D showroom journey.
//   1 Arrival (dawn)   2 Aluminium doors & windows   3 Kitchen stable door / shower
//   4 Glazing & steelwork  5 Office partitions            6 Dusk, back at the house
// Everything is built in code (no model files), so the page stays light.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { FINISHES, DEFAULT_FINISH, CHAPTERS } from './config'

const X0 = 60 // the commercial block sits 60 m to the side of the house

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const lerp = (a, b, t) => a + (b - a) * t
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---- sky: p, topRGB, horizonRGB, sunColourRGB, sunDirXYZ, sunIntensity, hemiIntensity, night
const SKY = [
  [0.0, [0.09, 0.13, 0.27], [0.95, 0.55, 0.35], [1, 0.62, 0.38], [-0.5, 0.14, 0.85], 0.9, 0.35, 0.35],
  [0.1, [0.22, 0.4, 0.72], [0.93, 0.78, 0.65], [1, 0.85, 0.65], [-0.5, 0.35, 0.8], 1.15, 0.5, 0.15],
  [0.2, [0.3, 0.5, 0.85], [0.88, 0.85, 0.8], [1, 0.92, 0.78], [-0.45, 0.55, 0.7], 1.3, 0.55, 0],
  [0.56, [0.3, 0.55, 0.9], [0.9, 0.92, 0.95], [1, 0.96, 0.9], [0.4, 0.7, 0.6], 1.35, 0.55, 0],
  [0.74, [0.32, 0.45, 0.78], [1, 0.8, 0.55], [1, 0.8, 0.55], [0.7, 0.35, 0.5], 1.2, 0.5, 0.05],
  [0.85, [0.3, 0.35, 0.6], [1, 0.62, 0.35], [1, 0.65, 0.38], [0.75, 0.2, 0.4], 1.0, 0.45, 0.2],
  [0.92, [0.07, 0.09, 0.22], [0.96, 0.45, 0.2], [1, 0.5, 0.28], [-0.6, 0.08, 0.8], 0.45, 0.3, 0.75],
  [1.0, [0.04, 0.05, 0.15], [0.8, 0.34, 0.17], [1, 0.45, 0.25], [-0.6, 0.05, 0.8], 0.2, 0.22, 1],
].map((k) => ({ p: k[0], v: [...k[1], ...k[2], ...k[3], ...k[4], k[5], k[6], k[7]] }))

// ---- camera shots: [p, position, target]. A black dip hides the cut between shots.
const SHOTS = [
  {
    end: 1.01,
    k: [
      [0.0, [9, 2.6, 32], [0, 2.3, 0]],
      [0.06, [5.5, 2.0, 17], [0.8, 2.0, 0]],
      [0.12, [2.4, 1.7, 6.5], [1.25, 1.6, -2]],
      [0.165, [1.25, 1.62, 2.2], [1.25, 1.55, -8]],
      [0.21, [1.2, 1.62, -2.4], [4.0, 1.5, -9.9]],
      [0.25, [2.4, 1.6, -4.8], [5.0, 1.55, -9.9]],
      [0.29, [0.2, 1.58, -4.2], [-8, 1.5, -5.4]],
      [0.33, [-3.4, 1.55, -4.9], [-8, 1.6, -5.0]],
      // through the open plan into the kitchen
      [0.37, [-3.6, 1.6, -7.2], [-3.6, 1.4, -13]],
      [0.4, [-3.6, 1.6, -9.8], [-0.1, 1.3, -11.5]],
      [0.43, [-3.8, 1.6, -11.9], [-4.0, 1.1, -16.5]],
      // and on into the bathroom
      [0.455, [-1.8, 1.6, -11.5], [2.5, 1.4, -11.5]],
      [0.48, [1.4, 1.6, -11.5], [6.3, 1.2, -14.3]],
      [0.5, [2.0, 1.6, -11.9], [6.8, 1.1, -14.4]],
      // the roof lifts off, the camera rises out of the bathroom and flies across to the shopfront
      [0.52, [2.6, 2.4, -11.9], [6.8, 0.8, -14.4]],
      [0.54, [3.5, 8, -11], [6, 0, -14]],
      [0.56, [14, 26, -2], [44, 4, 2]],
      [0.58, [44, 16, 24], [X0, 2.5, 0]],
      [0.605, [X0 + 6, 1.9, 30], [X0, 2.4, 0]],
      [0.635, [X0 + 3.5, 1.8, 16], [X0 + 0.2, 2.0, 0]],
      [0.665, [X0 + 1.0, 1.7, 7.5], [X0, 1.8, -2]],
      [0.695, [X0 + 0.2, 1.7, 2.4], [X0, 1.7, -9]],
      [0.735, [X0, 1.7, -2.2], [X0 - 2, 1.6, -9]],
      [0.775, [X0 - 0.2, 1.7, -6.2], [X0 - 4, 1.6, -9.5]],
      [0.81, [X0 + 0.4, 1.7, -8.5], [X0 + 2, 1.6, -14]],
      // the office roof lifts, the camera rises and flies back to the house at dusk
      [0.835, [X0 + 0.5, 1.7, -10.5], [X0 + 0.5, 1.6, -15]],
      [0.858, [X0 + 0.5, 8, -9], [X0 + 2, 0, -14]],
      [0.88, [X0 - 18, 24, 6], [8, 3, 6]],
      [0.905, [22, 15, 30], [0, 3, 0]],
      [0.945, [8, 2.4, 20], [1, 2.0, 0]],
      [1.0, [1.6, 1.75, 12], [1.25, 1.85, 0]],
    ],
  },
]

// ---- hotspots (world positions). Shown only while p is inside [p0, p1].
const HS = [
  { id: 'doors', pos: [5, 1.75, -9.8], p0: 0.215, p1: 0.275 },
  { id: 'windows', pos: [-7.9, 1.65, -5], p0: 0.3, p1: 0.355 },
  { id: 'stable', pos: [-0.1, 1.35, -11.5], p0: 0.39, p1: 0.445 },
  { id: 'shower', pos: [7.0, 1.35, -13.1], p0: 0.485, p1: 0.54 },
  { id: 'glazing', pos: [X0, 2.0, 0], p0: 0.63, p1: 0.7 },
  { id: 'partitions', pos: [X0 - 3.5, 1.5, -8], p0: 0.745, p1: 0.82 },
]

export function createShowroom(canvas, ui) {
  const offs = []
  const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)) }
  let raf
  const mobile = innerWidth < 820 || matchMedia('(pointer:coarse)').matches
  const lowPower = mobile || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches

  let R
  try {
    R = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: lowPower ? 'low-power' : 'high-performance' })
  } catch (e) { /* no WebGL */ }
  if (!R || !R.getContext()) { ui.onNoGL && ui.onNoGL(); return null }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 1.0 : 1.5))
  R.shadowMap.enabled = !lowPower
  R.shadowMap.type = THREE.PCFShadowMap
  R.toneMapping = THREE.ACESFilmicToneMapping
  R.outputEncoding = THREE.sRGBEncoding
  R.setClearColor(0x0b1020)

  const S = new THREE.Scene()
  S.fog = new THREE.Fog(0xe0c8b0, 70, 320)
  const C = new THREE.PerspectiveCamera(42, 1, 0.1, 800)

  // ---------- reflections: a simple daylight room, baked once ----------
  const es = new THREE.Scene()
  es.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshBasicMaterial({ color: 0x6f8fb8, side: THREE.BackSide })))
  ;[[0, 25, 0, 40, 1, 40, 4], [-25, 8, 6, 1, 18, 28, 3], [25, 5, -8, 1, 14, 24, 2.5], [0, 5, 30, 30, 10, 1, 2.5]].forEach(([x, y, z, w, h, d, i]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.88).multiplyScalar(i) }))
    m.position.set(x, y, z)
    es.add(m)
  })
  const pmremGenerator = new THREE.PMREMGenerator(R)
  const envRenderTarget = pmremGenerator.fromScene(es, 0.02)
  const ENV = envRenderTarget.texture
  pmremGenerator.dispose()
  es.traverse((object) => {
    object.geometry?.dispose()
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose())
    else object.material?.dispose()
  })

  // ---------- sky dome ----------
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color() }, hor: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() },
      time: { value: 0 }, dark: { value: 0 },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float time; uniform float dark; varying vec3 vP;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vP);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(hor, top, pow(h, 0.55));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        c += sunCol * (pow(s, 6.0) * 0.22 + pow(s, 220.0) * 1.1);
        if (d.y > 0.0) {
          vec2 uv = d.xz / (d.y + 0.14) * 0.8 + vec2(time * 0.012, 0.0);
          float cl = smoothstep(0.48, 0.86, fbm(uv));
          float lit = 0.55 + 0.45 * pow(s, 1.5);
          vec3 cc = mix(vec3(1.0), sunCol, 0.5) * mix(0.3, 1.0, dark) * (0.7 + 0.5 * lit);
          c = mix(c, cc, cl * smoothstep(0.02, 0.3, d.y) * 0.8);
        } else { c = hor * 0.7; }
        gl_FragColor = vec4(c, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat)
  dome.renderOrder = -1
  dome.frustumCulled = false
  S.add(dome)

  // ---------- procedural textures ----------
  const rnd = mulberry32(11)
  function tex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    draw(c.getContext('2d'), w, h)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(rx, ry)
    t.anisotropy = 4
    t.encoding = THREE.sRGBEncoding
    return t
  }
  const rep = (t, rx, ry) => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c }
  const speck = (x, w, h, n, cols, size = 2) => {
    for (let i = 0; i < n; i++) {
      x.fillStyle = cols[(rnd() * cols.length) | 0]
      x.fillRect(rnd() * w, rnd() * h, rnd() * size + 1, rnd() * size + 1)
    }
  }
  const T = {
    plaster: tex(256, 256, (x, w, h) => { x.fillStyle = '#ece9e3'; x.fillRect(0, 0, w, h); speck(x, w, h, 2500, ['rgba(0,0,0,.025)', 'rgba(255,255,255,.05)']) }),
    wood: tex(512, 512, (x, w, h) => {
      const pl = 8
      for (let i = 0; i < pl; i++) {
        const l = 150 + rnd() * 24
        x.fillStyle = `hsl(30,${40 + rnd() * 10}%,${l / 3.6}%)`
        x.fillRect(0, (i * h) / pl, w, h / pl)
        for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(70,40,15,' + rnd() * 0.12 + ')'; x.fillRect(rnd() * w, (i * h) / pl + rnd() * (h / pl), 40 + rnd() * 160, 1) }
        x.fillStyle = 'rgba(40,22,8,.5)'; x.fillRect(0, (i * h) / pl, w, 2)
        x.fillRect(rnd() * w, (i * h) / pl, 2, h / pl)
      }
    }),
    grass: tex(256, 256, (x, w, h) => { x.fillStyle = '#5f7c3c'; x.fillRect(0, 0, w, h); speck(x, w, h, 3500, ['rgba(40,70,20,.25)', 'rgba(150,180,90,.18)', 'rgba(90,110,50,.2)'], 3) }, 220, 220),
    paver: tex(256, 256, (x, w, h) => {
      x.fillStyle = '#c9c6bf'; x.fillRect(0, 0, w, h); speck(x, w, h, 1500, ['rgba(0,0,0,.04)', 'rgba(255,255,255,.06)'])
      x.fillStyle = '#9d9a93'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); x.fillRect(0, h / 2, w, 2)
    }),
    asphalt: tex(256, 256, (x, w, h) => { x.fillStyle = '#2d2f33'; x.fillRect(0, 0, w, h); speck(x, w, h, 4000, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.18)'], 2) }, 60, 6),
    concrete: tex(256, 256, (x, w, h) => {
      x.fillStyle = '#8f9296'; x.fillRect(0, 0, w, h)
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,255' : '40,40,45') + ',' + rnd() * 0.05 + ')'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 20 + rnd() * 50, 0, 7); x.fill() }
    }),
    tile: tex(256, 256, (x, w, h) => {
      x.fillStyle = '#cfcac0'; x.fillRect(0, 0, w, h); speck(x, w, h, 1200, ['rgba(120,100,70,.05)', 'rgba(255,255,255,.08)'])
      x.fillStyle = '#b8b3a7'; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h); x.fillRect(0, h / 2, w, 2); x.fillRect(w / 2, 0, 2, h)
    }),
    slate: tex(256, 256, (x, w, h) => { x.fillStyle = '#4a4d52'; x.fillRect(0, 0, w, h); speck(x, w, h, 1800, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.15)']); x.fillStyle = '#2b2d30'; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h) }),
    timber: tex(256, 256, (x, w, h) => {
      for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(24,${26 + rnd() * 8}%,${17 + rnd() * 7}%)`; x.fillRect((i * w) / 8, 0, w / 8, h); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect((i * w) / 8, 0, 2, h) }
      speck(x, w, h, 800, ['rgba(255,200,150,.08)'], 1)
    }),
    rug: tex(256, 256, (x, w, h) => {
      x.fillStyle = '#1b2a46'; x.fillRect(0, 0, w, h); speck(x, w, h, 3000, ['rgba(255,255,255,.04)', 'rgba(0,0,0,.08)'])
      x.strokeStyle = '#f26a1b'; x.lineWidth = 5; x.strokeRect(18, 18, w - 36, h - 36)
      x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 2; x.strokeRect(30, 30, w - 60, h - 60)
    }),
    art: tex(256, 320, (x, w, h) => {
      x.fillStyle = '#e9e3d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#0b1b33'; x.fillRect(30, 30, w - 60, h - 60)
      x.fillStyle = '#f26a1b'; x.beginPath(); x.arc(w * 0.62, h * 0.42, 52, 0, 7); x.fill()
      x.fillStyle = '#ece9e3'; x.fillRect(30, h * 0.7, w - 60, 8)
    }),
    city: tex(128, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a9bdd0'); g.addColorStop(1, '#6e8096')
      x.fillStyle = g; x.fillRect(0, 0, w, h)
      for (let r = 0; r < 32; r++) for (let c = 0; c < 8; c++) { x.fillStyle = rnd() < 0.93 ? 'rgba(70,95,125,' + (0.25 + rnd() * 0.25) + ')' : 'rgba(255,232,190,.5)'; x.fillRect(c * 16 + 2, r * 8 + 1, 12, 6) }
      x.fillStyle = 'rgba(40,55,75,.55)'
      for (let c = 0; c < 8; c++) x.fillRect(c * 16, 0, 1, h)
      for (let r = 0; r < 32; r++) x.fillRect(0, r * 8, w, 1)
    }),
    slat: tex(256, 64, (x, w, h) => {
      x.fillStyle = '#25272b'; x.fillRect(0, 0, w, h)
      for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#8a8e94' : '#7f8389'; x.fillRect(i * 16 + 2, 0, 12, h); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(i * 16 + 2, 0, 3, h) }
    }),
    slatWood: tex(256, 64, (x, w, h) => {
      x.fillStyle = '#2a211a'; x.fillRect(0, 0, w, h)
      for (let i = 0; i < 16; i++) { x.fillStyle = `hsl(28,${28 + rnd() * 8}%,${34 + rnd() * 8}%)`; x.fillRect(i * 16 + 2, 0, 12, h); x.fillStyle = 'rgba(255,230,190,.14)'; x.fillRect(i * 16 + 2, 0, 3, h) }
    }),
    marble: tex(512, 512, (x, w, h) => {
      x.fillStyle = '#f1efeb'; x.fillRect(0, 0, w, h); speck(x, w, h, 3000, ['rgba(120,120,125,.05)'], 3)
      for (let i = 0; i < 7; i++) { x.strokeStyle = 'rgba(90,92,98,' + (0.2 + rnd() * 0.3) + ')'; x.lineWidth = 0.6 + rnd() * 1.8; x.beginPath(); let px = rnd() * w, py = 0; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (rnd() - 0.5) * 120; py += h / 8; x.lineTo(px, py) } x.stroke() }
      x.fillStyle = 'rgba(150,150,150,.5)'; x.fillRect(0, 0, w, 2); x.fillRect(0, 0, 2, h)
    }),
    screen: tex(256, 144, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2e6fa8'); g.addColorStop(0.6, '#f0b070'); g.addColorStop(1, '#3a2a22')
      x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(20,20,25,.7)'; x.fillRect(0, h * 0.7, w, h)
      x.fillStyle = '#f26a1b'; x.beginPath(); x.arc(w * 0.7, h * 0.5, 14, 0, 7); x.fill()
    }),
    leaf: tex(128, 128, (x, w, h) => {
      x.fillStyle = '#6f8f4a'; x.fillRect(0, 0, w, h)
      for (let i = 0; i < 700; i++) { x.fillStyle = ['rgba(40,70,25,.35)', 'rgba(150,185,95,.3)', 'rgba(95,125,55,.35)', 'rgba(25,45,18,.25)'][(rnd() * 4) | 0]; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 4, 1 + rnd() * 2.5, rnd() * 3, 0, 7); x.fill() }
    }),
    sign: tex(1024, 192, (x, w, h) => {
      x.fillStyle = '#10191c'; x.fillRect(0, 0, w, h)
      x.fillStyle = '#f28a24'; x.fillRect(42, 34, 10, 122)
      x.fillStyle = '#ffffff'; x.font = '700 96px system-ui, Arial, sans-serif'; x.textBaseline = 'middle'; x.fillText('YOUR BRAND', 78, 82)
      x.fillStyle = '#c6d1c9'; x.font = '500 25px system-ui, Arial, sans-serif'; x.fillText('ALUMINIUM  ·  GLASS  ·  INTERIORS', 82, 148)
    }),
  }

  // ---------- materials ----------
  const mat = (color, metal, rough, env = 1, extra = {}) =>
    new THREE.MeshStandardMaterial(Object.assign({ color, metalness: metal, roughness: rough, envMap: ENV, envMapIntensity: env }, extra))
  const M = {
    render: mat(0xe3e0d9, 0, 0.92, 0.25, { map: T.plaster }),
    inner: mat(0xdad5ca, 0, 0.95, 0.15, { map: rep(T.plaster, 6, 3) }),
    charcoal: mat(0x24272b, 0.2, 0.6, 0.6),
    concreteLight: mat(0xd2d0cb, 0, 0.9, 0.3),
    timber: mat(0xffffff, 0, 0.7, 0.4, { map: rep(T.timber, 4, 3) }),
    slatGrey: mat(0xffffff, 0.1, 0.55, 0.5, { map: rep(T.slat, 7, 1) }),
    slatWood: mat(0xffffff, 0, 0.6, 0.4, { map: rep(T.slatWood, 3, 1) }),
    cab: mat(0xd3c7b4, 0.1, 0.22, 0.9),
    quartz: mat(0xf4f3ef, 0, 0.12, 0.9),
    appl: mat(0x15171a, 0.5, 0.22, 1.2),
    greyUnit: mat(0x7b7f84, 0.1, 0.5, 0.5),
    chrome: mat(0xe8e8e8, 1, 0.12, 1.4),
    fabric: mat(0x2f4160, 0, 0.95, 0.2),
    fabric2: mat(0xd9d2c4, 0, 0.95, 0.2),
    leaf: new THREE.MeshStandardMaterial({ map: T.leaf, color: 0xb9d19a, roughness: 1, metalness: 0 }),
    leaf2: new THREE.MeshStandardMaterial({ map: T.leaf, color: 0xd5e6a8, roughness: 1, metalness: 0 }),
    leaf3: new THREE.MeshStandardMaterial({ map: T.leaf, color: 0x9fbf7c, roughness: 1, metalness: 0 }),
    trunk: mat(0x4a3a2c, 0, 0.9, 0.1),
    white: mat(0xf7f6f2, 0, 0.35, 0.8),
    black: mat(0x101114, 0.3, 0.5, 0.6),
    ceramic: mat(0xf6f4f0, 0, 0.1, 1.1, { side: THREE.DoubleSide }),
    pot: mat(0xc9c3b6, 0, 0.7, 0.3),
  }
  const frameM = mat(FINISHES[DEFAULT_FINISH].hex, 0.3, FINISHES[DEFAULT_FINISH].rough, 0.35)
  const glassM = new THREE.MeshStandardMaterial({
    color: 0xc2dae4, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.2,
    envMap: ENV, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false,
  })
  const darkGlassM = mat(0x0d1822, 0.9, 0.08, 1.4, { emissive: new THREE.Color(0, 0, 0) })
  const mirrorM = new THREE.MeshBasicMaterial({ color: 0xcfd8de })
  const tileW0 = () => new THREE.MeshStandardMaterial({ map: rep(T.tile, 6, 0.5), roughness: 0.25, metalness: 0.05, envMap: ENV, envMapIntensity: 0.6 })

  // glowing things (scaled by how dark the sky is)
  const glows = []
  const glow = (hex, lo, hi) => {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff })
    glows.push({ m, c: new THREE.Color(hex), lo, hi })
    return m
  }
  const orangeGlow = glow(0xff7a2a, 1.1, 1.8)
  const warmGlow = glow(0xffc27a, 1.0, 1.6)
  const whiteGlow = glow(0xfff2dc, 1.2, 1.4)
  const coolGlow = glow(0xe6f1ff, 1.3, 1.6)
  const amberGlow = glow(0xffb040, 1.0, 1.5)

  // ---------- geometry helpers ----------
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d)
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r)
  const Cy = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s)
  function add(geo, m, x = 0, y = 0, z = 0, p = S, shadow = true) {
    const o = new THREE.Mesh(geo, m)
    o.position.set(x, y, z)
    if (shadow) o.castShadow = o.receiveShadow = true
    p.add(o)
    return o
  }
  const plane = (w, h, m, x, y, z, rx = 0, ry = 0, p = S) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
    o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true
    p.add(o)
    return o
  }
  const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g }

  // framed glass pane: aluminium frame + glass. Centre of the group is the centre of the pane.
  function frameGlass(w, h, t = 0.05, d = 0.08, vDiv = 1, gm = glassM) {
    const g = new THREE.Group()
    add(B(w, t, d), frameM, 0, h / 2 - t / 2, 0, g)
    add(B(w, t, d), frameM, 0, -h / 2 + t / 2, 0, g)
    add(B(t, h - 2 * t, d), frameM, -w / 2 + t / 2, 0, 0, g)
    add(B(t, h - 2 * t, d), frameM, w / 2 - t / 2, 0, 0, g)
    for (let i = 1; i < vDiv; i++) add(B(t * 0.8, h - 2 * t, d * 0.9), frameM, -w / 2 + (w * i) / vDiv, 0, 0, g)
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, h - 2 * t), gm)
    gl.renderOrder = 2
    g.add(gl)
    return g
  }
  // wall along local x (x0..x1), faces +z at z=0 side, with rectangular openings
  function wall(p, x0, x1, h, th, ops, m, z) {
    const seg = (a, b, ya, yb) => { if (b - a > 0.001 && yb - ya > 0.001) add(B(b - a, yb - ya, th), m, (a + b) / 2, (ya + yb) / 2, z, p) }
    const o = ops.slice().sort((a, b) => a.x0 - b.x0)
    let cx = x0
    o.forEach((op) => {
      seg(cx, op.x0, 0, h)
      seg(op.x0, op.x1, 0, op.y0)
      seg(op.x0, op.x1, op.y1, h)
      cx = op.x1
    })
    seg(cx, x1, 0, h)
  }
  // two-sash sliding window
  function slidingWindow(p, cx, cy, cz, w, h) {
    const g = group(p, cx, cy, cz)
    const t = 0.07
    add(B(w, t, 0.18), frameM, 0, h / 2 - t / 2, 0, g)
    add(B(w, t, 0.18), frameM, 0, -h / 2 + t / 2, 0, g)
    add(B(t, h, 0.18), frameM, -w / 2 + t / 2, 0, 0, g)
    add(B(t, h, 0.18), frameM, w / 2 - t / 2, 0, 0, g)
    const sw = (w - 2 * t) / 2 + 0.04, sh = h - 2 * t
    const a = frameGlass(sw, sh, 0.05, 0.06); a.position.set(-w / 2 + t + sw / 2, 0, 0.04); g.add(a)
    const b = frameGlass(sw, sh, 0.05, 0.06); b.position.set(w / 2 - t - sw / 2, 0, -0.04); g.add(b)
    return g
  }
  // organic leaf clumps: a sphere pushed about by noise, with smooth normals
  const clumps = [0, 1, 2, 3].map((v) => {
    const g = new THREE.IcosahedronGeometry(1, 3)
    const pos = g.attributes.position, nor = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      const f = 1 + 0.2 * Math.sin(x * 3.1 + y * 2.3 + v * 1.7) * Math.cos(z * 2.7 + x * 1.7 + v) + 0.09 * Math.sin(x * 7 + z * 5 + v * 3) + 0.05 * Math.sin(y * 11 + x * 9)
      pos.setXYZ(i, x * f, y * f, z * f)
      const l = Math.hypot(x, y, z) || 1
      nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    return g
  })
  const leafMats = [M.leaf, M.leaf2, M.leaf3]
  const blobShadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.5, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = g; x.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(c)
  })()
  // soft contact shadow on the floor
  const contact = (p, x, y, z, w, d, o = 0.35) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobShadowTex, transparent: true, opacity: o, depthWrite: false, fog: false }))
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1
    p.add(m)
  }
  function tree(p, x, z, s = 1, flat = false) {
    const g = group(p, x, 0, z, rnd() * 6)
    add(Cy(0.1 * s, 0.2 * s, 2.6 * s, 10), M.trunk, 0, 1.3 * s, 0, g)
    add(Cy(0.04 * s, 0.09 * s, 1.3 * s, 6), M.trunk, 0.35 * s, 2.5 * s, 0, g).rotation.z = -0.6
    add(Cy(0.04 * s, 0.09 * s, 1.2 * s, 6), M.trunk, -0.3 * s, 2.6 * s, 0.1 * s, g).rotation.z = 0.6
    const n = 7
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + rnd(), r = i === 0 ? 0 : 0.85 * s
      const o = add(clumps[i % 4], leafMats[i % 3], Math.cos(a) * r, (3.3 + (i === 0 ? 0.9 : rnd() * 0.7)) * s, Math.sin(a) * r, g)
      const k = (i === 0 ? 1.25 : 0.85 + rnd() * 0.3) * s
      o.scale.set(k, k * (flat ? 0.75 : 0.9), k)
    }
    contact(p, x, 0.02, z, 7 * s, 7 * s, 0.4)
    return g
  }
  function shrub(p, x, z, r = 0.45) {
    const o = add(clumps[(rnd() * 4) | 0], leafMats[(rnd() * 3) | 0], x, r * 0.62, z, p)
    o.scale.set(r, r * 0.75, r)
  }
  function plant(p, x, z, h = 1) {
    const g = group(p, x, 0.06, z)
    add(Cy(0.18, 0.14, 0.4, 16), M.pot, 0, 0.2, 0, g)
    for (let i = 0; i < 6; i++) { const o = add(clumps[i % 4], leafMats[i % 3], (rnd() - 0.5) * 0.3, 0.6 + i * 0.12 * h, (rnd() - 0.5) * 0.3, g); o.scale.set(0.24, 0.3, 0.24) }
  }
  function chair(p, x, z, ry, m = M.black) {
    const g = group(p, x, 0, z, ry)
    add(RB(0.5, 0.06, 0.5, 0.02), m, 0, 0.46, 0, g)
    add(RB(0.5, 0.5, 0.05, 0.02), m, 0, 0.75, -0.23, g)
    add(Cy(0.03, 0.03, 0.44, 8), M.chrome, 0, 0.22, 0, g)
    add(Cy(0.26, 0.26, 0.03, 16), M.chrome, 0, 0.02, 0, g)
  }
  function pendant(p, x, y, z, r = 0.22) {
    add(Cy(0.004, 0.004, 3.2 - y, 4), M.black, x, (3.2 + y) / 2, z, p, false)
    const dome = add(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.black, x, y, z, p, false)
    add(new THREE.CircleGeometry(r * 0.92, 20), warmGlow, x, y - 0.01, z, p, false).rotation.x = Math.PI / 2
  }

  // =====================================================================
  //  THE HOUSE  (front face on z = 0, looking down -z; sliding door centred on x = 1.25)
  // =====================================================================
  const H = new THREE.Group()
  S.add(H)
  const roofH = new THREE.Group() // roof, upper floor and ceiling: lifts off for the aerial shot
  H.add(roofH)
  const ground = plane(900, 900, new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1, metalness: 0 }), 0, 0, 0, -Math.PI / 2, 0, H)
  add(B(16.6, 0.2, 18.6), M.concreteLight, 0, -0.04, -8.5, H)
  // front path
  plane(2.7, 46, new THREE.MeshStandardMaterial({ map: rep(T.paver, 2, 28), roughness: 0.95 }), 1.25, 0.03, 24, -Math.PI / 2, 0, H)
  plane(8, 2.2, new THREE.MeshStandardMaterial({ map: rep(T.paver, 4, 1), roughness: 0.95 }), 1.25, 0.065, 1.1, -Math.PI / 2, 0, H)

  // shell
  const FH = 3.2
  wall(H, -8, 8, FH, 0.3, [
    { x0: -7.2, x1: -4.4, y0: 0.35, y1: 2.85 },
    { x0: -2.5, x1: 2.5, y0: 0, y1: 2.7 },
    { x0: 5.3, x1: 7.7, y0: 1.0, y1: 2.6 },
  ], M.render, -0.15)
  add(B(2.8, FH, 0.08), M.timber, 3.9, FH / 2, 0.04, H)
  add(B(17, 0.25, 19.2), M.charcoal, 0, 3.325, -8.4, roofH)       // roof slab
  add(B(8.4, 0.14, 2.3), M.charcoal, 0.2, 3.2, 1.15, H)       // entrance canopy
  add(B(8.0, 0.03, 0.06), orangeGlow, 0.2, 3.12, 2.25, H, false) // orange LED line under the canopy
  add(B(11.4, 3.0, 13), M.charcoal, -2.7, 4.95, -5.5, roofH)      // upper volume
  add(B(5.2, 2.6, 8), M.render, 5.4, 4.75, -5, roofH)
  // upper ribbon window
  const rib = frameGlass(9.2, 1.5, 0.08, 0.14, 4, darkGlassM)
  rib.position.set(-2.7, 5.0, 1.02); roofH.add(rib)
  // lower windows & door
  slidingWindow(H, -5.8, 1.6, -0.15, 2.8, 2.5)
  const topHung = frameGlass(2.4, 1.6, 0.07, 0.16, 1)
  topHung.position.set(6.5, 1.8, -0.15); H.add(topHung)
  // sliding entrance door
  const DH = 2.64, DY = 0.06 + DH / 2
  add(B(5.2, 0.08, 0.22), frameM, 0, 2.74, -0.15, H)
  add(B(5.2, 0.04, 0.22), frameM, 0, 0.08, -0.15, H)
  add(B(0.07, DH, 0.22), frameM, -2.53, DY, -0.15, H)
  add(B(0.07, DH, 0.22), frameM, 2.53, DY, -0.15, H)
  const doorFixed = frameGlass(2.5, DH, 0.06, 0.08, 1); doorFixed.position.set(-1.25, DY, -0.1); H.add(doorFixed)
  const doorMove = frameGlass(2.5, DH, 0.06, 0.08, 1); doorMove.position.set(1.25, DY, -0.22); H.add(doorMove)
  add(B(0.03, 0.9, 0.05), M.chrome, -1.1, 0, 0.05, doorMove, false) // handle (local to the moving panel)
  // side & back walls
  add(B(0.3, FH, 18.3), M.render, 8.15, FH / 2, -8.85, H)
  add(B(16.6, FH, 0.3), M.render, 0, FH / 2, -18.15, H)
  const Lw = group(H, -8, 0, 0, Math.PI / 2)
  wall(Lw, 0, 18, FH, 0.3, [{ x0: 3, x1: 7, y0: 0.35, y1: 2.85 }, { x0: 11.5, x1: 14.5, y0: 1.0, y1: 2.2 }], M.inner, -0.15)
  slidingWindow(Lw, 5, 1.6, -0.15, 4, 2.5)
  slidingWindow(Lw, 13, 1.6, -0.15, 3, 1.2)
  // ceiling & floors
  plane(16, 18, M.inner, 0, FH - 0.03, -9, Math.PI / 2, 0, roofH)
  plane(16, 10, new THREE.MeshStandardMaterial({ map: rep(T.wood, 5, 3), roughness: 0.4, metalness: 0.05, envMap: ENV, envMapIntensity: 0.5 }), 0, 0.075, -5, -Math.PI / 2, 0, H)
  // interior partition: a wide open-plan opening into the kitchen
  wall(H, -8, 8, FH, 0.2, [{ x0: -7.2, x1: -1.2, y0: 0, y1: 2.6 }], M.inner, -10)
  add(B(6.1, 0.07, 0.26), frameM, -4.2, 2.63, -10, H)
  // kitchen / bathroom dividing wall with a doorway
  const Dw = group(H, 0, 0, -10, Math.PI / 2)
  wall(Dw, 0, 8, FH, 0.2, [{ x0: 0.7, x1: 2.3, y0: 0, y1: 2.4 }], M.inner, -0.1)
  add(B(0.26, 2.4, 0.06), frameM, -0.1, 1.2, -10.67, H); add(B(0.26, 2.4, 0.06), frameM, -0.1, 1.2, -12.33, H); add(B(0.26, 0.07, 1.7), frameM, -0.1, 2.43, -11.5, H)
  // split kitchen stable door: glazed upper half and solid lower half, shown as an illustrative product detail.
  const stableDoor = group(H, -0.1, 0.04, -11.5, Math.PI / 2)
  const stableW = 1.48, stableH = 2.28
  add(B(stableW, 0.075, 0.09), frameM, 0, stableH, 0, stableDoor)
  add(B(stableW, 0.075, 0.09), frameM, 0, 0.04, 0, stableDoor)
  add(B(0.075, stableH, 0.09), frameM, -stableW / 2 + 0.04, stableH / 2, 0, stableDoor)
  add(B(0.075, stableH, 0.09), frameM, stableW / 2 - 0.04, stableH / 2, 0, stableDoor)
  add(B(stableW - 0.14, 0.075, 0.1), frameM, 0, 1.18, 0, stableDoor)
  const stableGlass = frameGlass(stableW - 0.16, 1.02, 0.045, 0.045, 1)
  stableGlass.position.set(0, 1.72, 0)
  stableDoor.add(stableGlass)
  add(B(stableW - 0.16, 0.98, 0.065), M.charcoal, 0, 0.62, -0.015, stableDoor)
  add(B(0.035, 0.32, 0.05), M.chrome, -0.55, 0.72, -0.09, stableDoor, false)

  // living room: seating facing a wide aluminium-framed sliding glass opening
  plane(5.6, 3.8, new THREE.MeshStandardMaterial({ map: T.rug, roughness: 1 }), 4.9, 0.08, -7.9, -Math.PI / 2, 0, H)
  const sofa = group(H, 4.9, 0.07, -6.4, Math.PI)
  add(RB(3.2, 0.36, 1.0, 0.06), M.fabric, 0, 0.26, 0, sofa)
  add(RB(3.2, 0.52, 0.28, 0.08), M.fabric, 0, 0.62, -0.42, sofa)
  add(RB(0.28, 0.4, 0.95, 0.06), M.fabric, -1.46, 0.45, 0.02, sofa); add(RB(0.28, 0.4, 0.95, 0.06), M.fabric, 1.46, 0.45, 0.02, sofa)
  ;[-0.95, 0, 0.95].forEach((x) => add(RB(0.9, 0.14, 0.7, 0.05), M.fabric2, x, 0.5, 0.06, sofa))
  const table = group(H, 4.9, 0.07, -8.3)
  add(RB(1.3, 0.05, 0.7, 0.02), M.timber, 0, 0.42, 0, table)
  ;[[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]].forEach(([x, z]) => add(B(0.04, 0.4, 0.04), M.black, x, 0.2, z, table))
  add(Cy(0.07, 0.06, 0.16, 12), M.pot, 0.3, 0.52, 0, table)
  plant(H, -7.2, -1.6, 1.3); plant(H, 7.2, -1.6, 1.2)
  const lamp = group(H, 7.1, 0.07, -5.6)
  add(Cy(0.18, 0.18, 0.02, 16), M.black, 0, 0.01, 0, lamp); add(Cy(0.012, 0.012, 1.5, 6), M.black, 0, 0.75, 0, lamp)
  add(Cy(0.2, 0.28, 0.3, 16), warmGlow, 0, 1.6, 0, lamp, false)
  pendant(H, 4.9, 2.35, -8.3, 0.28); pendant(H, -5.6, 2.3, -8.5, 0.24)
  const dine = group(H, -5.6, 0.07, -8.5)
  add(Cy(0.85, 0.85, 0.05, 28), M.white, 0, 0.75, 0, dine); add(Cy(0.08, 0.14, 0.72, 12), M.black, 0, 0.38, 0, dine)
  ;[0, 1, 2, 3].forEach((i) => { const a = (i * Math.PI) / 2 + 0.4; chair(H, -5.6 + Math.sin(a) * 1.2, -8.5 + Math.cos(a) * 1.2, a + Math.PI, M.fabric2) })
  // wide aluminium-framed sliding glass opening; a product-led replacement for the former TV-unit display.
  const TX = 5.0
  const livingSlider = slidingWindow(H, TX, 1.45, -9.87, 5.6, 2.62)
  add(B(5.72, 0.06, 0.2), frameM, TX, 2.8, -9.87, H, false)
  add(B(5.72, 0.06, 0.2), frameM, TX, 0.13, -9.87, H, false)
  add(B(0.035, 2.45, 0.06), M.chrome, TX, 1.42, -9.69, H, false)

  // kitchen (x -8..0, z -10..-18): back run, left run with an aluminium window, slatted island
  plane(8, 8, new THREE.MeshStandardMaterial({ map: rep(T.marble, 3, 3), roughness: 0.18, metalness: 0.05, envMap: ENV, envMapIntensity: 0.7 }), -4, 0.075, -14, -Math.PI / 2, 0, H)
  const KB = 0.075
  add(RB(8, 0.86, 0.62, 0.015), M.cab, -4, KB + 0.43, -17.69, H)
  add(B(8.06, 0.04, 0.68), M.quartz, -4, KB + 0.88, -17.66, H)
  plane(8, 0.55, tileW0(), -4, 1.25, -17.99, 0, 0, H)
  add(RB(1.8, 0.75, 0.36, 0.015), M.cab, -7.1, 1.93, -17.82, H)
  add(RB(2.4, 0.75, 0.36, 0.015), M.cab, -1.2, 1.93, -17.82, H)
  add(RB(1.6, 2.4, 0.62, 0.015), M.cab, -5.4, KB + 1.2, -17.69, H)
  ;[[1.0, 0.55], [1.7, 0.55]].forEach(([y, h]) => { add(B(0.9, h, 0.04), M.appl, -5.4, y, -17.37, H); add(B(0.7, 0.02, 0.03), M.chrome, -5.4, y + h * 0.4, -17.34, H, false) })
  add(B(0.8, 0.36, 0.04), M.appl, -5.4, 2.18, -17.37, H)
  add(RB(1.7, 0.52, 0.62, 0.015), M.cab, -3.75, 2.19, -17.69, H)
  add(RB(0.95, 1.85, 0.7, 0.02), M.appl, -3.75, KB + 0.925, -17.62, H)
  add(B(0.02, 0.9, 0.03), M.chrome, -3.4, 1.1, -17.25, H, false)
  add(B(0.5, 2.4, 0.3), M.black, -2.65, 1.28, -17.82, H); add(B(0.38, 2.2, 0.02), amberGlow, -2.65, 1.28, -17.66, H, false)
  add(B(7, 0.02, 0.04), warmGlow, -4.5, 1.54, -17.5, H, false)
  add(RB(0.62, 0.86, 6.7, 0.015), M.cab, -7.69, KB + 0.43, -13.7, H)
  add(B(0.68, 0.04, 6.76), M.quartz, -7.66, KB + 0.88, -13.7, H)
  // island
  add(RB(3.2, 0.86, 1.0, 0.02), M.slatWood, -3.6, KB + 0.43, -13.4, H)
  add(B(3.3, 0.05, 1.2), M.quartz, -3.6, KB + 0.885, -13.4, H)
  add(B(0.06, 0.94, 1.2), M.quartz, -5.22, KB + 0.47, -13.4, H)
  add(new THREE.PlaneGeometry(0.8, 0.5), M.appl, -3.6, KB + 0.912, -13.4, H, false).rotation.x = -Math.PI / 2
  ;[-4.3, -3.6, -2.9].forEach((x) => { add(Cy(0.19, 0.19, 0.05, 16), M.black, x, 0.7, -12.55, H); add(Cy(0.025, 0.025, 0.62, 8), M.chrome, x, 0.38, -12.55, H, false) })
  ;[[-6.5, -12.2], [-6.5, -15.2], [-2.0, -15.2], [-2.0, -12.2], [-4.3, -16.4]].forEach(([x, z]) => add(new THREE.CircleGeometry(0.08, 14), whiteGlow, x, FH - 0.05, z, roofH, false).rotation.x = Math.PI / 2)

  // bathroom (world x 0..8, z -10..-16; built around its own centre at x = 4)
  const Bth = group(H, 4, 0, 0)
  const tileW = new THREE.MeshStandardMaterial({ map: rep(T.tile, 3.2, 2.2), roughness: 0.3, metalness: 0.05, envMap: ENV, envMapIntensity: 0.6 })
  const tileF = new THREE.MeshStandardMaterial({ map: rep(T.tile, 2.5, 2.2), roughness: 0.25, metalness: 0.05, envMap: ENV, envMapIntensity: 0.6 })
  const tileB = new THREE.MeshStandardMaterial({ map: rep(T.timber, 3, 1), roughness: 0.6 })
  plane(8, 6, tileF, 0, 0.075, -13, -Math.PI / 2, 0, Bth)
  plane(8, FH, tileB, 0, FH / 2, -15.99, 0, 0, Bth)
  plane(0.7, FH, tileW, -3.99, FH / 2, -10.35, 0, Math.PI / 2, Bth); plane(3.7, FH, tileW, -3.99, FH / 2, -14.15, 0, Math.PI / 2, Bth); plane(1.6, 0.8, tileW, -3.99, 2.8, -11.5, 0, Math.PI / 2, Bth)
  plane(6, FH, tileW, 3.99, FH / 2, -13, 0, -Math.PI / 2, Bth)
  ;[[-2, -11.5], [2, -11.5], [-2, -14.5], [2, -14.5]].forEach(([x, z]) => add(new THREE.CircleGeometry(0.09, 16), whiteGlow, x + 4, FH - 0.05, z, roofH, false).rotation.x = Math.PI / 2)
  // shower enclosure in the right-back corner
  plane(3, 3, new THREE.MeshStandardMaterial({ map: rep(T.slate, 3, 3), roughness: 0.5 }), 2.5, 0.09, -14.5, -Math.PI / 2, 0, Bth)
  add(new THREE.CircleGeometry(0.07, 16), M.chrome, 2.5, 0.1, -14.5, Bth, false).rotation.x = -Math.PI / 2
  const fixedPane = frameGlass(1.9, 2.2, 0.05, 0.07, 1); fixedPane.position.set(1.95, 1.2, -13); Bth.add(fixedPane)
  const sidePane = frameGlass(3.0, 2.2, 0.05, 0.07, 1); sidePane.rotation.y = Math.PI / 2; sidePane.position.set(1.0, 1.2, -14.5); Bth.add(sidePane)
  const hinge = group(Bth, 2.9, 0, -13)
  const showerDoor = frameGlass(1.1, 2.2, 0.05, 0.07, 1); showerDoor.position.set(0.55, 1.2, 0); hinge.add(showerDoor)
  add(Cy(0.015, 0.015, 0.6, 8), M.chrome, 0.95, 1.1, 0.06, hinge, false)
  add(Cy(0.015, 0.015, 1.4, 8), M.chrome, 2.5, 1.7, -15.95, Bth, false)
  add(Cy(0.015, 0.015, 0.7, 8), M.chrome, 2.5, 2.4, -15.6, Bth, false).rotation.x = Math.PI / 2
  add(Cy(0.22, 0.22, 0.025, 24), M.chrome, 2.5, 2.38, -15.25, Bth, false)
  // vanity + mirror on the left wall
  add(RB(0.6, 0.5, 2.3, 0.02), M.timber, -3.68, 0.85, -14.2, Bth)
  add(RB(0.66, 0.05, 2.36, 0.02), M.white, -3.66, 1.13, -14.2, Bth)
  add(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.ceramic, -3.66, 1.2, -14.2, Bth, false).scale.set(0.26, 0.1, 0.38)
  add(Cy(0.02, 0.02, 0.3, 8), M.chrome, -3.88, 1.35, -14.2, Bth, false)
  const mirHalo = add(new THREE.CircleGeometry(0.64, 40), warmGlow, -3.97, 1.85, -14.2, Bth, false); mirHalo.rotation.y = Math.PI / 2
  const mir = add(new THREE.CircleGeometry(0.55, 40), mirrorM, -3.965, 1.85, -14.2, Bth, false); mir.rotation.y = Math.PI / 2
  // water: falling points
  const NW = lowPower ? 90 : 220
  const wGeo = new THREE.BufferGeometry()
  const wPos = new Float32Array(NW * 3), wVel = new Float32Array(NW)
  const resetDrop = (i, anyY) => {
    wPos[i * 3] = 2.5 + (rnd() - 0.5) * 0.4
    wPos[i * 3 + 1] = anyY ? 0.1 + rnd() * 2.25 : 2.34
    wPos[i * 3 + 2] = -15.25 + (rnd() - 0.5) * 0.4
    wVel[i] = 2.4 + rnd() * 1.4
  }
  for (let i = 0; i < NW; i++) resetDrop(i, true)
  wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3))
  const wMat = new THREE.PointsMaterial({ color: 0xd8efff, size: 0.045, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true })
  const water = new THREE.Points(wGeo, wMat); water.frustumCulled = false; Bth.add(water)

  // outside: garden, path lights, trees
  ;[[-14, -5, 1.3], [-12, 6, 1.1], [13, 4, 1.2], [15, -9, 1.5], [-17, -14, 1.4], [10, 22, 1], [-9, 20, 1.2], [17, 18, 1.3], [-20, 10, 1.4], [20, -2, 1.1]].forEach(([x, z, s]) => tree(H, x, z, s))
  for (let z = 3; z < 24; z += 2.2) { shrub(H, -0.9 + rnd() * 0.3, z, 0.4 + rnd() * 0.2); shrub(H, 3.4 + rnd() * 0.3, z + 0.6, 0.4 + rnd() * 0.2) }
  ;[[-0.35, 5], [2.85, 8.5], [-0.35, 13], [2.85, 17], [-0.35, 21]].forEach(([x, z]) => {
    add(Cy(0.06, 0.06, 0.55, 10), M.charcoal, x, 0.3, z, H)
    add(Cy(0.07, 0.07, 0.06, 10), orangeGlow, x, 0.6, z, H, false)
  })
  ;[-5.4, 5.4].forEach((x) => { shrub(H, x, 2.2, 0.55); shrub(H, x + (x > 0 ? 0.9 : -0.9), 2.4, 0.4) })

  // =====================================================================
  //  THE COMMERCIAL BLOCK  (local coords; front face on z = 0)
  // =====================================================================
  const Cg = new THREE.Group()
  Cg.position.x = X0
  S.add(Cg)
  const roofC = new THREE.Group()
  Cg.add(roofC)
  plane(900, 900, new THREE.MeshStandardMaterial({ color: 0x8b8e91, roughness: 1 }), 0, 0, 0, -Math.PI / 2, 0, Cg).position.x = 0
  plane(300, 6, new THREE.MeshStandardMaterial({ map: rep(T.paver, 150, 3), roughness: 0.95 }), 0, 0.03, 3, -Math.PI / 2, 0, Cg)
  add(B(300, 0.14, 0.25), M.concreteLight, 0, 0.06, 6.1, Cg)
  plane(300, 11.8, new THREE.MeshStandardMaterial({ map: rep(T.asphalt, 5, 1), roughness: 0.95 }), 0, 0.02, 12.2, -Math.PI / 2, 0, Cg)
  for (let x = -60; x < 60; x += 5) add(B(2.4, 0.01, 0.14), whiteGlow, x, 0.035, 12.2, Cg, false)
  plane(300, 6, new THREE.MeshStandardMaterial({ map: rep(T.paver, 150, 3), roughness: 0.95 }), 0, 0.03, 21, -Math.PI / 2, 0, Cg)
  // neighbours
  const cityMat = (rx, ry) => new THREE.MeshStandardMaterial({ map: rep(T.city, rx, ry), roughness: 0.8, envMap: ENV, envMapIntensity: 0.3 })
  ;[[-22, 20, 11], [-45, 26, 17], [22, 20, 14], [46, 26, 9]].forEach(([x, w, h]) => add(B(w, h, 18), cityMat(w / 4, h / 4), x, h / 2, -9, Cg))
  const rs = mulberry32(5)
  for (let i = 0; i < 26; i++) {
    const w = 6 + rs() * 12, h = 14 + rs() * 46
    add(B(w, h, 8), cityMat(w / 5, h / 6), -110 + i * 8.6 + rs() * 4, h / 2, -52 - rs() * 40, Cg, false)
  }
  // street trees and lamps
  ;[-13, 13, -22, 22].forEach((x) => tree(Cg, x, 4.8, 0.8, true))
  ;[-9.5, 9.5, -19, 19].forEach((x) => {
    add(Cy(0.07, 0.09, 5.4, 8), M.charcoal, x, 2.7, 5.2, Cg)
    add(B(1.1, 0.07, 0.1), M.charcoal, x + (x > 0 ? -0.5 : 0.5), 5.35, 5.2, Cg, false)
    add(B(0.5, 0.05, 0.22), warmGlow, x + (x > 0 ? -1.0 : 1.0), 5.3, 5.2, Cg, false)
  })
  // building shell
  const BH = 3.5
  const sideW = new THREE.MeshStandardMaterial({ map: rep(T.plaster, 6, 3), roughness: 0.9 })
  add(B(0.3, BH, 16.3), sideW, -8.15, BH / 2, -8, Cg); add(B(0.3, BH, 16.3), sideW, 8.15, BH / 2, -8, Cg)
  add(B(16.6, 0.3, 16.8), M.charcoal, 0, BH + 0.15, -8, roofC)
  plane(16, 16, M.inner, 0, BH - 0.03, -8, Math.PI / 2, 0, roofC)
  plane(16, 16, new THREE.MeshStandardMaterial({ map: rep(T.concrete, 4, 4), roughness: 0.28, metalness: 0.1, envMap: ENV, envMapIntensity: 0.7 }), 0, 0.04, -8, -Math.PI / 2, 0, Cg)
  // fascia with sign
  add(B(16.6, 1.4, 0.4), M.charcoal, 0, 4.1, -0.2, Cg)
  const sign = plane(6.4, 1.2, new THREE.MeshBasicMaterial({ map: T.sign }), -4.2, 4.1, 0.02, 0, 0, Cg)
  sign.receiveShadow = false
  add(B(16.6, 0.04, 0.06), orangeGlow, 0, 3.43, 0.04, Cg, false)
  // shopfront: left & right bays
  add(B(6.4, 0.45, 0.2), M.charcoal, -4.8, 0.22, -0.1, Cg); add(B(6.4, 0.45, 0.2), M.charcoal, 4.8, 0.22, -0.1, Cg)
  for (let i = 0; i < 3; i++) {
    const a = frameGlass(2.133, 2.95, 0.05, 0.1, 1); a.position.set(-8 + 1.0665 + i * 2.133, 1.925, -0.1); Cg.add(a)
    const b = frameGlass(2.133, 2.95, 0.05, 0.1, 1); b.position.set(1.6 + 1.0665 + i * 2.133, 1.925, -0.1); Cg.add(b)
  }
  const transom = frameGlass(3.2, 0.65, 0.05, 0.1, 2); transom.position.set(0, 3.075, -0.1); Cg.add(transom)
  add(B(3.4, 0.07, 0.24), frameM, 0, 2.77, -0.1, Cg)
  const shopL = frameGlass(1.6, 2.65, 0.06, 0.08, 1); shopL.position.set(-0.8, 1.38, -0.2); Cg.add(shopL)
  const shopR = frameGlass(1.6, 2.65, 0.06, 0.08, 1); shopR.position.set(0.8, 1.38, -0.2); Cg.add(shopR)
  add(Cy(0.015, 0.015, 0.8, 8), M.chrome, 0.7, 0, 0.05, shopL, false); add(Cy(0.015, 0.015, 0.8, 8), M.chrome, -0.7, 0, 0.05, shopR, false)
  // back wall: big window onto the skyline
  wall(Cg, -8, 8, BH, 0.3, [{ x0: -6.5, x1: 6.5, y0: 0.4, y1: 3.2 }], sideW, -16.15)
  const bigWin = frameGlass(13, 2.8, 0.08, 0.14, 5); bigWin.position.set(0, 1.8, -16.15); Cg.add(bigWin)
  // ceiling lights
  ;[-4.5, -1.5, 1.5, 4.5].forEach((x) => [-2, -6, -10, -14].forEach((z) => add(B(1.3, 0.04, 0.5), whiteGlow, x, BH - 0.07, z, roofC, false)))
  // glass partitions
  function glassWall(p, x, z, len, ry, h = 2.7) {
    const g = group(p, x, 0, z, ry)
    const n = Math.max(1, Math.round(len / 1.5)), w = len / n
    for (let i = 0; i < n; i++) { const f = frameGlass(w, h - 0.14, 0.045, 0.07, 1); f.position.set(w * (i + 0.5), 0.08 + (h - 0.14) / 2, 0); g.add(f) }
    add(B(len, 0.07, 0.09), frameM, len / 2, h - 0.035, 0, g)
    add(B(len, 0.07, 0.1), frameM, len / 2, 0.04, 0, g)
    add(Cy(0.012, 0.012, 0.7, 6), M.chrome, w * 0.92, 1.1, 0.06, g, false)
    return g
  }
  glassWall(Cg, -3.5, -4, 8, Math.PI / 2); glassWall(Cg, -8, -4, 4.5, 0); glassWall(Cg, -8, -12, 4.5, 0)
  glassWall(Cg, 3.5, -7, 8, Math.PI / 2); glassWall(Cg, 3.5, -7, 4.5, 0); glassWall(Cg, 3.5, -11, 4.5, 0)
  // meeting room
  const mt = group(Cg, -5.8, 0, -8)
  add(RB(2.6, 0.06, 1.1, 0.02), M.timber, 0, 0.74, 0, mt); add(B(0.1, 0.72, 0.8), M.black, 0, 0.36, 0, mt)
  ;[-0.9, 0, 0.9].forEach((x) => { chair(Cg, -5.8 + x, -8.95, Math.PI); chair(Cg, -5.8 + x, -7.05, 0) })
  // small offices
  ;[-9, -13].forEach((z) => {
    const d = group(Cg, 6.4, 0, z)
    add(RB(1.6, 0.05, 0.75, 0.01), M.timber, 0, 0.74, 0, d); add(B(0.05, 0.72, 0.7), M.black, -0.7, 0.36, 0, d); add(B(0.05, 0.72, 0.7), M.black, 0.7, 0.36, 0, d)
    add(B(0.55, 0.34, 0.03), M.black, 0, 1.0, -0.2, d); chair(Cg, 6.4, z + 0.9, Math.PI)
  })
  // reception, lounge, open plan
  add(RB(2.6, 1.05, 0.7, 0.03), M.timber, 5.6, 0.53, -2.2, Cg); add(RB(2.7, 0.05, 0.8, 0.02), M.white, 5.6, 1.07, -2.2, Cg)
  add(B(2.4, 0.03, 0.03), orangeGlow, 5.6, 0.1, -1.83, Cg, false)
  add(RB(2.4, 0.4, 0.9, 0.06), M.fabric, -5.6, 0.25, -1.4, Cg); add(RB(2.4, 0.5, 0.25, 0.06), M.fabric, -5.6, 0.55, -1.8, Cg)
  plant(Cg, -7.2, -0.7, 1.3); plant(Cg, 7.2, -0.7, 1.2); plant(Cg, -2.4, -15.2, 1.3); plant(Cg, 2.4, -15.2, 1.2)
  ;[-2.6, 2.6].forEach((x) => {
    const d = group(Cg, x, 0, -13.2)
    add(RB(1.6, 0.05, 0.75, 0.01), M.timber, 0, 0.74, 0, d); add(B(0.05, 0.72, 0.7), M.black, -0.7, 0.36, 0, d); add(B(0.05, 0.72, 0.7), M.black, 0.7, 0.36, 0, d)
    add(B(0.55, 0.34, 0.03), M.black, 0, 1.0, -0.2, d); chair(Cg, x, -12.2, 0)
  })
  Cg.visible = false

  // =====================================================================
  //  DETAIL: soft contact shadows, skirting, light halos, hills, cars
  // =====================================================================
  const FY = 0.082
  ;[[4.9, -6.4, 4.0, 1.7, 0.5], [4.9, -8.3, 2.0, 1.2, 0.4], [-5.6, -8.5, 3.4, 3.4, 0.35], [5.3, -9.6, 4.2, 1.0, 0.4], [-7.2, -1.6, 1, 1, 0.35], [7.2, -1.6, 1, 1, 0.35], [7.1, -5.6, 0.7, 0.7, 0.4], [-3.6, -13.4, 4.0, 1.8, 0.5]]
    .forEach(([x, z, w, d, o]) => contact(H, x, FY, z, w, d, o))
  ;[[0, -9.88, 16, 0.04], [-7.88, -5, 0.04, 10], [7.88, -5, 0.04, 10]].forEach(([x, z, w, d]) => add(B(w || 0.04, 0.13, d || 0.04), M.white, x, 0.14, z, H, false))
  ;[[5.6, -2.2, 3.6, 1.6, 0.45], [-5.6, -1.4, 3.2, 1.6, 0.45], [-5.8, -8, 3.4, 2.0, 0.4], [6.4, -9, 2.4, 1.5, 0.35], [6.4, -13, 2.4, 1.5, 0.35], [-2.6, -13.2, 2.4, 1.5, 0.35], [2.6, -13.2, 2.4, 1.5, 0.35]]
    .forEach(([x, z, w, d, o]) => contact(Cg, x, 0.06, z, w, d, o))
  ;[-1, 1].forEach((sd) => add(B(0.04, 0.13, 16), M.charcoal, sd * 7.88, 0.12, -8, Cg, false))

  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  })()
  const halos = []
  const halo = (p, x, y, z, size, hex, lo, hi) => {
    const m = new THREE.SpriteMaterial({ map: haloTex, color: hex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(size, size, 1); p.add(sp)
    halos.push({ m, lo, hi })
  }
  ;[[-0.35, 5], [2.85, 8.5], [-0.35, 13], [2.85, 17], [-0.35, 21]].forEach(([x, z]) => halo(H, x, 0.65, z, 1.2, 0xff8a3a, 0.1, 0.8))
  ;[-3, 0.2, 3.4].forEach((x) => halo(H, x, 3.05, 2.2, 3.6, 0xff8a3a, 0.12, 0.7))
  halo(H, 4.9, 2.3, -8.3, 1.6, 0xffc27a, 0.08, 0.6); halo(H, -5.6, 2.25, -8.5, 1.5, 0xffc27a, 0.08, 0.6); halo(H, 7.1, 1.6, -5.6, 1.5, 0xffc27a, 0.08, 0.6); halo(H, 5, 1.7, -9.7, 4.5, 0xcfe4ff, 0.06, 0.45)
  ;[-8.5, 8.5, -18, 18].forEach((x) => halo(Cg, x > 0 ? x - 1 : x + 1, 5.3, 5.2, 3.4, 0xffd9a0, 0.05, 0.7))

  const hillM = new THREE.MeshStandardMaterial({ color: 0x6f8a5c, roughness: 1, metalness: 0 })
  ;[[-180, -120, 90, 16], [40, -270, 150, 26], [230, -90, 100, 16], [-270, 60, 110, 20], [170, 210, 120, 14], [-90, 240, 90, 12], [-150, 190, 80, 10]]
    .forEach(([x, z, r, h]) => add(new THREE.SphereGeometry(1, 28, 12), hillM, x, 0, z, H, false).scale.set(r, h, r * 0.7))

  const redGlow = glow(0xff2a1a, 0.7, 1.4)
  function car(p, x, z, ry, hex) {
    const g = group(p, x, 0, z, ry)
    const paint = mat(hex, 0.7, 0.28, 1.2), cg = mat(0x0f151c, 0.9, 0.08, 1.3)
    add(RB(4.3, 0.62, 1.8, 0.16), paint, 0, 0.62, 0, g)
    add(RB(2.3, 0.56, 1.56, 0.22), cg, -0.25, 1.18, 0, g)
    ;[[1.4, 0.8], [1.4, -0.8], [-1.4, 0.8], [-1.4, -0.8]].forEach(([wx, wz]) => { add(Cy(0.34, 0.34, 0.26, 16), M.black, wx, 0.34, wz, g).rotation.x = Math.PI / 2 })
    ;[0.55, -0.55].forEach((wz) => { add(B(0.05, 0.12, 0.4), whiteGlow, 2.16, 0.72, wz, g, false); add(B(0.05, 0.12, 0.4), redGlow, -2.16, 0.74, wz, g, false) })
    contact(p, x, 0.025, z, 6, 3, 0.5)
  }
  ;[[-14, 8.4, 0, 0xb8bcc2], [9, 8.4, 0, 0x20252b], [-3, 16, Math.PI, 0x8a2b1f], [17, 16, Math.PI, 0xdfe2e5]].forEach(([x, z, ry, c]) => car(Cg, x, z, ry, c))

  // =====================================================================
  //  LIGHTS
  // =====================================================================
  const hemi = new THREE.HemisphereLight(0xa8bddc, 0x4a4234, 0.5)
  const key = new THREE.DirectionalLight(0xfff1de, 1.2)
  key.castShadow = !mobile
  if (!lowPower) {
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 160 })
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03
  }
  S.add(hemi, key, key.target)
  const ptLiving = new THREE.PointLight(0xffd9a6, 1, 17); ptLiving.position.set(0, 2.7, -5)
  const ptBath = new THREE.PointLight(0xffe1b8, 1, 9); ptBath.position.set(4, 2.8, -13)
  const ptKitchen = new THREE.PointLight(0xfff0dc, 1, 13); ptKitchen.position.set(-4, 2.8, -13.5)
  const ptOff1 = new THREE.PointLight(0xfff0dc, 1, 15); ptOff1.position.set(X0, 3.1, -4)
  const ptOff2 = new THREE.PointLight(0xfff0dc, 1, 15); ptOff2.position.set(X0, 3.1, -11)
  S.add(ptLiving, ptBath, ptKitchen, ptOff1, ptOff2)

  // ---------- state & controls ----------
  const ovr = { door: null, water: null, shop: null }
  const hsList = (ui.hotspots || []).map((h) => ({ ...h, def: HS.find((d) => d.id === h.id) })).filter((h) => h.def)
  let ox = 0, oy = 0, tx = 0, ty = 0, down = false, lx = 0, ly = 0
  on(canvas, 'pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; down = true; lx = e.clientX; ly = e.clientY })
  on(window, 'pointerup', () => { down = false; if (matchMedia('(pointer:coarse)').matches) { tx = 0; ty = 0 } })
  on(window, 'pointermove', (e) => {
    if (e.pointerType === 'mouse') { tx = ((e.clientX / innerWidth) - 0.5) * -0.22; ty = ((e.clientY / innerHeight) - 0.5) * -0.1 }
    else if (down) { tx = clamp(tx + (e.clientX - lx) * 0.004, -0.35, 0.35); ty = clamp(ty + (e.clientY - ly) * 0.002, -0.15, 0.15); lx = e.clientX; ly = e.clientY }
  })
  function size() {
    const w = innerWidth, h = innerHeight
    R.setSize(w, h, false)
    C.aspect = w / h
    C.fov = C.aspect >= 1 ? 42 : Math.min(80, 42 + (1 / C.aspect - 1) * 34)
    C.updateProjectionMatrix()
  }
  on(window, 'resize', size); size()

  // ---------- per-frame helpers ----------
  const tmpV = new THREE.Vector3(), tgtV = new THREE.Vector3(), dirV = new THREE.Vector3()
  const skyVals = new Array(SKY[0].v.length)
  function skyAt(p) {
    let i = 0
    while (i < SKY.length - 2 && p > SKY[i + 1].p) i++
    const a = SKY[i], b = SKY[i + 1], t = smooth(a.p, b.p, p)
    for (let n = 0; n < skyVals.length; n++) skyVals[n] = lerp(a.v[n], b.v[n], t)
    return skyVals
  }
  const cam = new Array(6)
  function camAt(p) {
    const shot = SHOTS.find((s) => p <= s.end) || SHOTS[SHOTS.length - 1]
    const k = shot.k
    const pp = clamp(p, k[0][0], k[k.length - 1][0])
    let i = 0
    while (i < k.length - 2 && pp > k[i + 1][0]) i++
    const u = (pp - k[i][0]) / (k[i + 1][0] - k[i][0])
    const g = (j) => { const e = k[clamp(j, 0, k.length - 1)]; return e[1].concat(e[2]) }
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2)
    for (let n = 0; n < 6; n++) {
      cam[n] = 0.5 * (2 * p1[n] + (-p0[n] + p2[n]) * u + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * u * u + (-p0[n] + 3 * p1[n] - 3 * p2[n] + p3[n]) * u * u * u)
    }
    return cam
  }
  const pick = (o, auto) => (o === null || o === undefined ? auto : o ? 1 : 0)

  let sp = 0, t0 = null, last = 0, chapter = -1, hsActive = false
  let running = false, active = true, disposed = false, resetDelta = true
  function startLoop() {
    if (running || disposed || !active || document.hidden) return
    running = true
    resetDelta = true
    raf = requestAnimationFrame(frame)
  }
  function stopLoop() {
    if (!running) return
    cancelAnimationFrame(raf)
    raf = 0
    running = false
  }
  function onVisibilityChange() {
    if (document.hidden) stopLoop()
    else startLoop()
  }
  on(document, 'visibilitychange', onVisibilityChange)
  on(canvas, 'webglcontextlost', (event) => {
    event.preventDefault()
    stopLoop()
    ui.onNoGL && ui.onNoGL()
  })

  function frame(tms) {
    if (!running || disposed || !active || document.hidden) { stopLoop(); return }
    raf = requestAnimationFrame(frame)
    const t = tms * 0.001
    if (t0 === null) { t0 = t; last = t }
    if (resetDelta) { last = t; resetDelta = false }
    const el = t - t0, dt = Math.min(0.05, Math.max(0, t - last)); last = t
    if (el > 0.9 && ui.load) ui.load.classList.add('off')

    const max = ui.story.offsetHeight - innerHeight
    const p = max > 0 ? clamp(scrollY / max) : 0
    sp += (p - sp) * (calm ? 1 : 1 - Math.exp(-dt * 6))
    const q = sp

    // the world is one place; only hide what is far away
    H.visible = q < 0.6 || q > 0.85
    Cg.visible = q > 0.53 && q < 0.93
    // roofs lift off for the aerial moves, and the house roof settles back down at the end
    const liftH = q < 0.52 ? smooth(0.475, 0.515, q) * 90 : q < 0.88 ? 90 : (1 - smooth(0.89, 0.935, q)) * 90
    roofH.position.y = liftH; roofH.visible = liftH < 85
    const liftC = smooth(0.83, 0.862, q) * 90
    roofC.position.y = liftC; roofC.visible = liftC < 85

    // sky and sun
    const s = skyAt(q), night = s[14]
    skyMat.uniforms.top.value.setRGB(s[0], s[1], s[2])
    skyMat.uniforms.hor.value.setRGB(s[3], s[4], s[5])
    skyMat.uniforms.sunCol.value.setRGB(s[6], s[7], s[8])
    skyMat.uniforms.time.value = t
    skyMat.uniforms.dark.value = 1 - night
    dirV.set(s[9], s[10], s[11]).normalize()
    skyMat.uniforms.sunDir.value.copy(dirV)
    S.fog.color.setRGB(s[3], s[4], s[5])
    key.color.setRGB(Math.min(1, s[6] + 0.05), s[7], s[8])
    const fade = calm ? 1 : 1 - Math.pow(1 - Math.min(1, el / 2.6), 3)
    key.intensity = s[12]
    hemi.intensity = s[13] * 0.85
    R.toneMappingExposure = 0.22 + 0.78 * fade
    const mixX = q < 0.7 ? smooth(0.53, 0.59, q) : 1 - smooth(0.86, 0.91, q)
    tgtV.set(X0 * mixX, 0, -7)
    key.target.position.copy(tgtV)
    key.position.copy(tgtV).addScaledVector(dirV, 70)
    glows.forEach((g) => g.m.color.copy(g.c).multiplyScalar(lerp(g.lo, g.hi, night)))
    halos.forEach((h) => { h.m.opacity = lerp(h.lo, h.hi, night) })
    darkGlassM.emissive.setRGB(1, 0.62, 0.3).multiplyScalar(night * 0.5)

    // interior lights follow the camera
    const inHouse = q < 0.56 || q > 0.9
    const lv = lerp(0.8, 1.4, night) * fade
    ptLiving.intensity = inHouse ? lv : 0
    ptKitchen.intensity = inHouse ? lv * smooth(0.3, 0.38, q) * (q < 0.56 ? 1 : 0) + (q > 0.9 ? lv * 0.6 : 0) : 0
    ptBath.intensity = q < 0.56 ? 1.0 * fade * smooth(0.42, 0.46, q) : 0
    ptOff1.intensity = ptOff2.intensity = q > 0.55 && q < 0.9 ? 0.95 : 0

    // doors and shower
    const houseOpen = q < 0.5 ? smooth(0.07, 0.125, q) : smooth(0.95, 0.99, q)
    doorMove.position.x = 1.25 - 2.5 * houseOpen
    shopAmt += (pick(ovr.shop, smooth(0.665, 0.705, q)) - shopAmt) * (calm ? 1 : 1 - Math.exp(-dt * 5))
    shopL.position.x = -0.8 - 1.6 * shopAmt
    shopR.position.x = 0.8 + 1.6 * shopAmt
    doorAmt += (pick(ovr.door, smooth(0.475, 0.5, q) * 0.6) - doorAmt) * (calm ? 1 : 1 - Math.exp(-dt * 4))
    hinge.rotation.y = -doorAmt * 1.35
    const wTarget = q < 0.56 ? pick(ovr.water, smooth(0.455, 0.475, q)) : 0
    waterAmt += (wTarget - waterAmt) * (1 - Math.exp(-dt * 4))
    wMat.opacity = 0.8 * waterAmt
    water.visible = waterAmt > 0.02 && H.visible
    if (water.visible) {
      for (let i = 0; i < NW; i++) {
        wPos[i * 3 + 1] -= wVel[i] * dt
        if (wPos[i * 3 + 1] < 0.1) resetDrop(i, false)
      }
      wGeo.attributes.position.needsUpdate = true
    }

    // camera
    const c = camAt(q)
    ox += (tx - ox) * (calm ? 0 : 0.06); oy += (ty - oy) * (calm ? 0 : 0.06)
    const amp = calm ? 0 : 1
    const sway = amp * Math.sin(t * 0.4) * 0.03
    C.position.set(c[0] + sway, Math.max(1.45, c[1]) + Math.sin(t * 0.3) * amp * 0.012, c[2]) // never dips below eye level
    tgtV.set(c[3], c[4], c[5])
    dirV.copy(tgtV).sub(C.position)
    const len = dirV.length(), ca = Math.cos(ox), sa = Math.sin(ox)
    tgtV.set(C.position.x + dirV.x * ca + dirV.z * sa, C.position.y + dirV.y + oy * len, C.position.z - dirV.x * sa + dirV.z * ca)
    C.lookAt(tgtV)
    C.updateMatrixWorld()
    dome.position.copy(C.position)

    // UI: letterbox, captions, hotspots
    const bh = (1 - smooth(0, 0.07, q)) * 4
    ui.lbs && ui.lbs.forEach((b) => { b.style.height = bh + 'svh' })
    const ci = Math.min(CHAPTERS - 1, Math.floor(q * CHAPTERS))
    if (ci !== chapter) { chapter = ci; ui.onChapter && ui.onChapter(ci) }
    ui.caps && ui.caps.forEach((el2, i) => {
      const a = i / CHAPTERS, b = (i + 1) / CHAPTERS
      const vIn = i === 0 ? 1 : smooth(a + 0.012, a + 0.04, q)
      const vOut = i === CHAPTERS - 1 ? 1 : 1 - smooth(b - 0.04, b - 0.012, q)
      const v = vIn * vOut * (i === 0 ? fade : 1)
      el2.style.opacity = v
      el2.style.visibility = v > 0.01 ? 'visible' : 'hidden'
      el2.style.transform = `translateY(${(1 - v) * 14}px)`
    })
    let any = false
    hsList.forEach((h) => {
      const d = h.def
      let a = smooth(d.p0, d.p0 + 0.012, q) * (1 - smooth(d.p1 - 0.012, d.p1, q))
      if (a > 0) {
        tmpV.set(d.pos[0], d.pos[1], d.pos[2]).project(C)
        if (tmpV.z > 1) a = 0
        h.el.style.transform = `translate3d(${(tmpV.x * 0.5 + 0.5) * innerWidth}px,${(-tmpV.y * 0.5 + 0.5) * innerHeight}px,0) translate(-50%,-50%)`
      }
      if (a > 0 || h.shown) { h.el.style.opacity = a; h.el.style.pointerEvents = a > 0.5 ? 'auto' : 'none'; h.shown = a > 0 }
      if (a > 0) any = true
    })
    if (any !== hsActive) { hsActive = any; ui.onHotspotsVisible && ui.onHotspotsVisible(any) }

    R.render(S, C)
  }
  let shopAmt = 0, doorAmt = 0, waterAmt = 0
  startLoop()

  return {
    setActive(value) { active = !!value; if (active) startLoop(); else stopLoop() },
    setFinish(name) {
      const f = FINISHES[name]
      if (!f) return
      frameM.color.setHex(f.hex)
      frameM.roughness = f.rough
      frameM.metalness = name === 'Silver' ? 0.8 : 0.3
      frameM.envMapIntensity = name === 'Silver' ? 1 : 0.35
    },
    setOverride(key, val) { ovr[key] = val },
    dispose() {
      disposed = true
      stopLoop()
      offs.forEach((f) => f())
      const geometries = new Set()
      const materials = new Set()
      const textures = new Set()
      S.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry)
        const objectMaterials = Array.isArray(object.material) ? object.material : [object.material]
        objectMaterials.forEach((material) => {
          if (!material) return
          materials.add(material)
          Object.values(material).forEach((value) => {
            if (value && value.isTexture && value !== ENV) textures.add(value)
          })
          if (material.uniforms) {
            Object.values(material.uniforms).forEach((uniform) => {
              const value = uniform && uniform.value
              if (value && value.isTexture && value !== ENV) textures.add(value)
            })
          }
        })
      })
      geometries.forEach((geometry) => geometry.dispose())
      materials.forEach((material) => material.dispose())
      Object.values(T).forEach((texture) => { if (texture && texture.isTexture) textures.add(texture) })
      textures.forEach((texture) => texture.dispose())
      envRenderTarget.dispose()
      R.dispose()
    },
  }
}
