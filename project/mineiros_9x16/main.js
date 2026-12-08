import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ============================================================================
// Seeded PRNG (deterministic frames, zero flicker across Playwright captures)
// ============================================================================
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// ============================================================================
// Setup Stage, Capture Mode & Procedural Watercolor Paper Overlay
// ============================================================================
const params = new URLSearchParams(window.location.search);
const CAPTURE_MODE = params.get('capture') === '1';
if (CAPTURE_MODE) document.body.classList.add('capture-mode');

const stageEl = document.getElementById('stage');
const canvas = document.getElementById('webgl-canvas');
const paperCanvas = document.getElementById('paper-overlay');

function paintWatercolorPaper() {
  const w = 360, h = 640;
  paperCanvas.width = w;
  paperCanvas.height = h;
  const ctx = paperCanvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const rng = mulberry32(1938);
  for (let i = 0; i < img.data.length; i += 4) {
    const grain = 215 + Math.floor((rng() - 0.5) * 46);
    img.data[i] = grain;
    img.data[i + 1] = grain - 4;
    img.data[i + 2] = grain - 10;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // Subtle watercolor washes
  for (let k = 0; k < 18; k++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rad = 50 + rng() * 140;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, k % 2 === 0 ? 'rgba(220, 195, 175, 0.14)' : 'rgba(175, 165, 205, 0.12)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}
paintWatercolorPaper();

// ============================================================================
// Renderer, Composer (MSAA + UnrealBloom + ACESFilmic OutputPass)
// ============================================================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x4c3b6e, 0.012);

const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.1, 220);

const getStageSize = () => {
  const r = stageEl.getBoundingClientRect();
  return { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
};
const initialSize = getStageSize();
renderer.setPixelRatio(CAPTURE_MODE ? 1 : Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(initialSize.w, initialSize.h, false);

const FAST_MODE = params.get('fast') === '1';
const renderTarget = new THREE.WebGLRenderTarget(initialSize.w, initialSize.h, {
  type: THREE.HalfFloatType,
  samples: FAST_MODE ? 0 : (CAPTURE_MODE ? 4 : 2),
});
const composer = new EffectComposer(renderer, renderTarget);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(FAST_MODE ? Math.round(initialSize.w / 2) : initialSize.w, FAST_MODE ? Math.round(initialSize.h / 2) : initialSize.h),
  0.42,
  0.45,
  0.96
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function handleResize() {
  const { w, h } = getStageSize();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
}
window.addEventListener('resize', handleResize);

// ============================================================================
// Shared Storybook Cel-Shaded Materials & Inverted-Hull Ink Outline Helper
// ============================================================================
function createToonGradient() {
  const data = new Uint8Array([58, 58, 58, 255, 132, 132, 132, 255, 206, 206, 206, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
const TOON_GRADIENT = createToonGradient();

const INK_MATERIAL = new THREE.MeshBasicMaterial({
  color: 0x261f34,
  side: THREE.BackSide,
});

function toonMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: TOON_GRADIENT,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    side: opts.side ?? THREE.FrontSide,
  });
}

function emissiveMat(color, intensity = 2.0, opacity = 1.0) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
    metalness: 0.0,
    transparent: opacity < 1.0,
    opacity,
  });
}

function addOutlined(parent, geometry, material, outlineScale = 1.045) {
  const mesh = new THREE.Mesh(geometry, material);
  if (outlineScale > 1.0) {
    const outline = new THREE.Mesh(geometry, INK_MATERIAL);
    outline.scale.setScalar(outlineScale);
    mesh.add(outline);
  }
  parent.add(mesh);
  return mesh;
}

// ============================================================================
// Global Lighting & Animated Storybook Sky Dome (GLSL Gradient + Stars)
// ============================================================================
const hemiLight = new THREE.HemisphereLight(0xfde6c4, 0x3b2c52, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffdfb0, 1.9);
sunLight.position.set(12, 18, 10);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x9a84c9, 0.55);
fillLight.position.set(-14, 6, -8);
scene.add(fillLight);

const heroPointLight = new THREE.PointLight(0xffcf6e, 0, 26, 1.5);
scene.add(heroPointLight);

const skyUniforms = {
  uTopColor: { value: new THREE.Color(0x4c3b6e) },
  uMidColor: { value: new THREE.Color(0xb56576) },
  uBotColor: { value: new THREE.Color(0xf4c095) },
  uSunDir: { value: new THREE.Vector3(0.25, 0.22, -0.9).normalize() },
  uSunColor: { value: new THREE.Color(0xffe6a3) },
  uSunStrength: { value: 0.55 },
  uStarOpacity: { value: 0.0 },
  uTime: { value: 0.0 },
};

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(140, 32, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBotColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunStrength;
      uniform float uStarOpacity;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uBotColor, uMidColor, smoothstep(0.32, 0.62, h));
        col = mix(col, uTopColor, smoothstep(0.58, 0.92, h));

        // Soft painterly sun/moon halo
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 10.0) * 0.42 * uSunStrength;
        col += uSunColor * smoothstep(0.992, 0.998, sunDot) * 0.85 * uSunStrength;

        // Subtle starry sky in night acts
        if (uStarOpacity > 0.01 && d.y > 0.04) {
          vec2 uv = d.xz / (d.y + 0.35) * 42.0;
          vec2 cell = floor(uv);
          vec2 f = fract(uv) - 0.5;
          float rnd = hash(cell);
          if (rnd > 0.93) {
            float dist = length(f);
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 50.0);
            float star = smoothstep(0.18, 0.02, dist) * twinkle * uStarOpacity;
            col += vec3(1.0, 0.96, 0.84) * star;
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
);
scene.add(skyDome);

// ============================================================================
// Reusable Stylized Prop Builders (Cerrado Trees, Pioneer Figures, Houses, etc.)
// ============================================================================
function createIpeTree(seed = 1, blossomColor = 0xffcf48) {
  const rng = mulberry32(seed);
  const g = new THREE.Group();
  const trunkMat = toonMat(0x5c4338);
  const crownMat = toonMat(blossomColor, { emissive: blossomColor, emissiveIntensity: 0.14 });

  const trunk = addOutlined(g, new THREE.CylinderGeometry(0.14, 0.28, 2.5, 7), trunkMat, 1.08);
  trunk.position.y = 1.2;
  trunk.rotation.z = (rng() - 0.5) * 0.18;

  // Twisted Cerrado branches + painterly blossom clusters
  const offsets = [
    [0, 2.75, 0, 1.05],
    [-0.85, 2.45, 0.25, 0.78],
    [0.82, 2.55, -0.2, 0.82],
    [0.15, 3.35, 0.2, 0.72],
    [-0.45, 3.05, -0.35, 0.65],
  ];
  for (const [x, y, z, r] of offsets) {
    const puff = addOutlined(g, new THREE.IcosahedronGeometry(r, 1), crownMat, 1.055);
    puff.position.set(x, y, z);
    puff.scale.set(1.15, 0.78, 1.0);
  }
  return g;
}

