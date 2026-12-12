/**
 * Interactive 3D body (holographic "x-ray" look) with clickable regions.
 *
 * - Loads /models/body.glb (Draco-compressed, normalised: feet at y=0, facing +z).
 * - Classifies every vertex into a region (head, chest, left knee…) once at load,
 *   from body landmarks measured on the mesh itself (slices + clusters).
 * - Custom shader: warm muscle fibres facing the viewer, glowing blue rim,
 *   selected region tinted soft red, hovered region lightened.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { PAIRED, type Selection, type Side } from './regions';
import { buildFaceRegions, type FaceRegions } from './faceRegions';

export interface BodyViewerOptions {
  modelUrl?: string;
  /** `hint.lateral`: which side of the body's midline the tap landed on (person's sides). A suggestion only. */
  onSelect?: (sel: Selection | null, hint?: { lateral: 'left' | 'right' | 'midline' }) => void;
  onHover?: (sel: Selection | null) => void;
  onReady?: () => void;
  onError?: (err: unknown) => void;
  debugRegions?: boolean;
  initialView?: 'front' | 'back';
}

export interface BodyViewerHandle {
  select(sel: Selection | null): void;
  setView(view: 'front' | 'back'): void;
  dispose(): void;
}

/* ------------------------------------------------------------- region ids */

const KEYS = ['head', 'neck', 'shoulder', 'upperArm', 'elbow', 'forearm', 'hand', 'chest', 'abdomen', 'upperBack', 'lowerBack', 'hip', 'thigh', 'knee', 'calf', 'ankle', 'foot'] as const;
const SIDES: Side[] = ['center', 'left', 'right'];
const encode = (key: string, side: Side) => KEYS.indexOf(key as (typeof KEYS)[number]) * 3 + SIDES.indexOf(side) + 1;
const decode = (id: number): Selection | null => {
  if (id <= 0) return null;
  const k = Math.floor((id - 1) / 3);
  return { key: KEYS[k], side: SIDES[(id - 1) % 3] };
};

/* ------------------------------------------------------- classification */

interface Landmarks {
  H: number;
  chin: number;
  neckBase: number;
  shoulderY: number;
  shoulderX: number;
  chestBottom: number;
  waist: number;
  crotch: number;
  knee: number;
  ankle: number;
  hipHalf: number;
  armpit: number;
  torsoHalf: number;
}

/** Group sorted x values into clusters separated by gaps. */
function clusters(xs: number[], gap: number) {
  const out: { min: number; max: number; n: number }[] = [];
  for (const x of xs) {
    const c = out[out.length - 1];
    if (c && x - c.max < gap) {
      c.max = x;
      c.n++;
    } else out.push({ min: x, max: x, n: 1 });
  }
  return out.filter((c) => c.n > 2);
}

