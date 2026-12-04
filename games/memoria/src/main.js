import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { ACESFilmicToneMappingShader } from 'three/examples/jsm/shaders/ACESFilmicToneMappingShader.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ERAS, MASTERPIECES, STATUES } from './data.js';
import { createAudio } from './audio.js';
import { createCredits } from './credits.js';
import { buildWorld } from './world.js';

const $ = (id) => document.getElementById(id);

// ───────────────────────── UI STATE ─────────────────────────
const S = {
  screen: 'title', mode: 'mouse', sub: '', hint: null, menu: false, credits: false,
  speed: 65, subs: true, sound: true, vol: 80, cartel: null, near: null, quality: 'auto', qLevel: 2,
  fade: 0, place: '', placeColor: '#8FF0FF', dark: false, blink: false, skip: false, err: false
};
const set = (patch) => { Object.assign(S, patch); render(); };

const audio = createAudio(() => S);
const credits3d = createCredits($('credits'));
function toggleCredits(on) { set({ credits: on }); if (on) { credits3d.open(); audio.blip(880); } else { credits3d.close(); $('app').focus(); } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── what the info panel ("cartel") shows for each kind of exhibit ──
const roomHex = (r) => (r ? ERAS[r - 1].hex : '#8FF0FF');
const roomName = (r) => (r ? 'SALLE ' + ERAS[r - 1].roman : 'HALL');
const srcKey = (s) => (s.era !== undefined ? 'e' + s.era + '-' + s.k : s.mp !== undefined ? 'm' + s.mp : 's' + s.st);
function info(src) {
  if (src.era !== undefined) {
    const e = ERAS[src.era], f = e.facts[src.k];
    return { hex: e.hex, head: 'ÉPOQUE ' + e.roman + ' · ŒUVRE ' + (src.k + 1) + '/' + e.facts.length, when: f[0], title: f[1], text: f[2],
      moreLabel: e.forecast ? 'CE QUE L’ON IMAGINE' : 'EN SAVOIR PLUS', more: f[4], fact: f[5], speak: f[1] + '. ' + f[2] + ' ' + f[4] };
  }
  if (src.mp !== undefined) {
    const m = MASTERPIECES[src.mp];
    return { hex: roomHex(m.room), head: (m.holo ? 'HOLOGRAMME' : 'CHEF-D’ŒUVRE') + ' · ' + roomName(m.room), when: m.artist + ' · ' + m.year, title: m.title, text: m.text,
      moreLabel: 'L’ŒUVRE', more: m.more, fact: m.fact, speak: m.title + ', de ' + m.artist + '. ' + m.text + ' ' + m.more };
  }
  const s = STATUES[src.st];
  return { hex: roomHex(s.room), head: 'SCULPTURE · ' + roomName(s.room), when: s.who + ' · ' + s.when, title: s.title, text: s.text,
    moreLabel: 'LA SCULPTURE', more: s.more, fact: s.fact, speak: s.title + '. ' + s.text + ' ' + s.more };
}

const Q_LABEL = { auto: 'AUTO', high: 'HAUTE', normal: 'NORMALE', low: 'FLUIDE' };
const Q_ORDER = ['auto', 'high', 'normal', 'low'];

function render() {
  const play = S.screen === 'play';
  $('title').hidden = !(S.screen === 'title' || S.screen === 'launching');
  $('start').hidden = S.screen !== 'title';
  $('launching').hidden = S.screen !== 'launching';
  $('err').hidden = !S.err;
  $('controls').hidden = S.screen !== 'controls';
  $('sound').hidden = S.screen !== 'sound';
  $('play').hidden = !play;
  $('dark').hidden = !(S.dark && play);
  const bl = $('blink');
  if (S.blink && play && bl.hidden) { bl.hidden = false; bl.classList.remove('bk'); void bl.offsetWidth; bl.classList.add('bk'); }
  if (!(S.blink && play)) bl.hidden = true;
  $('fade').style.opacity = S.fade;

  const h = $('hint');
  h.hidden = !S.hint || S.menu;
  if (S.hint) {
    h.querySelectorAll('[data-icon]').forEach((el) => { el.style.display = el.dataset.icon === S.hint.icon ? '' : 'none'; });
    $('hint-text').textContent = S.hint.text;
  }
  const sub = $('sub');
  const showSub = !!S.sub && S.subs && (play || S.screen === 'sound') && !S.menu;
  if (showSub && sub.textContent !== S.sub) { sub.textContent = S.sub; sub.classList.remove('fi'); void sub.offsetWidth; sub.classList.add('fi'); }
  sub.hidden = !showSub;

  const pl = $('place');
  pl.hidden = !(play && S.place && !S.dark);
  pl.textContent = S.place; pl.style.color = S.placeColor; pl.style.textShadow = '0 0 10px ' + S.placeColor;
  $('skip').hidden = !(play && S.skip);

  // artwork info
  const src = S.cartel || S.near, c = $('cartel');
  c.hidden = !(src && play && !S.menu);
  if (src) {
    const it = info(src);
    c.style.setProperty('--era', it.hex);
    $('c-head').textContent = it.head;
    $('c-when').textContent = it.when;
    $('c-title').textContent = it.title;
    $('c-text').textContent = it.text;
    $('c-more-label').textContent = it.moreLabel;
    $('c-more').textContent = it.more;
    $('c-fact').textContent = it.fact;
    $('c-hint').hidden = !!S.cartel;
    c.classList.toggle('open', !!S.cartel);
  }

  // menu
  $('menu').hidden = !S.menu;
  $('credits').hidden = !S.credits;
  $('mode-label').textContent = S.mode === 'mouse' ? 'SOURIS' : 'CLAVIER';
  $('q-label').textContent = Q_LABEL[S.quality] + (S.quality === 'auto' ? ' · ' + ['FLUIDE', 'NORMALE', 'HAUTE'][S.qLevel] : '');
  $('speed-v').textContent = S.speed; $('speed').value = S.speed;
  $('vol-v').textContent = S.vol; $('vol').value = S.vol;
  for (const [id, on] of [['subs', S.subs], ['voice', S.sound]]) {
    const b = $(id); b.classList.toggle('on', on); b.textContent = on ? 'OUI' : 'NON'; b.setAttribute('aria-pressed', on);
  }
}

// ───────────────────────── STORY ─────────────────────────
const g = { stage: 'off', keys: {}, yaw: 0, pitch: 0, roll: 0, look: 0, walk: 0, stood: false, unlocked: false, visited: {}, room: 0, dyaw: 0, dpitch: 0 };
let world = null;

async function say(text, ms) {
  set({ sub: text }); audio.speak(text); audio.blip(660);
  await sleep(ms || Math.max(1800, text.length * 62));
  if (S.sub === text) set({ sub: '' });
}
async function waitFor(fn) { while (!fn()) { if (g.skipped) return; await sleep(100); } }

async function story() {
  const mouse = () => S.mode === 'mouse';
  set({ dark: true, skip: true });
  await sleep(900);
  if (!g.skipped) await say('Allô… ?', 2000);
  if (!g.skipped) await say("Vous m'entendez ?", 2300);
  if (g.skipped) return;
  g.stage = 'lying'; set({ dark: false, blink: true });
  await sleep(2400); if (g.skipped) return;
  set({ hint: { icon: 'hand', text: 'Cliquez pour vous lever' } });
  await waitFor(() => g.stood); if (g.skipped) return;
  set({ hint: null });
  await sleep(1600); if (g.skipped) return;
  await say('On dirait que vous vous êtes cogné la tête.', 2800); if (g.skipped) return;
  g.look = 0;
  set({ hint: { icon: 'mouse', text: 'Bougez la souris pour regarder autour de vous' } });
  await waitFor(() => g.look > 2.4); if (g.skipped) return;
  set({ hint: null });
  await say('Bien.', 1300); if (g.skipped) return;
  g.walk = 0; g.canWalk = true;
  say('Pouvez-vous marcher ?', 2200);
  set({ hint: mouse() ? { icon: 'hand', text: 'Visez le sol avec le cercle et cliquez pour avancer' } : { icon: 'keys', text: 'Marchez avec Z Q S D (ou W A S D, ou les flèches)' } });
  await waitFor(() => g.walk > 3); if (g.skipped) return;
  set({ hint: null });
  await say('Votre état physique semble intact.', 2600); if (g.skipped) return;
  await say('Laissez-moi vous rafraîchir la mémoire.', 2400); if (g.skipped) return;
  g.flash = 1;
  await say('Vous êtes un visiteur du Musée de la Mémoire, en l’an 2046.', 3200); if (g.skipped) return;
  await say("Je suis MNÉMO, l'intelligence artificielle de ce musée.", 2900); if (g.skipped) return;
  await say('Votre voyage dans le temps a abîmé vos souvenirs. Ils commencent déjà à s’effacer.', 3800); if (g.skipped) return;
  finishIntro();
  await say('Derrière ces quatre portes : quatre époques de l’Humanité, de 2006 à 2046. Chaque salle a le style de son temps. Visitez-les pour retrouver votre mémoire.', 6000);
}
function finishIntro() {
  g.stood = true; g.canWalk = true; g.unlocked = true; g.flash = Math.max(g.flash || 0, 1); g.stage = 'play';
  set({ skip: false, dark: false, hint: { icon: 'hand', text: 'Approchez-vous d’une porte pour l’ouvrir' }, place: 'HALL DU MUSÉE', placeColor: '#8FF0FF' });
  setTimeout(() => { if (S.hint && /porte/.test(S.hint.text)) set({ hint: null }); }, 6000);
}
function skipIntro() {
  g.skipped = true;
  g.stand = null; g.focus = null; g.room = 0; g.yaw = 0; g.pitch = 0; g.roll = 0; g.h = 1.65; g.pos.set(0.7, 0, 3.4); g.target = null; g.vel.set(0, 0);
  world.setRoom(0);
  set({ sub: '', blink: false });
  finishIntro();
  say('Bienvenue au Musée de la Mémoire, en 2046. Derrière ces quatre portes : quatre époques de l’Humanité. Bonne visite.', 5000);
}
function chooseMode(m) {
  audio.blip(880);
  set({ mode: m, screen: 'sound' });
  setTimeout(() => { set({ screen: 'play' }); g.stage = 'intro'; $('app').focus(); story(); }, 2800);
}
function standUp() {
  if (g.stage !== 'lying') return;
  g.stage = 'standing'; audio.blip(440);
  g.stand = { t: 0, p0: g.pitch, y0: g.yaw, y1: Math.PI * 0.75 };
  set({ hint: null, blink: false });
}
let teleporting = false;
function teleport(to) {
  teleporting = true; audio.blip(300);
  set({ fade: 1, cartel: null, near: null });
  setTimeout(() => {
    const r = world.rooms[to.room];
    g.room = to.room; g.pos.set(r.ox + to.x, 0, to.z); g.yaw = to.yaw; g.pitch = 0; g.target = null; g.focus = null; g.vel.set(0, 0); g.dyaw = g.dpitch = 0;
    world.doors.forEach((d) => { d.open = 0; });
    world.setRoom(to.room);
    if (to.era >= 0) {
      const e = ERAS[to.era]; g.visited[to.era] = true;
      set({ fade: 0, place: 'ÉPOQUE ' + e.roman + ' · ' + e.years + ' · ' + e.themeName.toUpperCase(), placeColor: e.hex });
      say(e.intro + ' Visez une œuvre avec le cercle et cliquez pour la regarder de près.', 5200);
    } else {
      set({ fade: 0, place: 'HALL DU MUSÉE', placeColor: '#8FF0FF' });
      const n = Object.keys(g.visited).length;
      if (n === 4 && !g.done) { g.done = true; say('Toutes vos époques sont visitées : votre mémoire est restaurée. Merci de votre visite… la suite de l’histoire, c’est vous qui l’écrirez.', 6500); }
      else if (n > 0) say('Il vous reste ' + (4 - n) + ' époque' + (4 - n > 1 ? 's' : '') + ' à visiter.', 2600);
    }
    setTimeout(() => { teleporting = false; }, 900);
  }, 480);
}
let cartelUnlock = false;
function openCartel(src) {
  const ex = world.exhibits.find((x) => srcKey(x.src) === srcKey(src)); if (!ex || ex.room !== g.room) return;
  g.target = null; g.vel.set(0, 0); g.dyaw = g.dpitch = 0;
  let fx, fz, yaw;
  if (ex.round) {
    let dx = g.pos.x - ex.x, dz = g.pos.z - ex.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    fx = ex.x + dx * ex.d; fz = ex.z + dz * ex.d; yaw = Math.atan2(dx, dz);
  } else { fx = ex.x + ex.nx * ex.d; fz = ex.z + ex.nz * ex.d; yaw = Math.atan2(ex.nx, ex.nz); }
  const r = world.rooms[g.room];
  fx = r.ox + Math.max(-r.w / 2 + 0.5, Math.min(r.w / 2 - 0.5, fx - r.ox)); fz = Math.max(-r.d / 2 + 0.6, Math.min(r.d / 2 - 0.6, fz));
  const dist = Math.hypot(fx - ex.x, fz - ex.z);
  if (window.innerWidth > 900) yaw -= 0.2; // keep the work on the left, beside the info panel
  g.focus = { t: 0, x0: g.pos.x, z0: g.pos.z, x1: fx, z1: fz, y0: g.yaw, y1: yaw, p0: g.pitch, p1: Math.atan2(ex.hy - 1.65, Math.max(0.8, dist)) };
  audio.blip(780);
  set({ cartel: src });
  if (ex.onOpen) ex.onOpen();
  audio.speak(info(src).speak);
  if (document.pointerLockElement === world.cv) { cartelUnlock = true; try { document.exitPointerLock(); } catch (e) {} }
}
function closeCartel() {
  set({ cartel: null, near: null }); audio.stopVoice();
  if (S.mode === 'keys' && cartelUnlock) { cartelUnlock = false; try { world.cv.requestPointerLock(); } catch (e) {} }
}
function stepCartel(dir) {
  const src = S.cartel || S.near; if (!src) return;
  const list = world.exhibits.filter((x) => x.room === g.room); if (!list.length) return;
  const i = list.findIndex((x) => srcKey(x.src) === srcKey(src));
  openCartel(list[(i + dir + list.length) % list.length].src);
}
function setQuality(q) { set({ quality: q }); if (world) world.applyQuality(); }

// ───────────────────────── UI EVENTS ─────────────────────────
$('start').addEventListener('click', () => {
  audio.start(); world.launch = true; set({ screen: 'launching' });
  world.warmup();
  setTimeout(() => { world.launch = false; set({ screen: 'controls' }); }, 1900);
});
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => chooseMode(b.dataset.mode)));
$('esc').addEventListener('click', () => { set({ menu: true }); if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} });
$('skip').addEventListener('click', skipIntro);
$('speed').addEventListener('input', (e) => set({ speed: +e.target.value }));
$('vol').addEventListener('input', (e) => { set({ vol: +e.target.value }); audio.applyVolume(); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-action]'); if (!a) return;
  const act = a.dataset.action;
  if (act === 'credits') toggleCredits(!S.credits);
  if (act === 'mode') set({ mode: S.mode === 'mouse' ? 'keys' : 'mouse' });
  if (act === 'quality') { const d = a.dataset.dir === '-1' ? -1 : 1; setQuality(Q_ORDER[(Q_ORDER.indexOf(S.quality) + d + 4) % 4]); }
  if (act === 'subs') set({ subs: !S.subs });
  if (act === 'voice') { set({ sound: !S.sound }); audio.applyVolume(); if (!S.sound) audio.stopVoice(); }
  if (act === 'resume') { set({ menu: false }); audio.blip(700); $('app').focus(); }
  if (act === 'cclose') closeCartel();
  if (act === 'cprev' || act === 'cnext') stepCartel(act === 'cnext' ? 1 : -1);
});
const app = $('app');
app.addEventListener('keydown', (ev) => {
  const c = ev.code;
  if (c === 'Escape' && S.credits) { toggleCredits(false); return; }
  if (S.credits) return;
  if (c === 'Escape') { if (S.cartel) closeCartel(); else set({ menu: !S.menu }); return; }
  if (S.screen !== 'play') return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) ev.preventDefault();
  g.keys[c] = true;
  if (S.cartel && /Key[WZSQAD]|Arrow/.test(c)) set({ cartel: null });
  if (g.stage === 'lying' && (c === 'Space' || c === 'Enter')) standUp();
});
app.addEventListener('keyup', (ev) => { g.keys[ev.code] = false; });
window.addEventListener('blur', () => { g.keys = {}; });

