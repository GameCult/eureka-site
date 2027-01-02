// PS1 demakes of the Epiphany organs, after Aquarium's visual language
// (Aquarium/docs/epiphany-agent-sdf-visual-language.md). Each keeps its organ's
// silhouette, palette and motion grammar; the SDF raymarching becomes low-poly.
// Every builder returns { group, update(t, k, dt) } where k in [0,1] is how close the
// camera's scroll position is to that organ's stop (0 far, 1 at the stop).
import * as THREE from 'three';
import { ps1, flat, lineGeo, circlePts } from './ps1.js?v=20270102b';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lathe = (pts, segs) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segs);
const lines = (pts, color) => new THREE.Line(lineGeo(pts), ps1({ color, emissive: true }));
const segs = (pts, color) => new THREE.LineSegments(lineGeo(pts), ps1({ color, emissive: true }));

// Self: black void core, one gold band, nested gold orrery rails with gate nodes.
export function self() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(flat(new THREE.IcosahedronGeometry(0.8, 1)), ps1({ color: 0x050608, rim: 0xffc860 }));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.06, 3, 16), ps1({ color: 0xd9a441, rim: 0xfff0b0 }));
  band.rotation.x = Math.PI / 2;
  group.add(core, band);
  const frames = [[Math.PI / 2, 0, 0], [0.25, Math.PI / 2, 0], [0.6, 0.3, Math.PI / 2]];
  const rails = [1.3, 1.65, 2.0].map((r, i) => {
    const frame = new THREE.Group(); frame.rotation.set(...frames[i]);
    const rail = new THREE.Group();
    rail.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 4, 24), ps1({ color: i === 1 ? 0xc8963a : 0xe0b458, rim: 0xffe8a0 })));
    for (let g = 0; g < 4; g++) {
      const gate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), ps1({ color: g === 0 ? 0xfff3c0 : 0xffc450, emissive: true }));
      const a = g / 4 * Math.PI * 2 + i; gate.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      rail.add(gate);
    }
    frame.add(rail); group.add(frame);
    return { frame, rail, speed: [0.35, -0.22, 0.15][i] };
  });
  return {
    group,
    update(t, k, dt = 1 / 60) {
      core.scale.setScalar(1 + Math.sin(t * 1.4) * 0.04); // heartbeat
      rails.forEach(({ rail, frame, speed }) => { rail.rotation.z = t * speed; frame.rotation.y += 0.048 * dt; });
      band.material.uniforms.uRim.value.setHex(k > 0.5 ? 0xfff6d0 : 0xffe0a0);
    },
  };
}

// Soul: verdict polyhedron. Translucent facets, white oath core, blue confidence edges, red risk seam.
export function soul() {
  const group = new THREE.Group();
  const solid = new THREE.OctahedronGeometry(1, 0); solid.scale(0.9, 1.3, 0.9);
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), ps1({ color: 0xffffff, emissive: true }));
  const facets = new THREE.Mesh(flat(solid.clone()), ps1({ color: 0x9fbfe0, rim: 0xcfe8ff, alpha: 0.5, side: THREE.DoubleSide }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(solid), ps1({ color: 0x6fb6ff, emissive: true }));
  const seam = new THREE.Group();
  for (const dy of [-0.03, 0.03]) seam.add(lines([V(0.93, dy, 0), V(0, dy, 0.93), V(-0.93, dy, 0), V(0, dy, -0.93), V(0.93, dy, 0)], 0xff3b3b));
  group.add(coreMesh, facets, edges, seam);
  return {
    group,
    update(t, k) {
      group.rotation.y = t * 0.25;
      seam.scale.y = 1 + k * 6; // risk tightens the seam band as Soul takes the stage
      coreMesh.scale.setScalar(1 + Math.sin(t * 3) * 0.08 * k);
    },
  };
}

