// Pure geometry helpers for the avatar (height = 1 units): relaxed pose, baked AO, faceless head, calm hands, clean garment meshes.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function neighbours(index, count) {
  const sets = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = index[i + k], b = index[i + ((k + 1) % 3)];
    sets[a].add(b); sets[b].add(a);
  }
  return sets.map((s) => [...s]);
}

// Arm axis of the source A-pose.
const S = [0.11, 0.8], D = [0.54, -0.842];
const along = (x, y) => (Math.abs(x) - S[0]) * D[0] + (y - S[1]) * D[1];

/** Vertices belonging to the arms: flood fill from the hands, staying close to the arm axis. */
export function armMask(rest, near) {
  const n = rest.length / 3, mask = new Uint8Array(n), queue = [];
  for (let i = 0; i < n; i++) if (Math.abs(rest[i * 3]) > 0.23 && rest[i * 3 + 1] < 0.65) { mask[i] = 1; queue.push(i); }
  while (queue.length) for (const j of near[queue.pop()]) {
    const x = rest[j * 3], y = rest[j * 3 + 1];
    const off = Math.abs((Math.abs(x) - S[0]) * D[1] - (y - S[1]) * D[0]);
    if (!mask[j] && along(x, y) > -0.01 && off < 0.065 && Math.abs(x) > (y < 0.77 ? 0.105 : 0.085)) { mask[j] = 1; queue.push(j); }
  }
  return mask;
}

const turn = (v, i, a, b, pa, pb, angle) => {
  const c = Math.cos(angle), s = Math.sin(angle), u = v[i + a] - pa, w = v[i + b] - pb;
  v[i + a] = pa + u * c - w * s;
  v[i + b] = pb + u * s + w * c;
};

/** Lowers the arms, softens the elbows and brings the feet closer. heaviness: 0..1 keeps arms clear of wide hips. */
export function relax(source, rest, arms, heaviness) {
  const v = source.slice();
  const lower = ((23 - 12 * heaviness) * Math.PI) / 180;
  for (let i = 0; i < v.length; i += 3) {
    const x = rest[i], y = rest[i + 1], side = x < 0 ? -1 : 1;
    if (arms[i / 3]) {
      const t = along(x, y);
      // Elbow: forearm swings slightly forward (rotation in the y/z plane).
      const bend = smooth(0.11, 0.17, t);
      if (bend > 0) turn(v, i, 1, 2, S[1] + D[1] * 0.14, -0.015, 0.12 * bend);
      turn(v, i, 1, 2, S[1], -0.02, 0.2 * smooth(-0.01, 0.1, t));
      turn(v, i, 0, 1, side * S[0], S[1], -side * lower * smooth(-0.01, 0.09, t));
    } else if (y < 0.5) {
      turn(v, i, 0, 1, side * 0.05, 0.5, -side * 0.028 * (1 - heaviness) * smooth(0.5, 0.4, y));
    }
  }
  return v;
}

/** Cheap baked ambient occlusion: darken concave creases. */
export function occlusion(v, normals, near) {
  let ao = Float32Array.from(near, (list, i) => {
    let d = 0, len = 0;
    for (const j of list) for (let k = 0; k < 3; k++) {
      const e = v[j * 3 + k] - v[i * 3 + k];
      d += e * normals[i * 3 + k]; len += e * e;
    }
    return list.length ? 1 - Math.min(0.4, Math.max(0, d / Math.sqrt(len * list.length)) * 0.9) : 1;
  });
  for (let p = 0; p < 3; p++) ao = ao.map((a, i) => near[i].reduce((s, j) => s + ao[j], a) / (near[i].length + 1));
  return ao;
}


const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mean = (v, ids) => [0, 1, 2].map((k) => ids.reduce((s, i) => s + v[i * 3 + k], 0) / ids.length);