// ───────────────────────── 3D ─────────────────────────
function init() {
  const T = THREE;
  const cv = $('gl'), root = app;
  const W = () => Math.max(320, root.clientWidth), H = () => Math.max(320, root.clientHeight);
  const DPR = window.devicePixelRatio || 1;
  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(DPR, 1.5)); renderer.setSize(W(), H(), false);
  const camera = new T.PerspectiveCamera(70, W() / H(), 0.05, 600); camera.rotation.order = 'YXZ';

  // TITLE SCENE (stylised asteroids)
  const grad = new T.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, T.RedFormat);
  grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
  const toonM = {};
  const toon = (c) => toonM[c] || (toonM[c] = new T.MeshToonMaterial({ color: c, gradientMap: grad }));
  const LINE = new T.LineBasicMaterial({ color: 0x1A0838, transparent: true, opacity: 0.6 });
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
  const ts = new T.Scene(); ts.background = new T.Color(0x150845);
  const neb = canvasTex(1024, 512, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2B0E6E'); gr.addColorStop(0.5, '#3A1690'); gr.addColorStop(1, '#170858'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const r = 60 + Math.random() * 220, px = Math.random() * w, py = Math.random() * h; const c = ['120,60,255', '200,80,255', '60,120,255', '255,90,200'][i % 4]; const rg = x.createRadialGradient(px, py, 0, px, py, r); rg.addColorStop(0, 'rgba(' + c + ',.35)'); rg.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(255,255,255,' + Math.random() + ')'; x.fillRect(Math.random() * w, Math.random() * h, Math.random() < 0.9 ? 1 : 2, 1); }
  });
  const sky = new T.Mesh(new T.SphereGeometry(200, 32, 16), new T.MeshBasicMaterial({ map: neb, side: T.BackSide })); ts.add(sky);
  ts.add(new T.HemisphereLight(0xB8A0FF, 0x2A0C60, 1.0));
  const tl = new T.DirectionalLight(0xFF8FD8, 0.9); tl.position.set(5, 3, 4); ts.add(tl);
  const tl2 = new T.DirectionalLight(0x5CE1FF, 0.6); tl2.position.set(-6, -2, 2); ts.add(tl2);
  const rocks = [];
  for (let i = 0; i < 46; i++) {
    const geo = new T.IcosahedronGeometry(0.4 + Math.random() * 1.6, 0), pa = geo.attributes.position;
    for (let k = 0; k < pa.count; k++) pa.setXYZ(k, pa.getX(k) * (0.75 + Math.random() * 0.5), pa.getY(k) * (0.75 + Math.random() * 0.5), pa.getZ(k) * (0.75 + Math.random() * 0.5));
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, toon(i % 3 ? 0x5B3F9E : 0x7A5CC0));
    m.add(new T.LineSegments(new T.EdgesGeometry(geo), LINE));
    const side = i % 2 ? 1 : -1;
    m.position.set(side * (5 + Math.random() * 16), -7 + Math.random() * 14, -6 - Math.random() * 40);
    m.userData.r = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.6);
    ts.add(m); rocks.push(m);
  }

  // MUSEUM SCENE
  RectAreaLightUniformsLib.init();
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // the museum is static: shadows are baked once per room
  const ws = new T.Scene(); ws.background = new T.Color(0x050409);
  const pmrem = new T.PMREMGenerator(renderer);
  ws.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const W3 = buildWorld({ T, renderer, scene: ws, onChange: () => { renderer.shadowMap.needsUpdate = true; } });
  const { rooms, doors, exhibits, picks, floors, reflectors, neonMats, updaters } = W3;

  // Post: title keeps its stylised look; the museum gets HDR bloom + ACES + sRGB output
  const cT = new EffectComposer(renderer); cT.addPass(new RenderPass(ts, camera)); cT.addPass(new UnrealBloomPass(new T.Vector2(W() / 2, H() / 2), 0.85, 0.5, 0.72));
  const rt = new T.WebGLRenderTarget(W(), H(), { type: T.HalfFloatType, samples: 4 });
  const cW = new EffectComposer(renderer, rt);
  cW.addPass(new RenderPass(ws, camera));
  const bloom = new UnrealBloomPass(new T.Vector2(W() / 2, H() / 2), 0.5, 0.45, 0.95); cW.addPass(bloom);
  const tone = new ShaderPass(ACESFilmicToneMappingShader); tone.uniforms.exposure.value = 1.05; cW.addPass(tone);
  cW.addPass(new ShaderPass(GammaCorrectionShader));

  // ── quality: AUTO lowers resolution / reflections / bloom if the frame rate drops ──
  const PR = [Math.min(DPR, 0.75), Math.min(DPR, 1), Math.min(DPR, 1.5)];
  const levelOf = () => (S.quality === 'auto' ? S.qLevel : { high: 2, normal: 1, low: 0 }[S.quality]);
  let curLevel = -1;
  const applyQuality = () => {
    const l = levelOf(); if (l === curLevel) return; curLevel = l;
    renderer.setPixelRatio(PR[l]); cT.setPixelRatio(PR[l]); cW.setPixelRatio(PR[l]);
    rt.samples = l === 2 ? 4 : l === 1 ? 2 : 0;
    reflectors.forEach((m) => { m.visible = l >= 1; m.getRenderTarget().setSize(l === 2 ? 1024 : 512, l === 2 ? 1024 : 512); });
    floors.forEach((f) => { f.material.opacity = l >= 1 ? f.userData.op : 1; });
    bloom.enabled = l >= 1;
    resize();
  };

  // Warm-up: compile every room's shaders before the visit so doors never hitch
  let warmed = false;
  const warmup = () => {
    if (warmed) return; warmed = true;
    rooms.forEach((r, i) => setTimeout(() => {
      rooms.forEach((o, j) => { o.grp.visible = i === j; });
      camera.position.set(r.ox, 1.65, 2); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld();
      try { renderer.compile(ws, camera); } catch (e) { /* ignore */ }
    }, 120 + i * 160));
  };

  world = { cv, rooms, doors, exhibits, launch: false, applyQuality, warmup,
    setRoom: (i) => { rooms.forEach((r, j) => { r.grp.visible = i === j; }); renderer.shadowMap.needsUpdate = true; } };
  if (import.meta.env.DEV) window.__memoria = { g, S, set, skipIntro, teleport, openCartel, world, camera, renderer };

  // Player
  g.pos = new T.Vector3(5.4, 0, 1.4); g.h = 0.32; g.yaw = -Math.PI / 2 + 0.3; g.pitch = 0.35; g.roll = 1.0; g.bob = 0; g.vel = new T.Vector2();
  const ray = new T.Raycaster(), center = new T.Vector2(0, 0);
  const aim = () => { ray.setFromCamera(center, camera); const hh = ray.intersectObjects(picks.concat(floors).filter((o) => o.userData.room === g.room), false); return hh.length ? hh[0] : null; };
  let down = null;
  cv.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY, m: 0 }; });
  cv.addEventListener('pointermove', (ev) => {
    if (S.screen !== 'play' || S.menu || g.stage === 'off') return;
    const locked = document.pointerLockElement === cv;
    const sens = S.speed / 65 * 0.0032;
    let mx = ev.movementX || 0, my = ev.movementY || 0;
    if (!locked && S.mode === 'keys' && !down) { mx *= 0.6; my *= 0.6; }
    if (g.stage === 'lying') { mx *= 0.25; my *= 0.25; }
    if (Math.abs(mx) > 300 || Math.abs(my) > 300) return; // ignore browser pointer-lock jumps
    if (!g.focus && !g.stand) { g.dyaw -= mx * sens; g.dpitch -= my * sens; }
    g.look += (Math.abs(mx) + Math.abs(my)) * sens;
    if (down) down.m += Math.abs(mx) + Math.abs(my);
    if (!locked) { const r = cv.getBoundingClientRect(); g.edge = ((ev.clientX - r.left) / r.width - 0.5) * 2; }
  });
  cv.addEventListener('pointerleave', () => { g.edge = 0; });
  cv.addEventListener('pointerup', () => {
    const click = down && down.m < 8; down = null;
    if (!click || S.screen !== 'play' || S.menu) return;
    if (S.mode === 'keys' && document.pointerLockElement !== cv) { try { cv.requestPointerLock(); } catch (e) {} }
    if (g.stage === 'lying') { standUp(); return; }
    if (g.stage === 'standing' || !g.canWalk) return;
    const hh = aim(); if (!hh) return;
    const u = hh.object.userData;
    if (u.ex !== undefined) { openCartel(exhibits[u.ex].src); return; }
    if (u.door !== undefined) { const wp = new T.Vector3(0, 0, 0.9); doors[u.door].grp.localToWorld(wp); g.target = new T.Vector2(wp.x, wp.z); return; }
    if (u.floor && S.mode === 'mouse') { g.target = new T.Vector2(hh.point.x, hh.point.z); audio.blip(520); }
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement !== cv && S.screen === 'play' && S.mode === 'keys' && !S.menu && !S.cartel) set({ menu: true });
  });

  function resize() { const w = W(), h = H(); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); cT.setSize(w, h); cW.setSize(w, h); }
  window.addEventListener('resize', resize);
  applyQuality();

  const clock = new T.Clock(), v2 = new T.Vector2(), wp = new T.Vector3(), white = new T.Color(0xFFFFFF);
  const fps = { t: 0, n: 0, cool: 4 };
  let nearKey = '';
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  const loop = () => {
    requestAnimationFrame(loop);
    const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05), t = clock.elapsedTime, sc = S.screen;
    if (sc !== 'play') {
      camera.rotation.set(Math.sin(t * 0.1) * 0.03, Math.sin(t * 0.07) * 0.05, 0);
      camera.position.set(0, 0, 8);
      rocks.forEach((m) => { m.rotation.x += m.userData.r.x * dt; m.rotation.y += m.userData.r.y * dt; m.position.z += dt * (world.launch ? 14 : 0.8); if (m.position.z > 10) m.position.z -= 50; });
      sky.rotation.y += dt * 0.004;
      if (!S.credits) cT.render(); return;
    }
    const paused = S.menu || S.credits;
    // auto quality (only steps down, so it never oscillates)
    if (!paused && S.quality === 'auto' && !teleporting) {
      fps.t += rawDt; fps.n++; fps.cool -= rawDt;
      if (fps.t >= 2) { const f = fps.n / fps.t; fps.t = 0; fps.n = 0; if (f < 45 && S.qLevel > 0 && fps.cool <= 0) { S.qLevel--; fps.cool = 4; applyQuality(); render(); } }
    }
    // smoothed mouse look
    if (g.dyaw || g.dpitch) {
      const k = damp(26, dt), ay = g.dyaw * k, ap = g.dpitch * k;
      g.yaw += ay; g.pitch = Math.max(-1.25, Math.min(1.25, g.pitch + ap)); g.dyaw -= ay; g.dpitch -= ap;
      if (Math.abs(g.dyaw) < 1e-5) g.dyaw = 0; if (Math.abs(g.dpitch) < 1e-5) g.dpitch = 0;
    }
    let speedNow = 0;
    if (!paused && g.canWalk && !S.cartel && !g.focus) {
      let fx = 0, fz = 0; const k = g.keys;
      if (k.KeyW || k.KeyZ || k.ArrowUp) fz += 1; if (k.KeyS || k.ArrowDown) fz -= 1;
      if (k.KeyA || k.KeyQ || k.ArrowLeft) fx -= 1; if (k.KeyD || k.ArrowRight) fx += 1;
      let mvx = 0, mvz = 0, sp = (k.ShiftLeft || k.ShiftRight) ? 4.2 : 2.7;
      if (fx || fz) {
        g.target = null; const l = Math.hypot(fx, fz), sx = -Math.sin(g.yaw), sz = -Math.cos(g.yaw);
        mvx = (sx * fz - sz * fx) / l; mvz = (sz * fz + sx * fx) / l;
      } else if (g.target) {
        v2.set(g.target.x - g.pos.x, g.target.y - g.pos.z); const dl = v2.length();
        if (dl < 0.12) g.target = null; else {
          mvx = v2.x / dl; mvz = v2.y / dl; sp *= Math.min(1, dl / 0.9 + 0.15);
          let dy = Math.atan2(-mvx, -mvz) - g.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.yaw += dy * damp(3, dt);
        }
      }
      // accelerate / decelerate smoothly
      const kk = damp(mvx || mvz ? 9 : 12, dt);
      g.vel.x += (mvx * sp - g.vel.x) * kk; g.vel.y += (mvz * sp - g.vel.y) * kk;
      if (Math.abs(g.vel.x) + Math.abs(g.vel.y) > 0.002) {
        const ox = g.pos.x, oz = g.pos.z, r = rooms[g.room];
        g.pos.x += g.vel.x * dt; g.pos.z += g.vel.y * dt;
        g.pos.x = r.ox + Math.max(-r.w / 2 + 0.45, Math.min(r.w / 2 - 0.45, g.pos.x - r.ox));
        g.pos.z = Math.max(-r.d / 2 + 0.55, Math.min(r.d / 2 - 0.55, g.pos.z));
        r.obstacles.forEach((o) => {
          let cx, cz, rr;
          if (o.s) { const [ax, az, bx, bz] = o.s, px = g.pos.x - r.ox, pz = g.pos.z, vx = bx - ax, vz = bz - az, tt = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz))); cx = ax + vx * tt; cz = az + vz * tt; rr = 0.05; }
          else { cx = o[0]; cz = o[1]; rr = o[2]; }
          const dx = g.pos.x - (r.ox + cx), dz = g.pos.z - cz, dd = Math.hypot(dx, dz);
          if (dd < rr + 0.35 && dd > 0.0001) { g.pos.x = r.ox + cx + dx / dd * (rr + 0.35); g.pos.z = cz + dz / dd * (rr + 0.35); }
        });
        const moved = Math.hypot(g.pos.x - ox, g.pos.z - oz); g.walk += moved; g.bob += moved * 3.0; speedNow = moved / Math.max(dt, 1e-4);
        if (g.target && moved < 2.7 * dt * 0.15 && Math.hypot(g.vel.x, g.vel.y) > 1) { g.target = null; }
      } else g.vel.set(0, 0);
      if (S.mode === 'mouse' && g.edge && Math.abs(g.edge) > 0.86 && g.stage !== 'lying') g.yaw -= Math.sign(g.edge) * (Math.abs(g.edge) - 0.86) * 5 * dt * S.speed / 65;
    } else g.vel.set(0, 0);
    doors.forEach((d) => {
      if (d.room !== rooms[g.room]) return;
      wp.set(0, 0, 0.6); d.grp.localToWorld(wp);
      const dist = Math.hypot(g.pos.x - wp.x, g.pos.z - wp.z), near = dist < 2.6 && g.unlocked;
      d.open += ((near ? 1 : 0) - d.open) * damp(4, dt);
      d.L.position.x = -0.45 - d.open * 0.88; d.R.position.x = 0.45 + d.open * 0.88;
      d.glow.material.color.setScalar(0.5 + d.open * 0.35);
      if (near && d.open > 0.85 && dist < 1.05 && !teleporting) teleport(d.to);
    });
    // proximity info
    if (!teleporting && g.stage === 'play' && !g.focus) {
      let best = null, bd = 99; const fx = -Math.sin(g.yaw), fz = -Math.cos(g.yaw);
      exhibits.forEach((a) => {
        if (a.room !== g.room) return;
        const dx = a.x - g.pos.x, dz = a.z - g.pos.z, dl = Math.hypot(dx, dz) || 1, dot = (dx * fx + dz * fz) / dl;
        if (!a.round && (-dx * a.nx - dz * a.nz) < 0.3) return; // must stand in front of a wall piece
        if (dl < (a.round ? 3.0 : 3.6) && dot > 0.74 && dl < bd) { bd = dl; best = a; }
      });
      const key = best ? srcKey(best.src) : '';
      if (key !== nearKey) { nearKey = key; if (!S.cartel || !best) set({ near: best ? best.src : null }); if (best) { audio.blip(990); if (best.onNear) best.onNear(); } }
    } else if (nearKey && teleporting) { nearKey = ''; set({ near: null }); }
    if (g.flash) {
      g.flash = Math.max(0, g.flash - dt * 0.35);
      const f = g.flash > 0.01 ? (0.5 + 0.5 * Math.sin(t * 22)) * Math.min(1, g.flash * 3) : 0;
      neonMats.forEach((m) => m.color.copy(m.userData.base).lerp(white, f * 0.8));
      if (g.flash === 0) neonMats.forEach((m) => m.color.copy(m.userData.base));
    }
    updaters.forEach((u) => { if (u.room === undefined || u.room === g.room) u.fn(dt, t, g); });
    if (g.stand) {
      g.stand.t = Math.min(1, g.stand.t + dt / 2.2); const k2 = g.stand.t, e2 = k2 < 0.5 ? 2 * k2 * k2 : 1 - Math.pow(-2 * k2 + 2, 2) / 2;
      g.h = 0.32 + (1.65 - 0.32) * e2; g.roll = 1.0 * (1 - e2); g.pitch = g.stand.p0 * (1 - e2); g.yaw = g.stand.y0 + (g.stand.y1 - g.stand.y0) * e2;
      if (k2 >= 1) { g.stand = null; g.stage = 'play'; g.stood = true; }
    }
    if (g.focus) {
      g.focus.t = Math.min(1, g.focus.t + dt / 1.2); const k3 = g.focus.t, e3 = k3 < 0.5 ? 4 * k3 * k3 * k3 : 1 - Math.pow(-2 * k3 + 2, 3) / 2;
      g.pos.x = g.focus.x0 + (g.focus.x1 - g.focus.x0) * e3; g.pos.z = g.focus.z0 + (g.focus.z1 - g.focus.z0) * e3;
      let dy = g.focus.y1 - g.focus.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.yaw = g.focus.y0 + dy * e3; g.pitch = g.focus.p0 + (g.focus.p1 - g.focus.p0) * e3;
      if (k3 >= 1) g.focus = null;
    }
    g.bobAmp = (g.bobAmp || 0) + (Math.min(1, speedNow / 2.7) - (g.bobAmp || 0)) * damp(6, dt);
    const sway = g.stage === 'lying' ? Math.sin(t * 0.7) * 0.03 : 0;
    camera.position.set(g.pos.x, g.h + Math.sin(g.bob) * 0.022 * g.bobAmp + Math.sin(t * 1.3) * 0.006, g.pos.z);
    camera.rotation.set(g.pitch + sway, g.yaw, g.roll + Math.sin(g.bob * 0.5) * 0.003 * g.bobAmp);
    if (!S.credits) cW.render();
  };
  world.setRoom(0);
  loop();
}

render();
try { init(); } catch (e) { console.error(e); set({ err: true }); }