// Hands: dark tool-seed with a three-jaw chuck field and a hot forward seam.
export function hands() {
  const group = new THREE.Group();
  const tool = new THREE.Group(); tool.rotation.z = -Math.PI / 2 * 0.85; group.add(tool); // leans along its work direction
  tool.add(new THREE.Mesh(lathe([[0, -1.1], [0.25, -1.0], [0.42, -0.6], [0.46, 0], [0.4, 0.5], [0.24, 0.9], [0.05, 1.12]], 7), ps1({ color: 0x24272d, rim: 0x7a8699 })));
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 3, 8), ps1({ color: 0xff6a1a, emissive: true }));
  edge.position.y = 1.12; edge.rotation.x = Math.PI / 2; tool.add(edge);
  const enamel = ps1({ color: 0xc9824a, rim: 0xffd0a0 });
  const jaws = [0, 1, 2].map(i => {
    const around = new THREE.Group(); around.rotation.y = i * Math.PI * 2 / 3; tool.add(around);
    const jaw = new THREE.Group(); jaw.position.set(0.42, 0.35, 0); around.add(jaw);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.24), enamel); arm.position.y = 0.45; jaw.add(arm);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.2), enamel); tip.position.set(-0.12, 0.95, 0); tip.rotation.z = 0.7; jaw.add(tip);
    return jaw;
  });
  const sparks = [...Array(6)].map(() => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), ps1({ color: 0xffd08a, emissive: true }));
    tool.add(s); return s;
  });
  return {
    group,
    update(t, k) {
      const open = 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2)) * (0.4 + 0.6 * k);
      jaws.forEach(j => { j.rotation.z = -open; });
      sparks.forEach((s, i) => { // changed-file receipts: quick flecks at the cutting seam that fade
        const ph = (t * 1.7 + i / 6) % 1;
        s.visible = k > 0.2 && ph < 0.6;
        s.position.set(Math.sin(i * 7.1 + t * 3) * 0.35 * ph, 1.2 + ph * 0.6, Math.cos(i * 3.3 + t * 2) * 0.35 * ph);
      });
    },
  };
}

