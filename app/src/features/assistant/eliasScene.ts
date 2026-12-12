/**
 * Élias — procedural 3D bust of the SIGNAL health companion.
 *
 * Built entirely in code (no GLB to download): ~25k triangles, a handful of
 * small canvas textures, one draw call per part. Loaded lazily by EliasAvatar.
 *
 * Identity (see docs/product/BRIEF.md + docs/decisions/001-elias-procedural-avatar.md):
 * senior GP, silver hair, fine glasses, mist-blue coat over petrol-green scrubs,
 * discreet stethoscope, open notebook at chest height, right hand writing.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type EliasMood = 'idle' | 'listening' | 'noting' | 'speaking';

export interface EliasHandle {
  setMood(mood: EliasMood): void;
  dispose(): void;
}

export interface EliasOptions {
  onReady?: () => void;
  /** Render a single still frame and skip the animation loop. */
  reducedMotion?: boolean;
}

const COLORS = {
  skin: new THREE.Color('#e9b796'),
  skinWarm: new THREE.Color('#e7957f'),
  skinShade: new THREE.Color('#c38e74'),
  lip: '#b8776a',
  hair: '#d3d6d6',
  hairDark: '#a9afb0',
  coat: '#dfe8ee',
  coatShade: '#c9d6db',
  ivory: '#f6f3ea',
  scrub: '#2f6b64',
  scrubDark: '#24544e',
  frame: '#3d4f4c',
  iris: '#5c4636',
  metal: '#c3ccc9',
  steth: '#3f5753',
  leather: '#3f6259',
  accent: '#d9a441',
  ink: '#1f3a4d',
  navy: '#14233a',
};

/* ------------------------------------------------------------------ helpers */

const mat = (color: THREE.ColorRepresentation, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function mesh(geo: THREE.BufferGeometry, material: THREE.Material, name: string, parent: THREE.Object3D) {
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  parent.add(m);
  return m;
}

function ellipsoid(parent: THREE.Object3D, name: string, material: THREE.Material, pos: [number, number, number], scale: [number, number, number], seg = 24) {
  const m = mesh(new THREE.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.75))), material, name, parent);
  m.position.set(...pos);
  m.scale.set(...scale);
  return m;
}

/**
 * Sweep a circle along a smooth path with a variable radius and rounded ends.
 * Used for sleeves, fingers, eyebrows, stethoscope, collar and pen.
 */