/** Closes the spread fingers: each finger is turned about its knuckle to lie along the hand, slightly curled. */
export function calmHands(source, near, arms) {
  const v = source.slice();
  for (const side of [-1, 1]) {
    const hand = [];
    arms.forEach((a, i) => a && Math.sign(source[i * 3]) === side && hand.push(i));
    const tipT = Math.max(...hand.map((i) => along(source[i * 3], source[i * 3 + 1])));
    const left = new Set(hand.filter((i) => along(source[i * 3], source[i * 3 + 1]) > tipT - 0.048));
    const fingers = [];
    while (left.size) {
      const group = [left.values().next().value];
      left.delete(group[0]);
      for (const i of group) for (const j of near[i]) if (left.delete(j)) group.push(j);
      if (group.length > 20) fingers.push(group);
    }
    const parts = fingers.map((g) => {
      const t = (i) => along(source[i * 3], source[i * 3 + 1]);
      const order = [...g].sort((a, b) => t(a) - t(b));
      const base = mean(source, order.slice(0, Math.ceil(g.length * 0.15)));
      const tip = mean(source, order.slice(-Math.ceil(g.length * 0.08)));
      return { g, base, dir: unit(sub3(tip, base)), len: Math.hypot(...sub3(tip, base)) };
    });
    const aim = unit([side * D[0], D[1], 0.04]);
    const mid = mean(source, parts.flatMap((p) => p.g));
    for (const { g, base, dir, len } of parts) {
      const axis = unit(cross(dir, aim)), full = Math.acos(Math.min(1, dot(dir, aim)));
      const thumb = full > 0.6, amount = thumb ? 0.75 : 1; // the widest angle is the thumb
      const off = sub3(base, mid), lean = dot(off, aim);
      const gap = off.map((q, k) => q - aim[k] * lean);
      for (const i of g) {
        const r = sub3([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], base);
        const w = smooth(0, 0.35, dot(r, dir) / len), a = full * amount * w;
        const c = Math.cos(a), s = Math.sin(a), x = cross(axis, r), d = dot(axis, r) * (1 - c);
        for (let k = 0; k < 3; k++) v[i * 3 + k] = base[k] + r[k] * c + x[k] * s + axis[k] * d - gap[k] * w * (thumb ? 0.2 : 0.22);
      }
    }
  }
  return v;
}

const relaxPoints = (v, near, ids, weight, passes) => {
  for (let p = 0; p < passes; p++) for (const i of ids) {
    if (!near[i].length) continue;
    const avg = mean(v, near[i]);
    for (let k = 0; k < 3; k++) v[i * 3 + k] += (avg[k] - v[i * 3 + k]) * weight(i);
  }
};

/** Faceless head: the neck is tidied into a column and the real head is swapped for a smooth egg. */
export function faceless(v, rest, near) {
  const ring = [];
  for (let i = 0; i < near.length; i++) if (Math.abs(rest[i * 3 + 1] - 0.86) < 0.006 && Math.abs(rest[i * 3]) < 0.06) ring.push(i);
  const c = mean(v, ring);
  const radius = ring.reduce((s, i) => s + Math.hypot(v[i * 3] - c[0], v[i * 3 + 2] - c[2]), 0) / ring.length;
  for (let i = 0; i < near.length; i++) {
    const y = rest[i * 3 + 1];
    if (y < 0.855) continue;
    const dx = v[i * 3] - c[0], dz = v[i * 3 + 2] - c[2], d = Math.hypot(dx, dz);
    const k = 1 - smooth(0.845, 0.864, y) * (1 - Math.min(1, (radius * 0.96) / d));
    v[i * 3] = c[0] + dx * k;
    v[i * 3 + 2] = c[2] + dz * k;
  }
  return { v, neck: c };
}