// Imagination: opal seed wrapped by six curling translucent ribbon-sheets with bright rims.
export function imagination() {
  const group = new THREE.Group();
  const seed = new THREE.Mesh(lathe([[0, -0.55], [0.3, -0.45], [0.42, -0.1], [0.38, 0.3], [0.22, 0.6], [0, 0.72]], 8), ps1({ color: 0xf4e8ff, rim: 0x9ff4ff }));
  const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.45, 6), ps1({ color: 0x3f8f86 }));
  calyx.rotation.x = Math.PI; calyx.position.y = -0.6;
  group.add(seed, calyx);

  const N = 14, ribbons = [];
  const cyan = new THREE.Color(0x7fe8ff), pink = new THREE.Color(0xf0a8ff), gold = new THREE.Color(0xffd27a);
  for (let k = 0; k < 6; k++) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((N + 1) * 2 * 3), col = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, c = cyan.clone().lerp(s < 0.5 ? pink : gold, Math.abs(s - 0.5) * 2);
      col.push(c.r, c.g, c.b, c.r * 0.8, c.g * 0.8, c.b);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const sheet = new THREE.Mesh(geo, ps1({ vcolor: true, emissive: true, alpha: 0.5, side: THREE.DoubleSide }));
    const rimGeo = new THREE.BufferGeometry(); rimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3));
    const rim = new THREE.LineSegments(rimGeo, ps1({ color: 0xcffcff, emissive: true }));
    group.add(sheet, rim);
    ribbons.push({ geo, rimGeo, phi: k * Math.PI / 3, sign: k % 2 ? 1 : -1 });
  }
  function write(open) {
    const c = new THREE.Vector3(), side = new THREE.Vector3(), up = V(0, 1, 0);
    for (const r of ribbons) {
      const p = r.geo.attributes.position.array, e = r.rimGeo.attributes.position.array;
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const rad = 0.3 + 1.5 * open * s * (1 - 0.6 * s * s);          // flare out, then curl back in
        const ang = r.phi + r.sign * 0.9 * s;                             // twist around the seed
        c.set(Math.cos(ang) * rad, -0.35 + 2.1 * s, Math.sin(ang) * rad);
        const tang = V(-Math.sin(ang), 0, Math.cos(ang));
        const curl = r.sign * 1.3 * s;                                    // sheet normal rolls along the blade
        side.copy(tang).multiplyScalar(Math.cos(curl)).addScaledVector(up, Math.sin(curl));
        const w = (0.06 + 0.5 * Math.pow(Math.sin(Math.PI * s), 0.8)) * 0.5;
        p.set([c.x + side.x * w, c.y + side.y * w, c.z + side.z * w, c.x - side.x * w, c.y - side.y * w, c.z - side.z * w], i * 6);
      }
      for (let i = 0; i < N; i++) for (let edge = 0; edge < 2; edge++) {
        const a = (i * 2 + edge) * 3, b = ((i + 1) * 2 + edge) * 3, o = (i * 2 + edge) * 6;
        e.set([p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2]], o);
      }
      r.geo.attributes.position.needsUpdate = true; r.rimGeo.attributes.position.needsUpdate = true;
      r.geo.computeBoundingSphere(); r.rimGeo.computeBoundingSphere();
    }
  }
  const filaments = [0, 1, 2, 3].map(i => {
    const a = i * 1.7, pts = [0, 1, 2, 3, 4].map(j => V(Math.cos(a) * 0.08 * j, 0.7 + j * 0.35, Math.sin(a) * 0.08 * j));
    group.add(lines(pts, 0xffc861));
    const bead = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), ps1({ color: 0xfff0b0, emissive: true }));
    group.add(bead); return { bead, pts };
  });
  let lastOpen = -1;
  return {
    group,
    update(t, k) {
      const open = 0.55 + 0.45 * k; // planning readiness opens the bloom
      if (Math.abs(open - lastOpen) > 0.004) { write(open); lastOpen = open; }
      group.rotation.y = t * 0.12;
      filaments.forEach(({ bead, pts }, i) => {
        const ph = (t * 0.4 + i / 4) % 1, j = ph * 4, a = pts[Math.floor(j)], b = pts[Math.min(4, Math.floor(j) + 1)];
        bead.position.lerpVectors(a, b, j % 1);
      });
    },
  };
}

// Life: memory nautilus seed. Teal shell on a logarithmic spiral, warm ember, beads on the same spiral.
export function life() {
  const group = new THREE.Group();
  const shell = new THREE.Group(); shell.rotation.x = -0.25; group.add(shell);
  const TMAX = 3.2 * Math.PI, rho = (t) => 0.12 * Math.exp(0.18 * t);
  const P = (t) => V(rho(t) * Math.cos(t), rho(t) * Math.sin(t), 0);
  const ring = 7, steps = 44, pos = [], idx = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * TMAX, c = P(t), tr = rho(t) * 0.62;
    const outward = V(Math.cos(t), Math.sin(t), 0);
    for (let j = 0; j < ring; j++) {
      const a = j / ring * Math.PI * 2;
      const v = c.clone().addScaledVector(outward, Math.cos(a) * tr).add(V(0, 0, Math.sin(a) * tr));
      pos.push(v.x, v.y, v.z);
    }
    if (i < steps) for (let j = 0; j < ring; j++) {
      const a = i * ring + j, b = i * ring + (j + 1) % ring;
      idx.push(a, b, a + ring, b, b + ring, a + ring);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  shell.add(new THREE.Mesh(geo, ps1({ color: 0x2f9e9a, rim: 0x9ff5ea, side: THREE.DoubleSide })));
  const seamOf = (t) => P(t).addScaledVector(V(Math.cos(t), Math.sin(t), 0), rho(t) * 0.66);
  shell.add(lines([...Array(61)].map((_, i) => seamOf(i / 60 * TMAX)), 0xd8f5ee));
  const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), ps1({ color: 0xffa24a, emissive: true }));
  ember.position.copy(P(TMAX)).multiplyScalar(0.8); shell.add(ember);
  const beads = [...Array(7)].map(() => {
    const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), ps1({ color: 0xf0ead8, emissive: true }));
    shell.add(b); return b;
  });
  shell.scale.setScalar(1.35);
  return {
    group,
    update(t, k) {
      group.rotation.y = Math.sin(t * 0.2) * 0.5;
      ember.scale.setScalar(1 + Math.sin(t * 2) * 0.15);
      beads.forEach((b, i) => { b.position.copy(seamOf(((t * 0.05 + i / 7) % 1) * TMAX)).multiplyScalar(1.08); });
    },
  };
}