function sweep(points: [number, number, number][], radius: (t: number) => number, opts: { radial?: number; segments?: number; round?: boolean; flatten?: number } = {}) {
  const radial = opts.radial ?? 16;
  const segments = opts.segments ?? 40;
  const round = opts.round ?? true;
  const flatten = opts.flatten ?? 1;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const length = curve.getLength();
  const frames = curve.computeFrenetFrames(segments, false);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const r0 = radius(0);
  const r1 = radius(1);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const T = frames.tangents[i];
    const N = frames.normals[i];
    const B = frames.binormals[i];
    let r = radius(t);
    let capK = 0;
    let capDir = 0;
    if (round) {
      const d0 = t * length;
      const d1 = (1 - t) * length;
      if (d0 < r0) { capK = 1 - d0 / r0; capDir = -1; }
      else if (d1 < r1) { capK = 1 - d1 / r1; capDir = 1; }
      r *= Math.sqrt(Math.max(0, 1 - capK * capK));
    }
    const sinCap = capK;
    const cosCap = Math.sqrt(1 - capK * capK);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const s = Math.sin(a);
      const c = -Math.cos(a) * flatten;
      const nx = c * N.x + s * B.x;
      const ny = c * N.y + s * B.y;
      const nz = c * N.z + s * B.z;
      pos.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
      const n = new THREE.Vector3(nx * cosCap + T.x * capDir * sinCap, ny * cosCap + T.y * capDir * sinCap, nz * cosCap + T.z * capDir * sinCap).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(t, j / radial);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = (i + 1) * (radial + 1) + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const gauss = (d2: number, s: number) => Math.exp(-d2 / (2 * s * s));

function canvasTexture(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ------------------------------------------------------------------ head */

const HEAD_R = 0.2;
const HEAD_S = { x: 0.84, y: 1.08, z: 0.96 };

/** Sculpted head: jaw taper, cheekbones, brow, nose and lips on one smooth mesh. */
function headGeometry() {
  let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 128, 96, Math.PI * 1.5, Math.PI * 2);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(p.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const front = Math.max(0, z);
    let sx = HEAD_S.x;
    let sz = HEAD_S.z;
    // jaw and chin
    if (y < 0.05) {
      const k = (0.05 - y) / 1.05;
      sx *= 1 - 0.3 * k * k;
      sz *= 1 - 0.1 * k * k * (1 - front);
    }
    if (z < 0) sz *= 1.05; // fuller cranium
    // temples slightly flatter
    sx *= 1 - 0.04 * gauss((y - 0.35) ** 2, 0.18) * gauss(z * z, 0.5);
    let dz = 0;
    let dx = 0;
    // chin forward
    dz += 0.07 * gauss(x * x, 0.22) * gauss((y + 0.78) ** 2, 0.12) * front;
    // brow ridge
    dz += 0.035 * gauss((y - 0.27) ** 2, 0.07) * gauss(x * x, 0.35) * front;
    // eye sockets
    for (const ex of [-0.36, 0.36]) {
      dz -= 0.06 * gauss((x - ex) ** 2 + (y - 0.1) ** 2, 0.1) * front;
    }
    // cheekbones
    for (const cx of [-0.5, 0.5]) {
      const w = gauss((x - cx) ** 2 + (y + 0.12) ** 2, 0.16) * front;
      dz += 0.03 * w;
      dx += 0.02 * w * Math.sign(cx);
    }
    // nose: ridge from brow to tip, wings at the base
    const tNose = smooth(0.18, -0.3, y);
    const noseWidth = 0.055 + 0.07 * tNose;
    const below = y < -0.3 ? gauss((y + 0.3) ** 2, 0.04) : 1;
    dz += (0.05 + 0.26 * Math.pow(tNose, 1.6)) * gauss(x * x, noseWidth) * below * smooth(0.25, 0.12, y) * front;
    for (const nx of [-0.11, 0.11]) dz += 0.05 * gauss((x - nx) ** 2 + (y + 0.31) ** 2, 0.045) * front;
    // lips
    dz += 0.04 * gauss(x * x, 0.16) * gauss((y + 0.47) ** 2, 0.035) * front;
    dz += 0.035 * gauss(x * x, 0.13) * gauss((y + 0.56) ** 2, 0.035) * front;
    dz -= 0.02 * gauss(x * x, 0.2) * gauss((y + 0.515) ** 2, 0.015) * front;
    // philtrum dimple under nose
    dz -= 0.015 * gauss((y + 0.4) ** 2, 0.03) * (gauss(x * x, 0.05) - 0.5 * gauss(x * x, 0.02)) * front;

    x = x * sx + dx;
    z = z * sz + dz;
    y = y * HEAD_S.y;
    p.setXYZ(i, x, y, z);

    // vertex colour: warm cheeks and nose, cooler jaw, light forehead
    col.copy(COLORS.skin);
    const ux = p.getX(i) / HEAD_S.x;
    const uy = y / HEAD_S.y;
    const cheeks = gauss((Math.abs(ux) - 0.48) ** 2 + (uy + 0.22) ** 2, 0.13) * front;
    const nose = gauss(ux * ux + (uy + 0.22) ** 2, 0.06) * front;
    col.lerp(COLORS.skinWarm, Math.min(0.55, cheeks * 0.6 + nose * 0.4));
    col.lerp(COLORS.skinShade, smooth(-0.55, -1, uy) * 0.35 + (1 - front) * 0.08);
    colors.set([col.r, col.g, col.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.scale(HEAD_R, HEAD_R, HEAD_R);
  return g;
}

function hairTexture() {
  return canvasTexture(512, 512, (x) => {
    x.fillStyle = COLORS.hair;
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const len = 20 + Math.random() * 60;
      x.strokeStyle = Math.random() < 0.5 ? 'rgba(150,158,160,0.35)' : 'rgba(255,255,255,0.35)';
      x.lineWidth = 1 + Math.random();
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + 6, py + len / 2, px + 2, py + len);
      x.stroke();
    }
  });
}

/* ------------------------------------------------------------------ textures */

function noiseTexture(base: string, amount = 0.04, size = 256) {
  return canvasTexture(size, size, (x) => {
    x.fillStyle = base;
    x.fillRect(0, 0, size, size);
    const img = x.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 255 * amount;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    x.putImageData(img, 0, 0);
  });
}

/** Torso texture in lathe UV space: u=0.5 is the front, v=0 the waist. */
function torsoTexture(vOf: (y: number) => number) {
  const W = 1024;
  const H = 512;
  return canvasTexture(W, H, (x) => {
    const Y = (y: number) => H * (1 - vOf(y));
    const U = (u: number) => u * W;
    x.fillStyle = COLORS.coat;
    x.fillRect(0, 0, W, H);
    // soft ambient occlusion under the arms and towards the back
    const side = x.createLinearGradient(0, 0, W, 0);
    side.addColorStop(0, 'rgba(110,130,145,0.4)');
    side.addColorStop(0.3, 'rgba(120,140,150,0.0)');
    side.addColorStop(0.7, 'rgba(120,140,150,0.0)');
    side.addColorStop(1, 'rgba(110,130,145,0.4)');
    x.fillStyle = side;
    x.fillRect(0, 0, W, H);
    // scrub V-neck
    const vTop = Y(1.235);
    const vTip = Y(0.92);
    x.fillStyle = COLORS.scrub;
    x.beginPath();
    x.moveTo(U(0.5 - 0.085), vTop);
    x.lineTo(U(0.5 + 0.085), vTop);
    x.lineTo(U(0.5), vTip);
    x.closePath();
    x.fill();
    // scrub collar edge
    x.strokeStyle = COLORS.scrubDark;
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(U(0.5 - 0.05), vTop);
    x.lineTo(U(0.5), Y(1.02));
    x.lineTo(U(0.5 + 0.05), vTop);
    x.stroke();
    // coat lapels (ivory facing) along the V
    x.strokeStyle = COLORS.ivory;
    x.lineWidth = 14;
    x.beginPath();
    x.moveTo(U(0.5 - 0.1), vTop);
    x.lineTo(U(0.5), vTip + 6);
    x.lineTo(U(0.5 + 0.1), vTop);
    x.stroke();
    x.strokeStyle = 'rgba(110,130,140,0.45)';
    x.lineWidth = 2;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(U(0.5 + s * 0.112), vTop);
      x.lineTo(U(0.5 + s * 0.008), vTip + 12);
      x.stroke();
    }
    // front closure + buttons
    x.strokeStyle = 'rgba(110,130,140,0.4)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(U(0.505), vTip + 10);
    x.lineTo(U(0.505), H);
    x.stroke();
    x.fillStyle = '#b9c6cb';
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.arc(U(0.518), vTip + 40 + i * 70, 5, 0, Math.PI * 2);
      x.fill();
    }
    // chest pocket (his left = screen right) with pen clip
    x.fillStyle = 'rgba(200,214,220,0.9)';
    x.fillRect(U(0.565), Y(0.98), 70, 66);
    x.strokeStyle = 'rgba(110,130,140,0.5)';
    x.strokeRect(U(0.565), Y(0.98), 70, 66);
    x.fillStyle = COLORS.navy;
    x.fillRect(U(0.565) + 14, Y(0.98) - 14, 6, 34);
    x.fillStyle = COLORS.accent;
    x.fillRect(U(0.565) + 26, Y(0.98) - 10, 6, 28);
    // ID badge
    x.fillStyle = '#ffffff';
    x.fillRect(U(0.44) - 46, Y(1.0), 52, 34);
    x.fillStyle = COLORS.scrub;
    x.fillRect(U(0.44) - 42, Y(1.0) + 6, 12, 12);
    x.fillStyle = '#9fb0b0';
    x.fillRect(U(0.44) - 26, Y(1.0) + 8, 26, 4);
    x.fillRect(U(0.44) - 26, Y(1.0) + 16, 18, 4);
  });
}