function createPioneerFigure(cloakColor = 0x4b425c, hasLantern = false) {
  const g = new THREE.Group();
  const bodyMat = toonMat(cloakColor);
  const headMat = toonMat(0xe8c4a2);
  const hatMat = toonMat(0x52392d);

  // Stylized storybook cone cloak (charming proportions matching Brilhante's silhouette language)
  const cloak = addOutlined(g, new THREE.ConeGeometry(0.42, 1.35, 10), bodyMat, 1.06);
  cloak.position.y = 0.72;

  const head = addOutlined(g, new THREE.SphereGeometry(0.24, 12, 10), headMat, 1.08);
  head.position.y = 1.56;

  // Wide-brim tropeiro hat
  const brim = addOutlined(g, new THREE.CylinderGeometry(0.48, 0.5, 0.05, 14), hatMat, 1.05);
  brim.position.y = 1.72;
  const crown = addOutlined(g, new THREE.CylinderGeometry(0.22, 0.28, 0.24, 10), hatMat, 1.06);
  crown.position.y = 1.85;

  if (hasLantern) {
    const arm = addOutlined(g, new THREE.CylinderGeometry(0.06, 0.07, 0.52, 7), bodyMat, 1.07);
    arm.position.set(0.32, 1.12, 0.14);
    arm.rotation.z = -1.05;
    arm.rotation.x = 0.25;

    // Glowing glass lantern with inner golden filament (homage to Brilhante!)
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(0.56, 0.96, 0.24);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.24, 10),
      emissiveMat(0xffd66e, 1.85, 0.94)
    );
    const cap = addOutlined(lanternGroup, new THREE.ConeGeometry(0.15, 0.1, 8), hatMat, 1.08);
    cap.position.y = 0.16;
    const base = addOutlined(lanternGroup, new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8), hatMat, 1.08);
    base.position.y = -0.13;
    lanternGroup.add(glass);
    g.add(lanternGroup);
    g.userData.lantern = lanternGroup;
  }
  return g;
}

function createSoftParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.38, 'rgba(255,255,255,0.82)');
  grad.addColorStop(0.75, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const SOFT_PARTICLE_TEX = createSoftParticleTexture();

function createOxCart() {
  const g = new THREE.Group();
  const woodMat = toonMat(0x7c5338);
  const canvasMat = toonMat(0xf4e8d1);
  const wheelMat = toonMat(0x523524);

  // Cart bed
  const bed = addOutlined(g, new THREE.BoxGeometry(2.4, 0.22, 1.35), woodMat, 1.04);
  bed.position.y = 0.85;

  // Arched cloth canopy
  const canopy = addOutlined(g, new THREE.CylinderGeometry(0.75, 0.78, 2.25, 12, 1, false, 0, Math.PI), canvasMat, 1.03);
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 1.02, 0);

  // Two large wooden spoked wheels
  const wheels = [];
  for (const wz of [-0.74, 0.74]) {
    const wg = new THREE.Group();
    wg.position.set(0, 0.72, wz);
    const rim = addOutlined(wg, new THREE.TorusGeometry(0.68, 0.07, 8, 16), wheelMat, 1.06);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.05), woodMat);
      spoke.rotation.z = (s * Math.PI) / 4;
      wg.add(spoke);
    }
    wg.add(rim);
    g.add(wg);
    wheels.push(wg);
  }

  // Hanging warm lantern on front of cart
  const cartLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    emissiveMat(0xffd76e, 3.0)
  );
  cartLantern.position.set(1.25, 1.12, 0.55);
  g.add(cartLantern);

  // Stylized ox pair pulling cart (minimalist cel-shaded silhouettes)
  const oxMat = toonMat(0x9b7e65);
  for (const oz of [-0.36, 0.36]) {
    const ox = new THREE.Group();
    ox.position.set(2.35, 0, oz);
    const torso = addOutlined(ox, new THREE.BoxGeometry(1.1, 0.62, 0.45), oxMat, 1.05);
    torso.position.y = 0.85;
    const head = addOutlined(ox, new THREE.BoxGeometry(0.36, 0.34, 0.3), oxMat, 1.06);
    head.position.set(0.66, 1.02, 0);
    for (const lx of [-0.35, 0.35]) {
      for (const lz of [-0.14, 0.14]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.62, 6), oxMat);
        leg.position.set(lx, 0.31, lz);
        ox.add(leg);
      }
    }
    g.add(ox);
  }
  const yoke = addOutlined(g, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), woodMat, 1.06);
  yoke.rotation.z = Math.PI / 2;
  yoke.position.set(1.55, 0.9, 0);

  g.userData.wheels = wheels;
  return g;
}

function createColonialHouse(w = 1.1, h = 0.85, d = 0.95, wallColor = 0xf4ead8, roofColor = 0xb85d43) {
  const g = new THREE.Group();
  const body = addOutlined(g, new THREE.BoxGeometry(w, h, d), toonMat(wallColor), 1.045);
  body.position.y = h / 2;

  const roof = addOutlined(g, new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.68, 4), toonMat(roofColor), 1.04);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + h * 0.32;

  const winMat = emissiveMat(0xffdf85, 2.2);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.24, h * 0.32), winMat);
  win.position.set(0, h * 0.52, d / 2 + 0.015);
  g.add(win);

  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.24, h * 0.32), winMat);
  win2.rotation.y = Math.PI / 2;
  win2.position.set(w / 2 + 0.015, h * 0.52, 0);
  g.add(win2);

  g.userData.winMat = winMat;
  return g;
}

function createFloatingParticles(count, spreadX, spreadY, spreadZ, color, size = 0.14, seed = 42) {
  const rng = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * spreadX;
    positions[i * 3 + 1] = rng() * spreadY;
    positions[i * 3 + 2] = (rng() - 0.5) * spreadZ;
    phases[i] = rng() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size: size * 1.45,
    map: SOFT_PARTICLE_TEX,
    transparent: true,
    opacity: 0.92,
    alphaTest: 0.01,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData = { basePos: positions.slice(), phases };
  return pts;
}

function animateParticles(pts, t, riseSpeed = 0.35, sway = 0.25, maxY = 8.0) {
  const pos = pts.geometry.attributes.position;
  const { basePos, phases } = pts.userData;
  for (let i = 0; i < phases.length; i++) {
    const ph = phases[i];
    const x = basePos[i * 3] + Math.sin(t * 0.9 + ph) * sway;
    const y = ((basePos[i * 3 + 1] + t * riseSpeed) % maxY + maxY) % maxY;
    const z = basePos[i * 3 + 2] + Math.cos(t * 0.7 + ph) * sway;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
}

// ============================================================================
// Build All 12 Stylized 3D Scene Groups (S01–S12)
// ============================================================================
const sceneGroups = {};
function makeGroup(id) {
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);
  sceneGroups[id] = g;
  return g;
}

// ---------- S01: Amanhecer na Serra dos Caiapós ----------
const gS01 = makeGroup('S01');
{
  const ground = addOutlined(gS01, new THREE.CylinderGeometry(28, 32, 2, 24), toonMat(0x7c8c64), 1.0);
  ground.position.y = -1.0;

  // Layered Serra dos Caiapós pastel plateaus
  const ridges = [
    [-4.5, 1.6, -14, 7.5, 3.6, 5, 0x6b5c82],
    [4.2, 2.3, -18, 9.0, 5.0, 6, 0x5c4d73],
    [0, 1.1, -9, 6.2, 2.4, 4, 0x86748e],
  ];
  for (const [x, y, z, sx, sy, sz, c] of ridges) {
    const m = addOutlined(gS01, new THREE.CylinderGeometry(sx * 0.55, sx, sy, 8), toonMat(c), 1.03);
    m.position.set(x, y, z);
  }

  // Hero Ipê-Amarelo tree (scale ruler & Cerrado emblem)
  const ipe = createIpeTree(101, 0xffd152);
  ipe.position.set(-1.3, 0, -2.5);
  ipe.scale.setScalar(1.25);
  gS01.add(ipe);

  const ipe2 = createIpeTree(202, 0xf2a65a);
  ipe2.position.set(2.8, 0, -5.8);
  ipe2.scale.setScalar(0.95);
  gS01.add(ipe2);

  // Foreground Cerrado grass blades for vertical parallax
  const rng = mulberry32(1001);
  const grassMat = toonMat(0xcfa85f);
  for (let i = 0; i < 28; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.1 + rng() * 0.8, 4), grassMat);
    blade.position.set((rng() - 0.5) * 7, 0.35, 1.5 + rng() * 3.5);
    blade.rotation.z = (rng() - 0.5) * 0.35;
    gS01.add(blade);
  }

  // Golden morning petals
  const petals = createFloatingParticles(75, 10, 7, 10, 0xffe484, 0.16, 11);
  gS01.add(petals);
  gS01.userData.petals = petals;
}