// Eyes: evidence astrolabe. A black-glass lens on its +z axis, held in blue-metal gimbals,
// behind six spiral aperture petals; a proof lattice of meridians and latitudes over the lens
// hemisphere, a pale scan arc, and cyan evidence sparks that appear only as evidence arrives (k).
// Unknowns widen the aperture; confidence narrows and steadies it.
export function eyes() {
  const group = new THREE.Group();
  const lensGeo = lathe([[0, 0.34], [0.3, 0.3], [0.55, 0.18], [0.7, 0], [0.55, -0.18], [0.3, -0.3], [0, -0.34]], 12);
  lensGeo.rotateX(Math.PI / 2);
  const lens = new THREE.Mesh(lensGeo, ps1({ color: 0x07090c, rim: 0x5ff2ff }));
  const caustic = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.035, 3, 20), ps1({ color: 0x5ff2ff, emissive: true }));
  const metal = ps1({ color: 0x4a6a8f, rim: 0x9fc8ff });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 4, 20), metal);
  group.add(lens, caustic, ring);
  const ticks = [];
  for (let i = 0; i < 12; i++) { // graduations on the aperture ring
    const a = i / 12 * Math.PI * 2, r = 0.86, l = i % 3 ? 0.08 : 0.16;
    ticks.push(V(Math.cos(a) * r, Math.sin(a) * r, 0.1), V(Math.cos(a) * (r + l), Math.sin(a) * (r + l), 0.1));
  }
  ring.add(segs(ticks, 0xcfe2f0));

  // Aperture petals: log-spiral shutters pivoting on the rim, in the lens's tangent disk.
  const petalMat = ps1({ color: 0x3a5576, rim: 0x9fc8ff, side: THREE.DoubleSide });
  const petals = [...Array(6)].map((_, i) => {
    const a0 = i / 6 * Math.PI * 2, pivot = V(Math.cos(a0) * 0.8, Math.sin(a0) * 0.8, 0.36);
    const pos = [], idx = [], N = 6;
    for (let k = 0; k <= N; k++) {
      const s = k / N, rho = 0.8 * Math.exp(-1.3 * s), th = a0 + 1.2 * s, w = 0.17 * (1 - 0.7 * s) + 0.02;
      const c = V(Math.cos(th) * rho, Math.sin(th) * rho, 0), side = V(Math.cos(th), Math.sin(th), 0);
      const pa = c.clone().addScaledVector(side, w).sub(pivot), pb = c.clone().addScaledVector(side, -w).sub(pivot);
      pos.push(pa.x, pa.y, 0, pb.x, pb.y, 0);
      if (k < N) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const holder = new THREE.Group(); holder.position.copy(pivot); holder.add(new THREE.Mesh(geo, petalMat)); group.add(holder);
    // Opening swings the inner tip away from the axis; pick the rotation sign that does that.
    const tip = V((pos[N * 6] + pos[N * 6 + 3]) / 2, (pos[N * 6 + 1] + pos[N * 6 + 4]) / 2, 0);
    const out = (sgn) => tip.clone().applyAxisAngle(V(0, 0, 1), sgn * 0.3).add(pivot).setZ(0).length();
    holder.userData.sign = out(1) > out(-1) ? 1 : -1;
    return holder;
  });

  // Proof lattice: constraint lines over the lens hemisphere (meridians through the axis, two latitudes).
  const lattice = new THREE.Group(); group.add(lattice);
  const R = 1.0, arc = (f) => [...Array(13)].map((_, j) => f(j / 12 * Math.PI / 2));
  for (let m = 0; m < 3; m++) {
    const phi = m / 3 * Math.PI;
    for (const sgn of [1, -1]) lattice.add(lines(arc(th => V(Math.cos(phi) * Math.sin(th) * R * sgn, Math.sin(phi) * Math.sin(th) * R * sgn, Math.cos(th) * R)), 0xcfe2f0));
  }
  for (const th of [0.6, 1.15]) {
    const lat = lines(circlePts(Math.sin(th) * R, 18), 0xa8c4dc); lat.rotation.x = Math.PI / 2; lat.position.z = Math.cos(th) * R; lattice.add(lat);
  }

  // Gimbals: the astrolabe's outer rings.
  const gimbals = [1.16, 1.3].map((r, i) => {
    const g = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 3, 24), metal);
    g.rotation.set(i ? 0 : Math.PI / 2, i ? Math.PI / 2 : 0, 0); group.add(g); return g;
  });

  // Scan arc: a pale third of a circle sweeping the tangent disk, masked by the aperture.
  const scan = lines([...Array(9)].map((_, j) => { const a = j / 8 * Math.PI * 0.66; return V(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.4); }), 0xe8f6ff);
  group.add(scan);

  // Evidence sparks, snapped to fixed source directions on the hemisphere. No evidence, no sparks.
  const sparks = [[0.5, 0.3], [1.9, 0.8], [3.0, 0.45], [4.2, 1.0], [5.1, 0.65], [0.9, 1.2], [3.6, 1.25]].map(([phi, th]) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), ps1({ color: 0x6ff7ff, emissive: true }));
    s.position.set(Math.cos(phi) * Math.sin(th) * R, Math.sin(phi) * Math.sin(th) * R, Math.cos(th) * R); group.add(s); return s;
  });
  return {
    group,
    update(t, k) {
      const open = 0.95 - 0.55 * k + (1 - k) * 0.08 * Math.sin(t * 5.3);
      petals.forEach(p => { p.rotation.z = p.userData.sign * 1.1 * open; });
      lattice.rotation.z = t * 0.12;
      gimbals[0].rotation.y = t * 0.3; gimbals[1].rotation.x = t * 0.21;
      ring.rotation.z = -t * 0.08;
      scan.rotation.z = t * 1.4; scan.scale.setScalar(0.5 + 0.7 * open);
      sparks.forEach((s, i) => { s.visible = k > (i + 1) / 9; s.rotation.y = t * 2; });
    },
  };
}

