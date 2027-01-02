// Eureka: a PS1-style world the camera flies through as the page scrolls.
// One timeline owns everything: scroll position -> path parameter u -> camera, organs, staccato lines.
import * as THREE from 'three';
import { shared, framebuffer } from './ps1.js?v=20270102b';
import { buildWorld } from './world.js?v=20270102b';

const smooth = (x) => x * x * (3 - 2 * x);
const REDUCED_QUERY = matchMedia('(prefers-reduced-motion: reduce)');
const PARAMS = new URLSearchParams(location.search);
const DEBUG = PARAMS.has('debug');
const BASE_LINES = 240; // shorter screen side, in rendered pixels

function scrollToHash() {
  if (!location.hash || PARAMS.has('wp')) return;
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { id = location.hash.slice(1); }
  const target = id ? document.getElementById(id) : null;
  if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
}

function boot() {
  const canvas = document.getElementById('scene');
  let renderer = null;
  let fb = null;
  let world = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(1);
    fb = framebuffer(renderer);
    world = buildWorld();
  } catch {
    fb?.dispose();
    renderer?.dispose();
    document.documentElement.classList.remove('motion');
    canvas?.remove(); // no WebGL or Canvas2D: stay on readable static prose
    return;
  }

  let reduced = REDUCED_QUERY.matches;
  let motion = !reduced;
  if (motion) document.documentElement.classList.add('motion');

  const camera = new THREE.PerspectiveCamera(58, 4 / 3, 0.05, 60);
  const skyCam = new THREE.PerspectiveCamera(58, 4 / 3, 5, 3000); // shares the camera's rotation, never its position

  // ---------- scroll timeline: the single owner of u ----------
  const sections = [...document.querySelectorAll('[data-stop]')];
  const stopIds = Object.keys(world.U); // insertion order = route order
  const U_OF = sections.map(s => world.U[s.dataset.stop]);
  {
    const order = sections.map(s => s.dataset.stop).join(',');
    if (order !== stopIds.join(',')) console.error('[eureka] page sections and route stops disagree', { order, stops: stopIds.join(',') });
  }
  // Framing: push the subject away from the section's text panel. Owned by the DOM (panel side), eased by u.
  const SHIFT = sections.map(s => s.classList.contains('hero') ? 0 : s.classList.contains('right') ? -0.2 : 0.18);
  function shiftAt(u) {
    for (let i = 0; i < U_OF.length - 1; i++) if (u <= U_OF[i + 1]) {
      const f = (u - U_OF[i]) / (U_OF[i + 1] - U_OF[i] || 1);
      return SHIFT[i] + (SHIFT[i + 1] - SHIFT[i]) * smooth(Math.min(1, Math.max(0, f)));
    }
    return SHIFT[SHIFT.length - 1];
  }

  const staccatoItems = [...document.querySelectorAll('.staccato')].map(section => ({
    section,
    lines: [...section.querySelectorAll('.line')].map(el => ({
      el,
      opacity: null,
      transform: null,
      visible: null,
    })),
  }));

  function clearStaccatoStyles() {
    for (const { lines } of staccatoItems) {
      for (const item of lines) {
        item.el.style.opacity = '';
        item.el.style.transform = '';
        item.el.style.visibility = '';
        item.el.style.pointerEvents = '';
        item.opacity = null;
        item.transform = null;
        item.visible = null;
      }
    }
  }

  function currentSection() {
    const mid = innerHeight / 2;
    let best = sections[0] || null;
    let bestEdgeDist = Infinity;
    let bestCenterDist = Infinity;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      const edgeDist = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0;
      const centerDist = Math.abs(r.top + r.height / 2 - mid);
      if (edgeDist < bestEdgeDist || (edgeDist === bestEdgeDist && centerDist < bestCenterDist)) {
        bestEdgeDist = edgeDist;
        bestCenterDist = centerDist;
        best = s;
      }
    }
    return best;
  }

  let anchors = [];
  const measure = () => { anchors = sections.map(s => s.offsetTop + s.offsetHeight / 2 - innerHeight / 2); };
  function targetU() {
    const y = scrollY, a = anchors;
    if (!a.length || y <= a[0]) return U_OF[0] ?? 0;
    for (let i = 0; i < a.length - 1; i++) {
      if (y < a[i + 1]) {
        const denom = a[i + 1] - a[i];
        const f = denom > 0 ? (y - a[i]) / denom : 0;
        const e = reduced ? (f < 0.5 ? 0 : 1) : smooth(f); // reduced motion: hold still frames instead of flying
        return U_OF[i] + (U_OF[i + 1] - U_OF[i]) * e;
      }
    }
    return U_OF[U_OF.length - 1];
  }

  // Staccato: line 1 starts visible on entry, subsequent lines slide in/hold/slide out, last holds.
  function updateStaccato() {
    if (!motion) return;
    for (const { section, lines } of staccatoItems) {
      const k = lines.length;
      if (k === 0) continue;
      const span = section.offsetHeight - innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, (scrollY - section.offsetTop) / span)) : 0;
      for (let j = 0; j < k; j++) {
        const item = lines[j];
        const local = p * k - j;
        let x = 0, o = 0;
        if ((local >= 0 && local < 1) || (j === k - 1 && local >= 1)) {
          const inT = j === 0 ? 1 : Math.min(1, local / 0.22);
          const outT = j === k - 1 ? 0 : Math.max(0, (local - 0.78) / 0.22);
          x = (1 - smooth(inT)) * 6 - smooth(outT) * 6;
          o = smooth(inT) * (1 - smooth(outT));
        }
        const vis = o > 0.01;
        const opStr = o.toFixed(3);
        const trStr = `translateX(${x.toFixed(2)}vw)`;
        if (item.opacity !== opStr) { item.el.style.opacity = opStr; item.opacity = opStr; }
        if (item.transform !== trStr) { item.el.style.transform = trStr; item.transform = trStr; }
        if (item.visible !== vis) {
          item.el.style.visibility = vis ? 'visible' : 'hidden';
          item.el.style.pointerEvents = vis ? 'auto' : 'none';
          item.visible = vis;
        }
      }
    }
  }

  // ---------- sizing ----------
  let alive = true;
  let rafId = 0;
  function resize() {
    if (innerWidth <= 0 || innerHeight <= 0) return;
    const aspect = innerWidth / innerHeight;
    const maxDim = Math.min(2048, renderer.capabilities.maxTextureSize || 2048);
    let h = aspect >= 1 ? BASE_LINES : Math.round(BASE_LINES / aspect);
    let w = aspect >= 1 ? Math.round(BASE_LINES * aspect) : BASE_LINES;
    if (w > maxDim || h > maxDim) {
      const scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    w = Math.max(1, w);
    h = Math.max(1, h);
    renderer.setSize(w, h, false);
    fb.setSize(w, h);
    shared.uRes.value.set(w, h);
    for (const c of [camera, skyCam]) { c.aspect = aspect; c.updateProjectionMatrix(); }
    measure();
  }
  const onResize = () => {
    if (!alive) return;
    resize();
    if (reduced) render(0, 0);
  };
  addEventListener('resize', onResize);
  resize();
  if (motion) scrollToHash();
  let u = targetU();

  let userScrolled = false;
  let wpScrollY = null;
  const markUserScrolled = () => { userScrolled = true; };
  const onWpScroll = () => {
    if (wpScrollY !== null && Math.abs(scrollY - wpScrollY) > 2) userScrolled = true;
  };
  if (PARAMS.has('wp')) {
    addEventListener('wheel', markUserScrolled, { passive: true, once: true });
    addEventListener('touchmove', markUserScrolled, { passive: true, once: true });
    addEventListener('scroll', onWpScroll, { passive: true });
  }

  const applyWp = () => {
    // Dev probe: ?wp=N (fractional ok) jumps straight to a section's stop, for headless captures.
    if (userScrolled) return;
    const wp = parseFloat(PARAMS.get('wp'));
    if (Number.isNaN(wp) || !anchors.length) return;
    const w = Math.max(0, Math.min(anchors.length - 1, wp));
    const i = Math.floor(w), f = w - i;
    scrollTo(0, anchors[i] + (i + 1 < anchors.length ? (anchors[i + 1] - anchors[i]) * f : 0));
    wpScrollY = scrollY;
    u = targetU();
  };
  applyWp();

  const syncAnchors = () => {
    if (!alive) return;
    measure(); // fonts shift layout
    applyWp();
    if (reduced) render(0, 0);
  };
  addEventListener('load', syncAnchors);
  document.fonts?.ready.then(syncAnchors);

  // ---------- frame ----------
  const probeEl = document.getElementById('probe');
  if (DEBUG) probeEl.hidden = false;
  const LIGHT = new THREE.Vector3(0.35, 1, 0.55).normalize();
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const W = world.U;
  const ctx = {
    u: 0, end: 0,
    near(id, width = 0.02) { return 1 - clamp01(Math.abs(ctx.u - W[id]) / width); },
  };
  let last = performance.now(), fps = 60, lastReducedU = NaN;
  function render(t, dt) {
    shared.uTime.value = t;

    const tu = targetU();
    u = reduced ? tu : u + (tu - u) * (1 - Math.exp(-dt * 5));
    if (reduced) lastReducedU = u;
    camera.position.copy(world.posCurve.getPoint(u));
    camera.lookAt(world.lookCurve.getPoint(u));
    camera.updateMatrixWorld();
    skyCam.quaternion.copy(camera.quaternion);
    const { x: rw, y: rh } = shared.uRes.value, shift = rw >= rh ? shiftAt(u) : 0;
    for (const c of [camera, skyCam]) c.setViewOffset(rw, rh, -shift * rw, 0, rw, rh);
    shared.uLightDir.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);

    ctx.u = u;
    ctx.end = clamp01((u - W.forge) / (W.home - W.forge));
    shared.uEnd.value = ctx.end;
    shared.uProbe.value = clamp01((u - W.mind) / (W.mutation - W.mind));
    for (const a of world.anims) a(t, ctx, dt);
    world.skyUpdate(t, u, camera.position.y, dt);

    updateStaccato();
    fb.render(world.sky, skyCam, world.scene, camera);

    if (DEBUG) {
      const sec = anchors.reduce((best, a, i) => Math.abs(a - scrollY) < Math.abs(anchors[best] - scrollY) ? i : best, 0);
      const p = camera.position;
      probeEl.textContent = `u ${u.toFixed(3)} -> ${tu.toFixed(3)}\nstop ${sections[sec]?.dataset.stop}  probe ${shared.uProbe.value.toFixed(2)} end ${ctx.end.toFixed(2)}\ncam ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\nres ${shared.uRes.value.x}x${shared.uRes.value.y}  ${fps.toFixed(0)} fps\nmotion ${motion} reduced ${reduced}`;
    }
  }

  const onScroll = () => {
    if (!alive || !reduced) return;
    const tu = targetU();
    if (tu !== lastReducedU) render(0, 0);
  };

  function tick(now) {
    if (!alive) return;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
    render(now / 1000, dt);
    rafId = requestAnimationFrame(tick);
  }
  function startLoop() {
    if (rafId) return;
    last = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  const onReducedChange = (ev) => {
    if (!alive) return;
    const nextReduced = ev.matches;
    if (nextReduced === reduced) return;
    const anchorSection = currentSection();
    reduced = nextReduced;
    motion = !reduced;
    if (reduced) {
      stopLoop();
      document.documentElement.classList.remove('motion');
      clearStaccatoStyles();
      if (anchorSection) anchorSection.scrollIntoView({ behavior: 'auto', block: 'start' });
      measure();
      u = targetU();
      lastReducedU = NaN;
      addEventListener('scroll', onScroll, { passive: true });
      render(0, 0);
    } else {
      removeEventListener('scroll', onScroll);
      document.documentElement.classList.add('motion');
      if (anchorSection) anchorSection.scrollIntoView({ behavior: 'auto', block: 'start' });
      measure();
      u = targetU();
      updateStaccato();
      startLoop();
    }
  };
  REDUCED_QUERY.addEventListener('change', onReducedChange);

  if (reduced) {
    addEventListener('scroll', onScroll, { passive: true });
    render(0, 0);
  } else {
    updateStaccato();
    startLoop();
  }

  canvas.addEventListener('webglcontextlost', () => {
    alive = false;
    motion = false;
    stopLoop();
    removeEventListener('resize', onResize);
    removeEventListener('scroll', onScroll);
    removeEventListener('scroll', onWpScroll);
    removeEventListener('wheel', markUserScrolled);
    removeEventListener('touchmove', markUserScrolled);
    removeEventListener('load', syncAnchors);
    REDUCED_QUERY.removeEventListener('change', onReducedChange);
    const anchorSection = currentSection();
    document.documentElement.classList.remove('motion');
    clearStaccatoStyles();
    if (anchorSection) anchorSection.scrollIntoView({ behavior: 'auto', block: 'start' });
    fb.dispose();
    renderer.dispose();
    canvas.remove();
  });
}

boot();