/** Replaces the nipple area with a curved surface fitted to the skin around it, so no bump or dent is left. */
export function chest(v, rest, near, female) {
  const [cx, cy] = female ? [0.065, 0.73] : [0.056, 0.728];
  for (const side of [-1, 1]) {
    const dist = (i) => (rest[i * 3 + 2] > -0.03 ? Math.hypot(rest[i * 3] * side - cx, rest[i * 3 + 1] - cy) : 1);
    const ox = v.length && side * cx;
    const terms = (i) => { const x = (v[i * 3] - ox) / 0.04, y = (v[i * 3 + 1] - cy) / 0.04; return [1, x, y, x * x, x * y, y * y]; };
    const A = Array.from({ length: 6 }, () => new Array(7).fill(0));
    for (let i = 0; i < near.length; i++) {
      const d = dist(i);
      if (d < 0.025 || d > 0.043) continue;
      const t = terms(i);
      for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) A[r][c] += t[r] * t[c]; A[r][6] += t[r] * v[i * 3 + 2]; }
    }
    for (let c = 0; c < 6; c++) for (let r = 0; r < 6; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 7; k++) A[r][k] -= f * A[c][k];
    }
    const fit = A.map((row, i) => row[6] / row[i]);
    for (let i = 0; i < near.length; i++) {
      const d = dist(i);
      if (d < 0.034) v[i * 3 + 2] += (terms(i).reduce((s, t, k) => s + t * fit[k], 0) - v[i * 3 + 2]) * (1 - smooth(0.024, 0.034, d));
      if (female && d < 0.08) v[i * 3 + 2] += 0.009 * Math.exp(-((d / 0.032) ** 2));
    }
  }
  return v;
}

// Male muscle relief: [x, y, radiusX, radiusY, height, front (1) / back (-1) / both (0)], mirrored.
const MUSCLES = [
  [0.045, 0.752, 0.035, 0.022, 0.006, 1], [0.118, 0.79, 0.022, 0.028, 0.005, 0], [0.155, 0.7, 0.02, 0.04, 0.004, 1],
  [0.017, 0.69, 0.012, 0.01, 0.0035, 1], [0.017, 0.662, 0.012, 0.01, 0.0035, 1], [0.017, 0.634, 0.012, 0.01, 0.003, 1],
  [0, 0.75, 0.006, 0.04, -0.004, 1], [0, 0.66, 0.004, 0.06, -0.003, 1],
  [0.062, 0.37, 0.022, 0.05, 0.004, 1], [0.07, 0.21, 0.022, 0.035, 0.004, -1], [0.055, 0.75, 0.035, 0.04, 0.004, -1],
];
// Softer female relief: shoulders, upper back, glutes, thighs and calves.
export const FEMALE_MUSCLES = [
  [0.112, 0.79, 0.022, 0.028, 0.004, 0], [0.05, 0.75, 0.035, 0.04, 0.003, -1], [0.05, 0.5, 0.035, 0.035, 0.006, -1],
  [0.062, 0.37, 0.022, 0.05, 0.004, 1], [0.065, 0.21, 0.022, 0.035, 0.003, -1], [0.016, 0.66, 0.009, 0.045, 0.002, 1],
];
export function sculpt(v, rest, normals, strength, muscles = MUSCLES) {
  for (let i = 0; i < v.length; i += 3) {
    let h = 0;
    for (const [x, y, rx, ry, height, face] of muscles) {
      if (face && rest[i + 2] * face < 0) continue;
      const d = ((Math.abs(rest[i]) - x) / rx) ** 2 + ((rest[i + 1] - y) / ry) ** 2;
      if (d < 6) h += height * Math.exp(-d);
    }
    for (let k = 0; k < 3; k++) v[i + k] += normals[i + k] * h * 2 * strength;
  }
  return v;
}

