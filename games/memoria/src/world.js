// ─────────────────────────────────────────────────────────────
//  MEMORIA — construction du musée 3D
//  Hall (2046) + 4 salles, chacune dans le style de son époque :
//   I   2006-2015 → 'classic'  : salon ancien (papier peint damassé, parquet, lustre, cadres dorés)
//   II  2016-2025 → 'gallery'  : galerie contemporaine « white cube »
//   III 2026-2035 → 'lab'      : laboratoire numérique (écrans, serveurs, néons)
//   IV  2036-2046 → 'future'   : station techno 2046 (hologrammes, verrière sur l'espace)
// ─────────────────────────────────────────────────────────────
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ERAS, MODELS, MASTERPIECES, STATUES } from './data.js';

const BASE = import.meta.env.BASE_URL;

export function buildWorld({ T, renderer, scene: ws, onChange }) {
  const rooms = [], doors = [], exhibits = [], picks = [], floors = [], reflectors = [], neonMats = [], updaters = [];
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // ───────── helpers ─────────
  const lin = (c) => new T.Color(c).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const cnv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; draw(c.getContext('2d'), w, h || w); return c; };
  const tex = (c, sx, sy, color) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(sx || 1, sy || 1); t.anisotropy = maxAniso; if (color) t.encoding = T.sRGBEncoding; return t; };
  const ctex = (c) => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = maxAniso; return t; };
  const normalFrom = (src, k) => {
    const s = src.width, d = src.getContext('2d').getImageData(0, 0, s, s).data;
    return cnv(s, s, (x) => {
      const out = x.createImageData(s, s), hgt = (i, j) => d[(((j + s) % s) * s + ((i + s) % s)) * 4] / 255;
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
        const dx = (hgt(i + 1, j) - hgt(i - 1, j)) * k, dy = (hgt(i, j + 1) - hgt(i, j - 1)) * k, l = Math.hypot(dx, dy, 1), o = (j * s + i) * 4;
        out.data[o] = (-dx / l * 0.5 + 0.5) * 255; out.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
      }
      x.putImageData(out, 0, 0);
    });
  };
  const blob = (x, px, py, r, c, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(' + c + ',' + a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  const noise = (x, s, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,' + a + ')' : 'rgba(255,255,255,' + a + ')'; x.fillRect(rnd(0, s), rnd(0, s), rnd(1, 3), rnd(1, 3)); } };

  // ───────── procedural surfaces ─────────
  const terrazzoC = cnv(1024, 1024, (x, s) => {
    x.fillStyle = '#8f8a84'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) blob(x, rnd(0, s), rnd(0, s), rnd(60, 240), i % 2 ? '60,56,52' : '255,250,240', 0.07);
    const chips = ['#5d5853', '#b8b2a9', '#6e665e', '#cfc7ba', '#4a4642', '#9d9184'];
    for (let i = 0; i < 11000; i++) { x.globalAlpha = rnd(0.45, 0.9); x.fillStyle = chips[i % chips.length]; x.beginPath(); x.ellipse(rnd(0, s), rnd(0, s), rnd(0.5, 3), rnd(0.5, 2.4), rnd(0, 3), 0, 6.3); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = 'rgba(28,26,24,.6)';
    [0, s / 2].forEach((p) => { x.fillRect(0, p - 1, s, 3); x.fillRect(p - 1, 0, 3, s); });
  });
  const roughC = cnv(512, 512, (x, s) => {
    x.fillStyle = '#4a4a4a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) blob(x, rnd(0, s), rnd(0, s), rnd(20, 120), i % 2 ? '120,120,120' : '30,30,30', 0.35);
  });
  const plasterC = cnv(512, 512, (x, s) => { x.fillStyle = '#ece8e1'; x.fillRect(0, 0, s, s); noise(x, s, 26000, 0.04); for (let i = 0; i < 40; i++) blob(x, rnd(0, s), rnd(0, s), rnd(40, 160), '120,110,100', 0.02); });
  const plasterH = cnv(256, 256, (x, s) => { x.fillStyle = '#808080'; x.fillRect(0, 0, s, s); for (let i = 0; i < 5000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(rnd(0, s), rnd(0, s), rnd(0.6, 2.2), 0, 6.3); x.fill(); } });
  const plasterN = normalFrom(plasterH, 1.6);
  const woodC = cnv(512, 512, (x, s) => {
    x.fillStyle = '#8a5a35'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) { const y0 = rnd(0, s), a = rnd(2, 9), f = rnd(0.004, 0.015), ph = rnd(0, 6); x.strokeStyle = 'rgba(' + (Math.random() < 0.6 ? '50,26,10' : '190,140,95') + ',' + rnd(0.08, 0.3) + ')'; x.lineWidth = rnd(0.6, 2.6); x.beginPath(); for (let px = 0; px <= s; px += 8) x.lineTo(px, y0 + Math.sin(px * f + ph) * a); x.stroke(); }
  });
  // white marble with grey veins
  const marbleC = cnv(1024, 1024, (x, s) => {
    x.fillStyle = '#efece6'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 30; i++) blob(x, rnd(0, s), rnd(0, s), rnd(80, 260), i % 2 ? '200,196,190' : '255,255,255', 0.25);
    x.filter = 'blur(1.2px)';
    for (let i = 0; i < 22; i++) {
      let px = rnd(0, s), py = rnd(0, s), ang = rnd(0, 6.3); x.strokeStyle = 'rgba(105,105,115,' + rnd(0.15, 0.45) + ')'; x.lineWidth = rnd(0.6, 2.8); x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 60; k++) { ang += rnd(-0.5, 0.5); px += Math.cos(ang) * 12; py += Math.sin(ang) * 12; x.lineTo(px, py); }
      x.stroke();
    }
    x.filter = 'none'; noise(x, s, 8000, 0.025);
  });
  // deep red damask wallpaper (classic room)
  const damaskC = cnv(512, 512, (x, s) => {
    x.fillStyle = '#58141e'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.045)' : 'rgba(255,255,255,.018)'; x.fillRect(i * s / 32, 0, s / 64, s); }
    const fleur = (cx, cy, k) => {
      x.save(); x.translate(cx, cy);
      [1, -1].forEach((sd) => {
        x.save(); x.scale(sd, 1);
        x.beginPath(); x.moveTo(0, -k); x.bezierCurveTo(k * 0.3, -k * 0.72, k * 0.3, -k * 0.25, 0, -k * 0.02); x.closePath(); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(k * 0.08, -k * 0.06); x.bezierCurveTo(k * 0.5, -k * 0.2, k * 0.78, -k * 0.7, k * 0.46, -k * 0.78); x.bezierCurveTo(k * 0.3, -k * 0.8, k * 0.3, -k * 0.52, k * 0.5, -k * 0.5); x.bezierCurveTo(k * 0.46, -k * 0.2, k * 0.2, k * 0.05, k * 0.06, k * 0.08); x.closePath(); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(k * 0.05, k * 0.14); x.bezierCurveTo(k * 0.32, k * 0.2, k * 0.48, k * 0.45, k * 0.3, k * 0.62); x.bezierCurveTo(k * 0.22, k * 0.42, k * 0.1, k * 0.36, 0, k * 0.36); x.closePath(); x.fill(); x.stroke();
        x.restore();
      });
      x.fillRect(-k * 0.22, -k * 0.04, k * 0.44, k * 0.1); x.strokeRect(-k * 0.22, -k * 0.04, k * 0.44, k * 0.1);
      x.restore();
    };
    x.fillStyle = 'rgba(132,40,50,.75)'; x.strokeStyle = 'rgba(214,170,100,.28)'; x.lineWidth = 1.6;
    [[0.25, 0.25], [0.75, 0.75], [0.75, -0.25], [0.25, 1.25], [-0.25, 0.75], [1.25, 0.75]].forEach(([u, v]) => fleur(u * s, v * s, s * 0.2));
    x.fillStyle = 'rgba(214,170,100,.22)'; [[0.75, 0.25], [0.25, 0.75], [0.25, -0.25], [0.75, 1.25]].forEach(([u, v]) => { x.save(); x.translate(u * s, v * s); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore(); });
    noise(x, s, 9000, 0.03);
  });
  // English-style oak parquet (classic room) : 1 texture = 2 m
  const parquetC = cnv(1024, 1024, (x, s) => {
    const rowH = s / 16; const tones = ['#9a6a3e', '#8d5e35', '#a8774a', '#7f5530', '#b0814f'];
    for (let r = 0; r < 16; r++) {
      let px = -rnd(0, s / 3);
      while (px < s) {
        const L = rnd(s / 5, s / 2.5); x.fillStyle = tones[Math.floor(rnd(0, tones.length))]; x.fillRect(px, r * rowH, L, rowH);
        for (let k = 0; k < 7; k++) { x.strokeStyle = 'rgba(' + (Math.random() < 0.6 ? '60,32,14' : '205,160,110') + ',' + rnd(0.08, 0.25) + ')'; x.lineWidth = rnd(0.5, 1.6); x.beginPath(); const yy = r * rowH + rnd(2, rowH - 2), f = rnd(0.01, 0.03), ph = rnd(0, 6); for (let q = 0; q <= L; q += 6) x.lineTo(px + q, yy + Math.sin(q * f + ph) * 1.5); x.stroke(); }
        x.fillStyle = 'rgba(30,16,8,.7)'; x.fillRect(px, r * rowH, 1.5, rowH);
        px += L;
      }
      x.fillStyle = 'rgba(30,16,8,.6)'; x.fillRect(0, r * rowH, s, 1.5);
    }
  });
  // persian rug
  const rugC = cnv(512, 768, (x, w, h) => {
    x.fillStyle = '#6a1a1f'; x.fillRect(0, 0, w, h);
    const band = (m, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.strokeRect(m, m, w - 2 * m, h - 2 * m); };
    band(14, '#1f2a4a', 22); band(34, '#c99a4a', 6); band(52, '#1f2a4a', 18); band(70, '#d8b878', 3);
    for (let i = 0; i < 26; i++) { const yy = 30 + i * (h - 60) / 25; x.fillStyle = '#c99a4a'; x.beginPath(); x.arc(24, yy, 4, 0, 6.3); x.arc(w - 24, yy, 4, 0, 6.3); x.fill(); }
    x.save(); x.translate(w / 2, h / 2);
    [[150, '#1f2a4a'], [120, '#c99a4a'], [96, '#8a2a2a'], [60, '#1f2a4a'], [30, '#d8b878']].forEach(([r, c]) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, -r * 1.3); x.lineTo(r, 0); x.lineTo(0, r * 1.3); x.lineTo(-r, 0); x.closePath(); x.fill(); });
    x.restore();
    for (let i = 0; i < 70; i++) { const px = rnd(90, w - 90), py = rnd(90, h - 90); if (Math.hypot((px - w / 2) / 150, (py - h / 2) / 195) < 1.1) continue; x.fillStyle = ['#c99a4a', '#1f2a4a', '#d8b878'][i % 3]; x.beginPath(); x.arc(px, py, rnd(3, 7), 0, 6.3); x.fill(); }
    noise(x, w, 20000, 0.06);
  });
  // gilded ornament relief → normal map for picture frames
  const ornH = cnv(256, 256, (x, s) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const px = rnd(0, s), py = rnd(0, s), r = rnd(6, 20); x.strokeStyle = Math.random() < 0.6 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.4)'; x.lineWidth = rnd(2, 5); x.beginPath(); x.arc(px, py, r, rnd(0, 3), rnd(3, 6.3)); x.stroke(); }
    for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(i * 16 + 8, 8, 5, 0, 6.3); x.arc(i * 16 + 8, s - 8, 5, 0, 6.3); x.fill(); }
  });
  const ornN = normalFrom(ornH, 3);
  // concrete (gallery)
  const concreteC = cnv(1024, 1024, (x, s) => {
    x.fillStyle = '#a3a19d'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 120; i++) blob(x, rnd(0, s), rnd(0, s), rnd(30, 220), i % 2 ? '70,68,64' : '235,232,226', 0.08);
    noise(x, s, 30000, 0.04);
    x.fillStyle = 'rgba(40,40,40,.35)'; [0, s / 2].forEach((p) => { x.fillRect(0, p, s, 2); x.fillRect(p, 0, 2, s); });
  });
  // lab: dark tiles + glowing seams
  const labFloorC = cnv(512, 512, (x, s) => { x.fillStyle = '#15171c'; x.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) blob(x, rnd(0, s), rnd(0, s), rnd(20, 120), '40,44,52', 0.25); x.fillStyle = '#050608'; [0, s / 2].forEach((p) => { x.fillRect(0, p, s, 3); x.fillRect(p, 0, 3, s); }); });
  const labFloorE = cnv(512, 512, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, 0, s, 2); x.fillRect(0, 0, 2, s); x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(0, s / 2, s, 2); x.fillRect(s / 2, 0, 2, s); });
  const gridC = cnv(512, 512, (x, s) => { x.fillStyle = '#1c1f26'; x.fillRect(0, 0, s, s); noise(x, s, 14000, 0.03); });
  const gridE = cnv(512, 512, (x, s) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(0, 0, s, 1.5); x.fillRect(0, 0, 1.5, s);
    x.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 1; i < 4; i++) { x.fillRect(0, i * s / 4, s, 1); x.fillRect(i * s / 4, 0, 1, s); }
    for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,' + rnd(0.3, 0.9) + ')'; x.fillRect(Math.floor(rnd(0, 4)) * s / 4 - 2, Math.floor(rnd(0, 4)) * s / 4 - 2, 5, 5); }
  });
  // future: black glossy floor with circuit traces
  const futFloorC = cnv(1024, 1024, (x, s) => { x.fillStyle = '#07090d'; x.fillRect(0, 0, s, s); for (let i = 0; i < 50; i++) blob(x, rnd(0, s), rnd(0, s), rnd(60, 220), '30,40,60', 0.25); });
  const futFloorE = cnv(1024, 1024, (x, s) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      let px = Math.round(rnd(0, s) / 32) * 32, py = Math.round(rnd(0, s) / 32) * 32; x.strokeStyle = 'rgba(255,255,255,' + rnd(0.25, 0.8) + ')'; x.lineWidth = rnd(1.5, 3); x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { const dir = Math.floor(rnd(0, 4)), L = Math.round(rnd(2, 7)) * 32; if (dir === 0) px += L; else if (dir === 1) py += L; else if (dir === 2) { px += L; py += L; } else { px += L; py -= L; } x.lineTo(px, py); }
      x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(px, py, 5, 0, 6.3); x.fill();
    }
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, s, 2); x.fillRect(0, 0, 2, s);
  });
  const futWallC = cnv(512, 512, (x, s) => { x.fillStyle = '#1d2634'; x.fillRect(0, 0, s, s); for (let i = 0; i < 30; i++) blob(x, rnd(0, s), rnd(0, s), rnd(40, 140), '50,64,84', 0.3); x.fillStyle = '#0b1018'; x.fillRect(0, 0, s, 5); x.fillRect(0, 0, 5, s); x.fillRect(s / 2, 0, 3, s); });
  const futWallE = cnv(512, 512, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, 2, s, 1.5); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(s / 2 + 1, 0, 1, s); });
  // outer space seen through the skylight (future room)
  const spaceC = cnv(2048, 1024, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#02030a'); gr.addColorStop(1, '#070418'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) blob(x, rnd(0, w), rnd(0, h), rnd(120, 420), ['80,40,160', '30,90,180', '160,40,120'][i % 3], 0.12);
    for (let i = 0; i < 2600; i++) { x.fillStyle = 'rgba(255,255,255,' + rnd(0.2, 1) + ')'; const r = Math.random() < 0.97 ? rnd(0.4, 1.3) : rnd(1.5, 2.6); x.beginPath(); x.arc(rnd(0, w), rnd(0, h), r, 0, 6.3); x.fill(); }
    const px = w * 0.68, py = h * 0.55, R = h * 0.3; // Mars
    blob(x, px, py, R * 1.35, '255,120,80', 0.25);
    const pg = x.createRadialGradient(px - R * 0.4, py - R * 0.4, R * 0.1, px, py, R); pg.addColorStop(0, '#e98a5a'); pg.addColorStop(0.6, '#b4522c'); pg.addColorStop(1, '#3a120a');
    x.fillStyle = pg; x.beginPath(); x.arc(px, py, R, 0, 6.3); x.fill();
    x.save(); x.beginPath(); x.arc(px, py, R, 0, 6.3); x.clip(); for (let i = 0; i < 40; i++) blob(x, px + rnd(-R, R), py + rnd(-R, R), rnd(10, 60), i % 2 ? '90,30,15' : '240,170,120', 0.25); x.restore();
    const ex = w * 0.2, ey = h * 0.3, er = h * 0.07; // distant Earth
    blob(x, ex, ey, er * 1.6, '90,160,255', 0.35);
    const eg = x.createRadialGradient(ex - er * 0.3, ey - er * 0.3, er * 0.1, ex, ey, er); eg.addColorStop(0, '#9fd4ff'); eg.addColorStop(0.7, '#2a68c8'); eg.addColorStop(1, '#0a1a40'); x.fillStyle = eg; x.beginPath(); x.arc(ex, ey, er, 0, 6.3); x.fill();
  });
  const scanC = cnv(64, 64, (x, s) => { x.fillStyle = '#000'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 4) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, i, s, 1); } });
  const poolTexCache = {};
  const poolTex = (rgb) => poolTexCache[rgb] || (poolTexCache[rgb] = ctex(cnv(256, 256, (x, s) => { const g = x.createRadialGradient(s / 2, s * 0.42, 0, s / 2, s * 0.5, s / 2); g.addColorStop(0, 'rgba(' + rgb + ',.55)'); g.addColorStop(0.5, 'rgba(' + rgb + ',.18)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); })));
  const glowTex = (hex) => { const col = new T.Color(hex), rgb = [col.r, col.g, col.b].map((v) => Math.round(v * 255)).join(','); return ctex(cnv(128, 256, (x, w, h) => { x.fillStyle = '#140830'; x.fillRect(0, 0, w, h); const gr = x.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, h * 0.6); gr.addColorStop(0, 'rgba(' + rgb + ',.75)'); gr.addColorStop(0.5, 'rgba(' + rgb + ',.3)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); })); };

  // ───────── materials ─────────
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.6, metalness: 0, envMapIntensity: 0.6 }, o || {}));
  const M = {
    steel: std(0xC4C8CF, { metalness: 1, roughness: 0.3, envMapIntensity: 1 }),
    dark: std(0x26272C, { metalness: 0.85, roughness: 0.38, envMapIntensity: 0.9 }),
    black: std(0x111114, { roughness: 0.45, envMapIntensity: 0.6 }),
    brass: std(0xD1A85E, { metalness: 1, roughness: 0.26, envMapIntensity: 1.1 }),
    gold: std(0xC9973B, { metalness: 1, roughness: 0.3, envMapIntensity: 1.25, normalMap: tex(ornN, 2, 2), normalScale: new T.Vector2(0.9, 0.9) }),
    goldDark: std(0x9C7028, { metalness: 1, roughness: 0.4, envMapIntensity: 1.1, normalMap: tex(ornN, 3, 3) }),
    goldBright: std(0xE5C27A, { metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }),
    walnut: std(0x5A3A26, { map: tex(woodC, 1, 1, true), roughness: 0.5, envMapIntensity: 0.55 }),
    darkWood: std(0x3A2416, { map: tex(woodC, 1, 2, true), roughness: 0.42, envMapIntensity: 0.6 }),
    oak: std(0xD8B48A, { map: tex(woodC, 1, 1, true), roughness: 0.5, envMapIntensity: 0.5 }),
    white: std(0xF4F3F0, { roughness: 0.7, envMapIntensity: 0.4 }),
    whiteGloss: std(0xF1EEE8, { roughness: 0.22, envMapIntensity: 0.9 }),
    ceramic: std(0x2B2A2E, { roughness: 0.35, envMapIntensity: 0.8 }),
    fabric: std(0xE9E6E0, { roughness: 0.95, envMapIntensity: 0.3 }),
    velvet: std(0x7A0F1E, { roughness: 0.85, envMapIntensity: 0.3 }),
    stone: std(0xB9B4AC, { roughness: 0.35, envMapIntensity: 0.7 }),
    marble: std(0xE6E2DA, { map: tex(marbleC, 1, 1, true), roughness: 0.28, envMapIntensity: 0.8 }),
    marbleStatue: std(0xDCD7CD, { roughness: 0.34, envMapIntensity: 0.75 }),
    futWhite: std(0xA9B5C3, { roughness: 0.28, envMapIntensity: 0.8 }),
    bronze: std(0x8A5A2C, { metalness: 1, roughness: 0.36, envMapIntensity: 1.2 }),
    glass: new T.MeshPhysicalMaterial({ color: 0xE8F4FF, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.14, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4, depthWrite: false, side: T.DoubleSide }),
    doorGlass: new T.MeshPhysicalMaterial({ color: 0x9FB8C8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.3, clearcoat: 1, envMapIntensity: 0.45, depthWrite: false, side: T.DoubleSide }),
    crystal: std(0xFFFFFF, { roughness: 0.02, metalness: 0.2, envMapIntensity: 2.6, transparent: true, opacity: 0.85 }),
    lightPanel: new T.MeshBasicMaterial({ color: lin(0xFFF3E2).multiplyScalar(1.7) })
  };
  const neonMat = (c, k) => { const col = lin(c).multiplyScalar(k || 2.6); const m = new T.MeshBasicMaterial({ color: col }); m.userData.base = col.clone(); neonMats.push(m); return m; };
  const addMat = (c, op) => new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const mesh = (geo, m, parent, x, y, z, shadow) => { const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (shadow !== false) { o.castShadow = true; o.receiveShadow = true; } parent.add(o); return o; };
  const box = (w, h, d, x, y, z, m, parent, shadow) => mesh(new T.BoxGeometry(w, h, d), typeof m === 'number' ? std(m) : m, parent, x, y, z, shadow);
  const rbox = (w, h, d, r, x, y, z, m, parent, shadow) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2 - 0.001)), m, parent, x, y, z, shadow);
  const label = (lines, hex, w, h, bg, glow) => ctex(cnv(w, h, (x) => {
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
    x.textAlign = 'center'; x.fillStyle = hex; x.shadowColor = hex; x.shadowBlur = glow === false ? 0 : 16;
    lines.forEach((l) => { x.font = l[1]; x.fillText(l[0], w / 2, l[2]); });
  }));
  const sprite = (t, sw, sh) => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(sw, sh, 1); return s; };
  const screen = (t, w, h, parent, x, y, z, ry, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: lin(0xFFFFFF).multiplyScalar(k || 1.15) })); m.position.set(x, y, z); m.rotation.y = ry || 0; parent.add(m); return m; };
  const plaque = (t, w, h, parent, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.55, envMapIntensity: 0.3 })); m.position.set(x, y, z); m.rotation.y = ry || 0; parent.add(m); return m; };
  const ring = (parent, W, H, t, dp, y, z, m, round) => {
    const mk = (w, h, x, yy) => (round ? rbox(w, h, dp, Math.min(t, dp) * 0.45, x, yy, z, m, parent) : box(w, h, dp, x, yy, z, m, parent));
    mk(W, t, 0, y + H / 2 - t / 2); mk(W, t, 0, y - H / 2 + t / 2); mk(t, H - 2 * t, -W / 2 + t / 2, y); mk(t, H - 2 * t, W / 2 - t / 2, y);
  };

  // holographic shaders
  const holoSolid = (col) => {
    const m = new T.ShaderMaterial({
      uniforms: { col: { value: lin(col).multiplyScalar(1.6) }, time: { value: 0 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 wp = modelMatrix*vec4(position,1.); vY = wp.y; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }',
      fragmentShader: 'uniform vec3 col; uniform float time; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2); float scan = 0.6+0.4*sin(vY*140.0-time*5.0); float band = smoothstep(0.92,1.0,fract(vY*0.6-time*0.25)); float a = (0.10+f*0.95)*scan + band*0.35; a *= 0.88+0.12*sin(time*27.0); gl_FragColor = vec4(col*(0.5+f*1.3+band), a); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    });
    updaters.push({ fn: (dt, t) => { m.uniforms.time.value = t; } });
    return m;
  };
  const holoImage = (map, col) => {
    const m = new T.ShaderMaterial({
      uniforms: { map: { value: map }, col: { value: lin(col) }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 col; uniform float time; varying vec2 vUv; void main(){ vec2 uv = vUv; uv.x += sin(uv.y*40.0+time*3.0)*0.0015*step(0.97,fract(time*0.37)); vec3 c = pow(texture2D(map,uv).rgb, vec3(2.2)); float scan = 0.86+0.14*sin(vUv.y*700.0+time*5.0); float e = smoothstep(0.0,0.025,vUv.x)*smoothstep(0.0,0.025,1.0-vUv.x)*smoothstep(0.0,0.025,vUv.y)*smoothstep(0.0,0.025,1.0-vUv.y); float roll = smoothstep(0.96,1.0,fract(vUv.y*0.7-time*0.2)); vec3 o = (c*1.35 + col*(0.08+roll*0.35))*scan*(0.93+0.07*sin(time*21.0)); gl_FragColor = vec4(o, (0.9-0.1*roll)*e); }',
      transparent: true, depthWrite: false, side: T.DoubleSide
    });
    updaters.push({ fn: (dt, t) => { m.uniforms.time.value = t; } });
    return m;
  };

  // ───────── room shell ─────────
  const buildRoom = (ox, w, d, h, o) => {
    const idx = rooms.length;
    const grp = new T.Group(); grp.position.set(ox, 0, 0); ws.add(grp);
    if (o.reflect) {
      const mirror = new Reflector(new T.PlaneGeometry(w, d), { textureWidth: 1024, textureHeight: 1024, color: o.mirrorColor || 0x9a9a9a, clipBias: 0.003 });
      mirror.rotation.x = -Math.PI / 2; mirror.position.y = -0.002; grp.add(mirror); reflectors.push(mirror);
    }
    const fm = o.floorMat; if (o.reflect) { fm.transparent = true; fm.opacity = o.floorOpacity || 0.86; }
    const floor = new T.Mesh(new T.PlaneGeometry(w, d), fm); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    floor.userData = { floor: true, room: idx, op: fm.opacity }; floors.push(floor); grp.add(floor);
    box(w + 0.6, h, 0.3, 0, h / 2, -d / 2 - 0.15, o.wallMat(w / 2.5, h / 2.5), grp);
    box(w + 0.6, h, 0.3, 0, h / 2, d / 2 + 0.15, o.wallMat(w / 2.5, h / 2.5), grp);
    box(0.3, h, d, -w / 2 - 0.15, h / 2, 0, o.wallMat(d / 2.5, h / 2.5), grp);
    box(0.3, h, d, w / 2 + 0.15, h / 2, 0, o.wallMat(d / 2.5, h / 2.5), grp);
    if (o.ceilMat) box(w + 0.6, 0.2, d + 0.6, 0, h + 0.1, 0, o.ceilMat, grp);
    const sk = o.skirtMat || std(0x1E1D22, { roughness: 0.5 }), skh = o.skirtH || 0.1;
    box(w, skh, 0.03, 0, skh / 2, -d / 2 + 0.015, sk, grp); box(w, skh, 0.03, 0, skh / 2, d / 2 - 0.015, sk, grp);
    box(0.03, skh, d, -w / 2 + 0.015, skh / 2, 0, sk, grp); box(0.03, skh, d, w / 2 - 0.015, skh / 2, 0, sk, grp);
    if (o.cove) {
      const nm = neonMat(o.cove, o.coveK || 2.2), y = h - 0.06;
      box(w - 0.1, 0.025, 0.025, 0, y, -d / 2 + 0.03, nm, grp, false); box(w - 0.1, 0.025, 0.025, 0, y, d / 2 - 0.03, nm, grp, false);
      box(0.025, 0.025, d - 0.1, -w / 2 + 0.03, y, 0, nm, grp, false); box(0.025, 0.025, d - 0.1, w / 2 - 0.03, y, 0, nm, grp, false);
    }
    (o.panels || []).forEach((p) => {
      if (!o.hidePanels) {
        box(p[2] + 0.12, 0.04, p[3] + 0.12, p[0], h - 0.01, p[1], M.dark, grp, false);
        const pm = new T.Mesh(new T.PlaneGeometry(p[2], p[3]), o.panelMat || M.lightPanel); pm.rotation.x = Math.PI / 2; pm.position.set(p[0], h - 0.035, p[1]); grp.add(pm);
      }
      const ra = new T.RectAreaLight(o.panelCol || 0xFFF1DC, o.area || 3.2, p[2], p[3]); ra.position.set(p[0], h - 0.04, p[1]); ra.rotation.x = -Math.PI / 2; grp.add(ra);
    });
    const sl = new T.SpotLight(o.keyCol || 0xFFF4E8, o.key || 0.9, 0, Math.PI / 2.6, 0.9, 1);
    sl.position.set(0, h - 0.12, 0.6); sl.target.position.set(0, 0, -0.4); grp.add(sl); grp.add(sl.target);
    sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); sl.shadow.bias = -0.0003; sl.shadow.normalBias = 0.02; sl.shadow.radius = 5; sl.shadow.camera.near = 0.3; sl.shadow.camera.far = h + 2;
    const fill = new T.PointLight(lin(o.fillCol || 0xFFFFFF), o.fill || 0.35, Math.max(w, d) * 1.2, 2); fill.position.set(0, 1.2, d / 4); grp.add(fill);
    if (o.hemi) { const hl = new T.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2]); grp.add(hl); }
    const room = { idx, grp, ox, w, d, h, obstacles: [], theme: o.theme };
    rooms.push(room); return room;
  };
  // wall position helper: side n/s/e/w + offset along the wall → group facing into the room
  const wallGroup = (room, side, along, out) => {
    const G = new T.Group(); const o = out || 0;
    if (side === 'n') { G.position.set(along, 0, -room.d / 2 + o); G.rotation.y = 0; }
    if (side === 's') { G.position.set(along, 0, room.d / 2 - o); G.rotation.y = Math.PI; }
    if (side === 'w') { G.position.set(-room.w / 2 + o, 0, along); G.rotation.y = Math.PI / 2; }
    if (side === 'e') { G.position.set(room.w / 2 - o, 0, along); G.rotation.y = -Math.PI / 2; }
    room.grp.add(G); return G;
  };
  const register = (room, src, lx, lz, nx, nz, hy, d, round, meshes, extra) => {
    const ex = Object.assign({ src, room: room.idx, x: room.ox + lx, z: lz, nx, nz, hy, d, round }, extra || {});
    const id = exhibits.length; exhibits.push(ex);
    meshes.forEach((m) => { m.userData = { ex: id, room: room.idx }; picks.push(m); });
    return ex;
  };

  // ───────── framed works, one style per theme ─────────
  const loader = new T.TextureLoader();
  const loadTex = (url) => { const t = loader.load(url, (tt) => { renderer.initTexture(tt); }); t.encoding = T.sRGBEncoding; t.anisotropy = maxAniso; return t; };
  const hang = (room, theme, o) => {
    // o: side, along, y, w, h, url, src, title, sub, accent, labelSide
    const G = wallGroup(room, o.side, o.along), w = o.w, h = o.h, y = o.y, t = loadTex(o.url);
    const ry = G.rotation.y, nx = Math.sin(ry), nz = Math.cos(ry);
    let art, hits = [];
    if (theme === 'classic' || theme === 'hall') {
      const fw = Math.max(0.11, Math.min(0.19, Math.min(w, h) * 0.1));
      box(w + 0.02, h + 0.02, 0.03, 0, y, 0.02, M.black, G);
      ring(G, w + 2 * fw, h + 2 * fw, fw, 0.1, y, 0.05, M.gold, true);
      ring(G, w + fw * 0.9, h + fw * 0.9, fw * 0.32, 0.13, y, 0.065, M.goldDark, true);
      ring(G, w + 0.04, h + 0.04, 0.025, 0.1, y, 0.06, M.goldBright, false);
      art = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, emissive: 0xFFFFFF, emissiveMap: t, emissiveIntensity: 0.32, roughness: 0.6, envMapIntensity: 0.25 }));
      art.position.set(0, y, 0.055); art.receiveShadow = true; G.add(art);
      // brass picture light + warm pool on the wall
      const top = y + h / 2 + fw + 0.16, lw = Math.min(w * 0.7, 1.3);
      box(0.03, 0.03, 0.22, 0, top - 0.02, 0.12, M.brass, G, false);
      rbox(lw, 0.06, 0.08, 0.025, 0, top, 0.24, M.brass, G, false);
      box(lw - 0.06, 0.012, 0.03, 0, top - 0.032, 0.25, neonMat(0xFFD9A0, 2.6), G, false);
      const pool = new T.Mesh(new T.PlaneGeometry(w + 1.6, h + 1.3), new T.MeshBasicMaterial({ map: poolTex('255,214,150'), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
      pool.position.set(0, y + 0.25, 0.004); G.add(pool);
      if (o.title) {
        const py = y - h / 2 - fw - 0.2;
        box(0.62, 0.15, 0.012, 0, py, 0.006, M.brass, G);
        plaque(label([[o.title, '700 30px Georgia, serif', 40], [o.sub || '', 'italic 22px Georgia, serif', 70]], '#2A1A0A', 512, 90, '#E9D3A0', false), 0.58, 0.11, G, 0, py, 0.0135);
      }
    } else if (theme === 'gallery') {
      const m = 0.13;
      box(w + 2 * m, h + 2 * m, 0.035, 0, y, 0.0175, M.white, G);
      ring(G, w + 2 * m + 0.07, h + 2 * m + 0.07, 0.035, 0.05, y, 0.025, M.black, false);
      art = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, emissive: 0xFFFFFF, emissiveMap: t, emissiveIntensity: 0.22, roughness: 0.65, envMapIntensity: 0.2 }));
      art.position.set(0, y, 0.037); art.receiveShadow = true; G.add(art);
      const pool = new T.Mesh(new T.PlaneGeometry(w + 1.4, h + 1.4), new T.MeshBasicMaterial({ map: poolTex('255,248,236'), transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      pool.position.set(0, y + 0.2, 0.003); G.add(pool);
      if (o.title) {
        const right = o.labelSide !== 'below', lx = right ? w / 2 + m + 0.32 : 0, ly = right ? 1.45 : y - h / 2 - m - 0.18;
        plaque(label([[o.title, '700 26px Inter, Arial', 44], [o.sub || '', '500 20px Inter, Arial', 76]], '#111111', 512, 100, '#FFFFFF', false), 0.5, 0.1, G, lx, ly, 0.004);
      }
    } else if (theme === 'lab') {
      rbox(w + 0.14, h + 0.14, 0.07, 0.03, 0, y, 0.04, M.dark, G);
      art = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: lin(0xFFFFFF).multiplyScalar(1.2) }));
      art.position.set(0, y, 0.0765); G.add(art);
      const st = tex(scanC, 1, h * 30); const ov = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: st, color: lin(o.accent).multiplyScalar(0.6), transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false }));
      ov.position.set(0, y, 0.078); G.add(ov);
      updaters.push({ room: room.idx, fn: (dt) => { st.offset.y -= dt * 0.08; } });
      box(w + 0.1, 0.012, 0.012, 0, y - h / 2 - 0.12, 0.03, neonMat(o.accent, 2.4), G, false);
      const pool = new T.Mesh(new T.PlaneGeometry(w + 1.2, h + 1.2), new T.MeshBasicMaterial({ map: poolTex(new T.Color(o.accent).toArray().map((v) => Math.round(v * 255)).join(',')), transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false }));
      pool.position.set(0, y, 0.003); G.add(pool);
      if (o.title) {
        const py = y - h / 2 - 0.3;
        screen(label([[o.title, '700 28px "Chakra Petch", Arial', 40], [o.sub || '', '600 22px "Chakra Petch", Arial', 72]], '#' + new T.Color(o.accent).getHexString(), 512, 90, '#05070B'), 0.6, 0.105, G, 0, py, 0.006, 0, 1.0);
      }
    } else { // future: floating hologram panes
      const P = new T.Group(); P.position.set(0, 0, 0.45); G.add(P);
      art = new T.Mesh(new T.PlaneGeometry(w, h), holoImage(t, o.accent)); art.position.set(0, y, 0); art.renderOrder = 3; P.add(art);
      const nm = neonMat(o.accent, 2.2), e = 0.012;
      box(w + 0.06, e, e, 0, y + h / 2 + 0.03, 0, nm, P, false); box(w + 0.06, e, e, 0, y - h / 2 - 0.03, 0, nm, P, false);
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => { box(0.12, e, e, sx * (w / 2 + 0.03 - 0.06), y + sy * (h / 2 + 0.03), 0.002, nm, P, false); });
      // floor projector + beam
      mesh(new T.CylinderGeometry(0.28, 0.34, 0.08, 40), M.dark, G, 0, 0.04, 0.45);
      mesh(new T.TorusGeometry(0.25, 0.012, 8, 48), nm, G, 0, 0.085, 0.45, false).rotation.x = Math.PI / 2;
      const beamH = y - h / 2 - 0.1;
      const beam = mesh(new T.CylinderGeometry(w * 0.45, 0.22, beamH, 32, 1, true), addMat(o.accent, 0.08), G, 0, 0.08 + beamH / 2, 0.45, false); beam.renderOrder = 2;
      const ph = Math.random() * 6;
      updaters.push({ room: room.idx, fn: (dt, tt) => { P.position.y = Math.sin(tt * 0.9 + ph) * 0.035; } });
      if (o.title) {
        const sp = sprite(label([[o.title, '700 30px "Chakra Petch", Arial', 40], [o.sub || '', '600 22px "Chakra Petch", Arial', 72]], '#' + new T.Color(o.accent).getHexString(), 512, 90), 0.75, 0.13);
        sp.position.set(0, y - h / 2 - 0.22, 0); P.add(sp);
      }
    }
    hits.push(art);
    const lx = G.position.x + nx * 0.05, lz = G.position.z + nz * 0.05;
    return register(room, o.src, lx, lz, nx, nz, y, Math.max(1.6, Math.min(3.2, Math.max(w, h * 1.1) * 1.25)), false, hits);
  };

  // ───────── statues ─────────
  const gltfL = new GLTFLoader(), plyL = new PLYLoader(), mcache = {};
  const loadModel = (name) => mcache[name] || (mcache[name] = new Promise((res, rej) => {
    if (name === 'lucy') plyL.load(BASE + 'models/statues/lucy.ply', (geo) => { geo.computeVertexNormals(); res({ geo }); }, undefined, rej);
    else gltfL.load(BASE + 'models/statues/' + name + '.glb', (gltf) => res({ gltf }), undefined, rej);
  }));
  const FRONT = { lucy: Math.PI, nefertiti: 0, tete: 0, robot: 0 };
  const pedestal = (room, theme, lx, lz, kind, accent) => {
    const g = room.grp;
    if (theme === 'classic') {
      if (kind === 'tall') {
        rbox(0.8, 0.12, 0.8, 0.02, lx, 0.06, lz, M.marble, g); rbox(0.66, 0.72, 0.66, 0.02, lx, 0.48, lz, M.marble, g); rbox(0.8, 0.1, 0.8, 0.02, lx, 0.89, lz, M.marble, g);
        box(0.67, 0.02, 0.67, lx, 0.81, lz, M.goldBright, g); return 0.94;
      }
      const pts = [[0, 0], [0.3, 0], [0.3, 0.08], [0.24, 0.12], [0.2, 0.2], [0.16, 0.25], [0.15, 1.0], [0.19, 1.05], [0.24, 1.1], [0.24, 1.18], [0, 1.18]].map((p) => new T.Vector2(p[0], p[1]));
      mesh(new T.LatheGeometry(pts, 48), M.marble, g, lx, 0, lz); return 1.18;
    }
    if (theme === 'gallery') { const hh = kind === 'tall' ? 0.6 : 1.05; box(0.6, hh, 0.6, lx, hh / 2, lz, M.white, g); return hh; }
    if (theme === 'lab') {
      const hh = kind === 'tall' ? 0.45 : 1.0;
      mesh(new T.CylinderGeometry(0.5, 0.55, hh, 48), M.dark, g, lx, hh / 2, lz);
      mesh(new T.TorusGeometry(0.5, 0.012, 8, 64), neonMat(accent, 2.6), g, lx, hh + 0.003, lz, false).rotation.x = Math.PI / 2;
      mesh(new T.TorusGeometry(0.55, 0.012, 8, 64), neonMat(accent, 1.8), g, lx, 0.02, lz, false).rotation.x = Math.PI / 2;
      return hh + 0.01;
    }
    if (theme === 'future') {
      mesh(new T.CylinderGeometry(0.45, 0.5, 0.1, 48), M.dark, g, lx, 0.05, lz);
      const nm = neonMat(accent, 2.4);
      mesh(new T.TorusGeometry(0.42, 0.014, 8, 64), nm, g, lx, 0.105, lz, false).rotation.x = Math.PI / 2;
      const c = mesh(new T.CylinderGeometry(0.42, 0.42, 2.2, 40, 1, true), addMat(accent, 0.05), g, lx, 1.2, lz, false); c.renderOrder = 2;
      const pl = new T.PointLight(lin(accent), 0.5, 3.5, 2); pl.position.set(lx, 1.0, lz); g.add(pl);
      return 0.15;
    }
    // hall: dark stone plinth with glass vitrine
    rbox(0.7, 1.0, 0.7, 0.02, lx, 0.5, lz, M.ceramic, g);
    box(0.72, 0.02, 0.72, lx, 1.01, lz, M.brass, g);
    const v = mesh(new T.BoxGeometry(0.66, 0.85, 0.66), M.glass, g, lx, 1.45, lz, false); v.renderOrder = 2;
    box(0.68, 0.03, 0.68, lx, 1.885, lz, M.dark, g);
    return 1.02;
  };
  const placeStatue = (room, theme, si, lx, lz, faceX, faceZ) => {
    const st = STATUES[si], kind = st.height > 1 ? 'tall' : 'bust';
    const accent = room.idx ? ERAS[room.idx - 1].col : 0x5CE1FF;
    const top = pedestal(room, theme, lx, lz, kind, accent);
    const holder = new T.Group(); holder.position.set(lx, top, lz); room.grp.add(holder);
    const ry = Math.atan2(faceX - lx, faceZ - lz);
    holder.rotation.y = ry + (FRONT[st.model] || 0);
    room.obstacles.push([lx, lz, kind === 'tall' ? 0.6 : 0.42]);
    // invisible pick volume (the model loads later)
    const hitbox = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, top + st.height, 12), new T.MeshBasicMaterial({ visible: false }));
    hitbox.position.set(lx, (top + st.height) / 2, lz); room.grp.add(hitbox);
    const ex = register(room, { st: si }, lx, lz, 0, 0, top + st.height * 0.6, 1.7 + st.height * 0.55, true, [hitbox]);
    loadModel(st.model).then(({ geo, gltf }) => {
      let obj, mixer = null;
      if (geo) obj = new T.Mesh(geo, M.marbleStatue);
      else if (st.model === 'robot') obj = SkeletonUtils.clone(gltf.scene);
      else obj = gltf.scene.clone(true);
      const kill = []; obj.traverse((c) => { if (c.isLight || c.isCamera) kill.push(c); }); kill.forEach((c) => c.parent && c.parent.remove(c));
      const mat = st.style === 'marble' ? (geo ? M.marbleStatue : M.marble) : st.style === 'bronze' ? M.bronze : st.style === 'holo' ? holoSolid(accent) : null;
      obj.traverse((c) => {
        if (!c.isMesh) return;
        if (mat) c.material = mat;
        const holo = st.style === 'holo';
        c.castShadow = !holo && st.model !== 'robot'; c.receiveShadow = !holo;
        if (holo) c.renderOrder = 3;
        c.frustumCulled = st.model !== 'robot';
      });
      obj.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(obj), size = b.getSize(new T.Vector3());
      const s = st.height / Math.max(1e-6, size.y); obj.scale.multiplyScalar(s);
      obj.updateMatrixWorld(true); b.setFromObject(obj); const c = b.getCenter(new T.Vector3());
      obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
      holder.add(obj);
      if (st.model === 'robot' && gltf.animations.length) {
        mixer = new T.AnimationMixer(obj);
        const A = (n) => mixer.clipAction(T.AnimationClip.findByName(gltf.animations, n));
        const idle = A('Idle'), wave = A('Wave'); idle.play();
        wave.setLoop(T.LoopOnce, 1); wave.clampWhenFinished = false;
        let busy = false;
        const greet = () => { if (busy) return; busy = true; wave.reset(); idle.crossFadeTo(wave, 0.3, false); wave.play(); };
        mixer.addEventListener('finished', () => { idle.reset(); idle.play(); wave.crossFadeTo(idle, 0.4, false); busy = false; });
        ex.onNear = greet; ex.onOpen = greet;
        updaters.push({ room: room.idx, fn: (dt, t, g) => { mixer.update(dt); const tx = g.pos.x - (room.ox + lx), tz = g.pos.z - lz; let a = Math.atan2(tx, tz) - holder.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.hypot(tx, tz) < 4) holder.rotation.y += a * Math.min(1, dt * 1.5); } });
      }
      if (st.style === 'holo') { const ph = Math.random() * 6; updaters.push({ room: room.idx, fn: (dt, t) => { holder.rotation.y += dt * 0.35; holder.position.y = top + 0.12 + Math.sin(t * 0.8 + ph) * 0.04; } }); }
      onChange();
    }).catch(() => console.warn('Statue introuvable : ' + st.model));
    return ex;
  };

  // ───────── doors ─────────
  const door = (room, side, x, col, text, to, style) => {
    const grp = new T.Group(); room.grp.add(grp);
    const z = side === 'n' ? -room.d / 2 + 0.02 : room.d / 2 - 0.02;
    grp.position.set(x, 0, z); grp.rotation.y = side === 'n' ? 0 : Math.PI;
    const classic = style === 'classic';
    const glow = new T.Mesh(new T.PlaneGeometry(1.8, 2.75), new T.MeshBasicMaterial({ map: glowTex(col), color: lin(0xFFFFFF).multiplyScalar(0.9) }));
    glow.position.set(0, 1.4, 0.02); grp.add(glow);
    const fr = classic ? M.darkWood : M.steel;
    box(0.16, 3.0, 0.32, -1.0, 1.5, 0.12, fr, grp); box(0.16, 3.0, 0.32, 1.0, 1.5, 0.12, fr, grp); box(2.16, 0.22, 0.32, 0, 2.95, 0.12, fr, grp);
    if (classic) { box(2.5, 0.1, 0.36, 0, 3.12, 0.13, M.goldBright, grp); box(0.06, 2.9, 0.34, -0.9, 1.45, 0.13, M.gold, grp); box(0.06, 2.9, 0.34, 0.9, 1.45, 0.13, M.gold, grp); }
    box(2.6, 0.04, 0.5, 0, 0.005, 0.45, classic ? M.brass : M.dark, grp);
    const nm = neonMat(col, classic ? 1.4 : 2.4);
    if (!classic) { box(0.03, 2.8, 0.03, -0.9, 1.42, 0.29, nm, grp, false); box(0.03, 2.8, 0.03, 0.9, 1.42, 0.29, nm, grp, false); box(1.83, 0.03, 0.03, 0, 2.83, 0.29, nm, grp, false); }
    box(1.6, 0.012, 0.05, 0, 0.03, 0.62, nm, grp, false);
    const leaf = (sx) => {
      const L = new T.Group(); L.position.set(sx * 0.45, 1.41, 0.12); grp.add(L);
      let pane;
      if (classic) {
        pane = new T.Mesh(new T.BoxGeometry(0.88, 2.76, 0.05), M.darkWood); pane.castShadow = true; L.add(pane);
        [0.55, -0.55].forEach((py) => ring(L, 0.62, 1.0, 0.04, 0.02, py, 0.03, M.gold, false));
        mesh(new T.SphereGeometry(0.035, 16, 12), M.brass, L, -sx * 0.34, 0, 0.05);
      } else {
        pane = new T.Mesh(new T.BoxGeometry(0.88, 2.76, 0.03), M.doorGlass); L.add(pane);
        box(0.88, 0.06, 0.05, 0, 1.35, 0, M.dark, L); box(0.88, 0.06, 0.05, 0, -1.35, 0, M.dark, L);
        box(0.04, 1.0, 0.06, -sx * 0.36, 0, 0.03, M.brass, L);
        box(0.02, 2.6, 0.02, sx * 0.4, 0, 0.02, neonMat(col, 1.6), L, false);
      }
      return { L, pane };
    };
    const l = leaf(-1), r = leaf(1);
    const hex = '#' + new T.Color(col).getHexString();
    const sp = sprite(label([[text[0], (classic ? '700 86px Georgia, serif' : '900 92px Orbitron, Arial'), 100], [text[1], (classic ? 'italic 32px Georgia, serif' : '700 30px "Chakra Petch", Arial'), 150]], hex, 512, 170, null, !classic), 2.4, 0.8);
    sp.position.set(0, 3.55, 0.3); grp.add(sp);
    const d = { room, grp, L: l.L, R: r.L, open: 0, to, col, glow };
    [glow, l.pane, r.pane].forEach((m) => { m.userData = { door: doors.length, room: room.idx }; picks.push(m); });
    doors.push(d); return d;
  };

  // ───────── props ─────────
  const plant = (parent, x, z, room, pot) => {
    const pts = [[0, 0], [0.2, 0], [0.26, 0.05], [0.3, 0.55], [0.32, 0.6], [0.29, 0.6], [0.27, 0.06], [0, 0.06]].map((p) => new T.Vector2(p[0], p[1]));
    mesh(new T.LatheGeometry(pts, 40), pot || M.ceramic, parent, x, 0, z);
    mesh(new T.CylinderGeometry(0.27, 0.27, 0.02, 24), std(0x2A1E16, { roughness: 1 }), parent, x, 0.56, z);
    const leafM = [std(0x2F5B34, { roughness: 0.45 }), std(0x3E6E3A, { roughness: 0.45 }), std(0x4C7A3E, { roughness: 0.5 })];
    for (let i = 0; i < 16; i++) {
      const hgt = rnd(0.55, 1.05), lf = mesh(new T.SphereGeometry(1, 10, 14), leafM[i % 3], parent, x + rnd(-0.1, 0.1), 0.56 + hgt * 0.95, z + rnd(-0.1, 0.1));
      lf.scale.set(rnd(0.05, 0.08), hgt, 0.012); lf.rotation.set(rnd(-0.28, 0.28), rnd(0, 3.14), rnd(-0.28, 0.28));
    }
    room.obstacles.push([x, z, 0.45]);
  };
  const bench = (parent, x, z, ry, room, theme) => {
    const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry || 0; parent.add(b);
    if (theme === 'classic') {
      rbox(1.7, 0.16, 0.55, 0.06, 0, 0.47, 0, M.velvet, b);
      rbox(1.76, 0.06, 0.6, 0.02, 0, 0.37, 0, M.darkWood, b);
      [[-0.78, -0.24], [0.78, -0.24], [-0.78, 0.24], [0.78, 0.24]].forEach((p) => { mesh(new T.CylinderGeometry(0.035, 0.025, 0.36, 12), M.darkWood, b, p[0], 0.18, p[1]); mesh(new T.SphereGeometry(0.03, 12, 8), M.brass, b, p[0], 0.02, p[1]); });
    } else if (theme === 'gallery') {
      box(1.8, 0.42, 0.5, 0, 0.21, 0, M.white, b);
    } else if (theme === 'lab') {
      rbox(1.8, 0.1, 0.5, 0.03, 0, 0.44, 0, M.ceramic, b); box(1.5, 0.38, 0.3, 0, 0.2, 0, M.dark, b); box(1.5, 0.01, 0.32, 0, 0.02, 0, neonMat(ERAS[2].col, 2), b, false);
    } else if (theme === 'future') {
      rbox(1.8, 0.16, 0.6, 0.08, 0, 0.45, 0, M.futWhite, b); rbox(1.0, 0.36, 0.34, 0.06, 0, 0.2, 0, M.futWhite, b); box(0.9, 0.01, 0.36, 0, 0.36, 0, neonMat(ERAS[3].col, 2), b, false);
    } else {
      rbox(1.8, 0.07, 0.48, 0.02, 0, 0.45, 0, M.oak, b);
      [-0.72, 0.72].forEach((lx) => { box(0.05, 0.42, 0.42, lx, 0.21, 0, M.dark, b); });
    }
    room.obstacles.push([x, z, 0.9]);
  };
  // velvet rope between brass stanchions; also blocks the player
  const rope = (room, pts) => {
    const g = room.grp;
    pts.forEach((p) => {
      mesh(new T.CylinderGeometry(0.16, 0.18, 0.03, 24), M.brass, g, p[0], 0.015, p[1]);
      mesh(new T.CylinderGeometry(0.025, 0.025, 0.92, 12), M.brass, g, p[0], 0.47, p[1]);
      mesh(new T.SphereGeometry(0.045, 16, 12), M.brass, g, p[0], 0.95, p[1]);
    });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], sag = 0.18;
      const curve = new T.QuadraticBezierCurve3(new T.Vector3(a[0], 0.88, a[1]), new T.Vector3((a[0] + b[0]) / 2, 0.88 - sag * 2, (a[1] + b[1]) / 2), new T.Vector3(b[0], 0.88, b[1]));
      mesh(new T.TubeGeometry(curve, 24, 0.022, 8, false), M.velvet, g, 0, 0, 0);
      room.obstacles.push({ s: [a[0], a[1], b[0], b[1]] });
    }
  };
  const chandelier = (room, x, z, h) => {
    const C = new T.Group(); C.position.set(x, h, z); room.grp.add(C);
    box(0.02, 0.9, 0.02, 0, -0.45, 0, M.brass, C, false);
    mesh(new T.SphereGeometry(0.09, 20, 14), M.brass, C, 0, -0.95, 0, false);
    const flame = neonMat(0xFFCF8A, 3.2);
    [[0.55, 10, -1.05], [0.32, 6, -0.88]].forEach(([r, n, y]) => {
      mesh(new T.TorusGeometry(r, 0.016, 8, 64), M.brass, C, 0, y, 0, false).rotation.x = Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
        mesh(new T.CylinderGeometry(0.018, 0.018, 0.12, 10), M.whiteGloss, C, cx, y + 0.07, cz, false);
        const f = mesh(new T.SphereGeometry(0.022, 10, 8), flame, C, cx, y + 0.15, cz, false); f.scale.y = 1.6;
        const cr = mesh(new T.OctahedronGeometry(0.035, 0), M.crystal, C, cx * 1.02, y - 0.1, cz * 1.02, false); cr.scale.y = 1.8;
      }
    });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const cr = mesh(new T.OctahedronGeometry(0.03, 0), M.crystal, C, Math.cos(a) * 0.18, -1.2 - (i % 2) * 0.08, Math.sin(a) * 0.18, false); cr.scale.y = 2; }
    const halo = sprite(poolTex('255,200,130'), 2.4, 2.4); halo.position.set(0, -0.98, 0); halo.material.blending = T.AdditiveBlending; halo.material.opacity = 0.45; C.add(halo);
    const pl = new T.PointLight(lin(0xFFC98A), 1.1, 11, 2); pl.position.set(0, -1.0, 0); C.add(pl);
    updaters.push({ room: room.idx, fn: (dt, t) => { pl.intensity = 1.1 + Math.sin(t * 7.3) * 0.03 + Math.sin(t * 13.1) * 0.02; } });
  };
  const column = (room, x, z, h) => {
    const g = room.grp;
    rbox(0.62, 0.22, 0.62, 0.02, x, 0.11, z, M.marble, g);
    const pts = [[0, 0], [0.26, 0], [0.26, 0.05], [0.22, 0.1], [0.2, 0.15], [0.19, h - 0.62], [0.22, h - 0.55], [0.25, h - 0.5], [0, h - 0.5]].map((p) => new T.Vector2(p[0], p[1]));
    mesh(new T.LatheGeometry(pts, 40), M.marble, g, x, 0.22, z);
    rbox(0.66, 0.16, 0.66, 0.02, x, h - 0.2, z, M.marble, g); box(0.7, 0.06, 0.7, x, h - 0.09, z, M.goldBright, g);
    room.obstacles.push([x, z, 0.38]);
  };
  const eraSign = (room, e, theme) => {
    const g = room.grp, lines = [['ÉPOQUE ' + e.roman, '900 64px Orbitron, Arial', 90], [e.title.toUpperCase(), '700 30px "Chakra Petch", Arial', 140], [e.years + ' · ' + e.themeName.toUpperCase(), '600 26px "Chakra Petch", Arial', 182]];
    if (theme === 'classic') {
      box(4.1, 1.05, 0.06, 5.97, 2.75, 0, M.darkWood, g).rotation.y = Math.PI / 2;
      plaque(label([['Époque ' + e.roman, '700 70px Georgia, serif', 86], [e.title, 'italic 36px Georgia, serif', 140], [e.years + ' · ' + e.themeName, '26px Georgia, serif', 184]], '#E8C27A', 1024, 210, '#2A170C', false), 3.8, 0.78, g, 5.935, 2.75, 0, -Math.PI / 2);
      return;
    }
    if (theme === 'gallery') {
      plaque(label([['ÉPOQUE ' + e.roman, '800 64px Inter, Arial', 86], [e.title.toUpperCase(), '600 30px Inter, Arial', 138], [e.years + ' · ' + e.themeName.toUpperCase(), '500 24px Inter, Arial', 180]], '#1A1A1A', 1024, 210, '#F4F3F0', false), 3.8, 0.78, g, 5.99, 2.75, 0, -Math.PI / 2);
      return;
    }
    box(3.9, 0.9, 0.06, 5.97, 2.7, 0, M.dark, g).rotation.y = Math.PI / 2;
    screen(label(lines, e.hex, 1024, 210, '#0B0A12'), 3.6, 0.74, g, 5.935, 2.7, 0, -Math.PI / 2);
  };

  // ═════════════════ HALL (2046) ═════════════════
  const terrazzo = (w, d, c) => new T.MeshStandardMaterial({ map: tex(terrazzoC, w / 3, d / 3, true), roughnessMap: tex(roughC, w / 3, d / 3), color: lin(c), roughness: 1, metalness: 0, envMapIntensity: 0.5 });
  const plasterWall = (col) => (sx, sy) => std(col, { map: tex(plasterC, sx, sy, true), normalMap: tex(plasterN, sx * 2, sy * 2), normalScale: new T.Vector2(0.2, 0.2), roughness: 0.93, envMapIntensity: 0.25 });
  const hall = buildRoom(0, 16, 12, 4.4, {
    theme: 'hall', reflect: true, floorMat: terrazzo(16, 12, 0xFFFFFF), floorOpacity: 0.86, wallMat: plasterWall(0xE9E4DB),
    ceilMat: std(0xF4F2EE, { map: tex(plasterC, 5, 4, true), roughness: 0.95, envMapIntensity: 0.2 }), skirtMat: std(0x2A2A2E, { roughness: 0.5 }),
    cove: 0x5CE1FF, area: 2.6, key: 0.75, fillCol: 0x5CE1FF, hemi: [0xDCE4FF, 0x1A1420, 0.25],
    panels: [[-4, -2.2, 3, 0.9], [4, -2.2, 3, 0.9], [-4, 2.6, 3, 0.9], [4, 2.6, 3, 0.9]]
  });
  [-4, 0, 4].forEach((sx) => { for (let i = -4; i <= 4; i++) box(0.09, 3.9, 0.05, sx + i * 0.15, 2.05, -5.97, M.oak, hall.grp); });
  // recovery bed where the visitor wakes up
  const bedG = new T.Group(); bedG.position.set(7.0, 0, 1.6); hall.grp.add(bedG);
  rbox(1.2, 0.36, 2.6, 0.06, 0, 0.42, 0, M.whiteGloss, bedG);
  box(0.9, 0.1, 2.2, 0, 0.22, 0, M.dark, bedG);
  [[-0.45, -1.0], [0.45, -1.0], [-0.45, 1.0], [0.45, 1.0]].forEach((p) => box(0.06, 0.24, 0.06, p[0], 0.12, p[1], M.steel, bedG));
  rbox(1.08, 0.14, 2.4, 0.06, 0, 0.67, 0, M.fabric, bedG);
  rbox(0.7, 0.12, 0.38, 0.06, 0, 0.79, 1.0, M.fabric, bedG);
  box(1.0, 0.012, 2.0, 0, 0.6, 0, neonMat(0x5CE1FF, 1.6), bedG, false);
  rbox(1.3, 1.4, 0.16, 0.05, 7.0, 0.9, 3.05, M.whiteGloss, hall.grp);
  const monitor = ctex(cnv(256, 192, (x, w, h) => { x.fillStyle = '#04121A'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5CE1FF'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= w; i += 4) x.lineTo(i, 100 + (i % 64 === 24 ? -50 : i % 64 === 28 ? 40 : Math.sin(i * 0.2) * 3)); x.stroke(); x.fillStyle = '#8FF0FF'; x.font = '700 22px Arial'; x.fillText('MNÉMO · 72', 14, 30); }));
  screen(monitor, 0.9, 0.6, hall.grp, 7.0, 1.1, 2.965, Math.PI);
  hall.obstacles.push([7.0, 1.6, 1.2]);
  const alertTex = ctex(cnv(256, 384, (x, w, h) => { x.fillStyle = '#FF5E7A'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFE3EA'; for (let i = -h; i < w + h; i += 46) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 22, 0); x.lineTo(i + 22 - h, h); x.lineTo(i - h, h); x.fill(); } x.fillStyle = '#3A0A2A'; x.fillRect(20, 150, w - 40, 84); x.fillStyle = '#FF8FB0'; x.font = '900 40px Orbitron, Arial'; x.textAlign = 'center'; x.fillText('ALERTE', w / 2, 192); x.font = '700 24px Arial'; x.fillText('MÉMOIRE', w / 2, 222); }));
  box(0.06, 1.62, 1.12, -7.97, 2.0, -1, M.dark, hall.grp);
  screen(alertTex, 1.0, 1.5, hall.grp, -7.935, 2.0, -1, Math.PI / 2);
  box(4.6, 0.95, 0.06, 0, 2.9, 5.97, M.dark, hall.grp);
  screen(label([['MUSÉE DE LA MÉMOIRE', '900 54px Orbitron, Arial', 90], ['STATION 2046 · NUIT DE L’INFO', '700 30px "Chakra Petch", Arial', 145]], '#8FF0FF', 1024, 180, '#0B0A12'), 4.4, 0.78, hall.grp, 0, 2.9, 5.935, Math.PI);
  plant(hall.grp, -7.2, 5.2, hall); plant(hall.grp, 7.2, -5.2, hall); plant(hall.grp, -7.2, -5.2, hall);
  [[-4, -5.95], [0, -5.95], [4, -5.95], [7.95, -2.5], [-7.95, 3]].forEach((p) => {
    const s = new T.Group(); s.position.set(p[0], 2.9, p[1]); if (Math.abs(p[0]) > 7) s.rotation.y = p[0] > 0 ? -Math.PI / 2 : Math.PI / 2; hall.grp.add(s);
    box(0.14, 0.34, 0.05, 0, 0, 0.02, M.brass, s); box(0.1, 0.28, 0.02, 0, 0, 0.055, neonMat(0xFFD9A0, 2.2), s, false);
  });
  // MNÉMO's core
  mesh(new T.CylinderGeometry(0.75, 0.82, 0.9, 64), M.stone, hall.grp, 0, 0.45, 0);
  mesh(new T.TorusGeometry(0.66, 0.012, 8, 96), neonMat(0x5CE1FF, 2.4), hall.grp, 0, 0.91, 0, false).rotation.x = Math.PI / 2;
  const dome = mesh(new T.SphereGeometry(0.72, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, hall.grp, 0, 0.9, 0, false); dome.renderOrder = 2;
  const core = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(0.4, 1)), new T.LineBasicMaterial({ color: lin(0x8FF0FF).multiplyScalar(2.6) })); core.position.set(0, 1.3, 0); hall.grp.add(core);
  updaters.push({ room: 0, fn: (dt) => { core.rotation.x += 0.3 * dt; core.rotation.y += 0.6 * dt; } });
  const coreGlow = sprite(glowTex(0x5CE1FF), 1.3, 1.3); coreGlow.position.copy(core.position); coreGlow.material.blending = T.AdditiveBlending; coreGlow.material.opacity = 0.18; hall.grp.add(coreGlow);
  const corePL = new T.PointLight(lin(0x5CE1FF), 0.35, 5, 2); corePL.position.set(0, 1.4, 0); hall.grp.add(corePL);
  hall.obstacles.push([0, 0, 1.1]);
  // La Joconde, comme au Louvre : mur sombre, vitre blindée, cordon
  {
    const mi = MASTERPIECES.findIndex((m) => m.room === 0), m = MASTERPIECES[mi], X = 4.3;
    box(2.4, 3.1, 0.02, X, 1.95, 5.99, std(0x2C3446, { roughness: 0.9 }), hall.grp);
    const ex = hang(hall, 'hall', { side: 's', along: X, y: 1.75, w: m.w, h: m.h, url: BASE + 'masterpieces/' + m.file, src: { mp: mi }, title: m.title, sub: m.artist + ' · ' + m.year });
    ex.d = 2.1;
    const vit = mesh(new T.BoxGeometry(1.45, 1.9, 0.02), new T.MeshPhysicalMaterial({ color: 0xFFFFFF, roughness: 0.02, transparent: true, opacity: 0.05, clearcoat: 1, envMapIntensity: 0.8, depthWrite: false }), hall.grp, X, 1.75, 5.62, false); vit.renderOrder = 2;
    box(1.5, 0.04, 0.4, X, 2.72, 5.78, M.dark, hall.grp); box(1.5, 0.04, 0.4, X, 0.78, 5.78, M.dark, hall.grp);
    rope(hall, [[X - 1.3, 4.6], [X, 4.6], [X + 1.3, 4.6]]);
  }
  bench(hall.grp, 4.3, 2.4, 0, hall);
  { const si = STATUES.findIndex((s) => s.room === 0); placeStatue(hall, 'hall', si, -4.6, 3.6, 0, 0); }

  // ═════════════════ ERA ROOMS ═════════════════
  const THEMES = {
    classic: (e) => ({
      theme: 'classic', reflect: true, floorOpacity: 0.93, mirrorColor: 0x6a5a4a,
      floorMat: std(0xC9A58A, { map: tex(parquetC, 6, 4.5, true), roughnessMap: tex(roughC, 3, 3), roughness: 0.55, envMapIntensity: 0.55 }),
      wallMat: (sx, sy) => std(0xFFFFFF, { map: tex(damaskC, sx * 2.2, sy * 2.2, true), normalMap: tex(plasterN, sx * 2, sy * 2), normalScale: new T.Vector2(0.15, 0.15), roughness: 0.85, envMapIntensity: 0.2 }),
      ceilMat: std(0xF1E8D6, { map: tex(plasterC, 4, 3, true), roughness: 0.95, envMapIntensity: 0.2 }), skirtMat: M.darkWood, skirtH: 0.2,
      hidePanels: true, panels: [[-3, 0, 3.2, 3], [3, 0, 3.2, 3]], panelCol: 0xFFD8A8, area: 1.7, key: 0.8, keyCol: 0xFFE2B8,
      fillCol: 0xFFB070, fill: 0.3, hemi: [0xFFE6C8, 0x2A1408, 0.3]
    }),
    gallery: (e) => ({
      theme: 'gallery', reflect: true, floorOpacity: 0.93,
      floorMat: std(0xFFFFFF, { map: tex(concreteC, 3, 2.25, true), roughnessMap: tex(roughC, 3, 3), roughness: 0.8, envMapIntensity: 0.5 }),
      wallMat: plasterWall(0xE4E2DE), ceilMat: std(0xE8E8E6, { roughness: 0.95, envMapIntensity: 0.2 }), skirtMat: M.white, skirtH: 0.06,
      panels: [[-3.2, -1.2, 4.6, 0.18], [3.2, -1.2, 4.6, 0.18], [-3.2, 1.6, 4.6, 0.18], [3.2, 1.6, 4.6, 0.18]], area: 4.2, panelCol: 0xFFF6EA, key: 0.55,
      fillCol: e.col, fill: 0.1, hemi: [0xFFFFFF, 0x6a6560, 0.18]
    }),
    lab: (e) => ({
      theme: 'lab', reflect: true, floorOpacity: 0.8, mirrorColor: 0x777777,
      floorMat: std(0xFFFFFF, { map: tex(labFloorC, 10, 7.5, true), emissive: lin(e.col), emissiveMap: tex(labFloorE, 10, 7.5), emissiveIntensity: 0.6, roughness: 0.35, envMapIntensity: 0.6 }),
      wallMat: (sx, sy) => std(0xFFFFFF, { map: tex(gridC, sx, sy, true), emissive: lin(e.col), emissiveMap: tex(gridE, sx * 1.25, sy * 1.25), emissiveIntensity: 0.55, roughness: 0.7, envMapIntensity: 0.35 }),
      ceilMat: std(0x14161B, { roughness: 0.8 }), skirtMat: neonMat(e.col, 1.6), skirtH: 0.04,
      cove: e.col, panels: [[-3, -1.0, 3.6, 0.5], [3, -1.0, 3.6, 0.5], [0, 2.4, 6, 0.4]], area: 2.6, panelCol: 0xD8FFF8, panelMat: new T.MeshBasicMaterial({ color: lin(0xD8FFF8).multiplyScalar(1.6) }), key: 0.6, keyCol: 0xD8F4FF,
      fillCol: e.col, fill: 0.5, hemi: [0xBFEFFF, 0x0A1214, 0.22]
    }),
    future: (e) => ({
      theme: 'future', reflect: true, floorOpacity: 0.78, mirrorColor: 0x8a8a8a,
      floorMat: std(0xFFFFFF, { map: tex(futFloorC, 3, 2.25, true), emissive: lin(e.col), emissiveMap: tex(futFloorE, 3, 2.25), emissiveIntensity: 0.8, roughness: 0.25, envMapIntensity: 0.7 }),
      wallMat: (sx, sy) => std(0xFFFFFF, { map: tex(futWallC, sx * 1.4, sy * 1.1, true), emissive: lin(e.col), emissiveMap: tex(futWallE, sx * 1.4, sy * 1.1), emissiveIntensity: 0.9, roughness: 0.4, envMapIntensity: 0.6 }),
      ceilMat: null, skirtMat: neonMat(e.col, 2), skirtH: 0.04,
      cove: e.col, coveK: 2.8, hidePanels: true, panels: [[-3, 0, 4, 3], [3, 0, 4, 3]], area: 2.2, panelCol: 0xD6F6FF, key: 0.55, keyCol: 0xCFF2FF,
      fillCol: e.col, fill: 0.55, hemi: [0x9FD8FF, 0x08101C, 0.3]
    })
  };

  ERAS.forEach((e, i) => {
    const th = e.theme, ox = 60 * (i + 1), R = 12, D = 9, Hh = 4.2;
    const r = buildRoom(ox, R, D, Hh, THEMES[th](e));
    const g = r.grp;
    eraSign(r, e, th);
    // the era's own works on the back wall
    const n = e.facts.length, xs = n === 4 ? [-4.2, -1.4, 1.4, 4.2] : [-2.8, 0, 2.8];
    e.facts.forEach((f, k) => hang(r, th, { side: 'n', along: xs[k], y: 2.05, w: 1.7, h: 2.12, url: BASE + 'art/' + f[3], src: { era: i, k }, title: f[1], sub: f[0], accent: e.col, labelSide: 'below' }));
    // chefs-d'œuvre: slot A on the left wall, slot B next to the door
    MASTERPIECES.forEach((m, mi) => {
      if (m.room !== i + 1) return;
      const A = m.slot === 'A';
      hang(r, th, { side: A ? 'w' : 's', along: A ? 0 : -3.9, y: Math.max(1.75, m.h / 2 + 0.95), w: m.w, h: m.h, url: BASE + 'masterpieces/' + m.file, src: { mp: mi }, title: m.title, sub: m.artist + ' · ' + m.year, accent: e.col });
    });
    // statues on the right side of the room, facing the visitor
    STATUES.forEach((s, si) => {
      if (s.room !== i + 1) return;
      const S1 = s.slot === 'S1';
      placeStatue(r, th, si, 3.7, S1 ? 2.0 : -1.5, 0, S1 ? 1.2 : 0.2);
    });
    bench(g, -3.4, 0, Math.PI / 2, r, th);

    // ── theme decor ──
    if (th === 'classic') {
      // wood wainscoting + gilded rails (skip the door opening on the south wall)
      const wain = (side, from, to) => {
        const L = to - from, c = (from + to) / 2;
        const G2 = wallGroup(r, side, c);
        box(L, 1.05, 0.04, 0, 0.6, 0.02, M.darkWood, G2);
        box(L, 0.06, 0.07, 0, 1.13, 0.035, M.darkWood, G2); box(L, 0.018, 0.075, 0, 1.1, 0.04, M.goldBright, G2, false);
        const cnt = Math.max(1, Math.floor((L - 0.2) / 1.0)), step = (L - 0.2) / cnt;
        for (let q = 0; q < cnt; q++) { const P = new T.Group(); P.position.x = -L / 2 + 0.1 + step * (q + 0.5); G2.add(P); ring(P, step - 0.2, 0.62, 0.03, 0.02, 0.6, 0.045, M.gold, false); }
      };
      wain('n', -6, 6); wain('w', -4.5, 4.5); wain('e', -4.5, 4.5); wain('s', -6, -1.3); wain('s', 1.3, 6);
      // crown moulding
      [['n', 0, 12], ['s', 0, 12], ['w', 0, 9], ['e', 0, 9]].forEach(([sd, c, L]) => { const G2 = wallGroup(r, sd, c); box(L, 0.18, 0.12, 0, Hh - 0.09, 0.06, M.white, G2); box(L, 0.03, 0.14, 0, Hh - 0.2, 0.07, M.goldBright, G2, false); });
      // coffered ceiling
      for (let cx = -4; cx <= 4; cx += 2) box(0.16, 0.16, D, cx, Hh - 0.08, 0, std(0xEFE5D0, { roughness: 0.9 }), g, false);
      for (let cz = -3; cz <= 3; cz += 2) box(R, 0.16, 0.16, 0, Hh - 0.08, cz, std(0xEFE5D0, { roughness: 0.9 }), g, false);
      chandelier(r, 0, 0.3, Hh);
      [[-5.5, -4.0], [5.5, -4.0], [-5.5, 4.0], [5.5, 4.0]].forEach((p) => column(r, p[0], p[1], Hh));
      const rug = new T.Mesh(new T.PlaneGeometry(3.0, 4.4), std(0xFFFFFF, { map: ctex(rugC), roughness: 0.95, envMapIntensity: 0.1 }));
      rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.006, 0.4); rug.receiveShadow = true; rug.userData = { floor: true, room: r.idx }; picks.push(rug); g.add(rug);
      rope(r, [[-5.3, -3.15], [-2.8, -3.15], [0, -3.15], [2.8, -3.15], [5.3, -3.15]]);
      plant(g, 5.3, 3.6, r, M.whiteGloss);
    }
    if (th === 'gallery') {
      // ceiling tracks with spot heads aimed at the walls
      [-3.1, 3.1].forEach((tz) => {
        box(10.8, 0.04, 0.05, 0, Hh - 0.03, tz, M.black, g, false);
        for (let k = -4; k <= 4; k += 2) { const hd = new T.Group(); hd.position.set(k, Hh - 0.06, tz); g.add(hd); mesh(new T.CylinderGeometry(0.05, 0.07, 0.2, 20), M.black, hd, 0, -0.1, 0, false).rotation.x = tz < 0 ? 0.7 : -0.7; }
      });
      plant(g, 5.3, 3.9, r, M.white);
    }
    if (th === 'lab') {
      // server racks with blinking LEDs
      const N = 4, perRack = 36, leds = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.012, 0.01), new T.MeshBasicMaterial({ toneMapped: false }), N * perRack);
      const mtx = new T.Matrix4(), cols = [lin(e.col).multiplyScalar(3), lin(0x66FF88).multiplyScalar(2.5), lin(0xFFB040).multiplyScalar(2.5), lin(0x111111)];
      for (let k = 0; k < N; k++) {
        const rx = 2.3 + k * 0.82;
        rbox(0.76, 2.1, 0.8, 0.02, rx, 1.05, 3.95, M.black, g);
        box(0.66, 1.9, 0.01, rx, 1.05, 3.545, M.dark, g, false);
        for (let q = 0; q < perRack; q++) { mtx.makeTranslation(rx - 0.25 + (q % 4) * 0.06, 0.3 + Math.floor(q / 4) * 0.19, 3.535); leds.setMatrixAt(k * perRack + q, mtx); leds.setColorAt(k * perRack + q, cols[q % 4]); }
        r.obstacles.push([rx, 3.95, 0.5]);
      }
      leds.instanceMatrix.needsUpdate = true; g.add(leds);
      let acc = 0;
      updaters.push({ room: r.idx, fn: (dt) => { acc += dt; if (acc < 0.12) return; acc = 0; for (let q = 0; q < 10; q++) leds.setColorAt(Math.floor(Math.random() * N * perRack), cols[Math.floor(Math.random() * 4)]); leds.instanceColor.needsUpdate = true; } });
      // floating data globe
      mesh(new T.CylinderGeometry(0.3, 0.36, 0.9, 32), M.dark, g, -4.8, 0.45, 3.5);
      const globe = new T.LineSegments(new T.WireframeGeometry(new T.SphereGeometry(0.42, 18, 12)), new T.LineBasicMaterial({ color: lin(e.col).multiplyScalar(2.4) })); globe.position.set(-4.8, 1.55, 3.5); g.add(globe);
      const ringA = mesh(new T.TorusGeometry(0.62, 0.008, 6, 80), neonMat(e.col, 2.4), g, -4.8, 1.55, 3.5, false);
      updaters.push({ room: r.idx, fn: (dt) => { globe.rotation.y += dt * 0.4; ringA.rotation.x += dt * 0.6; ringA.rotation.y += dt * 0.3; } });
      r.obstacles.push([-4.8, 3.5, 0.5]);
      // guide lines on the floor
      [-1.1, 1.1].forEach((lx) => box(0.03, 0.004, 6.6, lx, 0.004, 0.6, neonMat(e.col, 1.8), g, false));
    }
    if (th === 'future') {
      // skylight onto space
      const sky = new T.Mesh(new T.PlaneGeometry(R, D), new T.MeshBasicMaterial({ map: ctex(spaceC), color: lin(0xFFFFFF).multiplyScalar(1.2) }));
      sky.rotation.x = Math.PI / 2; sky.position.set(0, Hh + 0.6, 0); g.add(sky);
      box(R + 0.6, 0.6, 0.4, 0, Hh + 0.3, -D / 2 - 0.05, M.futWhite, g, false); box(R + 0.6, 0.6, 0.4, 0, Hh + 0.3, D / 2 + 0.05, M.futWhite, g, false);
      box(0.4, 0.6, D, -R / 2 - 0.05, Hh + 0.3, 0, M.futWhite, g, false); box(0.4, 0.6, D, R / 2 + 0.05, Hh + 0.3, 0, M.futWhite, g, false);
      for (let cx = -4; cx <= 4; cx += 2) box(0.12, 0.14, D, cx, Hh, 0, M.futWhite, g, false);
      for (let cz = -3; cz <= 3; cz += 3) box(R, 0.14, 0.12, 0, Hh, cz, M.futWhite, g, false);
      // ring light
      const rl = mesh(new T.TorusGeometry(1.6, 0.04, 12, 120), neonMat(e.col, 3), g, 0, Hh - 0.35, 0.3, false); rl.rotation.x = Math.PI / 2;
      const rl2 = mesh(new T.TorusGeometry(1.25, 0.02, 8, 100), neonMat(0xFFFFFF, 2.2), g, 0, Hh - 0.45, 0.3, false); rl2.rotation.x = Math.PI / 2;
      updaters.push({ room: r.idx, fn: (dt, t) => { rl2.rotation.z += dt * 0.2; rl2.position.y = Hh - 0.45 + Math.sin(t) * 0.03; } });
      // vertical light ribs on the walls
      [-4.5, -1.5, 1.5, 4.5].forEach((lx) => { box(0.08, Hh - 0.3, 0.06, lx + 1.4, Hh / 2, -D / 2 + 0.03, neonMat(e.col, 1.4), g, false); });
      // hydroponic garden column (the green future)
      const hx = -4.9, hz = 3.5;
      mesh(new T.CylinderGeometry(0.45, 0.5, 0.2, 40), M.futWhite, g, hx, 0.1, hz);
      const tube = mesh(new T.CylinderGeometry(0.42, 0.42, 2.4, 40, 1, true), M.glass, g, hx, 1.4, hz, false); tube.renderOrder = 2;
      mesh(new T.CylinderGeometry(0.45, 0.45, 0.12, 40), M.futWhite, g, hx, 2.66, hz);
      const leafM = std(0x56C25A, { roughness: 0.45, emissive: lin(0x2A8A3A), emissiveIntensity: 0.25 });
      for (let k = 0; k < 40; k++) { const lf = mesh(new T.SphereGeometry(1, 8, 8), leafM, g, hx + rnd(-0.25, 0.25), rnd(0.35, 2.4), hz + rnd(-0.25, 0.25), false); lf.scale.set(rnd(0.06, 0.12), rnd(0.02, 0.04), rnd(0.03, 0.06)); lf.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); }
      const gl = new T.PointLight(lin(0x7CFF9A), 0.6, 3, 2); gl.position.set(hx, 1.5, hz); g.add(gl);
      r.obstacles.push([hx, hz, 0.6]);
    }
    if (th === 'gallery' || th === 'classic') { /* the warm/neutral rooms keep the side plant */ }
  });
  // doors between hall and rooms
  const DX = [-6, -2, 2, 6];
  ERAS.forEach((e, i) => {
    door(hall, 'n', DX[i], e.col, [e.roman, e.years.replace(' — ', ' – ')], { room: i + 1, x: 0, z: 2.0, yaw: 0, era: i });
    door(rooms[i + 1], 's', 0, e.theme === 'classic' ? 0xE8B866 : 0x5CE1FF, ['HALL', 'RETOUR'], { room: 0, x: DX[i], z: -3.9, yaw: Math.PI, era: -1 }, e.theme);
  });

  // Optional Blender models (see src/data.js → MODELS)
  if (MODELS.length) {
    MODELS.forEach((m) => {
      gltfL.load(BASE + 'models/' + m.file, (gltf) => {
        const obj = gltf.scene, rr = rooms[m.room] || rooms[0];
        obj.position.set(...(m.position || [0, 0, 0])); obj.rotation.y = m.rotationY || 0; obj.scale.setScalar(m.scale || 1);
        obj.traverse((c) => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; } });
        rr.grp.add(obj); if (m.spin) updaters.push({ room: rr.idx, fn: (dt) => { obj.rotation.y += 0.4 * dt; } });
        onChange();
      }, undefined, () => console.warn('Modèle introuvable : models/' + m.file));
    });
  }

  return { rooms, doors, exhibits, picks, floors, reflectors, neonMats, updaters };
}