// ---------- S02: A Travessia de 1873 (Carrijo de Rezende) ----------
const gS02 = makeGroup('S02');
{
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 22), toonMat(0x7c5a4f));
  road.rotation.x = -Math.PI / 2;
  gS02.add(road);

  // Distant silhouettes of Serra hills
  for (let i = -3; i <= 3; i++) {
    const hill = addOutlined(gS02, new THREE.ConeGeometry(5.5, 4.2 + (i % 2) * 1.4, 7), toonMat(0x4b3863), 1.03);
    hill.position.set(i * 6.5, 1.8, -11 - Math.abs(i));
  }

  const caravan = new THREE.Group();
  const cart = createOxCart();
  cart.position.set(-0.6, 0, 0);
  caravan.add(cart);

  const lead = createPioneerFigure(0x3f3654, true);
  lead.position.set(3.4, 0, 0.45);
  caravan.add(lead);

  const companion = createPioneerFigure(0x5b425c, false);
  companion.position.set(2.55, 0, -0.75);
  companion.scale.setScalar(0.92);
  caravan.add(companion);

  const child = createPioneerFigure(0x6e4e60, true);
  child.position.set(-2.3, 0, 0.4);
  child.scale.setScalar(0.75);
  caravan.add(child);

  gS02.add(caravan);

  // Foreground silhouettes for tracking parallax
  const rng = mulberry32(202);
  for (let i = 0; i < 24; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.4 + rng() * 0.9, 5), toonMat(0x2a1f38));
    tuft.position.set(-14 + i * 1.4, 0.6, 4.0 + (rng() - 0.5) * 1.2);
    gS02.add(tuft);
  }

  const dust = createFloatingParticles(60, 14, 5, 6, 0xffd180, 0.12, 22);
  gS02.add(dust);
  gS02.userData = { caravan, cart, dust };
}

// ---------- S03: Os Pioneiros & Ícones Flutuantes ----------
const gS03 = makeGroup('S03');
{
  const hill = addOutlined(gS03, new THREE.SphereGeometry(7, 16, 12), toonMat(0x5a4761), 1.02);
  hill.scale.set(1.4, 0.35, 1.2);
  hill.position.y = -2.3;

  const hero = createPioneerFigure(0x3c3252, true);
  hero.scale.setScalar(1.75);
  hero.position.set(-0.2, 0, 0);
  hero.rotation.y = 0.25;
  gS03.add(hero);

  // Glowing floating bokeh orbs behind pioneer
  const orbs = createFloatingParticles(55, 8, 8, 6, 0xffdf8a, 0.22, 33);
  gS03.add(orbs);
  gS03.userData = { hero, orbs };
}

// ---------- S04: Noite no Sertão (Fogueira) ----------
const gS04 = makeGroup('S04');
{
  const ground = new THREE.Mesh(new THREE.CircleGeometry(18, 24), toonMat(0x262947));
  ground.rotation.x = -Math.PI / 2;
  gS04.add(ground);

  // Campfire logs + stone ring
  const logMat = toonMat(0x4f3428);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const log = addOutlined(gS04, new THREE.CylinderGeometry(0.1, 0.12, 1.2, 6), logMat, 1.06);
    log.position.set(Math.cos(a) * 0.25, 0.16, Math.sin(a) * 0.25);
    log.rotation.z = Math.PI / 2 - 0.35;
    log.rotation.y = a;
  }

  // Stylized glowing flames
  const flames = [];
  const fColors = [0xff7b29, 0xffb833, 0xfff0a6];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.36 - i * 0.08, 1.15 - i * 0.18, 7),
      emissiveMat(fColors[i], 2.4 + i * 0.6)
    );
    f.position.set((i - 1) * 0.12, 0.55 + i * 0.06, (i % 2) * 0.08);
    gS04.add(f);
    flames.push(f);
  }

  // Seated pioneer silhouettes facing campfire
  const p1 = createPioneerFigure(0x3a3254, false);
  p1.position.set(-1.65, -0.25, -0.35);
  p1.rotation.y = 0.7;
  gS04.add(p1);

  const p2 = createPioneerFigure(0x4e3c5c, false);
  p2.position.set(1.55, -0.25, -0.45);
  p2.rotation.y = -0.65;
  p2.scale.setScalar(0.92);
  gS04.add(p2);

  const p3 = createPioneerFigure(0x322b47, false);
  p3.position.set(0.15, -0.35, -1.85);
  p3.scale.setScalar(0.84);
  gS04.add(p3);

  const embers = createFloatingParticles(70, 3.2, 7, 3.2, 0xffbe55, 0.14, 44);
  gS04.add(embers);
  gS04.userData = { flames, embers };
}

// ---------- S05: O Brilho no Rio Verde ----------
const gS05 = makeGroup('S05');
{
  // Stylized Rio Verde water plane
  const river = new THREE.Mesh(new THREE.PlaneGeometry(24, 24, 24, 24), toonMat(0x2d6a87));
  river.rotation.x = -Math.PI / 2;
  gS05.add(river);

  // Smooth river pebbles & panning basin (bateia)
  const rng = mulberry32(505);
  const stoneMat = toonMat(0x4b5d6b);
  for (let i = 0; i < 18; i++) {
    const rock = addOutlined(gS05, new THREE.DodecahedronGeometry(0.28 + rng() * 0.35, 0), stoneMat, 1.06);
    const a = rng() * Math.PI * 2;
    const rad = 1.6 + rng() * 3.2;
    rock.position.set(Math.cos(a) * rad, 0.08, Math.sin(a) * rad);
    rock.scale.y = 0.45;
  }

  // Wooden miner's bateia (shallow cone)
  const bateia = addOutlined(gS05, new THREE.CylinderGeometry(1.35, 0.42, 0.35, 18, 1, true), toonMat(0x7c5338, { side: THREE.DoubleSide }), 1.03);
  bateia.position.set(0, 0.2, 0);
  const sand = new THREE.Mesh(new THREE.CircleGeometry(1.15, 18), toonMat(0xc4a47c));
  sand.rotation.x = -Math.PI / 2;
  sand.position.y = 0.14;
  gS05.add(sand);

  // The raw diamond ("Brilhante") resting inside the bateia!
  const diamond = addOutlined(
    gS05,
    new THREE.OctahedronGeometry(0.32, 0),
    emissiveMat(0xa6f6ff, 2.8),
    1.07
  );
  diamond.position.set(0, 0.42, 0);
  diamond.scale.set(1.0, 1.25, 1.0);

  // Concentric ripple rings
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(1.4 + i * 0.55, 1.48 + i * 0.55, 32),
      new THREE.MeshBasicMaterial({ color: 0xb8f3ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.03;
    gS05.add(r);
    rings.push(r);
  }

  const sparkles = createFloatingParticles(50, 4, 4, 4, 0x9ef6ff, 0.15, 55);
  gS05.add(sparkles);
  gS05.userData = { diamond, rings, sparkles };
}

// ---------- S06: Clímax Luminoso (Diamante Prismático) ----------
const gS06 = makeGroup('S06');
{
  const bigDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35, 0),
    toonMat(0x6be8ff, { emissive: 0x45c8f5, emissiveIntensity: 0.75 })
  );
  bigDiamond.scale.set(1.0, 1.32, 1.0);
  gS06.add(bigDiamond);

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.38, 0)),
    new THREE.LineBasicMaterial({ color: 0xe6fbff })
  );
  wire.scale.copy(bigDiamond.scale);
  bigDiamond.add(wire);

  // Soft prismatic light rays (delicate opacity so crystal facets stay crisp)
  const rays = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 6.8, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffe8a3 : 0x7beeff,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ray.rotation.z = (i / 8) * Math.PI * 2;
    ray.rotation.x = ((i % 3) - 1) * 0.3;
    rays.add(ray);
  }
  gS06.add(rays);

  const burst = createFloatingParticles(90, 7, 10, 7, 0xfff4c2, 0.16, 66);
  gS06.add(burst);
  gS06.userData = { bigDiamond, rays, burst };
}