function measure(pos: THREE.BufferAttribute): Landmarks {
  let H = 0;
  for (let i = 0; i < pos.count; i++) H = Math.max(H, pos.getY(i));
  const BINS = 200;
  const slices: number[][] = Array.from({ length: BINS }, () => []);
  for (let i = 0; i < pos.count; i++) {
    const b = Math.min(BINS - 1, Math.floor((pos.getY(i) / H) * BINS));
    slices[b].push(pos.getX(i));
  }
  slices.forEach((s) => s.sort((a, b) => a - b));
  const gap = H * 0.012;
  const sliceY = (b: number) => ((b + 0.5) / BINS) * H;

  // crotch: highest slice (below 60 % height) where the central body splits in two legs
  let crotch = 0.48 * H;
  for (let b = Math.floor(BINS * 0.6); b > BINS * 0.3; b--) {
    const cs = clusters(slices[b], gap).filter((c) => Math.abs((c.min + c.max) / 2) < 0.12 * H);
    if (cs.length >= 2 && cs.some((c) => (c.min + c.max) / 2 < 0) && cs.some((c) => (c.min + c.max) / 2 > 0)) {
      crotch = sliceY(b);
      break;
    }
  }
  // central cluster width per slice (torso / neck / head)
  const centralWidth = (b: number) => {
    const c = clusters(slices[b], gap).find((k) => k.min <= 0 && k.max >= 0);
    return c ? c.max - c.min : 0;
  };
  // neck: narrowest central slice between 78 % and 92 %
  let neckB = Math.floor(BINS * 0.85);
  let best = Infinity;
  for (let b = Math.floor(BINS * 0.78); b < BINS * 0.93; b++) {
    const w = centralWidth(b);
    if (w > 0 && w < best) {
      best = w;
      neckB = b;
    }
  }
  const neckY = sliceY(neckB);
  // hip half width: widest central slice just above the crotch
  let hipHalf = 0.1 * H;
  for (let b = Math.floor((crotch / H) * BINS); b < (crotch / H) * BINS + BINS * 0.06; b++) {
    const c = clusters(slices[b], gap).find((k) => k.min <= 0 && k.max >= 0);
    if (c) hipHalf = Math.max(hipHalf, (c.max - c.min) / 2);
  }
  // shoulder: below the neck, where the central cluster first gets wide
  let shoulderB = neckB - 6;
  for (let b = neckB; b > BINS * 0.65; b--) {
    if (centralWidth(b) > best * 2.6) {
      shoulderB = b;
      break;
    }
  }
  const shoulderY = sliceY(shoulderB);
  const shoulderX = (centralWidth(shoulderB) / 2) * 0.62;
  // armpit: first slice below the shoulders where both arms separate from the torso
  let armpitB = shoulderB - 10;
  let torsoHalf = shoulderX;
  for (let b = shoulderB; b > (crotch / H) * BINS; b--) {
    const cs = clusters(slices[b], gap);
    const ci = cs.findIndex((k) => k.min <= 0 && k.max >= 0);
    if (ci > 0 && ci < cs.length - 1) {
      armpitB = b;
      torsoHalf = Math.max(-cs[ci].min, cs[ci].max);
      break;
    }
  }
  const scale = (neckY - crotch) / (0.855 - 0.48); // stretch standard proportions to this mesh
  const at = (r: number) => crotch + (r - 0.48) * scale;
  return {
    H,
    chin: neckY + 0.03 * H,
    neckBase: shoulderY + 0.012 * H,
    shoulderY,
    shoulderX,
    chestBottom: at(0.665),
    waist: at(0.565),
    crotch,
    knee: crotch * (0.285 / 0.48),
    ankle: crotch * (0.05 / 0.48),
    hipHalf,
    armpit: sliceY(armpitB),
    torsoHalf,
  };
}