/** Notebook spread: ruled pages + handwriting that grows with `progress`. */
function drawNotebook(x: CanvasRenderingContext2D, progress: number) {
  const W = 512;
  const H = 320;
  x.clearRect(0, 0, W, H);
  for (const left of [0, W / 2]) {
    x.fillStyle = '#fbf9f2';
    x.fillRect(left, 0, W / 2, H);
    const g = x.createLinearGradient(left === 0 ? W / 2 - 40 : W / 2, 0, left === 0 ? W / 2 : W / 2 + 40, 0);
    g.addColorStop(left === 0 ? 0 : 1, 'rgba(0,0,0,0)');
    g.addColorStop(left === 0 ? 1 : 0, 'rgba(60,70,60,0.18)');
    x.fillStyle = g;
    x.fillRect(left === 0 ? W / 2 - 40 : W / 2, 0, 40, H);
    x.strokeStyle = '#cfdcdc';
    x.lineWidth = 2;
    for (let y = 46; y < H - 10; y += 30) {
      x.beginPath();
      x.moveTo(left + 22, y);
      x.lineTo(left + W / 2 - 22, y);
      x.stroke();
    }
  }
  // handwriting: deterministic squiggles, revealed by progress
  x.strokeStyle = COLORS.ink;
  x.lineWidth = 3.2;
  x.lineCap = 'round';
  const lines: [number, number, number][] = [
    [30, 40, 200], [30, 70, 170], [30, 100, 210], [30, 130, 140],
    [W / 2 + 26, 40, 190], [W / 2 + 26, 70, 150], [W / 2 + 26, 100, 200], [W / 2 + 26, 130, 120],
    [W / 2 + 26, 160, 170], [W / 2 + 26, 190, 90],
  ];
  const total = lines.length;
  lines.forEach(([x0, y, len], i) => {
    const local = Math.min(1, Math.max(0, progress * total - i));
    if (local <= 0) return;
    x.beginPath();
    const end = len * local;
    for (let s = 0; s <= end; s += 3) {
      const yy = y - 4 + Math.sin(s * 0.32 + i) * 4 + Math.sin(s * 0.11 + i * 2) * 2;
      if (s === 0) x.moveTo(x0 + s, yy);
      else x.lineTo(x0 + s, yy);
    }
    x.stroke();
  });
  // a small amber check mark on the first page
  x.strokeStyle = COLORS.accent;
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(30, 232);
  x.lineTo(40, 242);
  x.lineTo(60, 220);
  x.stroke();
}