// Face (Persona): speech anemone / phoneme lantern. Translucent superquadric bell with flared lip,
// continuous living mouth aperture, warm throat glow, swept speech ribbon, dim inner draft pearls,
// and brighter outer posted pearls escaping along wider streamlines as k rises.
export function face() {
  const group = new THREE.Group();
  const bell = new THREE.Mesh(
    lathe([[0, 1.04], [0.36, 0.96], [0.64, 0.68], [0.78, 0.28], [0.82, -0.08], [0.98, -0.34], [0.78, -0.42], [0.58, -0.22]], 12),
    ps1({ color: 0xf1d2b0, rim: 0xffe4c0, alpha: 0.58, side: THREE.DoubleSide }),
  );
  const throat = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 6),
    ps1({ color: 0xffa860, emissive: true }),
  );
  throat.scale.set(1, 0.65, 1); throat.position.y = -0.05;
  const aperture = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.045, 4, 18),
    ps1({ color: 0xffd29a, emissive: true }),
  );
  aperture.rotation.x = Math.PI / 2; aperture.position.y = -0.34;
  // Swept lemniscate speech ribbon cycling around the mouth-flow field.
  const ribbonPts = [...Array(33)].map((_, i) => {
    const a = i / 32 * Math.PI * 2;
    return V(Math.cos(a) * 1.12, -0.38 + Math.sin(a * 2) * 0.22, Math.sin(a) * 0.82);
  });
  const ribbon = lines(ribbonPts, 0xffd09a);
  group.add(bell, throat, aperture, ribbon);

  // Draft pearls orbit close and dim inside the bell; posted pearls escape wider and brighter outside.
  const drafts = [...Array(4)].map(() => {
    const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), ps1({ color: 0xc8a98a, emissive: true }));
    group.add(p); return p;
  });
  const posts = [...Array(6)].map(() => {
    const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), ps1({ color: 0xfff2dc, emissive: true }));
    group.add(p); return p;
  });
  return {
    group,
    update(t, k = 0.5) {
      const breath = 0.5 + 0.5 * Math.sin(t * 1.8);
      const open = 0.35 + 0.65 * k;
      throat.scale.set(0.85 + 0.25 * open + 0.06 * breath, 0.55 + 0.15 * open, 0.85 + 0.25 * open + 0.06 * breath);
      aperture.scale.set(0.88 + 0.22 * open, 0.55 + 0.55 * open, 1); // narrow crescent when quiet, fuller oval when speaking
      ribbon.rotation.y = t * 0.35;
      ribbon.scale.setScalar(0.82 + 0.28 * open);
      drafts.forEach((p, i) => {
        const a = -t * 0.7 + i * Math.PI / 2, r = 0.38 + 0.08 * Math.sin(t * 1.5 + i);
        p.position.set(Math.cos(a) * r, -0.15 + 0.14 * Math.sin(t * 1.7 + i), Math.sin(a) * r);
      });
      posts.forEach((p, i) => {
        const a = t * 0.55 + i * Math.PI / 3, r = 0.92 + 0.34 * open + 0.14 * Math.sin(t * 1.3 + i);
        p.position.set(Math.cos(a) * r, -0.38 + 0.18 * Math.sin(t * 2.1 + i), Math.sin(a) * r);
      });
    },
  };
}