function classify(geo: THREE.BufferGeometry): { ids: Float32Array; lm: Landmarks } {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const lm = measure(pos);
  const { H } = lm;
  const ids = new Float32Array(pos.count);

  // per-slice front/back split for the torso: midpoint of z extents
  const BINS = 120;
  const zmin = new Float32Array(BINS).fill(Infinity);
  const zmax = new Float32Array(BINS).fill(-Infinity);
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getX(i)) > lm.hipHalf) continue;
    const b = Math.min(BINS - 1, Math.floor((pos.getY(i) / H) * BINS));
    zmin[b] = Math.min(zmin[b], pos.getZ(i));
    zmax[b] = Math.max(zmax[b], pos.getZ(i));
  }
  const zMid = (y: number) => {
    const b = Math.min(BINS - 1, Math.floor((y / H) * BINS));
    return Number.isFinite(zmin[b]) ? (zmin[b] + zmax[b]) / 2 : 0;
  };

  // arm membership via clusters per slice
  const SB = 200;
  const gap = H * 0.012;
  const sliceClusters: { min: number; max: number; n: number }[][] = [];
  {
    const sl: number[][] = Array.from({ length: SB }, () => []);
    for (let i = 0; i < pos.count; i++) sl[Math.min(SB - 1, Math.floor((pos.getY(i) / H) * SB))].push(pos.getX(i));
    sl.forEach((s, b) => sliceClusters[b] = clusters(s.sort((a, c) => a - c), gap));
  }
  // torso half-width per slice between crotch and armpit; where an arm touches the
  // torso (merged cluster), interpolate from the nearest slices where they are apart
  const hw = new Float32Array(SB).fill(NaN);
  const b0 = Math.floor((lm.crotch / H) * SB);
  const b1 = Math.ceil((lm.armpit / H) * SB);
  for (let b = b0; b <= b1 && b < SB; b++) {
    const cs = sliceClusters[b];
    const ci = cs.findIndex((k) => k.min <= 0 && k.max >= 0);
    if (ci > 0 && ci < cs.length - 1) hw[b] = Math.max(-cs[ci].min, cs[ci].max);
  }
  for (let b = b0; b <= b1 && b < SB; b++) {
    if (!Number.isNaN(hw[b])) continue;
    let lo = b, hi = b;
    while (lo > b0 && Number.isNaN(hw[lo])) lo--;
    while (hi < b1 && Number.isNaN(hw[hi])) hi++;
    const a = Number.isNaN(hw[lo]) ? hw[hi] : hw[lo];
    const c = Number.isNaN(hw[hi]) ? hw[lo] : hw[hi];
    hw[b] = Number.isNaN(a) ? lm.torsoHalf : hi === lo ? a : a + ((c - a) * (b - lo)) / (hi - lo);
  }
  // outer edge of each leg per slice (knee → crotch), where the hand hangs beside it
  const legL = new Float32Array(SB).fill(NaN);
  const legR = new Float32Array(SB).fill(NaN);
  const kB = Math.floor((lm.knee / H) * SB);
  for (let b = kB; b <= b0; b++) {
    const cs = sliceClusters[b];
    const pos_ = cs.filter((k) => (k.min + k.max) / 2 > 0).sort((p, q) => p.min - q.min);
    const neg = cs.filter((k) => (k.min + k.max) / 2 < 0).sort((p, q) => q.max - p.max);
    if (pos_.length >= 2) legL[b] = pos_[0].max;
    if (neg.length >= 2) legR[b] = -neg[0].min;
  }
  // bridge only short gaps between slices where the hand is seen apart from the leg;
  // where the hand rests on the thigh, the surface stays "thigh" (never the reverse)
  const fill = (arr: Float32Array) => {
    let prev = -1;
    for (let b = kB; b <= b0; b++) {
      if (Number.isNaN(arr[b])) continue;
      if (prev >= 0 && b - prev > 1 && b - prev <= 5) {
        for (let k = prev + 1; k < b; k++) arr[k] = arr[prev] + ((arr[b] - arr[prev]) * (k - prev)) / (b - prev);
      }
      prev = b;
    }
  };
  fill(legL);
  fill(legR);
  const isArm = (x: number, y: number) => {
    if (y > lm.shoulderY) return Math.abs(x) > lm.torsoHalf * 1.05;
    if (y >= lm.armpit) return Math.abs(x) > lm.torsoHalf * 1.02;
    if (y >= lm.crotch) {
      const b = Math.min(SB - 1, Math.floor((y / H) * SB));
      return Math.abs(x) > hw[b] * 1.02;
    }
    // below the crotch: beyond the leg's outer edge (interpolated where a hand touches it)
    const b = Math.min(SB - 1, Math.floor((y / H) * SB));
    const edge = x > 0 ? legL[b] : legR[b];
    return y > lm.knee && !Number.isNaN(edge) && Math.abs(x) > edge * 1.02;
  };


  const sjL = new THREE.Vector3(lm.torsoHalf + 0.012 * H, lm.shoulderY - 0.03 * H, 0);
  const sj = new THREE.Vector3();
  /** Distance from the shoulder joint, as a fraction of height (an arm + hand is ~0.44). */
  const armReach = (p: THREE.Vector3) => {
    sj.copy(sjL);
    sj.x *= Math.sign(p.x) || 1;
    return p.distanceTo(sj) / H;
  };
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const { x, y, z } = v;
    const side: Side = x > 0 ? 'left' : 'right';
    let key: string;
    if (y > lm.chin) key = 'head';
    else if (isArm(x, y) && y < lm.neckBase + 0.02 * H && armReach(v) < 0.43) {
      const d = armReach(v);
      if (d < 0.082) key = 'shoulder';
      else if (d < 0.16) key = 'upperArm';
      else if (d < 0.195) key = 'elbow';
      else if (d < 0.29) key = 'forearm';
      else key = 'hand';
    } else if (y > lm.neckBase) key = Math.abs(x) > lm.shoulderX ? 'shoulder' : 'neck';
    else if (y > lm.shoulderY - 0.05 * H && Math.abs(x) > lm.torsoHalf * 0.72) key = 'shoulder';
    else if (y > lm.chestBottom) key = z >= zMid(y) ? 'chest' : 'upperBack';
    else if (y > lm.waist) key = z >= zMid(y) ? 'abdomen' : 'lowerBack';
    else if (y > lm.crotch - 0.035 * H) {
      key = Math.abs(x) < lm.hipHalf * 0.55 && z >= zMid(y) && y > lm.crotch + 0.02 * H ? 'abdomen' : 'hip';
    } else if (y > lm.knee + 0.025 * H) key = 'thigh';
    else if (y > lm.knee - 0.025 * H) key = 'knee';
    else if (y > lm.ankle + 0.015 * H) key = 'calf';
    else if (y > lm.ankle - 0.012 * H && z < zMid(lm.ankle) + 0.03 * H) key = 'ankle';
    else key = 'foot';
    ids[i] = encode(key, PAIRED.has(key) ? side : 'center');
  }

  // second pass — hands resting on the thighs: everything just below the wrist,
  // close to it and not further in than the wrist itself, is hand
  for (const sideSign of [1, -1]) {
    const side: Side = sideSign > 0 ? 'left' : 'right';
    const fore = encode('forearm', side);
    const w = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      if (ids[i] !== fore) continue;
      v.fromBufferAttribute(pos, i);
      const r = armReach(v);
      if (r > 0.272 && r < 0.292) { w.add(v); n++; }
    }
    if (n < 10) continue;
    w.divideScalar(n);
    const hand = encode('hand', side);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (Math.sign(v.x) !== sideSign || v.y > w.y + 0.005 * H) continue;
      if (v.distanceTo(w) < 0.095 * H && Math.abs(v.x) > Math.abs(w.x) - 0.016 * H) ids[i] = hand;
      // stray "hand" bits far from the wrist on the leg are thigh
      else if (ids[i] === hand && v.y < lm.crotch && v.distanceTo(w) > 0.1 * H) ids[i] = encode('thigh', side);
    }
  }
  despeckle(geo, ids);
  return { ids, lm };
}