// ---------- S07: Vale Verde-Sálvia & Nasce o Povoado (Córrego Moita Redonda) ----------
const gS07 = makeGroup('S07');
{
  // Signature sage-green minimal dreamscape mirroring Brilhante's acceptance world!
  const valley = new THREE.Mesh(new THREE.CircleGeometry(32, 32), toonMat(0x88a98e));
  valley.rotation.x = -Math.PI / 2;
  gS07.add(valley);

  // Winding Córrego Moita Redonda (Córrego Mineiros)
  const creek = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 34), toonMat(0x7ac5c5));
  creek.rotation.x = -Math.PI / 2;
  creek.rotation.z = 0.22;
  creek.position.set(0.3, 0.03, -2);
  gS07.add(creek);

  // Colonial houses rising gracefully along both banks
  const houseSpecs = [
    [-2.4, -2.5, 0.35, 1.15, 0.9, 0.95, 0xf7efe0, 0xc26d53],
    [-3.2, -5.2, 0.15, 1.35, 1.0, 1.05, 0xf2e3c6, 0xb85d43],
    [2.6, -3.2, -0.3, 1.2, 0.92, 0.95, 0xfaf3e6, 0xc77558],
    [3.1, -6.4, -0.1, 1.4, 1.05, 1.1, 0xf0e1c4, 0xad543d],
    [-1.8, -7.8, 0.2, 1.25, 0.95, 1.0, 0xf5ebd6, 0xc26d53],
    [1.8, -9.2, -0.25, 1.3, 1.0, 1.0, 0xf7efe0, 0xb85d43],
    [-4.4, -8.5, 0.4, 1.1, 0.85, 0.9, 0xefe0c8, 0xc77558],
    [4.2, -8.8, -0.4, 1.15, 0.88, 0.92, 0xf5ebd6, 0xb85d43],
  ];
  const houses = [];
  for (const [x, z, ry, w, h, d, wc, rc] of houseSpecs) {
    const house = createColonialHouse(w, h, d, wc, rc);
    house.position.set(x, 0, z);
    house.rotation.y = ry;
    gS07.add(house);
    houses.push(house);
  }

  // Cedro trees around Vila do Cedro
  for (const [tx, tz, s] of [[-4.8, -3.5, 0.9], [4.6, -4.8, 1.0], [-0.4, -11.5, 1.15], [5.2, -10.2, 0.85]]) {
    const tree = createIpeTree(Math.abs(Math.round(tx * 10 + tz)), 0x5c8a62);
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(s);
    gS07.add(tree);
  }

  // Tiny scale-ruler townsfolk
  for (const [px, pz] of [[-1.1, -2.0], [1.4, -3.6], [-0.9, -5.8]]) {
    const person = createPioneerFigure(0x4b425c, false);
    person.scale.setScalar(0.32);
    person.position.set(px, 0, pz);
    gS07.add(person);
  }

  gS07.userData = { houses };
}

// ---------- S08: Igreja Matriz do Divino Espírito Santo & 1905 ----------
const gS08 = makeGroup('S08');
{
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(22, 24), toonMat(0x7c7487));
  plaza.rotation.x = -Math.PI / 2;
  gS08.add(plaza);

  // Stone steps
  for (let i = 0; i < 3; i++) {
    const step = addOutlined(gS08, new THREE.BoxGeometry(5.6 - i * 0.45, 0.2, 4.4 - i * 0.35), toonMat(0xc7bda9), 1.02);
    step.position.set(0, 0.1 + i * 0.2, -1.5);
  }

  const church = new THREE.Group();
  church.position.set(0, 0.6, -2.4);
  const creamMat = toonMat(0xdfcfb4);
  const trimMat = toonMat(0xb89f82);
  const roofMat = toonMat(0x5c445c);
  const glowGlass = emissiveMat(0xffcf5c, 2.1);

  // Main nave
  const nave = addOutlined(church, new THREE.BoxGeometry(4.2, 4.2, 5.2), creamMat, 1.025);
  nave.position.y = 2.1;
  const naveRoof = addOutlined(church, new THREE.ConeGeometry(3.6, 2.2, 4), roofMat, 1.025);
  naveRoof.rotation.y = Math.PI / 4;
  naveRoof.position.set(0, 5.2, -0.3);

  // Tall neo-Gothic central bell tower & spire (hero vertical 9:16 silhouette!)
  const tower = addOutlined(church, new THREE.BoxGeometry(2.1, 7.6, 2.1), creamMat, 1.025);
  tower.position.set(0, 3.8, 1.85);

  const spire = addOutlined(church, new THREE.ConeGeometry(1.38, 3.8, 4), roofMat, 1.03);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 9.5, 1.85);

  // Golden cross on apex
  const crossMat = emissiveMat(0xffe184, 2.6);
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), crossMat);
  cv.position.set(0, 11.85, 1.85);
  church.add(cv);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.12), crossMat);
  ch.position.set(0, 12.05, 1.85);
  church.add(ch);

  // Glowing rose window & tall arched portal
  const rose = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), glowGlass);
  rose.position.set(0, 5.4, 2.93);
  church.add(rose);

  const portal = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.1, 0.08), glowGlass);
  portal.position.set(0, 1.1, 2.93);
  church.add(portal);

  // Side lancet windows
  for (const sx of [-1.45, 1.45]) {
    const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.08), glowGlass);
    lancet.position.set(sx, 2.2, 2.63);
    church.add(lancet);
    const pillar = addOutlined(church, new THREE.BoxGeometry(0.28, 4.4, 0.28), trimMat, 1.04);
    pillar.position.set(sx * 1.42, 2.2, 2.6);
  }

  gS08.add(church);

  const glowMotes = createFloatingParticles(60, 8, 13, 8, 0xffe49c, 0.15, 88);
  gS08.add(glowMotes);
  gS08.userData = { church, glowGlass, glowMotes };
}

// ---------- S09: Emancipação Definitiva (31 de Outubro de 1938 — Cidade Iluminada) ----------
const gS09 = makeGroup('S09');
{
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 32), toonMat(0x3a3454));
  ground.rotation.x = -Math.PI / 2;
  gS09.add(ground);

  // Central Plaza & mini Matriz landmark
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), toonMat(0x698a73));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.04;
  gS09.add(plaza);

  const miniSpire = addOutlined(gS09, new THREE.ConeGeometry(0.65, 2.6, 4), toonMat(0xf4ead8), 1.05);
  miniSpire.rotation.y = Math.PI / 4;
  miniSpire.position.set(0, 1.3, 0);

  // Glowing golden street filaments connecting the blocks of Mineiros
  const filaments = [];
  const lineMat = emissiveMat(0xffd76e, 2.6);
  for (let i = -3; i <= 3; i++) {
    const hRoad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.07, 0.18), lineMat.clone());
    hRoad.position.set(0, 0.05, i * 2.4);
    gS09.add(hRoad);
    filaments.push(hRoad);

    const vRoad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 16), lineMat.clone());
    vRoad.position.set(i * 2.4, 0.05, 0);
    gS09.add(vRoad);
    filaments.push(vRoad);
  }

  // City blocks illuminating outward from the center
  const rng = mulberry32(1938);
  const blocks = [];
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (Math.abs(gx) <= 0 && Math.abs(gz) <= 0) continue;
      const dist = Math.hypot(gx, gz);
      if (dist > 3.6) continue;
      const h = createColonialHouse(
        0.85 + rng() * 0.45,
        0.65 + rng() * 0.55,
        0.85 + rng() * 0.4,
        0xe9dec8,
        rng() > 0.5 ? 0xb55d47 : 0x8f5662
      );
      h.position.set(gx * 2.4 + 1.15, 0, gz * 2.4 + 1.15);
      h.userData.dist = dist;
      gS09.add(h);
      blocks.push(h);
    }
  }
  gS09.userData = { filaments, blocks };
}