/* ------------------------------------------------------------------ build */

interface Rig {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Group[];
  lids: THREE.Mesh[];
  penHand: THREE.Group;
  book: THREE.Group;
  notes: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
}

function buildElias(): Rig {
  const root = new THREE.Group();
  root.name = 'Elias';

  const skinMat = mat('#ffffff', 0.62, 0, { vertexColors: true });
  const skinFlat = mat(COLORS.skin, 0.62);
  const coatMat = mat(COLORS.coat, 0.78, 0, { map: noiseTexture(COLORS.coat, 0.035) });
  const ivoryMat = mat(COLORS.ivory, 0.7);
  const hairMat = mat(COLORS.hair, 0.55, 0, { map: hairTexture() });
  const hairDarkMat = mat(COLORS.hairDark, 0.6, 0, { map: hairMat.map });
  const frameMat = mat(COLORS.frame, 0.3, 0.6);
  const metalMat = mat(COLORS.metal, 0.25, 0.85);
  const stethMat = mat(COLORS.steth, 0.4, 0.05);

  /* torso (lathe) — trapezius slope into the neck, cut at the waist */
  const torso = new THREE.Group();
  torso.name = 'Torso';
  root.add(torso);
  const Y0 = 0.2;
  const Y1 = 1.265;
  const profile: THREE.Vector2[] = [];
  const N = 48;
  const rOf = (y: number) => {
    if (y <= 1.02) return 0.34 + 0.06 * smooth(Y0, 1.0, y);
    const f = Math.min(1, (y - 1.02) / 0.245);
    return 0.075 + 0.325 * Math.pow(1 - f, 0.55);
  };
  for (let i = 0; i <= N; i++) {
    const y = Y0 + ((Y1 - Y0) * i) / N;
    profile.push(new THREE.Vector2(rOf(y), y));
  }
  const vOf = (y: number) => (y - Y0) / (Y1 - Y0);
  const torsoGeo = new THREE.LatheGeometry(profile, 96, Math.PI, Math.PI * 2);
  const torsoMesh = mesh(torsoGeo, mat('#ffffff', 0.8, 0, { map: torsoTexture(vOf) }), 'Coat', torso);
  torsoMesh.scale.set(1, 1, 0.58);

  // rolled coat collar around the neck and down the lapels
  const collar = sweep(
    [[-0.12, 1.02, 0.205], [-0.135, 1.13, 0.13], [-0.12, 1.21, 0.0], [0, 1.235, -0.075], [0.12, 1.21, 0.0], [0.135, 1.13, 0.13], [0.12, 1.02, 0.205]],
    () => 0.022,
    { segments: 80, radial: 12, flatten: 0.55 },
  );
  mesh(collar, ivoryMat, 'Coat collar', torso);

  /* neck */
  const neck = mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.26, 32, 1, true), skinFlat, 'Neck', torso);
  neck.position.set(0, 1.3, -0.01);

  /* stethoscope draped around the neck */
  mesh(sweep([[-0.06, 1.24, -0.07], [-0.11, 1.2, 0.03], [-0.15, 1.1, 0.16], [-0.14, 0.98, 0.215], [-0.1, 0.9, 0.235]], () => 0.011, { radial: 10 }), stethMat, 'Stethoscope tube L', torso);
  mesh(sweep([[0.06, 1.24, -0.07], [0.11, 1.2, 0.03], [0.15, 1.1, 0.16], [0.155, 1.0, 0.21], [0.14, 0.93, 0.225]], () => 0.011, { radial: 10 }), stethMat, 'Stethoscope tube R', torso);
  const chestPiece = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 32), metalMat, 'Stethoscope chest piece', torso);
  chestPiece.position.set(-0.1, 0.885, 0.24);
  chestPiece.rotation.x = Math.PI / 2 - 0.2;
  const membrane = mesh(new THREE.CircleGeometry(0.024, 32), mat(COLORS.accent, 0.4), 'Stethoscope membrane', torso);
  membrane.position.set(-0.1, 0.883, 0.248);
  membrane.rotation.x = -0.2;
  for (const s of [-1, 1]) {
    const tip = ellipsoid(torso, 'Stethoscope ear tip', metalMat, [0.14 + s * 0.012, 0.925, 0.228], [0.009, 0.009, 0.009], 12);
    tip.visible = true;
  }

  /* head */
  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 1.505, 0.01);
  head.scale.setScalar(1.08);
  torso.add(head);
  mesh(headGeometry(), skinMat, 'Face', head);

  // ears
  for (const s of [-1, 1]) {
    const ear = ellipsoid(head, 'Ear', skinFlat, [s * 0.168, 0.005, -0.01], [0.022, 0.048, 0.034], 20);
    ear.rotation.y = s * -0.35;
    ellipsoid(head, 'Ear inner', mat(COLORS.skinShade, 0.7), [s * 0.178, 0.0, 0.0], [0.01, 0.03, 0.018], 12).rotation.y = s * -0.35;
  }

  // eyes: eyeball group (gaze) + eyelids (blink)
  const eyes: THREE.Group[] = [];
  const lids: THREE.Mesh[] = [];
  const scleraMat = mat('#fbf8f2', 0.35);
  const irisMat = mat(COLORS.iris, 0.4);
  const pupilMat = mat('#141414', 0.3);
  const lidMat = mat(COLORS.skin, 0.62);
  const EYE_R = 0.026;
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.name = 'Eye';
    eye.position.set(s * 0.061, 0.0215, 0.153);
    head.add(eye);
    mesh(new THREE.SphereGeometry(EYE_R, 24, 18), scleraMat, 'Sclera', eye);
    const iris = mesh(new THREE.CircleGeometry(EYE_R * 0.56, 24), irisMat, 'Iris', eye);
    iris.position.z = EYE_R * 0.97;
    const pupil = mesh(new THREE.CircleGeometry(EYE_R * 0.24, 20), pupilMat, 'Pupil', eye);
    pupil.position.z = EYE_R * 0.985;
    const glint = mesh(new THREE.CircleGeometry(EYE_R * 0.09, 12), mat('#ffffff', 0.1, 0, { emissive: '#ffffff', emissiveIntensity: 0.6 }), 'Glint', eye);
    glint.position.set(-EYE_R * 0.18, EYE_R * 0.2, EYE_R * 0.995);
    eyes.push(eye);

    const lid = mesh(new THREE.SphereGeometry(EYE_R * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, 'Upper lid', head);
    lid.position.copy(eye.position);
    lids.push(lid);
    const lower = mesh(new THREE.SphereGeometry(EYE_R * 1.07, 24, 8, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.32), lidMat, 'Lower lid', head);
    lower.position.copy(eye.position);
    lower.rotation.x = -0.25;
    // brows
    mesh(
      sweep([[s * 0.026, 0.07, 0.19], [s * 0.055, 0.079, 0.189], [s * 0.084, 0.075, 0.176], [s * 0.102, 0.064, 0.16]], (t) => 0.0085 * (1 - 0.45 * t), { radial: 8, segments: 16, flatten: 0.55 }),
      hairDarkMat,
      'Eyebrow',
      head,
    );
  }

  // mouth line + gentle smile creases
  mesh(sweep([[-0.038, -0.099, 0.165], [-0.015, -0.105, 0.174], [0.015, -0.105, 0.174], [0.038, -0.099, 0.165]], () => 0.0028, { radial: 6, segments: 16 }), mat(COLORS.lip, 0.6), 'Mouth', head);
  for (const s of [-1, 1]) {
    mesh(sweep([[s * 0.05, -0.04, 0.155], [s * 0.058, -0.07, 0.152], [s * 0.054, -0.098, 0.15]], () => 0.0022, { radial: 6, segments: 12 }), mat(COLORS.skinShade, 0.7), 'Smile line', head);
  }

  // glasses: soft rounded-rectangle rims
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape();
    const w = 0.033;
    const h = 0.024;
    const r = 0.014;
    shape.moveTo(-w + r, -h);
    shape.lineTo(w - r, -h);
    shape.quadraticCurveTo(w, -h, w, -h + r);
    shape.lineTo(w, h - r);
    shape.quadraticCurveTo(w, h, w - r, h);
    shape.lineTo(-w + r, h);
    shape.quadraticCurveTo(-w, h, -w, h - r);
    shape.lineTo(-w, -h + r);
    shape.quadraticCurveTo(-w, -h, -w + r, -h);
    const pts = shape.getSpacedPoints(64).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const rim = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.0028, 8, true), frameMat, 'Glasses rim', head);
    rim.position.set(s * 0.062, 0.02, 0.19);
    rim.rotation.y = s * 0.12;
    const lens = mesh(new THREE.ShapeGeometry(shape, 12), mat('#dfeff0', 0.05, 0, { transparent: true, opacity: 0.16 }), 'Lens', head);
    lens.position.copy(rim.position);
    lens.rotation.copy(rim.rotation);
    mesh(sweep([[s * 0.094, 0.03, 0.184], [s * 0.15, 0.03, 0.125], [s * 0.165, 0.02, 0.02]], () => 0.0025, { radial: 6, segments: 16 }), frameMat, 'Glasses temple', head);
  }
  mesh(sweep([[-0.03, 0.03, 0.193], [0, 0.036, 0.2], [0.03, 0.03, 0.193]], () => 0.0025, { radial: 6, segments: 12 }), frameMat, 'Glasses bridge', head);

  // hair: neat silver cap swept back, fuller at the sides
  const capGeo = new THREE.SphereGeometry(1, 64, 32, Math.PI * 1.5, Math.PI * 2, 0, Math.PI * 0.56);
  const cap = mesh(capGeo, hairMat, 'Hair cap', head);
  cap.scale.set(HEAD_R * HEAD_S.x * 1.07, HEAD_R * HEAD_S.y * 0.95, HEAD_R * HEAD_S.z * 1.08);
  cap.position.set(0, 0.012, -0.012);
  cap.rotation.x = -0.42;
  for (const s of [-1, 1]) {
    ellipsoid(head, 'Hair side', hairMat, [s * 0.147, 0.045, -0.035], [0.035, 0.085, 0.13], 24).rotation.z = s * 0.12;
    ellipsoid(head, 'Sideburn', hairDarkMat, [s * 0.158, -0.02, 0.035], [0.012, 0.035, 0.02], 12);
  }
  ellipsoid(head, 'Hair back', hairDarkMat, [0, -0.02, -0.12], [0.135, 0.12, 0.08], 24);

  /* arms */
  const sleeveR = (t: number) => 0.098 - 0.03 * t;
  const armPaths: Record<'pen' | 'hold', [number, number, number][]> = {
    // his right arm (screen left) writes
    pen: [[-0.3, 1.06, -0.02], [-0.41, 0.9, -0.03], [-0.44, 0.72, 0.03], [-0.36, 0.64, 0.2], [-0.19, 0.7, 0.37]],
    // his left arm (screen right) holds the notebook
    hold: [[0.3, 1.06, -0.02], [0.41, 0.9, -0.03], [0.44, 0.72, 0.03], [0.39, 0.64, 0.2], [0.27, 0.69, 0.37]],
  };
  for (const key of ['pen', 'hold'] as const) {
    const path = armPaths[key];
    mesh(sweep(path, sleeveR, { segments: 60, radial: 22 }), coatMat, `Sleeve ${key}`, torso);
    const end = new THREE.Vector3(...path[path.length - 1]);
    const prev = new THREE.Vector3(...path[path.length - 2]);
    const dir = end.clone().sub(prev).normalize();
    const cuff = mesh(new THREE.TorusGeometry(0.066, 0.012, 10, 28), ivoryMat, `Cuff ${key}`, torso);
    cuff.position.copy(end).addScaledVector(dir, -0.012);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  }

  /* notebook */
  const book = new THREE.Group();
  book.name = 'Notebook';
  book.position.set(0.03, 0.75, 0.43);
  book.rotation.set(-0.32, 0, 0);
  torso.add(book);
  const leather = mat(COLORS.leather, 0.5);
  const PW = 0.2;
  const PH = 0.27;
  for (const s of [-1, 1]) {
    const half = new THREE.Group();
    half.rotation.y = s * -0.14;
    book.add(half);
    const cover = mesh(new THREE.BoxGeometry(PW + 0.012, PH + 0.016, 0.01), leather, 'Notebook cover', half);
    cover.position.set(s * (PW / 2 + 0.004), 0, -0.012);
    const block = mesh(new THREE.BoxGeometry(PW, PH, 0.012), mat('#f1ede2', 0.9), 'Notebook pages', half);
    block.position.set(s * (PW / 2), 0, -0.001);
  }
  const notesCanvas = document.createElement('canvas');
  notesCanvas.width = 512;
  notesCanvas.height = 320;
  const notesCtx = notesCanvas.getContext('2d')!;
  drawNotebook(notesCtx, 0.55);
  const notesTex = new THREE.CanvasTexture(notesCanvas);
  notesTex.colorSpace = THREE.SRGBColorSpace;
  notesTex.anisotropy = 4;
  // bent spread: one plane folded at the spine
  const spreadGeo = new THREE.PlaneGeometry(PW * 2, PH, 24, 1);
  const sp = spreadGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const px = sp.getX(i);
    const a = Math.abs(px) / PW;
    sp.setZ(i, 0.006 + Math.abs(px) * Math.sin(0.14) + 0.012 * Math.sin(Math.min(1, a * 3) * Math.PI) * (1 - a));
    sp.setX(i, px * Math.cos(0.14));
  }
  spreadGeo.computeVertexNormals();
  mesh(spreadGeo, mat('#ffffff', 0.92, 0, { map: notesTex }), 'Notebook spread', book);
  const ribbon = mesh(new THREE.PlaneGeometry(0.008, 0.08), mat(COLORS.accent, 0.5, 0, { side: THREE.DoubleSide }), 'Ribbon', book);
  ribbon.position.set(0.004, -PH / 2 - 0.03, 0.006);

  /* hands */
  const fingerR = (t: number) => 0.0115 - 0.002 * t;
  // holding hand (screen right): palm behind the cover edge, thumb on the page
  const holdHand = new THREE.Group();
  holdHand.name = 'Hand holding';
  holdHand.position.set(PW + 0.005, -0.02, 0);
  book.add(holdHand);
  ellipsoid(holdHand, 'Palm', skinFlat, [0.018, 0, -0.03], [0.034, 0.048, 0.022], 20);
  mesh(sweep([[0.02, 0.0, -0.01], [0.0, 0.012, 0.012], [-0.03, 0.02, 0.016]], () => 0.012, { radial: 10, segments: 14 }), skinFlat, 'Thumb', holdHand);
  for (let i = 0; i < 4; i++) {
    const y = 0.028 - i * 0.019;
    mesh(sweep([[0.035, y, -0.032], [0.012, y, -0.042], [-0.02, y - 0.003, -0.04]], fingerR, { radial: 10, segments: 14 }), skinFlat, 'Finger', holdHand);
  }

  // writing hand (screen left) with pen, animated while noting
  const penHand = new THREE.Group();
  penHand.name = 'Hand writing';
  penHand.position.set(-0.11, -0.03, 0.03);
  book.add(penHand);
  ellipsoid(penHand, 'Palm', skinFlat, [-0.03, -0.01, 0.022], [0.036, 0.03, 0.026], 20).rotation.z = 0.4;
  for (let i = 0; i < 3; i++) {
    const x0 = -0.012 + i * 0.012;
    mesh(sweep([[x0 - 0.02, 0.0, 0.03], [x0, -0.006, 0.026], [x0 + 0.006, -0.018, 0.014]], fingerR, { radial: 10, segments: 12 }), skinFlat, 'Finger', penHand);
  }
  mesh(sweep([[-0.04, 0.01, 0.03], [-0.018, 0.016, 0.03], [0.0, 0.01, 0.022]], () => 0.0115, { radial: 10, segments: 12 }), skinFlat, 'Thumb', penHand);
  const pen = mesh(sweep([[0.012, -0.004, 0.012], [-0.06, 0.07, 0.05]], () => 0.0055, { radial: 12, segments: 8 }), mat(COLORS.navy, 0.3, 0.3), 'Pen', penHand);
  pen.name = 'Pen';
  const nib = mesh(new THREE.ConeGeometry(0.0055, 0.014, 12), mat(COLORS.accent, 0.25, 0.8), 'Pen nib', penHand);
  nib.position.set(0.015, -0.008, 0.01);
  nib.rotation.z = Math.PI * 0.75;

  return { root, torso, head, eyes, lids, penHand, book, notes: { ctx: notesCtx, tex: notesTex } };
}