/** Remove isolated islands of a region: each vertex takes its neighbours' majority. */
function despeckle(geo: THREE.BufferGeometry, ids: Float32Array, passes = 3) {
  const index = geo.index;
  if (!index) return;
  const n = ids.length;
  const nb: number[][] = Array.from({ length: n }, () => []);
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b);
  }
  const count = new Map<number, number>();
  for (let p = 0; p < passes; p++) {
    const next = ids.slice();
    for (let i = 0; i < n; i++) {
      const list = nb[i];
      if (!list.length) continue;
      count.clear();
      for (const j of list) count.set(ids[j], (count.get(ids[j]) ?? 0) + 1);
      let best = ids[i], bestN = count.get(ids[i]) ?? 0;
      for (const [id, k] of count) if (k > bestN) { best = id; bestN = k; }
      if (best !== ids[i] && bestN > list.length * 0.6) next[i] = best;
    }
    ids.set(next);
  }
}

/* ------------------------------------------------------------- shader */

const vert = /* glsl */ `
  attribute float region;
  attribute float mask;
  varying float vMask;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  flat varying float vRegion;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vObj = position;
    vRegion = region;
    vMask = mask;
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform float uSel;
  uniform float uHover;
  uniform float uH;
  uniform float uDebug;
  varying vec3 vN;
  varying vec3 vV;
  varying vec3 vObj;
  flat varying float vRegion;
  varying float vMask;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  vec3 debugColor(float id) {
    return 0.35 + 0.65 * fract(vec3(0.13, 0.57, 0.91) * id * 1.7);
  }
  void main() {
    vec3 n = normalize(vN);
    float facing = clamp(dot(n, normalize(vV)), 0.0, 1.0);
    float fres = pow(1.0 - facing, 2.4);

    // muscle fibres: soft streaks running along the body, stretched vertically
    vec2 q = vec2((vObj.x + vObj.z * 0.7) / uH * 260.0, vObj.y / uH * 30.0);
    float fib = noise(q) * 0.65 + noise(q * vec2(2.3, 1.7) + 7.0) * 0.35;
    fib = smoothstep(0.3, 0.8, fib);

    // fake key light (view space) to model the muscle forms
    float diff = clamp(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0, 1.0);
    vec3 muscle = vec3(0.70, 0.38, 0.26) * (0.35 + 0.8 * diff) * (0.91 + 0.14 * fib);
    vec3 deepBlue = vec3(0.04, 0.19, 0.42);
    vec3 rim = vec3(0.50, 0.86, 1.0);
    vec3 col = mix(muscle, deepBlue, 0.3 + 0.55 * smoothstep(0.05, 0.8, fres));
    col += rim * pow(fres, 1.4) * 1.45;
    col += vec3(0.25, 0.5, 0.8) * pow(diff, 8.0) * 0.18; // soft specular sheen

    // slow scan line
    float scan = smoothstep(0.012, 0.0, abs(fract(vObj.y / uH - uTime * 0.08) - 0.5) - 0.0);
    col += vec3(0.35, 0.75, 1.0) * scan * 0.18;

    float alpha = 0.5 + 0.45 * fres + fib * 0.05;

    // selection: smooth contour of the region mask (cuts through triangles, no staircase)
    float sw = max(fwidth(vMask), 1e-4);
    float selK = uSel >= 0.0 ? smoothstep(0.5 - sw * 0.75, 0.5 + sw * 0.75, vMask) : 0.0;
    float line = uSel >= 0.0 ? 1.0 - smoothstep(sw * 0.6, sw * 1.8, abs(vMask - 0.5)) : 0.0;
    bool hov = abs(vRegion - uHover) < 0.5 && abs(vRegion - uSel) >= 0.5;
    if (hov && selK < 0.01) { col = mix(col, vec3(0.75, 0.92, 1.0), 0.28); alpha = max(alpha, 0.8); }
    if (selK > 0.0) {
      float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
      vec3 red = vec3(1.0, 0.42, 0.40);
      col = mix(col, mix(col, red, 0.36 + 0.08 * pulse) + red * fres * 0.45, selK);
      alpha = mix(alpha, max(alpha, 0.7), selK);
    }
    col = mix(col, vec3(1.0, 0.80, 0.76), line * 0.85);
    alpha = max(alpha, line * 0.95);
    if (uDebug > 0.5) { col = debugColor(vRegion); alpha = 1.0; }
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

/* ------------------------------------------------------------- floor */

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(120,200,255,0.55)');
  g.addColorStop(0.35, 'rgba(70,150,230,0.18)');
  g.addColorStop(1, 'rgba(40,90,160,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(140,210,255,0.5)';
  x.lineWidth = 2;
  x.beginPath();
  x.arc(128, 128, 70, 0, Math.PI * 2);
  x.stroke();
  x.strokeStyle = 'rgba(140,210,255,0.22)';
  x.beginPath();
  x.arc(128, 128, 104, 0, Math.PI * 2);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------- viewer */

export function createBodyViewer(container: HTMLElement, opts: BodyViewerOptions = {}): BodyViewerHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI * 0.32;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.rotateSpeed = 0.7;

  const uniforms = {
    uTime: { value: 0 },
    uSel: { value: -1 },
    uHover: { value: -1 },
    uH: { value: 1.8 },
    uDebug: { value: opts.debugRegions ? 1 : 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms,
    transparent: true,
    depthWrite: true,
  });

  let body: THREE.Mesh | null = null;
  let ids: Float32Array | null = null;
  let faces: FaceRegions | null = null;
  let H = 1.8;
  let disposed = false;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: floorTexture(), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    frame();
  };

  function frame() {
    if (!body) return;
    const fitH = H * 1.06;
    const dist = (fitH / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect / 0.5);
    controls.target.set(0, H * 0.5, 0);
    controls.minDistance = dist * 0.45;
    controls.maxDistance = dist * 1.25;
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    camera.position.copy(controls.target).addScaledVector(dir.normalize(), dist);
  }

  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  loader.setDRACOLoader(draco);
  loader.load(
    opts.modelUrl ?? '/models/body.glb',
    (gltf) => {
      if (disposed) return;
      let src: THREE.Mesh | null = null;
      gltf.scene.traverse((o) => {
        if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
      });
      if (!src) throw new Error('No mesh in body.glb');
      const geo = (src as THREE.Mesh).geometry.clone();
      (src as THREE.Mesh).updateWorldMatrix(true, false);
      geo.applyMatrix4((src as THREE.Mesh).matrixWorld);
      geo.computeBoundingBox();
      const bb = geo.boundingBox!;
      geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const result = classify(geo);
      H = result.lm.H;
      // one region per triangle, smoothed borders, outline support
      faces = buildFaceRegions(geo, result.ids);
      ids = faces.vertexIds;
      geo.dispose();
      uniforms.uH.value = H;
      body = new THREE.Mesh(faces.geometry, material);
      body.name = 'Body';
      scene.add(body);
      floor.scale.setScalar(H * 0.55);
      camera.position.set(0, H * 0.55, opts.initialView === 'back' ? -4 : 4);
      resize();
      opts.onReady?.();
    },
    undefined,
    (err) => opts.onError?.(err),
  );

  /* picking */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let lastHitX = 0;
  const pick = (e: PointerEvent): Selection | null => {
    if (!body || !ids) return null;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(body, false)[0];
    if (!hit || !hit.face) return null;
    lastHitX = hit.point.x;
    const f = hit.face;
    // majority vote of the triangle's vertices
    const a = ids[f.a], b = ids[f.b], c = ids[f.c];
    const id = a === b || a === c ? a : b === c ? b : a;
    return decode(id);
  };
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: PointerEvent) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    const sel = pick(e);
    handle.select(sel);
    // person's left is +x; a band of ~3 % of the height around the midline counts as "middle"
    const lateral = Math.abs(lastHitX) < H * 0.03 ? 'midline' : lastHitX > 0 ? 'left' : 'right';
    opts.onSelect?.(sel, sel ? { lateral } : undefined);
  };
  let lastHover = -1;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || down) return;
    const sel = pick(e);
    const id = sel ? encode(sel.key, sel.side) : -1;
    if (id !== lastHover) {
      lastHover = id;
      uniforms.uHover.value = id;
      renderer.domElement.style.cursor = sel ? 'pointer' : 'grab';
      opts.onHover?.(sel);
    }
  };
  const onLeave = () => { uniforms.uHover.value = -1; lastHover = -1; opts.onHover?.(null); };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerleave', onLeave);

  /* view switching (animated azimuth) */
  let targetAzimuth: number | null = null;

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  let visible = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
  io.observe(container);

  const clock = new THREE.Clock();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, clock.getDelta());
    uniforms.uTime.value += dt;
    if (targetAzimuth !== null) {
      const cur = controls.getAzimuthalAngle();
      let d = targetAzimuth - cur;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 0.002) targetAzimuth = null;
      else {
        const step = d * Math.min(1, dt * 6);
        const off = camera.position.clone().sub(controls.target);
        off.applyAxisAngle(new THREE.Vector3(0, 1, 0), step);
        camera.position.copy(controls.target).add(off);
      }
    }
    controls.update();
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  const handle: BodyViewerHandle = {
    select(sel) {
      uniforms.uSel.value = sel ? encode(sel.key, sel.side) : -1;
      faces?.outline(sel ? encode(sel.key, sel.side) : -1);
    },
    setView(view) {
      targetAzimuth = view === 'front' ? 0 : Math.PI;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      controls.dispose();
      body?.geometry.dispose();
      material.dispose();
      (floor.material as THREE.MeshBasicMaterial).map?.dispose();
      floor.geometry.dispose();
      draco.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
  return handle;
}