// ---------- S10: Terra de Águas e Luz (Pedra Aparada & Cachoeiras) ----------
const gS10 = makeGroup('S10');
{
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), toonMat(0x527a57));
  valley.rotation.x = -Math.PI / 2;
  gS10.add(valley);

  // Iconic sheer sandstone silhouette of Morro da Pedra Aparada!
  const cliffMat = toonMat(0xb86f52);
  const topMat = toonMat(0x638a5e);
  const mesa = addOutlined(gS10, new THREE.CylinderGeometry(3.4, 4.4, 6.8, 9), cliffMat, 1.03);
  mesa.position.set(0.4, 3.4, -7.5);
  mesa.scale.set(1.25, 1.0, 0.85);
  const mesaCap = addOutlined(gS10, new THREE.CylinderGeometry(3.45, 3.55, 0.5, 9), topMat, 1.02);
  mesaCap.position.set(0.4, 6.9, -7.5);
  mesaCap.scale.set(1.25, 1.0, 0.85);

  // Secondary mesa ridge
  const ridge2 = addOutlined(gS10, new THREE.CylinderGeometry(2.6, 3.8, 4.4, 8), toonMat(0x9e5e54), 1.03);
  ridge2.position.set(-4.6, 2.2, -11.5);

  // Stylized sparkling waterfall pouring into emerald pool
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), toonMat(0x3ba39c, { emissive: 0x3ba39c, emissiveIntensity: 0.25 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-0.6, 0.06, -3.2);
  gS10.add(pool);

  const fallsMat = toonMat(0x7be0f0, { emissive: 0x6ad6eb, emissiveIntensity: 0.32, transparent: true, opacity: 0.92 });
  const falls = addOutlined(gS10, new THREE.BoxGeometry(1.15, 7.0, 0.25), fallsMat, 1.03);
  falls.position.set(-0.5, 3.35, -3.95);
  falls.rotation.x = -0.13;

  const mist = createFloatingParticles(70, 4.5, 3.2, 3.5, 0xdcfaff, 0.2, 101);
  mist.position.set(-0.5, 0.1, -3.2);
  gS10.add(mist);

  // Soaring Cerrado birds (scale rulers)
  const birds = new THREE.Group();
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x261f34, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group();
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), birdMat);
    w1.position.x = -0.2;
    w1.rotation.z = 0.25;
    const w2 = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), birdMat);
    w2.position.x = 0.2;
    w2.rotation.z = -0.25;
    b.add(w1, w2);
    b.position.set(-2.5 + i * 1.1, 6.4 + (i % 3) * 0.7, -3.5 - i * 0.6);
    birds.add(b);
  }
  gS10.add(birds);
  gS10.userData = { mist, birds };
}

// ---------- S11: Parque Nacional das Emas (Cupinzeiros Bioluminescentes — Espelho de Brilhante!) ----------
const gS11 = makeGroup('S11');
{
  const field = new THREE.Mesh(new THREE.CircleGeometry(36, 32), toonMat(0x1b2438));
  field.rotation.x = -Math.PI / 2;
  gS11.add(field);

  const rng = mulberry32(1111);
  const moundMat = toonMat(0x282940);
  const mounds = [];
  for (let i = 0; i < 34; i++) {
    const mg = new THREE.Group();
    const h = 0.75 + rng() * 1.45;
    const r = 0.28 + rng() * 0.34;
    const body = addOutlined(mg, new THREE.ConeGeometry(r, h, 8), moundMat, 1.05);
    body.position.y = h / 2;

    // Bioluminescent emerald & gold larva clusters glowing on each termite mound
    const clusterCount = 4 + Math.floor(rng() * 5);
    const glows = [];
    for (let j = 0; j < clusterCount; j++) {
      const a = rng() * Math.PI * 2;
      const gy = 0.22 + rng() * (h * 0.65);
      const gr = r * (1 - gy / (h * 1.15)) + 0.04;
      const col = rng() > 0.25 ? 0x52ffb8 : 0xffe066;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.055 + rng() * 0.035, 8, 6),
        emissiveMat(col, 3.2)
      );
      dot.position.set(Math.cos(a) * gr, gy, Math.sin(a) * gr);
      mg.add(dot);
      glows.push(dot);
    }

    const angle = (rng() - 0.5) * 1.5;
    const dist = 2.6 + rng() * 14.0;
    mg.position.set(Math.sin(angle) * dist * 0.85, 0, -Math.cos(angle) * dist);
    gS11.add(mg);
    mounds.push({ group: mg, glows, phase: rng() * Math.PI * 2 });
  }

  // Rising magical multi-color bokeh stars (homage to Brilhante's glowing bedroom finale)
  const starsGreen = createFloatingParticles(90, 12, 12, 14, 0x52ffb8, 0.22, 1101);
  const starsGold = createFloatingParticles(70, 12, 12, 14, 0xffd166, 0.25, 1102);
  const starsPink = createFloatingParticles(45, 10, 12, 12, 0xff8fab, 0.22, 1103);
  gS11.add(starsGreen, starsGold, starsPink);
  gS11.userData = { mounds, starsGreen, starsGold, starsPink };
}

// ---------- S12: Epílogo ----------
const gS12 = makeGroup('S12');
{
  const finalStars = createFloatingParticles(65, 10, 16, 10, 0xffe49e, 0.16, 1212);
  gS12.add(finalStars);
  gS12.userData = { finalStars };
}

// ============================================================================
// Timeline Loading & Subtitle Chunking (PT-BR 2-line readable phrases)
// ============================================================================
let TIMELINE = null;

function splitSubtitleChunks(text, start, end) {
  if (!text) return [];
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    const joined = cur.join(' ');
    if (joined.length >= 44 || (/[.…—:,]$/.test(w) && joined.length >= 24)) {
      chunks.push(joined);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur.join(' '));

  const totalChars = chunks.reduce((s, c) => s + c.length, 0) || 1;
  const dur = Math.max(0.5, end - start);
  let t = start;
  return chunks.map((c) => {
    const d = (c.length / totalChars) * dur;
    const out = { text: c, start: t, end: t + d };
    t += d;
    return out;
  });
}

// UI Elements
const openingTitleEl = document.getElementById('opening-title');
const milestoneBadgeEl = document.getElementById('milestone-badge');
const subtitleBoxEl = document.getElementById('subtitle-box');
const subtitleTextEl = document.getElementById('subtitle-text');
const flashLayerEl = document.getElementById('flash-layer');
const epilogueLayerEl = document.getElementById('epilogue-layer');
const svgS01Stars = document.getElementById('svg-s01-stars');
const svgS03Icons = document.getElementById('svg-s03-icons');
const svgS11Bokeh = document.getElementById('svg-s11-bokeh');

function setSky(top, mid, bot, sunDir, sunCol, sunStrength, starOpacity, fogCol, fogDens, t) {
  skyUniforms.uTopColor.value.setHex(top);
  skyUniforms.uMidColor.value.setHex(mid);
  skyUniforms.uBotColor.value.setHex(bot);
  skyUniforms.uSunDir.value.set(sunDir[0], sunDir[1], sunDir[2]).normalize();
  skyUniforms.uSunColor.value.setHex(sunCol);
  skyUniforms.uSunStrength.value = sunStrength;
  skyUniforms.uStarOpacity.value = starOpacity;
  skyUniforms.uTime.value = t;
  scene.fog.color.setHex(fogCol);
  scene.fog.density = fogDens;
}

// ============================================================================
// Pure Deterministic Frame Renderer: window.__renderAt(timeSec)
// ============================================================================
let currentTime = 0;