/* ------------------------------------------------------------------ runtime */

export function createElias(container: HTMLElement, options: EliasOptions = {}): EliasHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.55;

  scene.add(new THREE.HemisphereLight('#fffaf2', '#a89a8c', 0.85));
  const key = new THREE.DirectionalLight('#fff1e0', 2.1);
  key.position.set(-1.6, 2.6, 2.4);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#d8ecf0', 0.7);
  fill.position.set(2, 1.4, 1.5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffffff', 1.1);
  rim.position.set(0.8, 2.2, -2.5);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.set(0, 1.3, 3.25);
  camera.lookAt(0, 1.1, 0);

  const rig = buildElias();
  scene.add(rig.root);

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole bust in frame on narrow containers
    const vFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(11.2)) * Math.max(1, 0.78 / camera.aspect));
    camera.fov = THREE.MathUtils.radToDeg(vFov);
    camera.updateProjectionMatrix();
    render();
  };

  /* animation state */
  let mood: EliasMood = 'idle';
  let notesProgress = 0.55;
  const pointer = new THREE.Vector2(0, 0);
  let pointerAt = -10;
  const gaze = new THREE.Vector2(0, 0);
  let nextBlink = 1.5;
  let blinkStart = -1;
  const clock = new THREE.Clock();

  const onPointer = (e: PointerEvent) => {
    const r = container.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.3;
    pointer.set(THREE.MathUtils.clamp((e.clientX - cx) / 600, -1, 1), THREE.MathUtils.clamp((e.clientY - cy) / 500, -1, 1));
    pointerAt = clock.elapsedTime;
  };

  const lidAngle = (open: number) => -0.5 + (1 - open) * 1.15;

  function pose(t: number, dt: number) {
    // breathing — barely perceptible
    const breath = Math.sin(t * 1.25);
    rig.torso.scale.set(1 + breath * 0.004, 1 + breath * 0.006, 1 + breath * 0.004);
    rig.root.position.y = breath * 0.003;

    // gaze: pointer if recent, otherwise back to the user; down at notes while writing
    let tx = 0;
    let ty = 0;
    if (mood === 'noting') {
      tx = -0.15;
      ty = 0.85;
    } else if (t - pointerAt < 2.5) {
      tx = pointer.x;
      ty = pointer.y;
    }
    const k = 1 - Math.exp(-dt * 4);
    gaze.x += (tx - gaze.x) * k;
    gaze.y += (ty - gaze.y) * k;
    const tilt = mood === 'listening' ? 0.07 : 0;
    const nod = mood === 'speaking' ? Math.sin(t * 3.2) * 0.025 : 0;
    rig.head.rotation.set(gaze.y * 0.16 + nod + Math.sin(t * 0.6) * 0.008, gaze.x * 0.28 + Math.sin(t * 0.37) * 0.012, tilt + Math.sin(t * 0.45) * 0.01);
    for (const eye of rig.eyes) eye.rotation.set(gaze.y * 0.22, gaze.x * 0.35, 0);

    // blink
    if (blinkStart < 0 && t > nextBlink) blinkStart = t;
    let open = 1;
    if (blinkStart >= 0) {
      const b = (t - blinkStart) / 0.16;
      open = b < 0.5 ? 1 - b * 2 : Math.min(1, (b - 0.5) * 2);
      if (b >= 1) {
        blinkStart = -1;
        nextBlink = t + 2.4 + Math.random() * 3.2;
        if (Math.random() < 0.15) nextBlink = t + 0.25; // occasional double blink
      }
    }
    const lookDown = Math.max(0, gaze.y) * 0.3;
    for (const lid of rig.lids) lid.rotation.x = lidAngle(open) + lookDown;

    // pen: micro movement only while taking notes
    if (mood === 'noting') {
      rig.penHand.position.x = -0.11 + Math.sin(t * 7) * 0.006 + ((t * 0.02) % 0.03);
      rig.penHand.position.y = -0.03 + Math.sin(t * 13) * 0.0025;
      notesProgress = Math.min(1, notesProgress + dt * 0.06);
      if (Math.floor(t * 12) !== Math.floor((t - dt) * 12)) {
        drawNotebook(rig.notes.ctx, notesProgress);
        rig.notes.tex.needsUpdate = true;
      }
    } else {
      rig.penHand.position.x += (-0.11 - rig.penHand.position.x) * k;
      rig.penHand.position.y += (-0.03 - rig.penHand.position.y) * k;
    }
    rig.book.rotation.x = -0.32 + (mood === 'noting' ? -0.05 : 0);
  }

  function render() {
    renderer.render(scene, camera);
  }

  /* loop: ~30 fps, paused when hidden or offscreen */
  let raf = 0;
  let visible = true;
  let last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    if (now - last < 1000 / 30) return;
    last = now;
    const dt = Math.min(0.1, clock.getDelta());
    pose(clock.elapsedTime, dt);
    render();
  };
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(container);
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  if (options.reducedMotion) {
    pose(0, 1);
    render();
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    raf = requestAnimationFrame(loop);
  }
  options.onReady?.();

  return {
    setMood(next) {
      mood = next;
      if (next === 'noting' && notesProgress >= 1) notesProgress = 0.2;
      if (options.reducedMotion) {
        pose(0, 1);
        render();
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      io.disconnect();
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mm) => {
            const sm = mm as THREE.MeshStandardMaterial;
            sm.map?.dispose();
            sm.dispose();
          });
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