/** Cuts a garment out of the body where field(x, y, z) >= 0. Triangles are subdivided first, so curved edges stay smooth. */
export function cut(index, rest, field, n = 3) {
  const from = [], tris = [], value = [], seen = new Map(), edge = [];
  const add = (parts) => {
    // parts: [bodyVertex, weight] pairs; shared points between triangles get the same key.
    const list = parts.filter((p) => p[1] > 1e-6).sort((a, b) => a[0] - b[0]);
    const key = list.map(([i, w]) => `${i}:${w.toFixed(4)}`).join();
    if (!seen.has(key)) {
      seen.set(key, from.length);
      from.push(list);
      const p = [0, 1, 2].map((k) => list.reduce((s, [i, w]) => s + rest[i * 3 + k] * w, 0));
      value.push(field(...p));
    }
    return seen.get(key);
  };
  const between = (a, b) => {
    const t = value[a] / (value[a] - value[b]), w = new Map();
    for (const [i, q] of from[a]) w.set(i, q * (1 - t));
    for (const [i, q] of from[b]) w.set(i, (w.get(i) || 0) + q * t);
    const id = add([...w]);
    value[id] = 0; edge[id] = true;
    return id;
  };
  const clip = (tri) => {
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const a = tri[k], b = tri[(k + 1) % 3];
      if (value[a] >= 0) poly.push(a);
      if (value[a] >= 0 !== value[b] >= 0) poly.push(between(a, b));
    }
    for (let k = 2; k < poly.length; k++) tris.push(poly[0], poly[k - 1], poly[k]);
  };
  for (let f = 0; f < index.length; f += 3) {
    const [a, b, c] = [index[f], index[f + 1], index[f + 2]];
    // Skip triangles far from the garment.
    if ([a, b, c].every((i) => field(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]) < -0.03)) continue;
    const at = (i, j) => add([[a, (n - i - j) / n], [b, i / n], [c, j / n]]);
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      clip([at(i, j), at(i + 1, j), at(i, j + 1)]);
      if (i + j < n - 1) clip([at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
  }
  // Keep only the points that triangles actually use.
  const remap = new Map(), used = [];
  const index2 = tris.map((i) => { if (!remap.has(i)) { remap.set(i, used.length); used.push(i); } return remap.get(i); });
  return { from: used.map((i) => from[i]), tris: index2, edge: used.map((i) => !!edge[i]) };
}

/** A smooth, faceless head that keeps the real skull and jaw shape: the outline of the sculpted head, blurred. */
export function headShell(v, rest) {
  const ids = [];
  for (let i = 0; i < rest.length / 3; i++) if (rest[i * 3 + 1] > 0.872) ids.push(i);
  const pts = ids.map((i) => [Math.max(-0.043, Math.min(0.043, v[i * 3])), v[i * 3 + 1], v[i * 3 + 2]]); // ears clipped
  const zs = pts.filter((p) => p[1] > 0.93).map((p) => p[2]);
  const c = [0, 0.93, (Math.min(...zs) + Math.max(...zs)) / 2];
  const W = 48, H = 36, dirs = [], radius = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i < W; i++) {
    const a = (i / W) * Math.PI * 2, b = (j / H) * Math.PI;
    const d = [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)];
    let best = 0.02;
    for (const p of pts) {
      const q = sub3(p, c), along2 = dot(q, d);
      if (along2 > best && along2 > 0.97 * Math.hypot(...q)) best = along2;
    }
    dirs.push(d); radius.push(best);
  }
  let r = radius;
  for (let pass = 0; pass < 22; pass++) r = r.map((value, n) => {
    const i = n % W, j = (n - i) / W;
    const get = (x, y) => r[Math.max(0, Math.min(H, y)) * W + ((x + W) % W)];
    return (value * 2 + get(i - 1, j) + get(i + 1, j) + get(i, j - 1) + get(i, j + 1)) / 6;
  });
  // Taper toward the chin so it reads as a head rather than a capsule.
  const position = dirs.flatMap((d, n) => {
    const p = d.map((q, k) => c[k] + q * r[n]);
    p[0] *= 1.03 - 0.24 * smooth(0.945, 0.875, p[1]);
    return p;
  });
  const index = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = j * W + i, b = j * W + ((i + 1) % W);
    index.push(a, a + W, b, b, a + W, b + W);
  }
  return { position, index };
}