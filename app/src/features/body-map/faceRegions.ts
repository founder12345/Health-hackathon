/**
 * Turns per-vertex region ids into clean per-triangle regions with crisp borders.
 *
 * - Each triangle gets one region (majority of its vertices), then a few smoothing
 *   passes remove saw-teeth and isolated triangles along the borders.
 * - The geometry is un-indexed so a triangle never blends two regions.
 * - `mask` (smoothed share of each vertex inside the selected region) gives the shader a
 *   smooth 0.5 iso-line: the red area and its thin outline follow a clean curve.
 */
import * as THREE from 'three';

export interface FaceRegions {
  geometry: THREE.BufferGeometry;
  /** Region id per vertex of the new (un-indexed) geometry. */
  vertexIds: Float32Array;
  /** Region id per triangle. */
  faceIds: Int32Array;
  /** Mark the borders of `id` (or clear them with -1). */
  outline(id: number): void;
}

export function buildFaceRegions(src: THREE.BufferGeometry, ids: Float32Array, passes = 6, vertexPasses = 5, blur = 0.022): FaceRegions {
  const index = src.index ? (src.index.array as ArrayLike<number>) : Array.from({ length: src.attributes.position.count }, (_, i) => i);
  const triCount = Math.floor(index.length / 3);
  const vCount = src.attributes.position.count;

  // 0) mode filter on the vertex ids (1-ring), a few passes: straightens ragged borders
  const ring: number[][] = Array.from({ length: vCount }, () => []);
  for (let t = 0; t < triCount; t++) {
    const a = index[t * 3], b = index[t * 3 + 1], c = index[t * 3 + 2];
    ring[a].push(b, c); ring[b].push(a, c); ring[c].push(a, b);
  }
  let cur = Float32Array.from(ids);
  const count = new Map<number, number>();
  for (let pass = 0; pass < vertexPasses; pass++) {
    const next = new Float32Array(vCount);
    for (let v = 0; v < vCount; v++) {
      count.clear();
      count.set(cur[v], 1.5);
      for (const u of ring[v]) count.set(cur[u], (count.get(cur[u]) ?? 0) + 1);
      let best = cur[v], bestN = -1;
      for (const [id, n] of count) if (n > bestN) { best = id; bestN = n; }
      next[v] = best;
    }
    cur = next;
  }
  ids = cur;

  // 1) triangle ids by majority vote
  const faceIds = new Int32Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const a = ids[index[t * 3]], b = ids[index[t * 3 + 1]], c = ids[index[t * 3 + 2]];
    faceIds[t] = a === b || a === c ? a : b === c ? b : a;
  }

  // 2) neighbours across each edge: e0=(v0,v1), e1=(v1,v2), e2=(v2,v0)
  const nb = new Int32Array(triCount * 3).fill(-1);
  const edges = new Map<number, number>();
  for (let t = 0; t < triCount; t++) {
    for (let e = 0; e < 3; e++) {
      const p = index[t * 3 + e], q = index[t * 3 + ((e + 1) % 3)];
      const key = p < q ? p * vCount + q : q * vCount + p;
      const other = edges.get(key);
      if (other === undefined) edges.set(key, t * 3 + e);
      else {
        nb[t * 3 + e] = Math.floor(other / 3);
        nb[other] = t;
        edges.delete(key);
      }
    }
  }

  // 3) smoothing: a triangle whose neighbours mostly belong elsewhere joins them
  for (let pass = 0; pass < passes; pass++) {
    let changed = 0;
    for (let t = 0; t < triCount; t++) {
      const own = faceIds[t];
      const n0 = nb[t * 3], n1 = nb[t * 3 + 1], n2 = nb[t * 3 + 2];
      const i0 = n0 >= 0 ? faceIds[n0] : own, i1 = n1 >= 0 ? faceIds[n1] : own, i2 = n2 >= 0 ? faceIds[n2] : own;
      let next = own;
      if (i0 !== own && (i0 === i1 || i0 === i2)) next = i0;
      else if (i1 !== own && i1 === i2) next = i1;
      if (next !== own) { faceIds[t] = next; changed++; }
    }
    if (!changed) break;
  }

  // 4) vertex → incident triangles (for the selection mask)
  const incStart = new Int32Array(vCount + 1);
  for (let i = 0; i < triCount * 3; i++) incStart[index[i] + 1]++;
  for (let v = 0; v < vCount; v++) incStart[v + 1] += incStart[v];
  const incFill = incStart.slice(0, vCount);
  const inc = new Int32Array(triCount * 3);
  for (let i = 0; i < triCount * 3; i++) inc[incFill[index[i]]++] = Math.floor(i / 3);

  // 5) un-indexed geometry with per-triangle attributes
  const pos = src.attributes.position as THREE.BufferAttribute;
  const nor = src.attributes.normal as THREE.BufferAttribute;
  const P = new Float32Array(triCount * 9);
  const N = new Float32Array(triCount * 9);
  const R = new Float32Array(triCount * 3);
  const M = new Float32Array(triCount * 3);
  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      const vi = index[t * 3 + k];
      const o = (t * 3 + k) * 3;
      P[o] = pos.getX(vi); P[o + 1] = pos.getY(vi); P[o + 2] = pos.getZ(vi);
      N[o] = nor.getX(vi); N[o + 1] = nor.getY(vi); N[o + 2] = nor.getZ(vi);
      R[t * 3 + k] = faceIds[t];
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geometry.setAttribute('region', new THREE.BufferAttribute(R, 1));
  const maskAttr = new THREE.BufferAttribute(M, 1);
  maskAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('mask', maskAttr);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  // spatial grid over the source vertices (for a geometric blur of the mask)
  const bb = new THREE.Box3().setFromBufferAttribute(pos);
  const H = bb.max.y - bb.min.y || 1;
  const rad = H * blur;
  const cell = rad;
  const gx = (x: number) => Math.floor((x - bb.min.x) / cell);
  const gy = (y: number) => Math.floor((y - bb.min.y) / cell);
  const gz = (z: number) => Math.floor((z - bb.min.z) / cell);
  const grid = new Map<number, number[]>();
  const key = (i: number, j: number, k: number) => (i * 1024 + j) * 1024 + k;
  for (let v = 0; v < vCount; v++) {
    const kk = key(gx(pos.getX(v)), gy(pos.getY(v)), gz(pos.getZ(v)));
    let b = grid.get(kk);
    if (!b) grid.set(kk, (b = []));
    b.push(v);
  }

  // mask = share of the vertex's triangles inside the region, blurred over a small
  // sphere (same-facing surface only): its 0.5 iso-line is a smooth curve that the
  // shader draws as the red area's border.
  const m0 = new Float32Array(vCount);
  const m = new Float32Array(vCount);
  const r2 = rad * rad;
  const outline = (id: number) => {
    if (id < 0) { M.fill(0); maskAttr.needsUpdate = true; return; }
    let lo = Infinity, hi = -Infinity;
    for (let v = 0; v < vCount; v++) {
      let inside = 0;
      const s0 = incStart[v], s1 = incStart[v + 1];
      for (let j = s0; j < s1; j++) if (faceIds[inc[j]] === id) inside++;
      m0[v] = s1 > s0 ? inside / (s1 - s0) : 0;
      if (m0[v] > 0) { const y = pos.getY(v); if (y < lo) lo = y; if (y > hi) hi = y; }
    }
    m.fill(0);
    for (let v = 0; v < vCount; v++) {
      const y = pos.getY(v);
      if (y < lo - rad || y > hi + rad) continue; // far from the region
      const x = pos.getX(v), z = pos.getZ(v);
      const nx = nor.getX(v), ny = nor.getY(v), nz = nor.getZ(v);
      const ci = gx(x), cj = gy(y), ck = gz(z);
      let sw = 0, sm = 0;
      for (let i = ci - 1; i <= ci + 1; i++)
        for (let j = cj - 1; j <= cj + 1; j++)
          for (let k = ck - 1; k <= ck + 1; k++) {
            const b = grid.get(key(i, j, k));
            if (!b) continue;
            for (const u of b) {
              const dx = pos.getX(u) - x, dy = pos.getY(u) - y, dz = pos.getZ(u) - z;
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 >= r2) continue;
              if (nx * nor.getX(u) + ny * nor.getY(u) + nz * nor.getZ(u) < 0.2) continue;
              const w = 1 - d2 / r2;
              sw += w * w; sm += w * w * m0[u];
            }
          }
      m[v] = sw > 0 ? sm / sw : m0[v];
    }
    for (let i = 0; i < triCount * 3; i++) M[i] = m[index[i]];
    maskAttr.needsUpdate = true;
  };

  return { geometry, vertexIds: R, faceIds, outline };
}