// Body (Modeling): living load-bearing graph stone. Heavy green-black flattened geode mass,
// surface-domain enamel stress ribs (equator, meridian, two loxodromes), warm crown core,
// dark fault seams that tighten with confidence (k), and checkpoint pearls embedded at intersections.
export function body() {
  const group = new THREE.Group();
  const mass = new THREE.Group(); group.add(mass);
  // Superellipsoid-like flattened geode profile (exponent ~0.72, soft flat base).
  const geodePts = [...Array(13)].map((_, i) => {
    const th = (i / 12 - 0.5) * Math.PI;
    const c = Math.cos(th), s = Math.sin(th);
    const r = Math.pow(Math.max(0, c), 0.72) * 1.02;
    const y = Math.sign(s) * Math.pow(Math.abs(s), 0.72) * 0.76;
    return [r, y];
  });
  const stone = new THREE.Mesh(flat(lathe(geodePts, 10)), ps1({ color: 0x22332a, rim: 0x5b8f74 }));
  const coreGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), ps1({ color: 0xffd28a, emissive: true }));
  coreGlow.position.y = 0.76;
  mass.add(stone, coreGlow);

  // Sample points on the same superellipsoid surface so stress ribs stay seated on the body.
  const surf = (phi, th, lift = 1.03) => {
    const c = Math.cos(th), s = Math.sin(th);
    const r = Math.pow(Math.max(0, c), 0.72) * 1.02 * lift;
    const y = Math.sign(s) * Math.pow(Math.abs(s), 0.72) * 0.76 * lift;
    return V(Math.cos(phi) * r, y, Math.sin(phi) * r);
  };
  const N = 28;
  // Equator rib
  mass.add(lines([...Array(N + 1)].map((_, i) => surf(i / N * Math.PI * 2, 0)), 0x9fe0bf));
  // Primary meridian + orthogonal meridian ribs
  for (const basePhi of [0, Math.PI / 2]) {
    mass.add(lines([...Array(N + 1)].map((_, i) => {
      const a = i / N * Math.PI * 2;
      return surf(basePhi + (Math.cos(a) < 0 ? Math.PI : 0), Math.asin(Math.sin(a)));
    }), 0x8ad8b2));
  }
  // Two diagonal loxodrome load paths
  for (const sgn of [1, -1]) {
    mass.add(lines([...Array(N + 1)].map((_, i) => {
      const s = i / N * 2 - 1; // -1..1
      return surf(s * Math.PI * 0.85 * sgn + Math.PI / 4, s * 1.28);
    }), 0xb4f0d0));
  }
  // Dark fault seams between ribs (narrow and fade as confidence k rises).
  const faults = [0.65, -2.45].map(phi0 => {
    const f = lines([...Array(9)].map((_, i) => {
      const s = i / 8 - 0.5;
      return surf(phi0 + s * 0.42, s * 0.65 + 0.18, 1.035);
    }), 0x060d0a);
    mass.add(f); return f;
  });
  // Embedded checkpoint pearls at rib intersections (equator + upper/lower load nodes).
  const pearlCoords = [
    [0, 0], [Math.PI / 2, 0], [Math.PI, 0], [3 * Math.PI / 2, 0],
    [Math.PI / 4, 0.58], [5 * Math.PI / 4, 0.58], [3 * Math.PI / 4, -0.52], [7 * Math.PI / 4, -0.52],
  ];
  const pearls = pearlCoords.map(([phi, th]) => {
    const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), ps1({ color: 0xfff4d6, emissive: true }));
    p.position.copy(surf(phi, th, 1.04));
    mass.add(p); return p;
  });
  return {
    group,
    update(t, k = 0.5) {
      const breathe = 1 + Math.sin(t * 0.9) * 0.025;
      mass.scale.set(1, breathe, 1); // breathing preserves surface-domain rib registration
      group.rotation.y = t * 0.11;
      coreGlow.scale.setScalar(0.85 + 0.35 * k + Math.sin(t * 2.1) * 0.08);
      faults.forEach(f => { f.visible = k < 0.75; });
      pearls.forEach((p, i) => {
        const lit = k > (i + 0.5) / (pearls.length + 1) ? 1.15 : 0.72;
        p.scale.setScalar(lit + 0.08 * Math.sin(t * 2.5 + i));
      });
    },
  };
}

// Scaffolding: what stands of Epiphany after Eureka absorbed her.
export function scaffold(w, h) {
  const x = w / 2, pts = [];
  const c = [V(-x, 0, -x), V(x, 0, -x), V(x, 0, x), V(-x, 0, x)];
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4];
    for (const y of [0, h * 0.5, h]) pts.push(a.clone().setY(y), b.clone().setY(y));
    pts.push(a.clone(), a.clone().setY(h), a.clone(), b.clone().setY(h * 0.5)); // uprights and braces
  }
  return segs(pts, 0x3c4a58);
}

// Aquarium orbit slots: angle (deg) and ring fraction around Self.
export const SLOTS = {
  imagination: [135, 0.78], eyes: [35, 0.86], body: [215, 0.66], hands: [270, 0.82], soul: [325, 0.78], life: [80, 0.62], face: [298, 0.58],
};
/** Aquarium's XY grid mapped onto world XZ: +Y (grid forward) points away from the viewer, toward -z. */
export function slot(center, id, r) {
  const [deg, ring] = SLOTS[id], a = deg * Math.PI / 180;
  return V(center.x + Math.cos(a) * ring * r, center.y, center.z - Math.sin(a) * ring * r);
}