function renderAt(timeSec) {
  if (!TIMELINE) return;
  const totalDur = TIMELINE.total_duration;
  const t = clamp(timeSec, 0, totalDur);
  currentTime = t;

  // Find active scene
  let active = TIMELINE.scenes[TIMELINE.scenes.length - 1];
  for (const sc of TIMELINE.scenes) {
    if (t >= sc.start && t < sc.end) {
      active = sc;
      break;
    }
  }
  const localT = clamp(t - active.start, 0, active.duration);
  const p = active.duration > 0 ? clamp(localT / active.duration, 0, 1) : 0;

  // Toggle scene group visibility
  for (const [id, grp] of Object.entries(sceneGroups)) {
    grp.visible = id === active.id;
  }

  // Default overlays off
  openingTitleEl.style.opacity = '0';
  svgS01Stars.setAttribute('opacity', '0');
  svgS03Icons.setAttribute('opacity', '0');
  svgS11Bokeh.setAttribute('opacity', '0');
  flashLayerEl.style.opacity = '0';
  epilogueLayerEl.style.opacity = '0';
  heroPointLight.intensity = 0;
  bloomPass.strength = 0.42;
  bloomPass.radius = 0.45;
  bloomPass.threshold = 0.96;

  // Scene-by-scene 9:16 Vertical Direction (following shot-director rules)
  switch (active.id) {
    case 'S01': {
      setSky(0x524273, 0xb56d82, 0xf7cfa0, [0.22, 0.24, -0.92], 0xffe4a1, 0.75, 0.0, 0xd8a89a, 0.015, t);
      hemiLight.color.setHex(0xffe9c7);
      hemiLight.groundColor.setHex(0x4a3d5c);
      hemiLight.intensity = 0.9;
      sunLight.color.setHex(0xffdfa3);
      sunLight.intensity = 1.45;
      sunLight.position.set(6, 10, -8);

      // Vertical crane down + subtle pan right into Cerrado valley (keeps upper sky clean for "Mineiros" title!)
      camera.fov = 44;
      camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.8, 0.65, smoothstep(0, 1, p)), lerp(7.8, 3.1, smoothstep(0, 0.92, p)), lerp(10.5, 8.6, p));
      camera.lookAt(lerp(-0.3, 0.2, p), lerp(2.9, 2.35, p), -3.2);
      animateParticles(gS01.userData.petals, t, 0.28, 0.35, 7.5);

      const titleFade = smoothstep(0.04, 0.22, p) * (1 - smoothstep(0.84, 0.98, p));
      openingTitleEl.style.opacity = String(titleFade);
      openingTitleEl.style.transform = `translateY(${lerp(18, 0, smoothstep(0.04, 0.24, p))}px)`;
      svgS01Stars.setAttribute('opacity', String(titleFade * (0.75 + 0.25 * Math.sin(t * 4.0))));
      break;
    }

    case 'S02': {
      setSky(0x3f2e61, 0x9b4f74, 0xf2a979, [-0.3, 0.16, -0.9], 0xffbe7b, 0.65, 0.25, 0x73466c, 0.014, t);
      hemiLight.color.setHex(0xf4b698);
      hemiLight.groundColor.setHex(0x322240);
      hemiLight.intensity = 0.78;
      sunLight.color.setHex(0xffb570);
      sunLight.intensity = 1.2;
      sunLight.position.set(-10, 6, -6);

      // Caravan travels steadily LEFT -> RIGHT (180° screen-direction rule!)
      const cx = lerp(-3.0, 2.2, p);
      gS02.userData.caravan.position.x = cx;
      for (const w of gS02.userData.cart.userData.wheels) {
        w.rotation.z = -cx * 1.45;
      }
      heroPointLight.color.setHex(0xffcf6e);
      heroPointLight.intensity = 3.2;
      heroPointLight.position.set(cx + 2.0, 1.8, 1.4);

      camera.fov = 44;
      camera.updateProjectionMatrix();
      camera.position.set(cx + 0.9, 2.35, 10.6);
      camera.lookAt(cx + 0.8, 1.45, 0);
      animateParticles(gS02.userData.dust, t, 0.18, 0.4, 5.0);
      bloomPass.strength = 0.48;
      break;
    }

    case 'S03': {
      setSky(0x322652, 0x6e4778, 0xc97b7f, [0.3, 0.14, -0.9], 0xffcc88, 0.4, 0.45, 0x45305e, 0.018, t);
      hemiLight.color.setHex(0xdcb4d9);
      hemiLight.groundColor.setHex(0x281e3a);
      hemiLight.intensity = 0.68;
      sunLight.color.setHex(0xffd28a);
      sunLight.intensity = 0.85;

      heroPointLight.color.setHex(0xffd46e);
      heroPointLight.intensity = 2.8 + Math.sin(t * 5) * 0.35;
      heroPointLight.position.set(1.3, 1.85, 1.4);

      // Slow intimate push-in (hero pioneer + lantern + 4 floating chalk icons cleanly framed)
      camera.fov = 40;
      camera.updateProjectionMatrix();
      camera.position.set(0.15, 2.45, lerp(8.6, 7.1, smoothstep(0, 1, p)));
      camera.lookAt(0.1, 2.25, 0);
      animateParticles(gS03.userData.orbs, t, 0.24, 0.3, 8.0);

      // Floating hand-drawn chalk icons gently bobbing
      const iconAlpha = smoothstep(0.08, 0.25, p) * (1 - smoothstep(0.86, 0.99, p));
      svgS03Icons.setAttribute('opacity', String(iconAlpha));
      document.getElementById('icon-compass').setAttribute('transform', `translate(215, ${560 + Math.sin(t * 1.6) * 14})`);
      document.getElementById('icon-book').setAttribute('transform', `translate(845, ${535 + Math.cos(t * 1.4) * 14})`);
      document.getElementById('icon-pickaxe').setAttribute('transform', `translate(195, ${840 + Math.sin(t * 1.8 + 1) * 12})`);
      document.getElementById('icon-diamond').setAttribute('transform', `translate(865, ${835 + Math.cos(t * 1.7 + 2) * 14})`);
      bloomPass.strength = 0.48;
      break;
    }

    case 'S04': {
      setSky(0x12122b, 0x222047, 0x3b2d5c, [0.0, 0.5, -0.9], 0xd9e4ff, 0.18, 0.95, 0x1a1836, 0.02, t);
      hemiLight.color.setHex(0x6e78b5);
      hemiLight.groundColor.setHex(0x1b152b);
      hemiLight.intensity = 0.5;
      sunLight.color.setHex(0x9fb2ff);
      sunLight.intensity = 0.38;

      // Flickering campfire light (warm & rich, never blown out)
      const flick = 1.0 + 0.14 * Math.sin(t * 9.3) + 0.08 * Math.cos(t * 15.7);
      heroPointLight.color.setHex(0xff9b38);
      heroPointLight.intensity = 4.6 * flick;
      heroPointLight.position.set(0, 1.15, 0.35);

      gS04.userData.flames.forEach((f, idx) => {
        f.scale.y = 0.88 + 0.22 * Math.sin(t * (7 + idx * 3) + idx);
        f.scale.x = 0.95 + 0.08 * Math.cos(t * (6 + idx * 2));
      });

      // Static symmetrical tableau (zero camera drift!)
      camera.fov = 42;
      camera.updateProjectionMatrix();
      camera.position.set(0, 2.15, 7.2);
      camera.lookAt(0, 1.1, -0.4);
      animateParticles(gS04.userData.embers, t, 0.65, 0.28, 7.0);
      bloomPass.strength = 0.52;
      break;
    }

    case 'S05': {
      setSky(0x151e38, 0x284366, 0x456f87, [0.1, 0.35, -0.9], 0xc9f4ff, 0.3, 0.55, 0x1c2b42, 0.02, t);
      hemiLight.color.setHex(0x9ed8f0);
      hemiLight.groundColor.setHex(0x182638);
      hemiLight.intensity = 0.68;
      sunLight.color.setHex(0xd6f6ff);
      sunLight.intensity = 0.95;

      const dGlow = lerp(1.2, 2.8, smoothstep(0.35, 1.0, p));
      gS05.userData.diamond.rotation.y = t * 0.9;
      gS05.userData.diamond.material.emissiveIntensity = dGlow;

      heroPointLight.color.setHex(0x96f3ff);
      heroPointLight.intensity = lerp(1.5, 4.2, smoothstep(0.3, 1.0, p));
      heroPointLight.position.set(0, 1.2, 0.4);

      gS05.userData.rings.forEach((r, idx) => {
        const s = 0.85 + ((t * 0.32 + idx * 0.33) % 1) * 1.15;
        r.scale.setScalar(s);
        r.material.opacity = (1 - (s - 0.85) / 1.15) * 0.42;
      });

      // Smooth descent & push-in toward the diamond in the Rio Verde bateia
      camera.fov = 40;
      camera.updateProjectionMatrix();
      camera.position.set(0, lerp(5.0, 2.4, smoothstep(0, 0.88, p)), lerp(5.8, 2.8, smoothstep(0, 0.88, p)));
      camera.lookAt(0, 0.35, 0);
      animateParticles(gS05.userData.sparkles, t, 0.42, 0.2, 4.0);
      bloomPass.strength = lerp(0.42, 0.82, smoothstep(0.45, 1.0, p));
      break;
    }

    case 'S06': {
      setSky(0x111a33, 0x203b5c, 0x457b9d, [0, 0.1, -1], 0xfff4cf, 0.22, 0.55, 0x162440, 0.012, t);
      hemiLight.color.setHex(0x9eeeff);
      hemiLight.intensity = 0.75;
      sunLight.color.setHex(0xfff4d6);
      sunLight.intensity = 1.1;

      gS06.userData.bigDiamond.rotation.y = t * 1.15;
      gS06.userData.bigDiamond.rotation.x = Math.sin(t * 0.8) * 0.22;
      gS06.userData.bigDiamond.material.emissiveIntensity = lerp(0.65, 2.4, smoothstep(0.45, 0.95, p));
      gS06.userData.rays.rotation.z = t * 0.35;
      gS06.userData.rays.scale.setScalar(lerp(0.85, 1.65, p));
      animateParticles(gS06.userData.burst, t, 0.9, 0.4, 10.0);

      // Keep faceted diamond crisp & luminous, blooming smoothly to warm white only at the transition tail!
      camera.fov = 40;
      camera.updateProjectionMatrix();
      camera.position.set(0, 0.15, lerp(6.6, 2.6, smoothstep(0, 0.92, p)));
      camera.lookAt(0, 0, 0);

      bloomPass.strength = lerp(0.45, 1.35, smoothstep(0.6, 1.0, p));
      bloomPass.threshold = lerp(0.95, 0.5, smoothstep(0.7, 1.0, p));
      flashLayerEl.style.opacity = String(smoothstep(0.8, 0.99, p));
      break;
    }

    case 'S07': {
      // Soft release from white-gold flash into sage-green valley!
      flashLayerEl.style.opacity = String(1 - smoothstep(0.0, 0.14, p));
      setSky(0x8aa8bd, 0xcfdcd6, 0xf2dfc2, [0.3, 0.35, -0.85], 0xfff5d6, 0.55, 0.0, 0xcfdcd6, 0.013, t);
      hemiLight.color.setHex(0xfff9eb);
      hemiLight.groundColor.setHex(0x6d8c73);
      hemiLight.intensity = 0.95;
      sunLight.color.setHex(0xfff0c9);
      sunLight.intensity = 1.25;
      sunLight.position.set(8, 14, 6);

      // Houses gracefully rise in sequence (time-lapse of povoado Mineiros!)
      gS07.userData.houses.forEach((h, idx) => {
        const appear = smoothstep(idx * 0.075, idx * 0.075 + 0.16, p);
        h.scale.set(appear, Math.max(0.001, appear), appear);
        h.visible = appear > 0.01;
      });

      // Vertical crane pull-out + gentle pan across Córrego Moita Redonda
      camera.fov = 42;
      camera.updateProjectionMatrix();
      camera.position.set(lerp(-1.8, 0.6, smoothstep(0, 1, p)), lerp(3.4, 6.2, smoothstep(0, 1, p)), lerp(4.8, 9.6, smoothstep(0, 1, p)));
      camera.lookAt(0, 0.6, -5.2);
      break;
    }

    case 'S08': {
      setSky(0x362a59, 0x7d4c6e, 0xe8b287, [-0.25, 0.28, -0.9], 0xffe0a3, 0.6, 0.3, 0x624469, 0.011, t);
      hemiLight.color.setHex(0xf2d2b6);
      hemiLight.groundColor.setHex(0x3a2c4d);
      hemiLight.intensity = 0.78;
      sunLight.color.setHex(0xffd08a);
      sunLight.intensity = 1.15;
      sunLight.position.set(-10, 14, 10);

      // Warm stained-glass glow rising cleanly without washing out the stone facade
      const gInt = lerp(1.4, 2.6, smoothstep(0.15, 0.7, p));
      gS08.userData.glowGlass.emissiveIntensity = gInt;
      heroPointLight.color.setHex(0xffcf6e);
      heroPointLight.intensity = 2.6;
      heroPointLight.position.set(0, 3.6, 3.2);

      // Tall 9:16 pedestal-up + tilt-up showing FULL Igreja Matriz spire & golden cross cleanly!
      camera.fov = 44;
      camera.updateProjectionMatrix();
      camera.position.set(0, lerp(3.4, 6.8, smoothstep(0, 0.92, p)), lerp(16.2, 18.8, p));
      camera.lookAt(0, lerp(4.8, 6.6, smoothstep(0, 0.92, p)), -1.5);
      animateParticles(gS08.userData.glowMotes, t, 0.32, 0.25, 13.0);
      bloomPass.strength = 0.45;
      break;
    }

    case 'S09': {
      setSky(0x1c1738, 0x423061, 0xa86872, [0.1, 0.22, -0.95], 0xffd58f, 0.4, 0.65, 0x261e40, 0.013, t);
      hemiLight.color.setHex(0xa892cc);
      hemiLight.groundColor.setHex(0x211936);
      hemiLight.intensity = 0.65;
      sunLight.color.setHex(0xffd291);
      sunLight.intensity = 0.8;

      // Golden street filaments & city blocks illuminate outward from Praça da Matriz
      gS09.userData.filaments.forEach((f, idx) => {
        f.material.emissiveIntensity = lerp(0.15, 1.9, smoothstep((idx % 7) * 0.08, (idx % 7) * 0.08 + 0.35, p));
      });
      gS09.userData.blocks.forEach((b) => {
        const lit = smoothstep(b.userData.dist * 0.16, b.userData.dist * 0.16 + 0.25, p);
        b.userData.winMat.emissiveIntensity = lerp(0.1, 1.8, lit);
      });

      // Smooth quarter-orbit (30°) around central plaza
      const ang = lerp(-0.55, 0.35, smoothstep(0, 1, p));
      const rad = 16.0;
      camera.fov = 42;
      camera.updateProjectionMatrix();
      camera.position.set(Math.sin(ang) * rad, lerp(10.5, 12.2, p), Math.cos(ang) * rad);
      camera.lookAt(0, 0.4, 0);
      bloomPass.strength = 0.52;
      break;
    }

    case 'S10': {
      setSky(0x3f3366, 0xb56069, 0xf2bd7e, [0.18, 0.2, -0.94], 0xffdf96, 0.78, 0.0, 0xb5726e, 0.011, t);
      hemiLight.color.setHex(0xf5d4b0);
      hemiLight.groundColor.setHex(0x384d3a);
      hemiLight.intensity = 0.85;
      sunLight.color.setHex(0xffcb7d);
      sunLight.intensity = 1.4;
      sunLight.position.set(10, 9, -6);

      animateParticles(gS10.userData.mist, t, 0.45, 0.45, 3.2);
      gS10.userData.birds.position.x = lerp(-2.2, 3.6, p);
      gS10.userData.birds.children.forEach((b, i) => {
        const flap = Math.sin(t * 7.5 + i * 1.1) * 0.42;
        b.children[0].rotation.z = 0.2 + flap;
        b.children[1].rotation.z = -0.2 - flap;
      });

      // Golden-hour aerial vertical crane glide framing the FULL Morro da Pedra Aparada + waterfall!
      camera.fov = 44;
      camera.updateProjectionMatrix();
      camera.position.set(lerp(-1.2, 0.8, p), lerp(4.0, 7.8, smoothstep(0, 1, p)), lerp(16.2, 11.4, smoothstep(0, 1, p)));
      camera.lookAt(0, lerp(3.4, 4.4, p), -6.8);
      bloomPass.strength = 0.42;
      break;
    }

    case 'S11': {
      // Magical Emas twilight -> bioluminescent starry night (direct twin of Brilhante finale!)
      const nightMix = smoothstep(0.0, 0.35, p);
      const topC = new THREE.Color(0x281e52).lerp(new THREE.Color(0x0d1026), nightMix);
      const midC = new THREE.Color(0x5c3e6b).lerp(new THREE.Color(0x162040), nightMix);
      const botC = new THREE.Color(0xb8767e).lerp(new THREE.Color(0x1d344a), nightMix);
      setSky(topC.getHex(), midC.getHex(), botC.getHex(), [0, 0.6, -0.8], 0xc4ffea, 0.15, lerp(0.45, 1.0, nightMix), botC.getHex(), 0.018, t);

      hemiLight.color.setHex(0x6ea8c9);
      hemiLight.groundColor.setHex(0x111a26);
      hemiLight.intensity = 0.52;
      sunLight.intensity = 0.32;

      // Termite mounds ignite calmly with bioluminescent pulse
      gS11.userData.mounds.forEach(({ glows, phase }) => {
        const breath = 0.72 + 0.28 * Math.sin(t * 2.2 + phase);
        const ignite = smoothstep(0.05, 0.35, p) * breath;
        for (const d of glows) {
          d.material.emissiveIntensity = 3.2 * ignite;
        }
      });

      animateParticles(gS11.userData.starsGreen, t, 0.55, 0.45, 12.0);
      animateParticles(gS11.userData.starsGold, t, 0.48, 0.5, 12.0);
      animateParticles(gS11.userData.starsPink, t, 0.42, 0.4, 12.0);

      // Slow pull-out + tilt up toward magical starry sky
      camera.fov = 44;
      camera.updateProjectionMatrix();
      camera.position.set(0, lerp(1.75, 3.2, smoothstep(0, 1, p)), lerp(2.2, 6.2, smoothstep(0, 1, p)));
      camera.lookAt(0, lerp(1.2, 4.6, smoothstep(0.25, 1, p)), -7.5);

      const bokehAlpha = smoothstep(0.28, 0.65, p) * (1 - smoothstep(0.9, 1.0, p));
      svgS11Bokeh.setAttribute('opacity', String(bokehAlpha * (0.8 + 0.2 * Math.sin(t * 2.5))));
      bloomPass.strength = lerp(0.55, 0.85, smoothstep(0.15, 0.85, p));
      bloomPass.threshold = 0.85;
      break;
    }

    case 'S12': {
      setSky(0x0b0912, 0x141026, 0x1a1530, [0, 0.5, -1], 0xffe49e, 0.05, 0.9, 0x0b0912, 0.02, t);
      camera.position.set(0, 2, 8);
      camera.lookAt(0, 2, 0);
      animateParticles(gS12.userData.finalStars, t, 0.18, 0.2, 16.0);
      const epiAlpha = smoothstep(0.0, 0.18, p) * (1 - smoothstep(0.82, 1.0, p));
      epilogueLayerEl.style.opacity = String(epiAlpha);
      break;
    }
  }

  // Historical Milestone Badge (top safe-zone, crisp fade)
  if (active.badge && active.id !== 'S12') {
    const bAlpha = smoothstep(0.06, 0.18, p) * (1 - smoothstep(0.86, 0.98, p));
    milestoneBadgeEl.textContent = active.badge;
    milestoneBadgeEl.style.opacity = String(bAlpha);
  } else {
    milestoneBadgeEl.style.opacity = '0';
  }

  // Synchronized PT-BR Active Subtitle (bottom 21% safe-zone)
  let activeSub = '';
  if (active.chunks && active.chunks.length) {
    for (const ch of active.chunks) {
      if (t >= ch.start - 0.1 && t <= ch.end + 0.2) {
        activeSub = ch.text;
        break;
      }
    }
  }
  if (activeSub) {
    subtitleTextEl.textContent = activeSub;
    subtitleBoxEl.style.opacity = '1';
  } else {
    subtitleBoxEl.style.opacity = '0';
  }

  composer.render();
}

