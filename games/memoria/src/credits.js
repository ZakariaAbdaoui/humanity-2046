// ─────────────────────────────────────────────────────────────
//  CRÉDITS 3D — une spirale de cartes autour du sablier de MEMORIA,
//  entouré des 4 orbites des époques. Scène three.js séparée,
//  qui ne tourne que lorsque l'écran Crédits est ouvert.
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ERAS, CREDITS } from './data.js';

const T = THREE;
const STEP = (Math.PI * 2) / 4.8; // angle between two cards on the spiral
const DY = 1.55;                  // height between two cards
const R = 4.1;                    // spiral radius
const AUTO = 5.2;                 // seconds per card in autoplay
const ACCENTS = ['#8FF0FF', ...ERAS.map((e) => e.hex)];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => 1 - Math.pow(1 - k, 3);

function cardTexture(card, i, n) {
  const w = 1024, h = 640, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d'), acc = ACCENTS[i % ACCENTS.length];
  const r = 34, p = 18;
  const rr = () => { x.beginPath(); x.moveTo(p + r, p); x.arcTo(w - p, p, w - p, h - p, r); x.arcTo(w - p, h - p, p, h - p, r); x.arcTo(p, h - p, p, p, r); x.arcTo(p, p, w - p, p, r); x.closePath(); };
  // panel
  const bg = x.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, 'rgba(22,10,64,.92)'); bg.addColorStop(1, 'rgba(8,4,30,.92)');
  rr(); x.fillStyle = bg; x.fill();
  // scanlines
  x.save(); rr(); x.clip(); x.fillStyle = 'rgba(143,240,255,.035)';
  for (let y = p; y < h; y += 6) x.fillRect(0, y, w, 2);
  x.restore();
  // glowing border
  x.save(); x.shadowColor = acc; x.shadowBlur = 22; x.strokeStyle = acc; x.lineWidth = 4; rr(); x.stroke(); x.restore();
  // corner brackets
  x.strokeStyle = acc; x.lineWidth = 6;
  [[60, 60, 1, 1], [w - 60, 60, -1, 1], [60, h - 60, 1, -1], [w - 60, h - 60, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    x.beginPath(); x.moveTo(cx, cy + 34 * sy); x.lineTo(cx, cy); x.lineTo(cx + 34 * sx, cy); x.stroke();
  });
  // counter
  x.textAlign = 'right'; x.fillStyle = 'rgba(207,239,250,.55)'; x.font = '700 24px Orbitron, sans-serif';
  x.fillText(String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'), w - 96, 112);
  // kicker
  x.textAlign = 'left'; x.fillStyle = acc; x.font = '700 28px Orbitron, sans-serif';
  x.save(); x.shadowColor = acc; x.shadowBlur = 12; x.fillText(card.kicker, 96, 112); x.restore();
  x.fillRect(96, 132, 90, 4);
  // title (shrinks to fit)
  let fs = 74; x.font = `900 ${fs}px Orbitron, sans-serif`;
  while (x.measureText(card.title).width > w - 192 && fs > 36) { fs -= 2; x.font = `900 ${fs}px Orbitron, sans-serif`; }
  x.fillStyle = '#E9FCFF'; x.save(); x.shadowColor = acc; x.shadowBlur = 18; x.fillText(card.title, 96, 132 + 40 + fs); x.restore();
  // lines
  x.font = '600 33px Inter, sans-serif'; x.fillStyle = '#D6E8F5';
  const top = 132 + 40 + fs + 70;
  (card.lines || []).slice(0, 5).forEach((l, k) => x.fillText(l, 96, top + k * 50, w - 192));
  const tex = new T.CanvasTexture(c); tex.anisotropy = 8;
  return tex;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

export function createCredits(host) {
  const canvas = host.querySelector('#credits-gl');
  const dots = host.querySelector('#cr-dots');
  const list = host.querySelector('#cr-list');
  const N = CREDITS.length;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // accessible text version + nav dots
  CREDITS.forEach((c, i) => {
    const li = document.createElement('li');
    li.innerHTML = '<strong></strong> — <span></span>';
    li.querySelector('strong').textContent = c.kicker + ' : ' + c.title;
    li.querySelector('span').textContent = (c.lines || []).join(' · ');
    list.appendChild(li);
    const d = document.createElement('button');
    d.className = 'cr-dot'; d.type = 'button'; d.setAttribute('aria-label', 'Carte ' + (i + 1) + ' : ' + c.kicker);
    d.style.setProperty('--acc', ACCENTS[i % ACCENTS.length]);
    d.addEventListener('click', () => go(i));
    dots.appendChild(d);
  });

  let built = false, running = false, raf = 0;
  let renderer, composer, bloom, scene, camera, spiral, emblem, sand, stars, shards = [], orbits = [], cards = [];
  const clock = new T.Clock();
  const st = { scroll: -2.6, target: 0, open: 0, mx: 0, my: 0, tmx: 0, tmy: 0, auto: 0, pauseUntil: 0, drag: null, wheelAt: 0, shown: -1, layout: null };
  const ray = new T.Raycaster(), ndc = new T.Vector2();

  function go(i) { st.target = clamp(Math.round(i), 0, N - 1); st.pauseUntil = clock.elapsedTime + 8; st.auto = 0; }

  function build() {
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scene = new T.Scene();
    scene.background = new T.Color(0x0A0326);
    scene.fog = new T.FogExp2(0x0A0326, 0.028);
    camera = new T.PerspectiveCamera(45, 1, 0.1, 200);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new T.Vector2(512, 512), 0.85, 0.55, 0.62);
    composer.addPass(bloom);
    const glow = glowTexture();

    // ── EMBLEM: the MEMORIA hourglass inside its ring ──
    emblem = new T.Group(); scene.add(emblem);
    const cyan = new T.LineBasicMaterial({ color: 0x8FF0FF });
    const hg = new T.Group(); emblem.add(hg);
    const cone = new T.ConeGeometry(0.95, 1.25, 6, 1, true);
    const top = new T.LineSegments(new T.EdgesGeometry(cone), cyan); top.rotation.x = Math.PI; top.position.y = 0.625; hg.add(top);
    const bot = new T.LineSegments(new T.EdgesGeometry(cone), cyan); bot.position.y = -0.625; hg.add(bot);
    const cap = new T.CylinderGeometry(1.15, 1.15, 0.1, 6);
    [1.3, -1.3].forEach((y) => {
      const m = new T.Mesh(cap, new T.MeshBasicMaterial({ color: 0x1B0F55 })); m.position.y = y; hg.add(m);
      const e = new T.LineSegments(new T.EdgesGeometry(cap), cyan); e.position.y = y; hg.add(e);
    });
    // glass (faint fill)
    const glass = new T.MeshBasicMaterial({ color: 0x5CE1FF, transparent: true, opacity: 0.07, side: T.DoubleSide, depthWrite: false });
    const g1 = new T.Mesh(cone, glass); g1.rotation.x = Math.PI; g1.position.y = 0.625; hg.add(g1);
    const g2 = new T.Mesh(cone, glass); g2.position.y = -0.625; hg.add(g2);
    // sand: grains falling through the neck into a pile
    const SN = 320, sp = new Float32Array(SN * 3), sd = [];
    for (let i = 0; i < SN; i++) sd.push({ t: Math.random(), a: Math.random() * Math.PI * 2, r: Math.random(), s: 0.5 + Math.random() * 0.8 });
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    sand = new T.Points(sg, new T.PointsMaterial({ color: 0xFFD98A, size: 0.05, transparent: true, opacity: 0.95, depthWrite: false }));
    sand.userData.d = sd; hg.add(sand);
    // the logo ring
    const ring = new T.Mesh(new T.TorusGeometry(1.95, 0.03, 12, 120), new T.MeshBasicMaterial({ color: 0x8FF0FF }));
    emblem.add(ring);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: 0x5CE1FF, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending }));
    halo.scale.set(6, 6, 1); emblem.add(halo);
    // the four eras as orbiting satellites
    ERAS.forEach((e, i) => {
      const og = new T.Group();
      og.rotation.set(1.15 + i * 0.32, i * 0.9, 0.25 * (i % 2 ? 1 : -1));
      const rad = 2.4 + i * 0.32;
      og.add(new T.Mesh(new T.TorusGeometry(rad, 0.012, 8, 160), new T.MeshBasicMaterial({ color: e.col, transparent: true, opacity: 0.55 })));
      const sat = new T.Mesh(new T.IcosahedronGeometry(0.11, 1), new T.MeshBasicMaterial({ color: e.col }));
      const sg2 = new T.Sprite(new T.SpriteMaterial({ map: glow, color: e.col, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      sg2.scale.set(0.8, 0.8, 1); sat.add(sg2);
      og.add(sat); emblem.add(og);
      orbits.push({ g: og, sat, rad, speed: 0.55 - i * 0.08, phase: i * 1.7 });
    });

    // ── CARDS on a spiral ──
    spiral = new T.Group(); scene.add(spiral);
    const plane = new T.PlaneGeometry(3.6, 3.6 * 640 / 1024);
    CREDITS.forEach((c, i) => {
      const pivot = new T.Group();
      const a = i * STEP;
      pivot.position.set(Math.sin(a) * R, -i * DY, Math.cos(a) * R);
      pivot.rotation.y = a;
      const mat = new T.MeshBasicMaterial({ map: cardTexture(c, i, N), transparent: true, side: T.DoubleSide, depthWrite: false, color: 0xD0D0D0 });
      const mesh = new T.Mesh(plane, mat); mesh.userData.k = i;
      const back = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(ACCENTS[i % ACCENTS.length]), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
      back.scale.set(5, 3.4, 1); back.position.z = -0.05;
      pivot.add(back); pivot.add(mesh); spiral.add(pivot);
      cards.push({ pivot, mesh, mat, back });
    });
    // spiral rail: a faint helix through the cards
    const pts = [];
    for (let s = -1; s <= N; s += 0.05) pts.push(new T.Vector3(Math.sin(s * STEP) * (R + 0.02), -s * DY - 1.2, Math.cos(s * STEP) * (R + 0.02)));
    spiral.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x5CE1FF, transparent: true, opacity: 0.25 })));

    // ── BACKGROUND: stars + floating memory shards ──
    const SC = 2200, spos = new Float32Array(SC * 3), scol = new Float32Array(SC * 3);
    const palette = [new T.Color(0x8FF0FF), new T.Color(0xC9A2FF), new T.Color(0xFF8FD8), new T.Color(0xFFFFFF)];
    for (let i = 0; i < SC; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rr = 18 + Math.random() * 50, q = Math.sqrt(1 - u * u);
      spos.set([q * Math.cos(th) * rr, u * rr, q * Math.sin(th) * rr], i * 3);
      const col = palette[i % 4]; scol.set([col.r, col.g, col.b], i * 3);
    }
    const stg = new T.BufferGeometry();
    stg.setAttribute('position', new T.BufferAttribute(spos, 3)); stg.setAttribute('color', new T.BufferAttribute(scol, 3));
    stars = new T.Points(stg, new T.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
    scene.add(stars);
    for (let i = 0; i < 36; i++) {
      const geo = [new T.OctahedronGeometry(0.22), new T.TetrahedronGeometry(0.25), new T.IcosahedronGeometry(0.2)][i % 3];
      const m = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: new T.Color(ACCENTS[i % ACCENTS.length]), transparent: true, opacity: 0.6 }));
      m.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, -6 - Math.random() * 18);
      m.userData.v = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(0.8);
      m.userData.up = 0.15 + Math.random() * 0.35;
      scene.add(m); shards.push(m);
    }

    // ── INPUT ──
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      st.tmx = ((e.clientX - r.left) / r.width) * 2 - 1; st.tmy = -(((e.clientY - r.top) / r.height) * 2 - 1);
      if (st.drag) {
        const dx = e.clientX - st.drag.x, dy = e.clientY - st.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) st.drag.moved = true;
        st.target = clamp(st.drag.t - dx / 240 - dy / 200, -0.4, N - 0.6);
      }
    });
    canvas.addEventListener('pointerdown', (e) => { st.drag = { x: e.clientX, y: e.clientY, t: st.target, moved: false }; st.pauseUntil = clock.elapsedTime + 8; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
    const up = (e) => {
      if (!st.drag) return;
      const d = st.drag; st.drag = null;
      if (d.moved) { go(st.target); return; }
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(cards.map((c) => c.mesh))[0];
      if (hit) go(hit.object.userData.k);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', () => { if (st.drag) { st.drag = null; go(st.target); } });
    host.addEventListener('wheel', (e) => {
      e.preventDefault();
      const now = performance.now(); if (now - st.wheelAt < 380 || Math.abs(e.deltaY) < 4) return;
      st.wheelAt = now; go(Math.round(st.target) + Math.sign(e.deltaY));
    }, { passive: false });
    host.addEventListener('keydown', (e) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.code)) { e.preventDefault(); go(Math.round(st.target) + 1); }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.code)) { e.preventDefault(); go(Math.round(st.target) - 1); }
      if (e.code === 'Home') go(0);
      if (e.code === 'End') go(N - 1);
    });
    host.querySelector('#cr-prev').addEventListener('click', () => go(Math.round(st.target) - 1));
    host.querySelector('#cr-next').addEventListener('click', () => go(Math.round(st.target) + 1));
    window.addEventListener('resize', () => { if (running) resize(); });
    built = true;
  }

  function resize() {
    const w = Math.max(320, host.clientWidth), h = Math.max(320, host.clientHeight), portrait = w / h < 1;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    st.layout = portrait
      ? { front: 0, z: 15.5, lookX: 0, ex: 0, ey: 3.4, es: 0.62, sy: -1.6 }
      : { front: 0.62, z: 11, lookX: 0.35, ex: -1.9, ey: 0.15, es: 1, sy: 0 };
  }

  function updateDots(k) {
    if (k === st.shown) return; st.shown = k;
    [...dots.children].forEach((d, i) => { d.classList.toggle('on', i === k); d.setAttribute('aria-current', i === k ? 'true' : 'false'); });
  }

  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, L = st.layout, slow = reduce ? 0.25 : 1;

    // autoplay: one card every few seconds, then rewind the spiral
    if (!st.drag && t > st.pauseUntil) {
      st.auto += dt;
      if (st.auto > AUTO) { st.auto = 0; st.target = st.target >= N - 1 ? 0 : Math.round(st.target) + 1; }
    }
    st.scroll += (st.target - st.scroll) * Math.min(1, dt * (Math.abs(st.target - st.scroll) > 2 ? 2.2 : 3.6));
    st.open = Math.min(1, st.open + dt / 1.4);
    st.mx += (st.tmx - st.mx) * Math.min(1, dt * 3); st.my += (st.tmy - st.my) * Math.min(1, dt * 3);
    updateDots(clamp(Math.round(st.scroll), 0, N - 1));

    // spiral
    spiral.rotation.y = L.front - st.scroll * STEP;
    spiral.position.y = st.scroll * DY + L.sy;
    cards.forEach((c, i) => {
      const d = Math.abs(i - st.scroll), w = Math.max(0, 1 - d);
      c.mat.opacity = clamp(1 - d * 0.62, 0.07, 1) * ease(st.open);
      const s = 1 - Math.min(d, 2) * 0.09 + w * 0.04;
      c.pivot.scale.setScalar(s);
      // face the camera when in front, follow the mouse a little
      c.mesh.rotation.set(-st.my * 0.14 * w + Math.sin(t * 0.8 + i) * 0.03 * slow, -L.front * 0.75 * w + st.mx * 0.22 * w, 0);
      c.mesh.position.y = Math.sin(t * 1.1 + i * 1.3) * 0.05 * slow;
      c.back.material.opacity = w * 0.32 * (0.85 + Math.sin(t * 2.4) * 0.15);
      c.back.rotation.copy(c.mesh.rotation);
    });

    // emblem
    const eo = ease(st.open);
    emblem.position.set(L.ex, L.ey + Math.sin(t * 0.9) * 0.08, 0);
    emblem.scale.setScalar(L.es * (0.2 + 0.8 * eo));
    emblem.rotation.y = t * 0.25 * slow + st.mx * 0.3;
    emblem.rotation.x = Math.sin(t * 0.4) * 0.12 + st.my * 0.15;
    emblem.children[0].rotation.z = Math.sin(t * 0.5) * 0.06;
    orbits.forEach((o) => { const a = o.phase + t * o.speed * slow; o.sat.position.set(Math.cos(a) * o.rad, Math.sin(a) * o.rad, 0); o.g.rotation.z += dt * 0.05 * slow; });
    // sand grains
    const pa = sand.geometry.attributes.position, sd = sand.userData.d;
    for (let i = 0; i < sd.length; i++) {
      const g = sd[i]; g.t += dt * 0.35 * g.s * slow; if (g.t > 1) { g.t -= 1; g.a = Math.random() * Math.PI * 2; g.r = Math.random(); }
      let x, y, z;
      if (g.t < 0.35) { const k = g.t / 0.35, rr = 0.6 * (1 - k) * Math.sqrt(g.r); x = Math.cos(g.a) * rr; z = Math.sin(g.a) * rr; y = 0.95 * (1 - k) * 0.9 + 0.02; }
      else if (g.t < 0.7) { const k = (g.t - 0.35) / 0.35; x = Math.cos(g.a) * 0.02; z = Math.sin(g.a) * 0.02; y = -k * 0.95; }
      else { const rr = 0.72 * Math.sqrt(g.r); x = Math.cos(g.a) * rr; z = Math.sin(g.a) * rr; y = -1.22 + (0.42 - rr * 0.55); }
      pa.setXYZ(i, x, y, z);
    }
    pa.needsUpdate = true;

    // background
    stars.rotation.y += dt * 0.01 * slow; stars.rotation.x = st.my * 0.05;
    shards.forEach((m) => {
      m.rotation.x += m.userData.v.x * dt * slow; m.rotation.y += m.userData.v.y * dt * slow;
      m.position.y += m.userData.up * dt * slow; if (m.position.y > 10) m.position.y = -10;
    });

    // camera: gentle parallax + intro dolly
    camera.position.set(st.mx * 1.1, 0.4 + st.my * 0.7, L.z + (1 - eo) * 6);
    camera.lookAt(L.lookX, 0, 0);
    bloom.strength = 0.85 + Math.sin(t * 1.6) * 0.08;
    composer.render();
  }

  return {
    open() {
      if (running) return;
      try { if (!built) build(); } catch (e) { console.error(e); host.classList.add('cr-fallback'); return; }
      host.classList.remove('cr-fallback');
      resize();
      st.scroll = -2.6; st.target = 0; st.open = 0; st.auto = 0; st.pauseUntil = 0; st.shown = -1;
      running = true; clock.start(); loop();
      setTimeout(() => host.focus(), 30);
    },
    close() { running = false; cancelAnimationFrame(raf); }
  };
}