window.__renderAt = renderAt;

// ============================================================================
// Bootstrap Timeline & Interactive Playback HUD
// ============================================================================
async function init() {
  const res = await fetch('./timeline.json');
  TIMELINE = await res.json();
  for (const sc of TIMELINE.scenes) {
    sc.chunks = splitSubtitleChunks(sc.text, sc.speech_start, sc.speech_end);
  }
  window.__TIMELINE = TIMELINE;

  const scrubber = document.getElementById('scrubber');
  const timeReadout = document.getElementById('time-readout');
  const btnPlay = document.getElementById('btn-play');
  const hudScenes = document.getElementById('hud-scenes');
  const audioEl = document.getElementById('master-audio');

  scrubber.max = String(TIMELINE.total_duration);
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const pills = [];
  for (const sc of TIMELINE.scenes) {
    const b = document.createElement('button');
    b.className = 'scene-pill';
    b.textContent = sc.id;
    b.title = `${sc.id}: ${sc.title}`;
    b.addEventListener('click', () => {
      audioEl.currentTime = sc.start + 0.05;
      renderAt(sc.start + 0.05);
      updateHud(sc.start + 0.05);
    });
    hudScenes.appendChild(b);
    pills.push({ id: sc.id, el: b, start: sc.start, end: sc.end });
  }

  function updateHud(t) {
    scrubber.value = String(t);
    timeReadout.textContent = `${fmt(t)} / ${fmt(TIMELINE.total_duration)}`;
    for (const pl of pills) {
      pl.el.classList.toggle('active', t >= pl.start && t < pl.end);
    }
  }

  let playing = false;
  let lastWall = performance.now();

  btnPlay.addEventListener('click', () => {
    playing = !playing;
    btnPlay.textContent = playing ? '⏸ Pause' : '▶ Play';
    if (playing) {
      audioEl.currentTime = currentTime;
      audioEl.play().catch(() => {});
      lastWall = performance.now();
    } else {
      audioEl.pause();
    }
  });

  scrubber.addEventListener('input', () => {
    const val = parseFloat(scrubber.value);
    if (playing) audioEl.currentTime = val;
    renderAt(val);
    updateHud(val);
  });

  const startT = parseFloat(params.get('t') || '0');
  renderAt(startT);
  updateHud(startT);
  window.__READY = true;

  if (!CAPTURE_MODE) {
    function loop(now) {
      requestAnimationFrame(loop);
      if (playing) {
        let nextT;
        if (!audioEl.paused && !Number.isNaN(audioEl.currentTime)) {
          nextT = audioEl.currentTime;
        } else {
          nextT = currentTime + (now - lastWall) / 1000;
        }
        lastWall = now;
        if (nextT >= TIMELINE.total_duration) {
          playing = false;
          btnPlay.textContent = '▶ Play';
          nextT = TIMELINE.total_duration;
        }
        renderAt(nextT);
        updateHud(nextT);
      }
    }
    requestAnimationFrame(loop);
  }
}

init().catch((err) => {
  console.error('Init failed:', err);
  window.__INIT_ERROR = String(err);
});
