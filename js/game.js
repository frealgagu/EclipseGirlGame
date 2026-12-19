// ============================================================
//  ECLIPSE GIRL · La Cazadora de Demonios
//  Juego de acción 2D en Canvas, sin dependencias.
// ============================================================
(() => {
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 960, H = 540, GROUND = 458, WORLD_W = 2880;
const FONT = '"Shippori Mincho B1", "Noto Serif JP", Georgia, serif';
const TAU = Math.PI * 2;
let DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * DPR; canvas.height = H * DPR;
}
resize();
window.addEventListener('resize', resize);

// ---------------- Utilidades ----------------
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - (1 - t) * (1 - t);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}
function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

// ---------------- Entrada ----------------
const keys = {}, pressed = {};
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'focus', KeyS: 'focus',
  KeyJ: 'attack', KeyZ: 'attack', KeyK: 'form1', KeyX: 'form1', KeyL: 'form2', KeyC: 'form2',
  KeyI: 'form3', KeyV: 'form3', ShiftLeft: 'dodge', ShiftRight: 'dodge',
  KeyP: 'pause', Escape: 'pause', Enter: 'confirm', NumpadEnter: 'confirm', KeyM: 'mute',
  KeyH: 'story', KeyF: 'mode', Tab: 'mode', Digit1: 'opt1', Digit2: 'opt2', Digit3: 'opt3', Numpad1: 'opt1', Numpad2: 'opt2', Numpad3: 'opt3',
};
window.addEventListener('keydown', e => {
  Sound.init();
  const k = KEYMAP[e.code];
  if (!k) return;
  if (!e.repeat) { pressed[k] = true; devCode(k); }
  keys[k] = true;
  e.preventDefault();
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'play') setPaused(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') setPaused(true); });

// Clave secreta: 3 veces a la derecha y 3 veces a la izquierda = menú de programador
let devSeq = [];
function devCode(k) {
  if (k !== 'left' && k !== 'right') { devSeq = []; return; }
  const now = performance.now();
  devSeq = devSeq.filter(x => now - x.t < 3000);
  devSeq.push({ k, t: now });
  if (devSeq.length > 6) devSeq.shift();
  if (devSeq.map(x => x.k).join() === 'right,right,right,left,left,left') { devSeq = []; openDev(); }
}

// Controles táctiles
const touchEl = document.getElementById('touch');
const isTouch = ('ontouchstart' in window) || window.matchMedia('(pointer: coarse)').matches;
// los botones táctiles se muestran al empezar a jugar (ver setState)
touchEl.querySelectorAll('button').forEach(b => {
  const k = b.dataset.k;
  const down = e => { e.preventDefault(); Sound.init(); keys[k] = true; pressed[k] = true; devCode(k); b.classList.add('on'); b.setPointerCapture?.(e.pointerId); };
  const up = e => { e.preventDefault(); keys[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', down);
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
});

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointerdown', ev => {
  Sound.init();
  const { x, y } = toGame(ev);
  if (state === 'dev') { devTap(x, y); return; }
  if (state === 'title') { if ((x >= STORY_BTN.x && x <= STORY_BTN.x + STORY_BTN.w && y >= STORY_BTN.y && y <= STORY_BTN.y + STORY_BTN.h)) startIntro(); else beginFromTitle(); }
  else if (state === 'intro') introAdvance();
  else if (state === 'select' && stateT > 0.3 && modeAt(x, y)) setMode(modeAt(x, y));
  else if (state === 'select' && stateT > 0.3) { const i = selCardAt(x, y); if (i >= 0) { if (i === selectSel) chooseChar(i); else { selectSel = i; Sound.sfx.select(); } } }
  else if (state === 'gameover' && stateT > 1.2) startGame();
  else if (state === 'paused') setPaused(false);
  else if (state === 'upgrade' && stateT > 0.6) {
    const i = cardAt(x, y);
    if (i >= 0) chooseUpgrade(i);
  } else if (x > W - 60 && y < 60 && state === 'play') setPaused(true);
});
canvas.addEventListener('pointermove', ev => {
  { const q = toGame(ev); mouseX = q.x; mouseY = q.y; }
  if (state === 'select') { const q = toGame(ev); const i = selCardAt(q.x, q.y); if (i >= 0) selectSel = i; return; }
  if (state !== 'upgrade') return;
  const { x, y } = toGame(ev);
  const i = cardAt(x, y);
  if (i >= 0) upgradeSel = i;
});

// ---------------- Imágenes ----------------
const IMG = {};
for (const [k, src] of [['trio', 'img/trio.jpg'], ['portrait', 'img/sakura-portrait.png'], ['kimono', 'img/sakura-kimono.jpg'], ['portrait_sumiku', 'img/sumiku-portrait.png'], ['portrait_yuki', 'img/yuki-portrait.png'],
  ['p1', 'img/comic-p1.jpg'], ['p2', 'img/comic-p2.jpg'], ['p3', 'img/comic-p3.jpg'], ['p4', 'img/comic-p4.jpg'], ['demon', 'img/sakura-demonio.jpg'],
  ['r1', 'img/recuerdo-arde.jpg'], ['r2', 'img/recuerdo-brilla.jpg'], ['r3', 'img/recuerdo-soyyo.jpg'], ['r4', 'img/recuerdo-protejo.jpg'],
  ['room', 'img/cuarto-sakura.jpg'],
  ['m1', 'img/comic2-arde.jpg'], ['m2', 'img/comic2-brilla.jpg'], ['m3', 'img/comic2-soyyo.jpg'],
  ['f1', 'img/comic-fin-sola.jpg'], ['f2', 'img/comic-fin-abrazo.jpg'], ['f3', 'img/comic-fin-fuerza.jpg'], ['f4', 'img/comic-fin-gracias.jpg']]) {
  const im = new Image(); im.src = src; IMG[k] = im;
}
const imgReady = im => im && im.complete && im.naturalWidth > 0;

// ---------------- Datos del juego ----------------
const COMBO = [
  { dur: 0.26, active: [0.03, 0.13], dmg: 12, kb: 170, reach: 82, from: -2.3, to: 0.7 },
  { dur: 0.26, active: [0.03, 0.13], dmg: 13, kb: 170, reach: 82, from: 0.9, to: -2.0 },
  { dur: 0.42, active: [0.08, 0.22], dmg: 26, kb: 420, reach: 96, from: -2.8, to: 1.1 },
];

const ETYPES = {
  grunt:   { hp: 32,  w: 34, h: 56,  speed: [75, 110], score: 100,  color: '#7a2e3b', dark: '#3a1219', eye: '#ffd23f' },
  leaper:  { hp: 26,  w: 30, h: 46,  speed: [95, 125], score: 150,  color: '#4c6b3a', dark: '#1d2b18', eye: '#ff5a3c' },
  spitter: { hp: 40,  w: 32, h: 60,  speed: [60, 85],  score: 200,  color: '#5e3374', dark: '#26113a', eye: '#ff3c8e' },
  brute:   { hp: 120, w: 46, h: 82,  speed: [48, 62],  score: 350,  color: '#3e4f7a', dark: '#161c30', eye: '#7fe6ff', heavy: true },
  boss:    { hp: 820, w: 70, h: 128, speed: [115, 115], score: 3000, color: '#c9b8b0', dark: '#3a0710', eye: '#ff2a2a' },
};

const UPGRADES = [
  { id: 'hp', kanji: '体', name: 'Cuerpo de Acero', desc: '+25 de vida máxima y curación completa.', apply: p => { p.maxHp += 25; p.hp = p.maxHp; } },
  { id: 'dmg', kanji: '刃', name: 'Filo Templado', desc: '+20% de daño con todas las técnicas.', apply: p => { p.stats.dmg *= 1.2; } },
  { id: 'regen', kanji: '息', name: 'Concentración Total', desc: 'El Aliento se recupera un 40% más rápido.', apply: p => { p.stats.regen *= 1.4; } },
  { id: 'wave', kanji: '壱', name: 'Primera Forma Afilada', desc: 'La Primera Forma es más grande y hace +40% de daño.', apply: p => { p.stats.waveSize *= 1.25; p.stats.waveDmg *= 1.4; } },
  { id: 'speed', kanji: '影', name: 'Pasos de Sombra', desc: '+12% de velocidad y esquiva más frecuente.', apply: p => { p.stats.speed *= 1.12; } },
  { id: 'flower', kanji: '藤', name: 'Bendición de Glicina', desc: 'Los demonios sueltan más flores y curan más.', apply: p => { p.stats.flowerChance += 0.04; p.stats.flowerHeal += 6; } },
  { id: 'twin', kanji: '双', name: 'Técnica Gemela', desc: 'La Primera Forma se lanza también hacia atrás.', max: 1, apply: p => { p.stats.twinWave = true; } },
  { id: 'will', kanji: '志', name: 'Voluntad Inquebrantable', desc: 'Recuperas 1 de vida por cada demonio eliminado (máx. 2 veces).', max: 2, apply: p => { p.stats.killHeal += 1; } },
  { id: 'air', kanji: '跳', name: 'Salto Lunar', desc: 'Un salto adicional en el aire.', max: 2, apply: p => { p.stats.airJumps += 1; } },
  { id: 'lungs', kanji: '肺', name: 'Pulmones de Fuego', desc: '+25 de Aliento máximo y Aliento lleno.', apply: p => { p.maxBreath += 25; p.breath = p.maxBreath; } },
];

// Ojos del Bumerán (poder de Sakura): radio de visión, segundos de marca, daño extra
const EYE = { r: 190, time: 4.5, dmg: 1.2 };
let lastMarkSfx = -1;

// ---------------- Protagonistas ----------------
const CHARS = {
  sakura: {
    id: 'sakura', name: 'Sakura', kanji: '桜', voice: 660, title: 'Mitad demonio, muy leal',
    breath: 'Respiración del Cerezo', weapon: 'boomerang', weaponName: 'Bumeranes rosas',
    forms: ['Bumerán de Pétalos', 'Danza del Cerezo', 'Eclipse de Sakura'],
    desc: 'Rápida. Ve y escucha desde sus bumeranes: marca a los demonios y la avisa antes de cada ataque.',
    stats: { hp: 100, dmg: 1, speed: 1.05, reach: 1 }, portrait: 'portrait',
    look: { hair1: '#ff9cc9', hair2: '#ffc2df', tip: '#ffe0ef', ribbon: '#ff5fa2', haori: '#f7a3c8', pat: 'hearts', patA: '#e0487f', patB: '#ffffff',
      legs: '#2a1a2a', boots: '#ff5fa2', skirt: '#f06aa8', pleat: '#c94485', top: '#e84d8f', belt: '#1a1018', chain: true, eyeF: '#3aa0ff', eyeB: '#ff4f9a', orn: 'sakura', sleeve: '#f7a3c8' },
    fx: { parts: ['#ffb3d6', '#ff8fc4', '#ffffff'], ptype: 'petal', main: '#ff5fa2', glow: '255,80,160', light: '255,190,225', ghost: '#ff7ab8', bar: ['#ff5fa2', '#ffd6ea'], corona: ['255,235,245', '255,120,190', '255,80,160'] },
  },
  sumiku: {
    id: 'sumiku', name: 'Sumiku', kanji: '霧', voice: 760, title: 'Muy amable y feliz, aunque olvida cosas',
    breath: 'Respiración de la Niebla', weapon: 'katana', weaponName: 'Katana',
    forms: ['Velo de Niebla', 'Paso Nebuloso', 'Eclipse de Niebla'],
    desc: 'Pega más fuerte con su katana. Su onda de niebla atraviesa a todos los demonios.',
    stats: { hp: 100, dmg: 1.15, speed: 1, reach: 1.05 }, portrait: 'portrait_sumiku',
    look: { hair1: '#151020', hair2: '#2a2238', tip: null, ribbon: null, haori: '#22336e', pat: 'snow', patA: '#cfe0ff', patB: '#ffffff',
      legs: '#151826', boots: '#e8ecf5', skirt: '#18224a', pleat: '#0e1530', top: '#2a3c78', belt: '#c9d4f0', chain: false, eyeF: '#9aa8c8', eyeB: '#9aa8c8', orn: 'snowflake', sleeve: '#22336e' },
    fx: { parts: ['#e8ecff', '#c4cdee', '#ffffff'], ptype: 'smoke', main: '#a8b8f0', glow: '170,190,255', light: '235,240,255', ghost: '#b8c4ff', bar: ['#6a7ab8', '#eef2ff'], corona: ['240,245,255', '170,190,255', '120,140,220'] },
  },
  yuki: {
    id: 'yuki', name: 'Shirayuki', kanji: '雪', voice: 540, title: 'Seria y brava, con raíces colombianas',
    breath: 'Respiración de la Nieve', weapon: 'naginata', weaponName: 'Naginata',
    forms: ['Esquirlas de Nieve', 'Ventisca Feroz', 'Eclipse de Nieve'],
    desc: 'Más vida y la naginata llega más lejos. Lanza tres esquirlas de hielo a la vez.',
    stats: { hp: 115, dmg: 1, speed: 0.96, reach: 1.28 }, portrait: 'portrait_yuki',
    look: { hair1: '#141826', hair2: '#2f63b8', tip: '#5aa8ff', ribbon: null, haori: '#dff1ff', pat: 'ice', patA: '#8cc8f0', patB: '#ffffff',
      legs: '#1a2030', boots: '#ffffff', skirt: '#a8d8f5', pleat: '#7ab0d8', top: '#f2f8ff', belt: '#3a6ab0', chain: false, eyeF: '#4ab0ff', eyeB: '#4ab0ff', orn: 'silver', sleeve: '#dff1ff' },
    fx: { parts: ['#ffffff', '#bfe6ff', '#7fd0ff'], ptype: 'snow', main: '#7fd0ff', glow: '110,200,255', light: '210,240,255', ghost: '#9fdcff', bar: ['#3a8ad8', '#e0f6ff'], corona: ['235,250,255', '130,210,255', '80,160,255'] },
  },
};
const CHAR_ORDER = ['sakura', 'sumiku', 'yuki'];
let charId = CHARS[localStorage.getItem('eclipse_char')] ? localStorage.getItem('eclipse_char') : 'sakura';
let selectSel = CHAR_ORDER.indexOf(charId);
const CH = () => CHARS[charId];

// ---------------- Estado ----------------
let state = 'title', stateT = 0, time = 0;
let night = 1, score = 0, kills = 0, nightKills = 0, combo = 0, comboTimer = 0, maxCombo = 0;
// Modo de juego: 'normal' o 'facil' (para las más chiquitas)
let mode = localStorage.getItem('eclipse_mode') === 'facil' ? 'facil' : 'normal';
const EASY = () => mode === 'facil';
const bestKey = k => 'eclipse_' + k + (EASY() ? '_facil' : '');
let best = 0, bestNight = 0;
function loadBest() { best = +localStorage.getItem(bestKey('best')) || 0; bestNight = +localStorage.getItem(bestKey('bestNight')) || 0; }
loadBest();
function setMode(m) { mode = m; localStorage.setItem('eclipse_mode', m); loadBest(); Sound.sfx.select(); }
let player;
let enemies = [], projectiles = [], particles = [], texts = [], effects = [], pickups = [], shockwaves = [], afterimages = [];
const cam = { x: (WORLD_W - W) / 2 };
let shake = 0, hitStop = 0, flash = 0, hurtFlash = 0;
let nightTimer = 0, nightLength = 0, spawnTimer = 0, isBossNight = false, boss = null, bossSpawned = false, bossTimer = 0, pendingDawn = 0;
let skyDawn = 0, dawnT = 0, dawnBurned = false;
let upgradeOptions = [], upgradeSel = 0, taken = {};
let eclipseFx = null, banner = null, formText = null, isNewBest = false;
const FINAL_NIGHT = 9;
let endless = false;   // true después de ver el final: modo infinito

function makePlayer() {
  const cs = CH().stats;
  return {
    x: WORLD_W / 2, y: GROUND, vx: 0, vy: 0, w: 24, h: 64, facing: 1, onGround: true, airJumps: 1,
    hp: cs.hp, maxHp: cs.hp, breath: 40, maxBreath: 100,
    attackTimer: 0, comboStep: -1, comboWindow: 0, attackQueued: false, attackId: 0,
    dodgeTimer: 0, dodgeDir: 1, dodgeCd: 0, invuln: 0, dashTimer: 0, dashDir: 1, dashId: 0,
    castT: 0, castFrom: 0, castTo: 0, focusing: false, walkT: 0, hurtT: 0, dead: false,
    stats: { dmg: cs.dmg, regen: EASY() ? 1.3 : 1, speed: cs.speed, waveSize: 1, waveDmg: 1, twinWave: false, flowerChance: EASY() ? 0.14 : 0.07, flowerHeal: EASY() ? 15 : 12, killHeal: 0, airJumps: 1 },
  };
}
player = makePlayer();

// ---------------- Fondo (generado una vez) ----------------
const bgRng = mulberry32(20261218);
const stars = Array.from({ length: 150 }, () => ({ x: bgRng() * W, y: bgRng() * 330, r: bgRng() * 1.4 + 0.3, p: bgRng() * TAU }));
function makeRidge(width, base, amp, seed) {
  const r = mulberry32(seed);
  const comps = [0, 1, 2, 3].map(i => ({ f: (0.0015 + r() * 0.003) * (i + 1), p: r() * TAU, a: amp / (i + 1) }));
  const pts = [];
  for (let x = 0; x <= width; x += 12) {
    let y = 0;
    for (const c of comps) y += Math.sin(x * c.f + c.p) * c.a;
    pts.push(base - Math.abs(y) * 0.7 - y * 0.3);
  }
  return pts;
}
const PAR = { far: 0.1, near: 0.25, mid: 0.5, fg: 1.3 };
const ridgeFar = makeRidge(W + (WORLD_W - W) * PAR.far + 48, 330, 70, 7);
const ridgeNear = makeRidge(W + (WORLD_W - W) * PAR.near + 48, 380, 55, 11);
const midObjs = [];
{
  const span = W + (WORLD_W - W) * PAR.mid + 200;
  let x = -40, n = 0;
  while (x < span) {
    n++;
    const t = n % 17 === 5 ? 'pagoda' : n % 11 === 3 ? 'torii' : 'pine';
    midObjs.push({ x, type: t, h: t === 'pine' ? 70 + bgRng() * 90 : 0, s: 0.8 + bgRng() * 0.5 });
    x += t === 'pine' ? 30 + bgRng() * 55 : 140;
  }
}
const lanterns = [];
for (let x = 200; x < WORLD_W; x += 380 + bgRng() * 160) lanterns.push(x);
const grass = Array.from({ length: 220 }, () => ({ x: bgRng() * WORLD_W, h: 4 + bgRng() * 9 }));
const wisteria = Array.from({ length: 16 }, (_, i) => ({ x: i * 90 + bgRng() * 60, len: 40 + bgRng() * 90, ph: bgRng() * TAU, hue: bgRng() }));

// ---------------- Flujo del juego ----------------
function startGame() {
  player = makePlayer();
  enemies = []; projectiles = []; particles = []; texts = []; effects = []; pickups = []; shockwaves = []; afterimages = [];
  score = 0; kills = 0; combo = 0; comboTimer = 0; maxCombo = 0; taken = {}; isNewBest = false;
  eclipseFx = null; pendingDawn = 0; hitStop = 0; flash = 0; hurtFlash = 0; endless = false;
  cam.x = clamp(player.x - W / 2, 0, WORLD_W - W);
  initMates();
  beginNight(1);
  Sound.sfx.select();
}

function startNight(n) {
  night = n;
  isBossNight = n % 3 === 0;
  nightLength = isBossNight ? 0 : Math.min(90, 50 + n * 6);
  nightTimer = nightLength;
  spawnTimer = 1.2;
  boss = null; bossSpawned = false; bossTimer = 3; pendingDawn = 0;
  nightKills = 0;
  dawnT = 0;
  setState('play');
  banner = { title: `Noche ${n}`, sub: isBossNight ? 'La Luna Carmesí se alza...' : 'Resiste hasta el amanecer', t: 0, dur: 3.2 };
  if (n === FINAL_NIGHT) banner.sub = 'La última noche del eclipse';
  if (endless) { banner.title = `Noche ${n} · ∞`; if (n === FINAL_NIGHT + 1) { banner.sub = 'Modo infinito: ¿hasta dónde llegarás?'; banner.dur = 4; } }
}

function beginFromTitle() {
  if (localStorage.getItem('eclipse_introSeen')) openSelect(); else startIntro();
}
function openSelect() {
  selectSel = CHAR_ORDER.indexOf(charId);
  Sound.sfx.select();
  setState('select');
}
function chooseChar(i) {
  charId = CHAR_ORDER[i];
  localStorage.setItem('eclipse_char', charId);
  startGame();
}

function setState(s) {
  state = s; stateT = 0;
  // Los botones táctiles solo se ven cuando se está jugando (no tapan la portada ni los menús)
  if (isTouch) touchEl.classList.toggle('hidden', ['title', 'select', 'intro', 'upgrade', 'gameover', 'dev'].includes(s));
}
let pausedFrom = 'play';
function setPaused(on) {
  if (on && state === 'play') { pausedFrom = state; setState('paused'); }
  else if (!on && state === 'paused') { state = pausedFrom; for (const k in keys) keys[k] = false; }
}

function beginDawn() {
  setState('dawn');
  dawnT = 0; dawnBurned = false;
  projectiles = projectiles.filter(p => p.owner === 'player');
  shockwaves = [];
  Sound.sfx.dawn();
}

// Escena final: al vencer a Akaitsuki en la última noche del eclipse
function startFinal() {
  endless = true;
  localStorage.setItem('eclipse_final_' + charId, '1');
  score += 5000;
  playCutscene(STORY.final || [], () => openUpgrade(), 'final');
}

function openUpgrade() {
  const pool = UPGRADES.filter(u => !u.max || (taken[u.id] || 0) < u.max);
  upgradeOptions = [];
  while (upgradeOptions.length < 3 && pool.length) upgradeOptions.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  upgradeSel = 1;
  player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3);
  setState('upgrade');
}

function chooseUpgrade(i) {
  const u = upgradeOptions[i];
  if (!u) return;
  u.apply(player);
  taken[u.id] = (taken[u.id] || 0) + 1;
  Sound.sfx.pickup();
  pickups = [];
  beginNight(night + 1);
}

function gameOver() {
  player.dead = true;
  setState('gameover');
  if (score > best) { best = score; isNewBest = true; localStorage.setItem(bestKey('best'), best); }
  if (night > bestNight) { bestNight = night; localStorage.setItem(bestKey('bestNight'), bestNight); }
  for (let i = 0; i < 40; i++) addParticle(player.x, player.y - 35, rand(-200, 200), rand(-300, 50), rand(0.6, 1.4), rand(2, 4), pick(['#9b7bff', '#ffd27a', '#1a1030']), 'ember', 300);
  Sound.sfx.gameover();
}

// ---------------- Partículas y textos ----------------
function addParticle(x, y, vx, vy, life, size, color, type = 'spark', grav = 0, drag = 0) {
  if (particles.length > 1000) return;
  particles.push({ x, y, vx, vy, life, max: life, size, color, type, grav, drag, rot: rand(0, TAU), vr: rand(-6, 6) });
}
function addText(x, y, text, color = '#ffe08a', size = 20) {
  texts.push({ x, y, text: String(text), color, size, life: 0.9, max: 0.9 });
}
function burst(x, y, n, colors, speed = 260, type = 'spark', life = 0.4) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), s = rand(speed * 0.3, speed);
    addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(life * 0.5, life), rand(1.5, 3.5), pick(colors), type, 0, 3);
  }
}

// ---------------- Jugadora ----------------
const pbox = p => ({ x: p.x - p.w / 2, y: p.y - p.h, w: p.w, h: p.h });
const ebox = e => ({ x: e.x - e.w / 2, y: e.y - e.h, w: e.w, h: e.h });

function updatePlayer(dt, canAct = true) {
  const p = player, s = p.stats;
  p.invuln = Math.max(0, p.invuln - dt);
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.comboWindow = Math.max(0, p.comboWindow - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.castT = Math.max(0, p.castT - dt);
  p.breath = Math.min(p.maxBreath, p.breath + 3.5 * s.regen * dt);
  const dir = canAct ? (keys.right ? 1 : 0) - (keys.left ? 1 : 0) : 0;
  p.focusing = false;

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDir * 1900; p.vy = 0;
    afterimages.push({ x: p.x, y: p.y, facing: p.facing, pose: poseOf(p), life: 0.3, max: 0.3 });
    const box = { x: p.x - 45, y: p.y - 85, w: 90, h: 95 };
    for (const e of enemies) {
      if (e.dead || e.emerging > 0 || e.lastDash === p.dashId) continue;
      if (overlap(box, ebox(e))) {
        e.lastDash = p.dashId;
        damageEnemy(e, 48 * s.dmg, p.dashDir, 240, 0.5);
        for (let i = 0; i < 10; i++) addParticle(e.x, e.y - e.h / 2, p.dashDir * rand(100, 500), rand(-150, 150), 0.4, 2.5, pick(CH().fx.parts), CH().fx.ptype);
      }
    }
    if (p.dashTimer <= 0) { p.vx = p.dashDir * 220; p.invuln = Math.max(p.invuln, 0.15); }
  } else if (p.dodgeTimer > 0) {
    p.dodgeTimer -= dt;
    p.vx = p.dodgeDir * 540 * s.speed;
    if (Math.random() < 0.6) afterimages.push({ x: p.x, y: p.y, facing: p.facing, pose: poseOf(p), life: 0.2, max: 0.2 });
  } else {
    const attacking = p.attackTimer > 0 || p.castT > 0;
    if (canAct && keys.focus && p.onGround && !attacking) {
      p.focusing = true;
      p.vx = lerp(p.vx, 0, Math.min(1, dt * 12));
      p.breath = Math.min(p.maxBreath, p.breath + 30 * s.regen * dt);
      if (Math.random() < dt * 35) {
        const a = rand(0, TAU);
        addParticle(p.x + Math.cos(a) * 34, p.y - 30 + Math.sin(a) * 30, -Math.cos(a) * 40, -Math.sin(a) * 40 - 30, 0.7, rand(1.5, 3), pick(CH().fx.parts), 'ember');
      }
    } else {
      const target = dir * 235 * s.speed * (attacking ? 0.3 : 1);
      p.vx = lerp(p.vx, target, Math.min(1, dt * (p.onGround ? 14 : 7)));
      if (dir !== 0 && !attacking) p.facing = dir;
    }
    if (canAct && pressed.jump && !p.focusing) {
      if (p.onGround) {
        p.vy = -610; p.onGround = false; Sound.sfx.jump();
        for (let i = 0; i < 6; i++) addParticle(p.x, p.y, rand(-80, 80), rand(-60, -10), 0.4, 3, '#4a3a5c', 'smoke');
      } else if (p.airJumps > 0) {
        p.airJumps--; p.vy = -540; Sound.sfx.jump();
        particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: 0.35, max: 0.35, size: 8, color: CH().fx.parts[0], type: 'ring', grav: 0, drag: 0 });
      }
    }
    if (!keys.jump && p.vy < -200) p.vy += 1700 * dt;
    if (canAct && pressed.dodge && p.dodgeCd <= 0) {
      p.dodgeDir = dir || p.facing; p.facing = p.dodgeDir;
      p.dodgeTimer = 0.22; p.invuln = Math.max(p.invuln, 0.32); p.dodgeCd = 0.55 / s.speed;
      p.attackTimer = 0; p.attackQueued = false;
      Sound.sfx.dodge();
    }
    if (canAct && pressed.attack && p.castT <= 0) {
      if (p.attackTimer > 0) p.attackQueued = true; else startAttack(dir);
    }
    if (p.attackTimer > 0) {
      p.attackTimer -= dt;
      const a = COMBO[p.comboStep];
      const el = a.dur - p.attackTimer;
      if (el >= a.active[0] && el <= a.active[1] + 0.02) attackHits(a);
      if (p.attackTimer <= 0) {
        p.comboWindow = 0.35;
        if (p.attackQueued) { p.attackQueued = false; startAttack(dir); }
      }
    }
    if (canAct) {
      if (pressed.form1) castForm1();
      else if (pressed.form2) castForm2(dir);
      else if (pressed.form3) castForm3();
    }
  }

  if (p.dashTimer <= 0) p.vy += 1500 * dt;
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.y >= GROUND) {
    if (!p.onGround && p.vy > 350) for (let i = 0; i < 8; i++) addParticle(p.x + rand(-10, 10), p.y, rand(-120, 120), rand(-60, -10), 0.4, 3, '#4a3a5c', 'smoke');
    p.y = GROUND; p.vy = 0; p.onGround = true; p.airJumps = s.airJumps;
  } else p.onGround = false;
  if (p.x < 20 || p.x > WORLD_W - 20) { p.x = clamp(p.x, 20, WORLD_W - 20); if (p.dashTimer <= 0) p.vx = 0; }
  if (Math.abs(p.vx) > 20 && p.onGround) p.walkT += dt * Math.abs(p.vx) * 0.05;
}

function startAttack(dir) {
  const p = player;
  p.comboStep = (p.comboWindow > 0 && p.comboStep >= 0 && p.comboStep < 2) ? p.comboStep + 1 : 0;
  const a = COMBO[p.comboStep];
  if (dir) p.facing = dir;
  p.attackTimer = a.dur; p.attackId++;
  p.vx += p.facing * (p.comboStep === 2 ? 260 : 120);
  if (!p.onGround && p.vy > -60) p.vy = -60;
  effects.push({ type: 'slash', from: a.from, to: a.to, reach: a.reach * CH().stats.reach, t: 0, a0: a.active[0], a1: a.active[1], life: a.dur, facing: p.facing, heavy: p.comboStep === 2 });
  if (p.comboStep === 2) Sound.sfx.heavy(); else Sound.sfx.slash();
}

function attackHits(a) {
  const p = player;
  const reach = a.reach * CH().stats.reach;
  const box = { x: p.facing > 0 ? p.x - 12 : p.x - reach + 12, y: p.y - 90, w: reach, h: 100 };
  const heavy = p.comboStep === 2;
  for (const e of enemies) {
    if (e.dead || e.emerging > 0 || e.lastHit === p.attackId) continue;
    if (overlap(box, ebox(e))) {
      e.lastHit = p.attackId;
      damageEnemy(e, a.dmg * p.stats.dmg * rand(0.9, 1.1), p.facing, a.kb, heavy ? 0.45 : 0.28);
      hitStop = Math.max(hitStop, heavy ? 0.075 : 0.04);
      p.breath = Math.min(p.maxBreath, p.breath + 5);
    }
  }
  for (const pr of projectiles) {
    if (pr.owner !== 'enemy' || pr.dead) continue;
    if (pr.x > box.x && pr.x < box.x + box.w && pr.y > box.y && pr.y < box.y + box.h) {
      pr.dead = true;
      burst(pr.x, pr.y, 14, ['#ffffff', '#ffd27a', '#b79bff'], 300);
      p.breath = Math.min(p.maxBreath, p.breath + 8);
      addText(pr.x, pr.y - 20, '¡Desvío!', '#c9f0ff', 18);
      score += 25;
      Sound.sfx.parry();
    }
  }
}

function noBreath() { tip('focus'); Sound.sfx.noBreath(); addText(player.x, player.y - 80, 'Sin aliento', '#9a8cc0', 16); }

function castForm1() {
  const p = player, s = p.stats;
  if (p.castT > 0) return;
  if (p.breath < 25) return noBreath();
  p.breath -= 25; p.castT = 0.32; p.attackTimer = 0; p.attackQueued = false;
  p.castFrom = -2.5; p.castTo = 0.9;
  const w = CH().weapon;
  const fire = d => {
    if (w === 'boomerang') projectiles.push({ kind: 'boomerang', owner: 'player', x: p.x + d * 24, y: p.y - 44, vx: d * 820, vy: 0, r: 26 * s.waveSize, t: 0, out: 0.42, returning: false, life: 3, max: 3, dmg: 30 * s.dmg * s.waveDmg, hit: new Set(), dir: d });
    else if (w === 'katana') projectiles.push({ kind: 'wave', owner: 'player', x: p.x + d * 30, y: p.y - 42, vx: d * 760, vy: 0, r: 42 * s.waveSize, life: 0.8, max: 0.8, dmg: 34 * s.dmg * s.waveDmg, hit: new Set(), dir: d });
    else for (const ang of [-0.2, 0, 0.2]) projectiles.push({ kind: 'shard', owner: 'player', x: p.x + d * 26, y: p.y - 44, vx: Math.cos(ang) * d * 720, vy: Math.sin(ang) * 720, r: 13 * s.waveSize, life: 0.75, max: 0.75, dmg: 20 * s.dmg * s.waveDmg, hit: new Set(), hits: 2, dir: d });
  };
  fire(p.facing);
  if (s.twinWave) fire(-p.facing);
  effects.push({ type: 'slash', from: -2.5, to: 0.9, reach: 100, t: 0, a0: 0.02, a1: 0.12, life: 0.32, facing: p.facing, heavy: true });
  showForm('Primera Forma', CH().forms[0]);
  Sound.sfx.wave();
}

function castForm2(dir) {
  const p = player;
  if (p.castT > 0 || p.dashTimer > 0) return;
  if (p.breath < 35) return noBreath();
  p.breath -= 35; p.castT = 0.3; p.attackTimer = 0; p.attackQueued = false;
  p.dashDir = dir || p.facing; p.facing = p.dashDir;
  p.dashTimer = 0.17; p.dashId++; p.invuln = Math.max(p.invuln, 0.4);
  p.castFrom = 0.1; p.castTo = 0.1;
  showForm('Segunda Forma', CH().forms[1]);
  Sound.sfx.dash();
}

function castForm3() {
  const p = player;
  if (eclipseFx) return;
  if (p.breath < 100) return noBreath();
  p.breath -= 100; p.invuln = Math.max(p.invuln, 2.2);
  p.castT = 1.0; p.castFrom = -1.57; p.castTo = -1.57;
  eclipseFx = { t: 0, dur: 1.7, x: p.x, y: p.y - 60, hitDone: false };
  showForm('Forma Final', CH().forms[2]);
  Sound.sfx.eclipse();
}

function showForm(a, b) { formText = { a, b, t: 0 }; }

function updateEclipse(dt) {
  const fx = eclipseFx;
  fx.t += dt;
  if (fx.t < 0.8 && Math.random() < 0.7) {
    const a = rand(0, TAU), r = rand(160, 260);
    addParticle(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r, -Math.cos(a) * r * 1.4, -Math.sin(a) * r * 1.4, 0.6, rand(2, 4), pick(CH().fx.parts), CH().fx.ptype === 'smoke' ? 'ember' : CH().fx.ptype);
  }
  if (fx.t >= 0.8 && !fx.hitDone) {
    fx.hitDone = true;
    shake = 26; flash = 0.9;
    for (const e of enemies) {
      if (e.dead || e.emerging > 0) continue;
      if (Math.abs(e.x - (cam.x + W / 2)) < W / 2 + 80) damageEnemy(e, 170 * player.stats.dmg, Math.sign(e.x - player.x) || 1, 450, 0.9, true);
    }
    for (const pr of projectiles) if (pr.owner === 'enemy') pr.dead = true;
    for (let i = 0; i < 80; i++) {
      const a = rand(0, TAU), s = rand(200, 900);
      addParticle(fx.x, fx.y, Math.cos(a) * s, Math.sin(a) * s, rand(0.6, 1.4), rand(2.5, 5), pick(CH().fx.parts), i % 3 && CH().fx.ptype !== 'smoke' ? CH().fx.ptype : 'spark', 0, 2);
    }
  }
  if (fx.t >= fx.dur) eclipseFx = null;
}

function hurtPlayer(dmg, srcX, src = '?') {
  const p = player;
  if (p.invuln > 0 || state !== 'play' || p.dead || dev.god) return;
  dmg = Math.round(dmg * (EASY() ? 0.5 : 1));
  p.hp -= dmg; p.invuln = EASY() ? 1.4 : 1.0;
  if (window.__eclipseLog) window.__eclipseLog.push({ t: time, night, src, dmg }); p.hurtT = 0.3;
  p.vx = (Math.sign(p.x - srcX) || 1) * 300; p.vy = -280;
  p.attackTimer = 0; p.attackQueued = false; p.dashTimer = 0; p.castT = 0;
  shake = Math.max(shake, 11); hurtFlash = 0.4;
  if (combo >= 10) addText(p.x, p.y - 100, 'Combo roto', '#ff9a9a', 16);
  tip('dodge');
  combo = 0;
  addText(p.x, p.y - 80, '-' + dmg, '#ff5a5a', 24);
  burst(p.x, p.y - 35, 16, ['#ff4d4d', '#a3122a', '#ffffff'], 260);
  Sound.sfx.hurt();
  if (p.hp <= 0) { p.hp = 0; gameOver(); }
}

function heal(n) {
  const p = player;
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + n);
  if (p.hp > before) addText(p.x, p.y - 85, '+' + Math.round(p.hp - before), '#8dffb0', 18);
}

// ---------------- Demonios ----------------
const dmgScale = () => 1 + (night - 1) * 0.1;

function spawnEnemy(type, nearX) {
  const p = player;
  let x;
  if (nearX !== undefined) x = nearX + rand(-140, 140);
  else {
    const side = Math.random() < 0.5 ? -1 : 1;
    x = p.x + side * rand(260, 480);
    if (x < 40 || x > WORLD_W - 40) x = p.x - side * rand(260, 480);
  }
  x = clamp(x, 40, WORLD_W - 40);
  const T = ETYPES[type];
  const hpScale = (1 + (night - 1) * 0.18) * (EASY() && type !== 'boss' ? 0.75 : 1);
  const e = {
    type, x, y: GROUND, vx: 0, vy: 0, w: T.w, h: T.h, hp: T.hp * hpScale, maxHp: T.hp * hpScale,
    speed: rand(T.speed[0], T.speed[1]) * (1 + night * 0.025), score: T.score,
    state: 'walk', timer: 0, cd: rand(0.4, 1.2), facing: Math.sign(p.x - x) || 1,
    emerging: type === 'boss' ? 1.8 : 0.7, flash: 0, t: rand(0, 10), lastHit: -1, lastDash: -1,
    onGround: true, airT: 0, struck: false, burnDelay: -1, dead: false,
  };
  enemies.push(e);
  for (let i = 0; i < (type === 'boss' ? 40 : 14); i++) addParticle(x + rand(-25, 25), GROUND, rand(-50, 50), rand(-120, -30), rand(0.6, 1.2), rand(6, 14), pick(['#1a0d22', '#2b1331', '#3d0f1d']), 'smoke');
  Sound.sfx.spawn();
  return e;
}

function spawnBoss() {
  const n = Math.floor(night / 3);
  const e = spawnEnemy('boss');
  e.hp = e.maxHp = 820 * (1 + (n - 1) * 0.55) * (EASY() ? 0.65 : 1);
  boss = e; bossSpawned = true;
  shake = 14;
  banner = { title: 'Akaitsuki', sub: 'Demonio de la Luna Carmesí', t: 0, dur: 3, red: true };
}

function pickType() {
  const w = [['grunt', 1]];
  if (night >= 2) w.push(['leaper', 0.35 + night * 0.1]);
  if (night >= 3) w.push(['spitter', 0.25 + night * 0.08]);
  if (night >= (EASY() ? 7 : 5)) w.push(['brute', 0.1 + night * 0.03]);
  const total = w.reduce((s, x) => s + x[1], 0);
  let r = Math.random() * total;
  for (const [t, v] of w) { if ((r -= v) <= 0) return t; }
  return 'grunt';
}

function damageEnemy(e, dmg, dir, kb, stagger, big = false) {
  if (e.dead) return;
  if (e.marked > 0) dmg *= EYE.dmg;   // marcado por los Ojos del Bumerán
  dmg = Math.round(dmg);
  e.hp -= dmg; e.flash = 0.12;
  if (e.type !== 'boss') {
    const T = ETYPES[e.type], strong = big || stagger >= 0.45;
    if (e.armor > 0 || (T.heavy && !strong)) {
      // Furioso o pesado: recibe el daño pero no se detiene
      e.vx += dir * kb * 0.12;
    } else {
      e.vx = dir * kb;
      if (kb > 300) e.vy = -240;
      e.state = 'stagger'; e.timer = stagger;
      e.poise = (e.poise || 0) + 1;
      if (e.poise >= poiseLimit()) {
        e.armor = 1.1; e.poise = 0; e.state = 'walk'; e.cd = 0;
        addText(e.x, e.y - e.h - 34, '¡Furia!', '#ff6a6a', 16);
      }
    }
  } else {
    e.vx += dir * 40;
    if (big && e.state === 'walk') { e.state = 'recover'; e.timer = 1.0; }
  }
  addText(e.x + rand(-12, 12), e.y - e.h - 8, dmg, dmg >= 40 ? '#ffd27a' : '#fff4cf', dmg >= 40 ? 26 : 19);
  burst(e.x, e.y - e.h * 0.55, 8, CH().fx.parts, 280);
  for (let i = 0; i < 4; i++) addParticle(e.x, e.y - e.h * 0.55, dir * rand(60, 240), rand(-200, 0), 0.6, 2.5, '#8a1430', 'drop', 900);
  combo++; comboTimer = 2.4; maxCombo = Math.max(maxCombo, combo);
  shake = Math.max(shake, big ? 12 : 3);
  Sound.sfx.hit();
  if (e.hp <= 0) killEnemy(e);
}

// Golpes seguidos antes de que el demonio se enfurezca (las primeras noches no se enfurecen)
const poiseLimit = () => (EASY() || night <= 2 ? 99 : night <= 5 ? 6 : 4);
const comboMult = () => 1 + Math.min(3, Math.floor(combo / 10) * 0.5);

function killEnemy(e, burned = false) {
  if (e.dead) return;
  e.dead = true; kills++; nightKills++;
  const pts = Math.round(e.score * (burned ? 0.5 : comboMult()));
  score += pts;
  addText(e.x, e.y - e.h - 30, '+' + pts, burned ? '#ffb36b' : '#c9b3ff', 16);
  const n = e.type === 'boss' ? 140 : 32;
  for (let i = 0; i < n; i++) {
    addParticle(e.x + rand(-e.w / 2, e.w / 2), e.y - rand(0, e.h), rand(-60, 60), rand(-160, -30), rand(0.8, 1.8), rand(2, 4.5),
      burned ? pick(['#ff8a3d', '#ffd27a', '#2a1410']) : pick(['#1b1020', '#2d1830', '#ff7a3c', '#4a1a2a']), 'ember', -40, 0.5);
  }
  if (burned) Sound.sfx.kill();
  else {
    Sound.sfx.kill();
    const s = player.stats;
    if (Math.random() < s.flowerChance && e.type !== 'boss') pickups.push({ x: e.x, y: e.y - e.h / 2, vy: -260, t: 0, life: 12 });
    if (s.killHeal) heal(s.killHeal);
  }
  if (e.type === 'boss') {
    boss = null; shake = 30; flash = 1; hitStop = 0.3;
    Sound.sfx.bossDie();
    pendingDawn = 1.6;
    for (let i = 0; i < 3; i++) pickups.push({ x: e.x + (i - 1) * 40, y: e.y - 60, vy: -300, t: 0, life: 12 });
  }
}

function updateEnemy(e, dt) {
  const p = player;
  e.flash = Math.max(0, e.flash - dt);
  e.t += dt;
  if (e.emerging > 0) {
    e.emerging -= dt;
    if (Math.random() < dt * 20) addParticle(e.x + rand(-20, 20), GROUND, rand(-30, 30), rand(-80, -20), 0.8, rand(5, 10), '#1a0d22', 'smoke');
    return;
  }
  const dx = p.x - e.x, adx = Math.abs(dx), sgn = Math.sign(dx) || 1;
  e.timer -= dt; e.cd = Math.max(0, e.cd - dt);
  e.poise = Math.max(0, (e.poise || 0) - dt * 1.4);
  if (e.armor > 0) { e.armor -= dt; if (Math.random() < dt * 25) addParticle(e.x + rand(-e.w / 2, e.w / 2), e.y - rand(0, e.h), 0, -70, 0.4, 2.5, '#ff4d4d', 'ember'); }
  const fr = Math.pow(0.004, dt);
  const ds = dmgScale();

  if (e.state === 'stagger') {
    e.vx *= fr;
    if (e.timer <= 0 && e.onGround) e.state = 'walk';
  } else if (e.type === 'grunt') {
    if (e.state === 'walk') {
      e.facing = sgn;
      e.vx = adx > 45 ? sgn * e.speed : 0;
      if (adx < 64 && Math.abs(p.y - e.y) < 80 && e.cd <= 0) { e.state = 'windup'; e.timer = 0.42; e.vx = 0; }
    } else if (e.state === 'windup') {
      e.vx = 0;
      if (e.timer <= 0) { e.state = 'strike'; e.timer = 0.16; e.struck = false; e.vx = e.facing * 170; }
    } else if (e.state === 'strike') {
      e.vx *= fr;
      if (!e.struck) {
        const box = { x: e.facing > 0 ? e.x : e.x - 64, y: e.y - 60, w: 64, h: 56 };
        if (overlap(box, pbox(p))) { hurtPlayer(10 * ds, e.x, 'grunt'); e.struck = true; }
      }
      if (e.timer <= 0) { e.state = 'recover'; e.timer = 0.5; e.cd = 0.7; }
    } else if (e.state === 'recover') {
      e.vx *= fr;
      if (e.timer <= 0) e.state = 'walk';
    }
  } else if (e.type === 'brute') {
    if (e.state === 'walk') {
      e.facing = sgn;
      e.vx = adx > 70 ? sgn * e.speed : 0;
      if (adx < 110 && Math.abs(p.y - e.y) < 110 && e.cd <= 0) { e.state = 'windup'; e.timer = 0.75; e.vx = 0; }
    } else if (e.state === 'windup') {
      e.vx = 0;
      if (e.timer <= 0) { e.state = 'strike'; e.timer = 0.2; e.struck = false; e.vx = e.facing * 120; }
    } else if (e.state === 'strike') {
      e.vx *= fr;
      if (!e.struck) {
        e.struck = true;
        const box = { x: e.facing > 0 ? e.x - 10 : e.x - 120, y: e.y - 90, w: 130, h: 92 };
        shake = Math.max(shake, 9); Sound.sfx.slam();
        for (let i = 0; i < 14; i++) addParticle(e.x + e.facing * 80 + rand(-30, 30), GROUND, rand(-160, 160), rand(-240, -60), 0.6, rand(3, 6), '#3b2a40', 'smoke', 600);
        if (overlap(box, pbox(p))) hurtPlayer(20 * ds, e.x, 'brute');
      }
      if (e.timer <= 0) { e.state = 'recover'; e.timer = 0.9; e.cd = 1.3; }
    } else if (e.state === 'recover') {
      e.vx *= fr;
      if (e.timer <= 0) e.state = 'walk';
    }
  } else if (e.type === 'leaper') {
    if (e.state === 'walk') {
      e.facing = sgn;
      e.vx = sgn * e.speed;
      if (adx < 290 && e.onGround && e.cd <= 0) { e.state = 'windup'; e.timer = 0.38; e.vx = 0; }
    } else if (e.state === 'windup') {
      e.vx = 0; e.facing = sgn;
      if (e.timer <= 0) {
        e.state = 'air'; e.airT = 0; e.struck = false;
        e.vy = -560; e.vx = sgn * clamp(adx * 1.3, 200, 440);
        e.onGround = false;
      }
    } else if (e.state === 'air') {
      e.airT += dt;
      if (!e.struck && overlap(ebox(e), pbox(p))) { hurtPlayer(12 * ds, e.x, 'leaper'); e.struck = true; }
      if (e.airT > 0.1 && e.onGround) { e.state = 'recover'; e.timer = 0.6; e.cd = 1.4; e.vx = 0; }
    } else if (e.state === 'recover') {
      e.vx *= fr;
      if (e.timer <= 0) e.state = 'walk';
    }
  } else if (e.type === 'spitter') {
    if (e.state === 'walk') {
      e.facing = sgn;
      if (adx < 230) e.vx = -sgn * e.speed;
      else if (adx > 420) e.vx = sgn * e.speed;
      else e.vx *= fr;
      if (e.cd <= 0 && adx < 640) { e.state = 'windup'; e.timer = 0.6; }
    } else if (e.state === 'windup') {
      e.vx *= fr; e.facing = sgn;
      if (e.timer <= 0) {
        const sx = e.x + e.facing * 22, sy = e.y - 44;
        const tx = p.x, ty = p.y - 32;
        const d = Math.hypot(tx - sx, ty - sy) || 1;
        const sp = 330 + night * 8;
        projectiles.push({ kind: 'orb', owner: 'enemy', x: sx, y: sy, vx: (tx - sx) / d * sp, vy: (ty - sy) / d * sp - 70, grav: 160, r: 9, life: 3, max: 3, dmg: (night <= 4 ? 8 : 10) * ds, src: 'spitter' });
        Sound.sfx.orb();
        e.state = 'recover'; e.timer = 0.45; e.cd = night <= 4 ? rand(2.5, 3.3) : rand(2.0, 2.9);
      }
    } else if (e.state === 'recover') {
      e.vx *= fr;
      if (e.timer <= 0) e.state = 'walk';
    }
  } else if (e.type === 'boss') {
    updateBoss(e, dt, dx, adx, sgn, fr, ds);
  }

  e.vy += 1500 * dt;
  e.x += e.vx * dt; e.y += e.vy * dt;
  if (e.y >= GROUND) { e.y = GROUND; e.vy = 0; e.onGround = true; } else e.onGround = false;
  e.x = clamp(e.x, 20, WORLD_W - 20);
}

function updateBoss(e, dt, dx, adx, sgn, fr, ds) {
  const p = player;
  const phase2 = e.hp < e.maxHp * 0.5;
  const sp = phase2 ? 1.25 : 1;
  switch (e.state) {
    case 'walk': {
      e.facing = sgn;
      e.vx = adx > 90 ? sgn * e.speed * sp : e.vx * fr;
      if (e.timer <= 0) {
        const opts = ['charge', 'fan', 'slam'];
        if (enemies.filter(x => !x.dead && x.type !== 'boss').length < 3) opts.push('summon');
        e.attack = pick(opts);
        e.state = 'wind'; e.timer = e.attack === 'slam' ? 0.45 : 0.7 / sp; e.vx = 0;
      }
      break;
    }
    case 'wind':
      e.vx *= fr; e.facing = sgn;
      if (Math.random() < 0.5) addParticle(e.x + rand(-30, 30), e.y - rand(0, 120), 0, -60, 0.5, 3, '#ff2a4a', 'ember');
      if (e.timer <= 0) {
        if (e.attack === 'charge') { e.state = 'charge'; e.timer = 0.8; e.struck = false; e.vx = e.facing * 640 * sp; Sound.sfx.dash(); }
        else if (e.attack === 'fan') {
          const n = phase2 ? 7 : 5;
          const base = Math.atan2(p.y - 40 - (e.y - 90), dx);
          for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * 0.17;
            projectiles.push({ kind: 'orb', owner: 'enemy', x: e.x + e.facing * 30, y: e.y - 90, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, grav: 40, r: 10, life: 3.5, max: 3.5, dmg: 11 * ds, src: 'boss-fan' });
          }
          Sound.sfx.orb();
          e.state = 'recover'; e.timer = 0.8;
        } else if (e.attack === 'slam') {
          e.state = 'slam'; e.airT = 0; e.vy = -820; e.vx = clamp(dx * 1.1, -520, 520); e.onGround = false;
        } else {
          for (let i = 0; i < (phase2 ? 3 : 2); i++) spawnEnemy(Math.random() < 0.5 ? 'grunt' : 'leaper', e.x);
          e.state = 'recover'; e.timer = 0.7;
        }
      }
      break;
    case 'charge':
      if (Math.random() < 0.8) addParticle(e.x - e.facing * 30, e.y - rand(10, 110), -e.facing * 120, rand(-30, 30), 0.4, 3, '#ff3b55', 'spark');
      if (!e.struck && overlap(ebox(e), pbox(p))) { hurtPlayer(18 * ds, e.x, 'boss-charge'); e.struck = true; }
      if (e.timer <= 0 || e.x <= 21 || e.x >= WORLD_W - 21) { e.state = 'recover'; e.timer = 0.8; e.vx *= 0.3; }
      break;
    case 'slam':
      e.airT += dt;
      if (e.airT > 0.2 && e.onGround) {
        e.vx = 0;
        shockwaves.push({ x: e.x, dir: 1, life: 1.1, hit: false }, { x: e.x, dir: -1, life: 1.1, hit: false });
        shake = 16; Sound.sfx.slam();
        for (let i = 0; i < 30; i++) addParticle(e.x + rand(-40, 40), GROUND, rand(-250, 250), rand(-300, -50), 0.7, rand(3, 7), '#3b2a40', 'smoke', 600);
        if (Math.abs(p.x - e.x) < 70 && p.y > GROUND - 90) hurtPlayer(16 * ds, e.x, 'boss-slam');
        e.state = 'recover'; e.timer = 0.9;
      }
      break;
    case 'recover':
    default:
      e.vx *= fr;
      if (e.timer <= 0) { e.state = 'walk'; e.timer = phase2 ? rand(0.7, 1.2) : rand(1.2, 2.0); }
  }
}

// ---------------- Bucle de actualización ----------------
function updateWorld(dt) {
  for (const e of enemies) {
    const before = e.state;
    updateEnemy(e, dt);
    if (e.marked > 0) {
      e.marked -= dt; e.markIn = Math.max(0, (e.markIn || 0) - dt);
      // "escucha" que se prepara para atacar: suena un aviso y sale ¡!
      if (e.state === 'windup' && before !== 'windup') { e.warn = Math.max(0.5, e.timer + 0.15); Sound.sfx.warn(); }
    }
    if (e.warn > 0) e.warn -= dt;
  }
  enemies = enemies.filter(e => !e.dead);

  for (const pr of projectiles) {
    pr.life -= dt;
    pr.vy += (pr.grav || 0) * dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.kind === 'boomerang') {
      pr.t += dt;
      if (!pr.returning) {
        pr.vx = pr.dir * 820 * Math.max(0.15, 1 - pr.t / pr.out);
        if (pr.t >= pr.out) { pr.returning = true; pr.hit.clear(); }
      } else {
        const tx = player.x, ty = player.y - 44;
        const d = Math.hypot(tx - pr.x, ty - pr.y) || 1;
        const sp = Math.min(1100, 300 + (pr.t - pr.out) * 1400);
        pr.vx = (tx - pr.x) / d * sp; pr.vy = (ty - pr.y) / d * sp;
        if (d < 26 || player.dead) {
          pr.dead = true;
          player.breath = Math.min(player.maxBreath, player.breath + 5);
          burst(pr.x, pr.y, 8, ['#ffd6ea', '#ffffff'], 140);
        }
      }
      if (Math.random() < 0.9) addParticle(pr.x, pr.y + rand(-8, 8), rand(-30, 30), rand(-30, 30), 0.4, rand(2, 3.2), pick(['#ffb3d6', '#ff8fc4', '#ffffff']), 'petal');
      // Ojos del Bumerán: Sakura ve y escucha desde sus bumeranes
      for (const e of enemies) {
        if (e.dead || Math.hypot(e.x - pr.x, (e.y - e.h / 2) - pr.y) > EYE.r) continue;
        if (!(e.marked > 0)) { e.markIn = 0.35; if (time - lastMarkSfx > 0.25) { Sound.sfx.mark(); lastMarkSfx = time; } }
        e.marked = EYE.time;
        tip('eyes');
      }
      const box = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
      for (const e of enemies) {
        if (e.dead || e.emerging > 0 || pr.hit.has(e)) continue;
        if (overlap(box, ebox(e))) { pr.hit.add(e); damageEnemy(e, pr.dmg, Math.sign(pr.vx) || pr.dir, 220, 0.35); hitStop = Math.max(hitStop, 0.03); }
      }
      for (const o of projectiles) {
        if (o.owner === 'enemy' && !o.dead && Math.hypot(o.x - pr.x, o.y - pr.y) < pr.r + o.r) { o.dead = true; burst(o.x, o.y, 10, ['#ffffff', '#ff9ccf'], 220); score += 25; }
      }
    } else if (pr.kind === 'wave' || pr.kind === 'shard') {
      const fx = CH().fx;
      if (Math.random() < 0.8) addParticle(pr.x - pr.dir * 10, pr.y + rand(-pr.r, pr.r) * 0.6, -pr.dir * rand(20, 80), rand(-20, 20), 0.45, rand(2, 4), pick(fx.parts), pr.kind === 'wave' ? 'smoke' : 'snow');
      const box = { x: pr.x - pr.r * 0.6, y: pr.y - pr.r, w: pr.r * 1.2, h: pr.r * 2 };
      for (const e of enemies) {
        if (e.dead || e.emerging > 0 || pr.hit.has(e) || pr.dead) continue;
        if (overlap(box, ebox(e))) {
          pr.hit.add(e); damageEnemy(e, pr.dmg, pr.dir, 240, 0.35); hitStop = Math.max(hitStop, 0.03);
          if (pr.kind === 'shard' && --pr.hits <= 0) { pr.dead = true; burst(pr.x, pr.y, 8, fx.parts, 180); }
        }
      }
      for (const o of projectiles) {
        if (o.owner === 'enemy' && !o.dead && Math.hypot(o.x - pr.x, o.y - pr.y) < pr.r + o.r) { o.dead = true; burst(o.x, o.y, 10, ['#ffffff', fx.main], 220); score += 25; }
      }
    } else if (pr.kind === 'orb') {
      if (Math.random() < 0.5) addParticle(pr.x, pr.y, rand(-20, 20), rand(-20, 20), 0.3, 2.5, '#ff3b6b', 'ember');
      const b = pbox(player);
      const cx = clamp(pr.x, b.x, b.x + b.w), cy = clamp(pr.y, b.y, b.y + b.h);
      if (Math.hypot(pr.x - cx, pr.y - cy) < pr.r && !player.dead) { hurtPlayer(pr.dmg, pr.x, pr.src || 'orb'); pr.dead = true; }
      if (pr.y > GROUND - 4) { pr.dead = true; burst(pr.x, GROUND - 4, 10, ['#ff3b6b', '#8a1430'], 160); }
    }
    if (pr.life <= 0 || pr.x < -100 || pr.x > WORLD_W + 100) pr.dead = true;
  }
  projectiles = projectiles.filter(p => !p.dead);

  for (const s of shockwaves) {
    s.life -= dt;
    s.x += s.dir * 470 * dt;
    if (Math.random() < 0.9) addParticle(s.x, GROUND, rand(-40, 40), rand(-220, -60), 0.5, rand(2, 4), pick(['#ff4d4d', '#5a2a3a']), 'spark', 500);
    if (!s.hit && player.y > GROUND - 30 && Math.abs(player.x - s.x) < 22) { hurtPlayer(14 * dmgScale(), s.x - s.dir * 10, 'shockwave'); s.hit = true; }
  }
  shockwaves = shockwaves.filter(s => s.life > 0 && s.x > 0 && s.x < WORLD_W);

  for (const k of pickups) {
    k.t += dt; k.life -= dt;
    k.vy += 900 * dt; k.y += k.vy * dt;
    if (k.y > GROUND - 14) { k.y = GROUND - 14; k.vy = 0; }
    if (Math.abs(player.x - k.x) < 28 && k.y > player.y - player.h - 10 && !player.dead) {
      k.life = 0;
      heal(player.stats.flowerHeal);
      burst(k.x, k.y, 16, ['#c9a7ff', '#e7d8ff', '#8f6bdc'], 160, 'petal', 0.8);
      Sound.sfx.pickup();
    }
  }
  pickups = pickups.filter(k => k.life > 0);
}

function updateFx(dt) {
  for (const p of particles) {
    p.life -= dt;
    p.vy += p.grav * dt;
    if (p.drag) { const f = Math.max(0, 1 - p.drag * dt); p.vx *= f; p.vy *= f; }
    if (p.type === 'petal') p.vx += Math.sin(time * 2 + p.rot) * 30 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  particles = particles.filter(p => p.life > 0);
  for (const t of texts) { t.life -= dt; t.y -= 40 * dt; }
  texts = texts.filter(t => t.life > 0);
  for (const f of effects) f.t += dt;
  effects = effects.filter(f => f.t < f.life);
  for (const a of afterimages) a.life -= dt;
  afterimages = afterimages.filter(a => a.life > 0);
  if (banner) { banner.t += dt; if (banner.t > banner.dur) banner = null; }
  if (formText) { formText.t += dt; if (formText.t > 1.6) formText = null; }
  shake = Math.max(0, shake - dt * 40);
  flash = Math.max(0, flash - dt * 2);
  hurtFlash = Math.max(0, hurtFlash - dt);
  // Pétalos de cerezo y glicina ambientales
  if (Math.random() < dt * 7) {
    if (charId === 'yuki' && state !== 'title') addParticle(cam.x + rand(-50, W + 50), -10, rand(-10, 20), rand(30, 55), 10, rand(2, 3.5), '#ffffff', 'snow');
    else addParticle(cam.x + rand(-50, W + 50), -10, rand(10, 40), rand(30, 60), 9, rand(2, 3.5), pick(['#ffb3d6', '#ffd6ea', '#ff8fc4', '#c9a7ff']), 'petal');
  }
}

function updateCamera(dt) {
  const target = clamp(player.x - W / 2 + player.facing * 50, 0, WORLD_W - W);
  cam.x = lerp(cam.x, target, Math.min(1, dt * 5));
}

function updatePlay(dt) {
  if (hitStop > 0) { hitStop -= dt; return; }
  if (eclipseFx) { updateEclipse(dt); updateFx(dt); return; }
  updatePlayer(dt);
  if (state !== 'play') return;

  if (pendingDawn > 0) {
    pendingDawn -= dt;
    if (pendingDawn <= 0) { beginDawn(); return; }
  } else if (!isBossNight) {
    nightTimer -= dt;
    if (nightTimer <= 0) { nightTimer = 0; beginDawn(); return; }
  } else if (!bossSpawned) {
    bossTimer -= dt;
    if (bossTimer <= 0) spawnBoss();
  }

  spawnTimer -= dt;
  const alive = enemies.filter(e => e.type !== 'boss').length;
  const maxE = isBossNight ? 2 + Math.floor(night / 3) : Math.min(EASY() ? 9 : 14, 3 + Math.floor(night * (EASY() ? 1 : 1.5)));
  const interval = Math.max(0.6, 2.4 - night * 0.22) * (isBossNight ? 2.4 : 1) * (EASY() ? 1.3 : 1);
  if (spawnTimer <= 0) {
    const canSpawn = pendingDawn <= 0 && (!isBossNight || (bossSpawned && boss)) && (isBossNight || nightTimer > 2.5);
    if (canSpawn && alive < maxE) {
      // Emboscada: desde la noche 4 a veces llegan por los dos lados a la vez
      if (!isBossNight && !EASY() && night >= 4 && alive < maxE - 1 && Math.random() < Math.min(0.45, 0.15 + night * 0.03)) {
        const l = player.x - 400, r = player.x + 400;
        spawnEnemy(pickType(), l < 60 ? r + 200 : l);
        spawnEnemy(pickType(), r > WORLD_W - 60 ? l - 200 : r);
      } else spawnEnemy(pickType());
    }
    spawnTimer = interval * rand(0.7, 1.3);
  }

  comboTimer -= dt;
  if (comboTimer <= 0) combo = 0;
  if (night === 1 && nightLength - nightTimer > 1.5) tip('move');
  if (kills >= 6) tip('form1');
  if (player.breath >= player.maxBreath) tip('ult');
  for (const e of enemies) if (e.emerging <= 0 && Math.abs(e.x - player.x) < 600) {
    if (e.type === 'spitter') tip('spitter');
    else if (e.type === 'brute') tip('brute');
    else if (e.type === 'boss') tip('boss');
    if (e.armor > 0) tip('fury');
  }
  if (pickups.length) tip('flower');
  updateTips(dt);
  updateWorld(dt);
  updateMates(dt);
  updateFx(dt);
  updateCamera(dt);
}

function updateDawn(dt) {
  dawnT += dt;
  updatePlayer(dt, dawnT > 1);
  if (dawnT > 0.9 && !dawnBurned) {
    dawnBurned = true;
    for (const e of enemies) e.burnDelay = rand(0, 0.9);
  }
  for (const e of enemies) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt);
    e.vx *= Math.pow(0.01, dt);
    e.x += e.vx * dt;
    if (dawnBurned) {
      if (Math.random() < 0.6) addParticle(e.x + rand(-e.w / 2, e.w / 2), e.y - rand(0, e.h), rand(-20, 20), rand(-120, -40), 0.6, rand(2, 4), pick(['#ff8a3d', '#ffd27a']), 'ember', -50);
      e.burnDelay -= dt;
      if (e.burnDelay <= 0) killEnemy(e, true);
    }
  }
  enemies = enemies.filter(e => !e.dead);
  for (const pr of projectiles) { pr.life -= dt; pr.x += pr.vx * dt; if (pr.life <= 0) pr.dead = true; }
  projectiles = projectiles.filter(p => !p.dead);
  updateWorld(0);
  updateMates(dt);
  for (const k of pickups) { k.t += dt; }
  updateFx(dt);
  updateCamera(dt);
  if (dawnT > 4.6) { if (night === FINAL_NIGHT && !endless) startFinal(); else openUpgrade(); }
}

function update(dt) {
  time += dt; stateT += dt;
  if (pressed.mute) { const m = Sound.toggleMute(); addText(player.x, player.y - 100, m ? 'Sonido: no' : 'Sonido: sí', '#ffffff', 16); }
  Sound.setMusic(state === 'play' || state === 'dawn' || state === 'upgrade' || (state === 'intro' && intro && (intro.kind !== 'intro' || intro.shot < 4)), isBossNight && boss ? 1 : 0);
  Sound.music();
  const dawnTarget = (state === 'dawn' && dawnT > 0.2) || state === 'upgrade' ? 1 : 0;
  skyDawn = lerp(skyDawn, dawnTarget, Math.min(1, dt * (dawnTarget ? 0.9 : 1.6)));

  switch (state) {
    case 'intro':
      updateIntro(dt);
      break;
    case 'select':
      updateFx(dt);
      cam.x = (WORLD_W - W) / 2 + Math.sin(time * 0.1) * 120;
      if (stateT > 0.3) {
        if (pressed.left) { selectSel = (selectSel + 2) % 3; Sound.sfx.select(); }
        if (pressed.right) { selectSel = (selectSel + 1) % 3; Sound.sfx.select(); }
        if (pressed.mode || pressed.focus) setMode(EASY() ? 'normal' : 'facil');
        if (pressed.opt1) chooseChar(0);
        else if (pressed.opt2) chooseChar(1);
        else if (pressed.opt3) chooseChar(2);
        else if (pressed.confirm || pressed.attack || pressed.jump) chooseChar(selectSel);
        else if (pressed.pause) setState('title');
      }
      break;
    case 'title':
      if (pressed.story) startIntro();
      else if (pressed.confirm || pressed.attack || pressed.jump) beginFromTitle();
      updateFx(dt);
      cam.x = (WORLD_W - W) / 2 + Math.sin(time * 0.1) * 120;
      player.x = cam.x + W / 2; player.facing = 1;
      break;
    case 'play':
      if (dev.breath) player.breath = player.maxBreath;
      if (pressed.pause) { setPaused(true); break; }
      updatePlay(dt);
      break;
    case 'paused':
      if (pressed.pause || pressed.confirm) setPaused(false);
      break;
    case 'dev':
      updateDev();
      break;
    case 'dawn':
      updateDawn(dt);
      break;
    case 'upgrade':
      updateFx(dt);
      if (stateT > 0.6) {
        if (pressed.left) { upgradeSel = (upgradeSel + 2) % 3; Sound.sfx.select(); }
        if (pressed.right) { upgradeSel = (upgradeSel + 1) % 3; Sound.sfx.select(); }
        if (pressed.opt1) chooseUpgrade(0);
        else if (pressed.opt2) chooseUpgrade(1);
        else if (pressed.opt3) chooseUpgrade(2);
        else if (pressed.confirm || pressed.attack) chooseUpgrade(upgradeSel);
      }
      break;
    case 'gameover':
      updateWorld(0);
      for (const e of enemies) { e.t += dt; }
      updateFx(dt);
      if (stateT > 1.2 && (pressed.confirm || pressed.attack)) startGame();
      break;
  }
}

// ============================================================
//  RENDER
// ============================================================
function drawSky() {
  const d = skyDawn;
  const boss = isBossNight && state !== 'title';
  const top = mix(boss ? '#14030b' : '#0b0820', '#3d5f95', d);
  const bot = mix(boss ? '#4a0d1c' : '#2c1446', '#ffb070', d);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Estrellas
  ctx.fillStyle = '#ffffff';
  for (const s of stars) {
    ctx.globalAlpha = (0.4 + 0.6 * Math.abs(Math.sin(time * 1.3 + s.p))) * (1 - d);
    const x = ((s.x - cam.x * 0.02) % W + W) % W;
    ctx.fillRect(x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // Luna eclipsada
  const mx = W * 0.74 - cam.x * 0.03, my = 118 + d * 140;
  if (d < 0.99) {
    ctx.globalAlpha = 1 - d;
    const moonCol = boss ? '#ff4a4a' : '#ffe2a8';
    const glow = ctx.createRadialGradient(mx, my, 40, mx, my, 170);
    glow.addColorStop(0, boss ? 'rgba(255,60,60,0.45)' : 'rgba(255,214,140,0.35)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; circle(mx, my, 170);
    ctx.fillStyle = moonCol; circle(mx, my, 62);
    // disco del eclipse
    const off = boss ? 0 : 18 + Math.sin(time * 0.2) * 3;
    ctx.fillStyle = boss ? 'rgba(60,0,10,0.55)' : mix('#0b0820', '#2c1446', 0.35);
    circle(mx + off, my - off * 0.5, 58);
    if (!boss) {
      ctx.strokeStyle = 'rgba(255,226,168,0.6)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mx, my, 66 + Math.sin(time * 2) * 1.5, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Sol del amanecer
  if (d > 0.01) {
    const sx = W * 0.28, sy = lerp(GROUND + 80, 250, d);
    const sg = ctx.createRadialGradient(sx, sy, 20, sx, sy, 260);
    sg.addColorStop(0, `rgba(255,236,170,${0.9 * d})`);
    sg.addColorStop(0.25, `rgba(255,170,90,${0.5 * d})`);
    sg.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = sg; circle(sx, sy, 260);
    ctx.fillStyle = `rgba(255,246,214,${d})`; circle(sx, sy, 46);
  }
}

function drawRidge(pts, factor, color) {
  const off = cam.x * factor;
  const i0 = Math.max(0, Math.floor(off / 12));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(i0 * 12 - off, H);
  for (let i = i0; i < pts.length && i * 12 - off < W + 24; i++) ctx.lineTo(i * 12 - off, pts[i]);
  ctx.lineTo(W + 24, H);
  ctx.closePath(); ctx.fill();
}

function drawMid() {
  const off = cam.x * PAR.mid;
  const col = mix(isBossNight ? '#1a0610' : '#120c24', '#5a4a6e', skyDawn * 0.6);
  ctx.fillStyle = col; ctx.strokeStyle = col;
  for (const o of midObjs) {
    const x = o.x - off;
    if (x < -160 || x > W + 160) continue;
    const by = GROUND - 22;
    if (o.type === 'pine') {
      const h = o.h;
      ctx.fillRect(x - 3, by - h * 0.35, 6, h * 0.35);
      for (let i = 0; i < 4; i++) {
        const yy = by - h * 0.25 - i * h * 0.2, ww = (h * 0.38) * (1 - i * 0.2);
        ctx.beginPath(); ctx.moveTo(x - ww, yy); ctx.lineTo(x, yy - h * 0.32); ctx.lineTo(x + ww, yy); ctx.closePath(); ctx.fill();
      }
    } else if (o.type === 'torii') {
      ctx.save(); ctx.translate(x, by);
      ctx.fillStyle = mix('#3a0d16', '#7a3a3a', skyDawn * 0.5);
      ctx.fillRect(-34, -80, 7, 80); ctx.fillRect(27, -80, 7, 80);
      ctx.fillRect(-42, -66, 84, 6);
      ctx.beginPath(); ctx.moveTo(-54, -86); ctx.quadraticCurveTo(0, -78, 54, -86); ctx.lineTo(50, -78); ctx.quadraticCurveTo(0, -72, -50, -78); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(x, by);
      for (let i = 0; i < 5; i++) {
        const yy = -i * 30, w = 52 - i * 7;
        ctx.fillRect(-w * 0.55, yy - 22, w * 1.1, 22);
        ctx.beginPath(); ctx.moveTo(-w - 10, yy - 20); ctx.quadraticCurveTo(0, yy - 34, w + 10, yy - 20); ctx.lineTo(w - 4, yy - 28); ctx.lineTo(-w + 4, yy - 28); ctx.closePath(); ctx.fill();
      }
      ctx.fillRect(-1.5, -190, 3, 40);
      ctx.restore();
    }
  }
}

function drawGround() {
  const g = ctx.createLinearGradient(0, GROUND - 6, 0, H);
  g.addColorStop(0, mix('#2a1d38', '#6b5a5a', skyDawn * 0.5));
  g.addColorStop(1, '#07050c');
  ctx.fillStyle = g; ctx.fillRect(0, GROUND - 6, W, H - GROUND + 6);
  ctx.fillStyle = mix('#3c2b50', '#a08070', skyDawn * 0.5);
  ctx.fillRect(0, GROUND - 6, W, 3);
  // Losas del camino
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  const o = cam.x % 70;
  for (let x = -o; x < W; x += 70) line(x, GROUND + 4, x - 14, GROUND + 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  line(0, GROUND + 28, W, GROUND + 28);
  // Hierba
  ctx.strokeStyle = mix('#1d2a26', '#4a5a3a', skyDawn); ctx.lineWidth = 1.5;
  for (const gr of grass) {
    const x = gr.x - cam.x;
    if (x < -10 || x > W + 10) continue;
    const sw = Math.sin(time * 2 + gr.x) * 2;
    line(x, GROUND - 4, x + sw, GROUND - 4 - gr.h);
    line(x + 3, GROUND - 4, x + 5 + sw, GROUND - 4 - gr.h * 0.7);
  }
  // Faroles de piedra
  for (const lx of lanterns) {
    const x = lx - cam.x;
    if (x < -80 || x > W + 80) continue;
    ctx.save(); ctx.translate(x, GROUND - 4);
    const glowA = 0.45 + Math.sin(time * 3 + lx) * 0.08;
    const gl = ctx.createRadialGradient(0, -46, 2, 0, -46, 70);
    gl.addColorStop(0, `rgba(255,190,110,${glowA * (1 - skyDawn)})`); gl.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = gl; circle(0, -46, 70);
    ctx.fillStyle = '#3a3346';
    ctx.fillRect(-14, -6, 28, 6); ctx.fillRect(-5, -32, 10, 26); ctx.fillRect(-12, -36, 24, 5);
    ctx.fillRect(-10, -56, 20, 20);
    ctx.beginPath(); ctx.moveTo(-20, -56); ctx.lineTo(0, -70); ctx.lineTo(20, -56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,200,120,${0.85 * (1 - skyDawn * 0.8)})`;
    ctx.fillRect(-6, -52, 12, 12);
    ctx.restore();
  }
}

function drawForeground() {
  const span = W + 500;
  // Rama superior
  for (const c of wisteria) {
    const x = ((c.x * 1.4 - cam.x * PAR.fg) % span + span) % span - 250;
    if (x < -60 || x > W + 60) continue;
    const sway = Math.sin(time * 1.2 + c.ph) * 4;
    ctx.strokeStyle = '#140c18'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 50, -4); ctx.quadraticCurveTo(x, 14, x + 50, -2); ctx.stroke();
    const n = Math.floor(c.len / 7);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const yy = 8 + i * 7, xx = x + sway * t + Math.sin(i * 1.7 + c.ph) * 4 * (1 - t);
      const r = 6.5 * (1 - t * 0.75);
      ctx.fillStyle = `hsla(${265 + c.hue * 25 - t * 10}, 70%, ${58 + t * 22}%, ${0.9 - t * 0.3})`;
      circle(xx - 3, yy, r); circle(xx + 3, yy + 3, r * 0.9);
    }
  }
}

// Pose de la protagonista (también para estelas)
function poseOf(p) {
  let swordA = -0.45 + Math.sin(time * 2) * 0.05;
  const moving = Math.abs(p.vx) > 30 && p.onGround;
  if (moving) swordA = 2.5;
  if (!p.onGround) swordA = -0.9;
  if (p.focusing) swordA = -1.45;
  if (p.attackTimer > 0 && p.comboStep >= 0) {
    const a = COMBO[p.comboStep];
    const el = a.dur - p.attackTimer;
    const t = clamp((el - a.active[0]) / (a.active[1] - a.active[0]), 0, 1);
    swordA = lerp(a.from, a.to, easeOut(t));
  }
  if (p.castT > 0) {
    swordA = lerp(p.castFrom, p.castTo, easeOut(clamp(1 - p.castT / 0.3, 0, 1)));
  }
  if (p.dashTimer > 0) swordA = 0.15;
  return { swordA, moving, walkT: p.walkT, focusing: p.focusing, air: !p.onGround, vy: p.vy, vx: p.vx, hurt: p.hurtT > 0, dodge: p.dodgeTimer > 0 };
}

function drawHeroine(x, y, facing, pose, ghost, cid) {
  const CHR = CHARS[cid || charId], L = CHR.look;
  const C = c => ghost || c;
  ctx.save();
  ctx.translate(x, y);
  if (!ghost) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 18, 5, 0, 0, TAU); ctx.fill(); }
  ctx.scale(facing, 1);
  if (pose.dodge) { ctx.translate(0, -26); ctx.rotate(time * 30); ctx.translate(0, 26 - 10); }
  const leg = pose.moving ? Math.sin(pose.walkT) * 9 : 0;
  const bob = pose.moving ? Math.abs(Math.cos(pose.walkT)) * 2.5 : Math.sin(time * 2.2) * 0.8;
  const crouch = pose.focusing ? 5 : 0;
  const speedF = clamp(Math.abs(pose.vx) / 240, 0, 1.4);
  const hs = Math.sin(time * 4) * 3 + (pose.air ? clamp(pose.vy / 60, -8, 8) : 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const hy0 = -62 + crouch - bob;

  // Melena larga (detrás del cuerpo)
  for (let i = 0; i < 4; i++) {
    const sx = -2 - i * 2, sy = hy0 - 6 + i * 4;
    const ex = -20 - i * 4 - speedF * (18 + i * 4), ey = -14 - i * 2 + hs * (1.2 + i * 0.2) - speedF * 12 + crouch;
    const wv = Math.sin(time * 5 + i * 1.3) * 4;
    ctx.strokeStyle = C(i % 2 ? L.hair2 : L.hair1); ctx.lineWidth = 9 - i;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - 14 - speedF * 6, sy + 10 + wv, ex + 10, ey - 18 - wv, ex, ey);
    ctx.stroke();
    if (!ghost && L.tip) { ctx.fillStyle = L.tip; circle(ex, ey, 3.2 - i * 0.4); }
  }
  if (!ghost && L.ribbon) {
    ctx.strokeStyle = L.ribbon; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-4, hy0 - 6); ctx.quadraticCurveTo(-14 - speedF * 8, hy0 + 2 + hs, -18 - speedF * 14, hy0 + 14 + hs * 1.5); ctx.stroke();
  }

  // Kimono ondeante (detrás)
  const fl = Math.sin(time * 6) * 2 + speedF * 10 + (pose.air ? 6 : 0);
  ctx.translate(0, crouch - bob);
  ctx.beginPath();
  ctx.moveTo(-9, -52); ctx.lineTo(8, -52); ctx.lineTo(11, -20);
  ctx.lineTo(-2, -16); ctx.lineTo(-16 - fl, -14 - fl * 0.35); ctx.closePath();
  ctx.fillStyle = C(L.haori); ctx.fill();
  if (!ghost) {
    ctx.save(); ctx.clip();
    for (let gy = -50; gy < -10; gy += 10) for (let gx = -28; gx < 12; gx += 10) {
      const ox = ((gy / 10) & 1) ? 5 : 0;
      const col = (gx + gy) % 20 === 0 ? L.patB : L.patA;
      if (L.pat === 'hearts') drawHeart(gx + ox, gy, 2.2, col);
      else if (L.pat === 'snow') drawFlake(gx + ox, gy, 2.6, col);
      else { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(gx + ox, gy - 3); ctx.lineTo(gx + ox + 2, gy); ctx.lineTo(gx + ox, gy + 3); ctx.lineTo(gx + ox - 2, gy); ctx.fill(); }
    }
    ctx.restore();
  }
  ctx.translate(0, -(crouch - bob));

  // Piernas y botas
  const hipY = -24 + crouch;
  ctx.strokeStyle = C(L.legs); ctx.lineWidth = 6;
  if (pose.air) { line(-2, hipY, -9, -6); line(3, hipY, 10, -10); }
  else { line(-2, hipY, -4 - leg, -2); line(3, hipY, 3 + leg, -2); }
  ctx.fillStyle = C(L.boots);
  if (pose.air) { ctx.fillRect(-13, -9, 9, 5); ctx.fillRect(7, -13, 9, 5); }
  else { ctx.fillRect(-8 - leg, -5, 10, 5); ctx.fillRect(0 + leg, -5, 10, 5); }

  ctx.translate(0, crouch - bob);
  // Falda / hakama
  ctx.fillStyle = C(L.skirt);
  ctx.beginPath(); ctx.moveTo(-8, -30); ctx.lineTo(10, -30); ctx.lineTo(14 + speedF * 2, -16); ctx.lineTo(-13 - speedF * 3, -16); ctx.closePath(); ctx.fill();
  if (!ghost) {
    ctx.strokeStyle = L.pleat; ctx.lineWidth = 1;
    for (let i = -1; i <= 2; i++) line(i * 5, -29, i * 6.5, -17);
  }
  // Torso + cinturón
  ctx.fillStyle = C(L.top); ctx.fillRect(-4, -51, 13, 21);
  ctx.fillStyle = C(L.belt); ctx.fillRect(-8, -32, 18, 3);
  if (!ghost && L.chain) {
    ctx.fillStyle = '#d8d8e8';
    for (let i = 0; i < 4; i++) circle(-6 + i * 4.5, -27 + Math.sin(i + time * 6) * 0.6, 1);
  }

  // Cabeza
  ctx.fillStyle = C('#f6dcc6'); ctx.fillRect(1, -58, 5, 6);
  circle(3, -62, 9);
  ctx.fillStyle = C(L.hair1);
  ctx.beginPath(); ctx.arc(2, -63, 10.5, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, -64); ctx.lineTo(-7, -48); ctx.lineTo(1, -60); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, -72); ctx.quadraticCurveTo(14, -68, 13, -60); ctx.lineTo(9, -64); ctx.lineTo(8, -60); ctx.lineTo(4, -64); ctx.closePath(); ctx.fill();
  if (!ghost) {
    ctx.fillStyle = pose.hurt ? '#3a2a2a' : L.eyeF; ctx.fillRect(7, -62, 3, pose.hurt ? 1 : 3);
    ctx.fillStyle = L.eyeB; ctx.fillRect(11, -62, 1.5, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(8, -62, 1, 1);
    if (L.orn === 'sakura') { drawBlossom(-4, -70, 3.4, '#ffffff'); drawBlossom(-8, -62, 2.6, '#ffb3d6'); }
    else if (L.orn === 'snowflake') drawFlake(-5, -69, 4.5, '#ffffff', 1.4);
    else { ctx.fillStyle = '#e8eef8'; ctx.fillRect(-7, -72, 3, 7); ctx.fillRect(-9, -66, 7, 2); ctx.fillRect(-6, -64, 1.5, 6); }
  }

  // Brazo + arma
  const a = pose.swordA;
  const shX = 3, shY = -47;
  const hx = shX + Math.cos(a) * 15, hy = shY + Math.sin(a) * 15;
  ctx.strokeStyle = C(L.sleeve); ctx.lineWidth = 7; line(shX, shY, hx, hy);
  const bx = Math.cos(a), by = Math.sin(a);
  if (CHR.weapon === 'boomerang') {
    ctx.fillStyle = C('#1a1018'); circle(hx, hy, 3);
    drawBoomerang(hx + bx * 8, hy + by * 8, a, 1, ghost);
  } else if (CHR.weapon === 'katana') {
    ctx.strokeStyle = C('#1a2040'); ctx.lineWidth = 4; line(hx - bx * 9, hy - by * 9, hx, hy);
    ctx.fillStyle = C('#9fb4e8'); circle(hx, hy, 3.4);
    ctx.strokeStyle = C('#e4e8f6'); ctx.lineWidth = 3; line(hx + bx * 2, hy + by * 2, hx + bx * 50, hy + by * 50);
    if (!ghost) { ctx.strokeStyle = '#7f95d8'; ctx.lineWidth = 1.2; line(hx + bx * 6 - by * 1.2, hy + by * 6 + bx * 1.2, hx + bx * 49 - by * 1.2, hy + by * 49 + bx * 1.2); }
    ctx.fillStyle = C('#f6dcc6'); circle(hx, hy, 2.6);
  } else {
    // naginata: asta larga con hoja curva
    ctx.strokeStyle = C('#3a2a20'); ctx.lineWidth = 3.5; line(hx - bx * 28, hy - by * 28, hx + bx * 40, hy + by * 40);
    ctx.fillStyle = C('#bfe6ff'); circle(hx + bx * 40, hy + by * 40, 2.6);
    const tx = hx + bx * 42, ty = hy + by * 42;
    ctx.fillStyle = C('#eaf6ff');
    ctx.beginPath();
    ctx.moveTo(tx - by * 3, ty + bx * 3);
    ctx.quadraticCurveTo(tx + bx * 14 - by * 6, ty + by * 14 + bx * 6, tx + bx * 26 + by * 4, ty + by * 26 - bx * 4);
    ctx.quadraticCurveTo(tx + bx * 12 + by * 1, ty + by * 12 - bx * 1, tx + by * 3, ty - bx * 3);
    ctx.closePath(); ctx.fill();
    if (!ghost) { ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = C('#f6dcc6'); circle(hx, hy, 2.6);
  }
  ctx.restore();
}

function drawFlake(x, y, r, col, lw = 1) {
  ctx.strokeStyle = col; ctx.lineWidth = lw;
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI;
    line(x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
}

function drawHeart(x, y, s, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.4, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  ctx.fill();
}

function drawBlossom(x, y, r, col) {
  ctx.fillStyle = col;
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; circle(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.55); }
  ctx.fillStyle = '#fff3a0'; circle(x, y, r * 0.3);
}

// Bumerán en forma de V, orientado según el ángulo a
function drawBoomerang(x, y, a, s, ghost) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(8, -6, 20, -14);
  ctx.quadraticCurveTo(12, -4, 6, 0);
  ctx.quadraticCurveTo(12, 4, 20, 14);
  ctx.quadraticCurveTo(8, 6, -4, 0);
  ctx.closePath();
  ctx.fillStyle = ghost || '#ff5fa2'; ctx.fill();
  if (!ghost) {
    ctx.strokeStyle = '#ffe1f0'; ctx.lineWidth = 1.2; ctx.stroke();
    drawHeart(0, 0, 2, '#ffffff');
  }
  ctx.restore();
}

function drawPlayer() {
  const p = player;
  if (p.dead) return;
  for (const a of afterimages) {
    ctx.globalAlpha = (a.life / a.max) * 0.45;
    drawHeroine(a.x - cam.x, a.y, a.facing, a.pose, CH().fx.ghost);
  }
  ctx.globalAlpha = 1;
  if (p.focusing) {
    const r = 40 + Math.sin(time * 8) * 3;
    ctx.strokeStyle = `rgba(${CH().fx.light},0.45)`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x - cam.x, p.y - 30, r, r * 1.1, 0, 0, TAU); ctx.stroke();
  }
  if (p.invuln > 0 && p.dashTimer <= 0 && p.dodgeTimer <= 0 && p.castT <= 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.35;
  drawHeroine(p.x - cam.x, p.y, p.facing, poseOf(p));
  ctx.globalAlpha = 1;
}

function drawEnemy(e) {
  const sx = e.x - cam.x;
  if (sx < -160 || sx > W + 160) return;
  if (e.type === 'boss') return drawBoss(e, sx);
  const T = ETYPES[e.type];
  const sc = e.h / 56;
  ctx.save();
  ctx.translate(sx, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 2, e.w * 0.7, 5, 0, 0, TAU); ctx.fill();
  if (e.emerging > 0) {
    const rise = 1 - e.emerging / 0.7;
    ctx.beginPath(); ctx.rect(-100, -200, 200, 200); ctx.clip();
    ctx.translate(0, (1 - rise) * e.h);
  }
  const wb = e.flash > 0;
  const body = wb ? '#ffffff' : T.color, dark = wb ? '#dddddd' : T.dark;
  if (e.armor > 0) {
    const g = ctx.createRadialGradient(0, -e.h / 2, 4, 0, -e.h / 2, e.h * 0.75);
    g.addColorStop(0, 'rgba(255,60,60,0.35)'); g.addColorStop(1, 'rgba(255,60,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -e.h / 2, e.w * 1.3, e.h * 0.75, 0, 0, TAU); ctx.fill();
  }
  const shakeX = e.state === 'windup' ? Math.sin(time * 60) * 1.5 : 0;
  ctx.translate(shakeX, 0);
  ctx.scale(e.facing * sc, sc);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const walking = Math.abs(e.vx) > 10 && e.onGround;
  const wk = walking ? Math.sin(e.t * 9) : 0;

  let armA = 0.9 + wk * 0.3;
  if (e.type === 'brute' && e.state === 'windup') armA = -2.3 - clamp(1 - e.timer / 0.75, 0, 1) * 0.6;
  else if (e.state === 'windup') armA = -2.3;
  else if (e.state === 'strike') armA = 0.2;
  else if (e.state === 'stagger') armA = -1.0;
  else if (e.state === 'air') armA = -0.4;

  if (e.type === 'spitter') {
    // túnica
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-12, -42); ctx.lineTo(10, -42); ctx.lineTo(16 + wk * 2, 0); ctx.lineTo(-16 - wk * 2, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -42, 12, 10, 0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = 5;
    const ha = e.state === 'windup' ? -1.2 : 0.6 + wk * 0.2;
    const hx = 6 + Math.cos(ha) * 20, hy = -44 + Math.sin(ha) * 20;
    line(6, -44, hx, hy);
    if (e.state === 'windup') {
      const pr = clamp(1 - e.timer / 0.6, 0, 1);
      ctx.fillStyle = 'rgba(255,60,110,0.35)'; circle(hx + 4, hy - 4, 12 * pr + 3);
      ctx.fillStyle = '#ff3b6b'; circle(hx + 4, hy - 4, 6 * pr + 2);
    }
    ctx.fillStyle = body; circle(9, -56, 9);
    ctx.fillStyle = wb ? '#fff' : '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(5, -63); ctx.lineTo(8, -78); ctx.lineTo(11, -63); ctx.closePath(); ctx.fill();
    // tercer ojo
    ctx.fillStyle = T.eye; circle(13, -57, 2); circle(9, -62, 1.6);
    ctx.fillStyle = 'rgba(255,60,140,0.35)'; circle(13, -57, 5);
  } else {
    // Piernas
    ctx.strokeStyle = dark; ctx.lineWidth = 7;
    if (e.type === 'leaper') {
      const crouch = e.state === 'windup' ? 6 : 0;
      ctx.beginPath(); ctx.moveTo(-4, -22 + crouch); ctx.lineTo(8 + wk * 5, -12 + crouch); ctx.lineTo(-2 + wk * 6, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, -22 + crouch); ctx.lineTo(14 - wk * 5, -12 + crouch); ctx.lineTo(6 - wk * 6, 0); ctx.stroke();
      ctx.translate(0, crouch + 4);
    } else {
      line(-6, -22, -8 + wk * 7, 0); line(6, -22, 6 - wk * 7, 0);
    }
    // Torso encorvado
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(2, -34, 14, 15, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(-4, -38, 6, 10, 0.4, 0, TAU); ctx.fill();
    // Harapos
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-14, -28); ctx.lineTo(14, -26); ctx.lineTo(12, -16); ctx.lineTo(7, -20); ctx.lineTo(2, -13); ctx.lineTo(-3, -19); ctx.lineTo(-9, -13); ctx.closePath(); ctx.fill();
    // Brazo con garras
    ctx.strokeStyle = body; ctx.lineWidth = 6;
    const ax = 8 + Math.cos(armA) * 22, ay = -40 + Math.sin(armA) * 22;
    line(8, -40, ax, ay);
    if (e.type === 'brute') {
      // garrote de hierro con púas
      const cx2 = ax + Math.cos(armA) * 30, cy2 = ay + Math.sin(armA) * 30;
      ctx.strokeStyle = wb ? '#fff' : '#2a2a34'; ctx.lineWidth = 9; line(ax, ay, cx2, cy2);
      ctx.fillStyle = wb ? '#fff' : '#c8ccd8';
      for (let k = 0; k < 4; k++) { const q = 0.35 + k * 0.2; circle(ax + (cx2 - ax) * q + Math.sin(armA) * 5, ay + (cy2 - ay) * q - Math.cos(armA) * 5, 1.8); }
      if (e.state === 'windup') { ctx.fillStyle = 'rgba(127,230,255,0.35)'; circle(cx2, cy2, 8 + 6 * clamp(1 - e.timer / 0.75, 0, 1)); }
    }
    ctx.strokeStyle = wb ? '#fff' : '#f2e6d0'; ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) line(ax, ay, ax + Math.cos(armA + i * 0.4) * 9, ay + Math.sin(armA + i * 0.4) * 9);
    if (e.state === 'strike') {
      ctx.strokeStyle = 'rgba(255,80,80,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(8, -40, 30, -1.2, 0.9); ctx.stroke();
    }
    // Cabeza
    ctx.fillStyle = body; circle(15, -51, 10);
    ctx.fillStyle = wb ? '#fff' : '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(10, -58); ctx.lineTo(5, -73); ctx.lineTo(15, -60); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(17, -59); ctx.lineTo(24, -71); ctx.lineTo(22, -56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,60,0.3)'; circle(20, -52, 5);
    ctx.fillStyle = T.eye; circle(20, -52, 2.4);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(15, -45); ctx.lineTo(17, -43); ctx.lineTo(19, -45); ctx.lineTo(21, -43); ctx.lineTo(23, -46); ctx.stroke();
  }
  ctx.restore();

  if (e.hp < e.maxHp && e.emerging <= 0) {
    const w = 36;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sx - w / 2, e.y - e.h - 16, w, 4);
    ctx.fillStyle = '#ff4d6b'; ctx.fillRect(sx - w / 2, e.y - e.h - 16, w * Math.max(0, e.hp / e.maxHp), 4);
  }
}

function drawBoss(e, sx) {
  const sc = e.h / 128;
  const wb = e.flash > 0;
  ctx.save();
  ctx.translate(sx, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 2, 50, 8, 0, 0, TAU); ctx.fill();
  // aura
  const ag = ctx.createRadialGradient(0, -70, 10, 0, -70, 120);
  ag.addColorStop(0, 'rgba(255,30,60,0.25)'); ag.addColorStop(1, 'rgba(255,30,60,0)');
  ctx.fillStyle = ag; circle(0, -70, 120);
  if (e.emerging > 0) {
    const rise = 1 - e.emerging / 1.8;
    ctx.beginPath(); ctx.rect(-200, -300, 400, 300); ctx.clip();
    ctx.translate(0, (1 - rise) * e.h);
  }
  if (e.state === 'wind') ctx.translate(Math.sin(time * 70) * 2, 0);
  ctx.scale(e.facing * sc, sc);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const walking = Math.abs(e.vx) > 10 && e.onGround;
  const wk = walking ? Math.sin(e.t * 7) : 0;
  const kimono = wb ? '#fff' : '#8c1426', kimDark = wb ? '#ddd' : '#4a0812', skin = wb ? '#fff' : '#d9c7c0';

  // Pelo largo blanco
  const hs = Math.sin(time * 2) * 6 + (e.state === 'charge' ? 20 : 0);
  ctx.fillStyle = wb ? '#fff' : '#efe6ee';
  ctx.beginPath(); ctx.moveTo(10, -118); ctx.quadraticCurveTo(-30 - hs, -100, -44 - hs, -40); ctx.lineTo(-24 - hs * 0.5, -50); ctx.quadraticCurveTo(-10, -90, 22, -104); ctx.closePath(); ctx.fill();
  // Kimono
  ctx.fillStyle = kimono;
  ctx.beginPath(); ctx.moveTo(-22, -96); ctx.lineTo(24, -96); ctx.lineTo(34 + wk * 4, 0); ctx.lineTo(-36 - wk * 4, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = kimDark;
  ctx.beginPath(); ctx.moveTo(4, -96); ctx.lineTo(16, -96); ctx.lineTo(6, -40); ctx.closePath(); ctx.fill();
  ctx.fillRect(-26, -62, 54, 12);
  if (!wb) {
    ctx.fillStyle = 'rgba(255,190,120,0.75)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-16 + i * 13, -24 + (i % 2) * 10, 5, 0.5, 4.5); ctx.arc(-14 + i * 13, -25 + (i % 2) * 10, 4, 4.5, 0.5, true); ctx.fill(); }
  }
  // Brazos
  let armA = 0.7 + wk * 0.2;
  if (e.state === 'wind') armA = e.attack === 'fan' ? -0.6 : -2.2;
  if (e.state === 'charge') armA = 0;
  if (e.state === 'slam') armA = -2.6;
  ctx.strokeStyle = kimono; ctx.lineWidth = 13;
  const ax = 14 + Math.cos(armA) * 34, ay = -86 + Math.sin(armA) * 34;
  line(14, -86, ax, ay);
  ctx.strokeStyle = skin; ctx.lineWidth = 2.5;
  for (let i = -1; i <= 1; i++) line(ax, ay, ax + Math.cos(armA + i * 0.35) * 18, ay + Math.sin(armA + i * 0.35) * 18);
  if (e.state === 'wind' && e.attack === 'fan') {
    ctx.fillStyle = 'rgba(255,40,80,0.5)'; circle(ax + 10, ay, 14 + Math.sin(time * 20) * 3);
  }
  // Cabeza
  ctx.fillStyle = skin; circle(14, -112, 15);
  ctx.fillStyle = wb ? '#fff' : '#efe6ee';
  ctx.beginPath(); ctx.arc(12, -114, 16, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  // Cuernos
  ctx.fillStyle = wb ? '#fff' : '#2a0a10';
  ctx.beginPath(); ctx.moveTo(6, -124); ctx.quadraticCurveTo(-6, -146, 4, -158); ctx.quadraticCurveTo(4, -140, 14, -126); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, -126); ctx.quadraticCurveTo(30, -146, 22, -156); ctx.quadraticCurveTo(26, -140, 25, -122); ctx.closePath(); ctx.fill();
  // Luna creciente en la frente y ojos
  ctx.fillStyle = '#ff2a2a';
  ctx.beginPath(); ctx.arc(22, -120, 4, 0, TAU); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(23.5, -121, 3.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,40,40,0.35)'; circle(24, -111, 8);
  ctx.fillStyle = '#ff2a2a'; ctx.fillRect(19, -112, 9, 2.5); ctx.fillRect(18, -106, 7, 2);
  ctx.strokeStyle = '#3a0710'; ctx.lineWidth = 1.5; line(20, -100, 27, -101);
  ctx.restore();
}

function drawProjectiles() {
  for (const pr of projectiles) {
    const x = pr.x - cam.x;
    if (x < -100 || x > W + 100) continue;
    if (pr.kind === 'boomerang') {
      const g = ctx.createRadialGradient(x, pr.y, 2, x, pr.y, pr.r * 1.4);
      g.addColorStop(0, 'rgba(255,170,215,0.55)'); g.addColorStop(1, 'rgba(255,120,190,0)');
      ctx.fillStyle = g; circle(x, pr.y, pr.r * 1.4);
      ctx.strokeStyle = 'rgba(255,220,240,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, pr.y, pr.r * 0.9, time * 25, time * 25 + 2.2); ctx.stroke();
      drawBoomerang(x, pr.y, time * 25 * pr.dir, pr.r / 18);
    } else if (pr.kind === 'wave') {
      ctx.save(); ctx.translate(x, pr.y); ctx.scale(pr.dir, 1);
      ctx.globalAlpha = Math.min(1, (pr.life / pr.max) * 2.5);
      const r = pr.r;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(160,180,255,0.3)';
      ctx.beginPath(); ctx.arc(0, 0, r * 1.15, -1.35, 1.35); ctx.arc(-r * 0.4, 0, r * 1.05, 1.15, -1.15, true); ctx.closePath(); ctx.fill();
      const g = ctx.createLinearGradient(-r * 0.4, 0, r, 0);
      g.addColorStop(0, 'rgba(170,190,255,0.15)'); g.addColorStop(0.6, 'rgba(225,232,255,0.8)'); g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, -1.3, 1.3); ctx.arc(-r * 0.4, 0, r * 0.95, 1.15, -1.15, true); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (pr.kind === 'shard') {
      ctx.save(); ctx.translate(x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
      ctx.globalAlpha = Math.min(1, (pr.life / pr.max) * 3);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, pr.r * 1.8);
      g.addColorStop(0, 'rgba(150,220,255,0.6)'); g.addColorStop(1, 'rgba(100,180,255,0)');
      ctx.fillStyle = g; circle(0, 0, pr.r * 1.8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#eaf8ff';
      ctx.beginPath(); ctx.moveTo(pr.r * 1.4, 0); ctx.lineTo(0, -pr.r * 0.45); ctx.lineTo(-pr.r, 0); ctx.lineTo(0, pr.r * 0.45); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    } else {
      const g = ctx.createRadialGradient(x, pr.y, 1, x, pr.y, pr.r * 2);
      g.addColorStop(0, '#ffd0dc'); g.addColorStop(0.35, '#ff2f5f'); g.addColorStop(1, 'rgba(120,0,30,0)');
      ctx.fillStyle = g; circle(x, pr.y, pr.r * 2);
      ctx.fillStyle = '#3a0010'; circle(x, pr.y, pr.r * 0.35);
    }
  }
  for (const s of shockwaves) {
    const x = s.x - cam.x;
    ctx.strokeStyle = `rgba(255,60,80,${clamp(s.life, 0, 1)})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, GROUND, 16, 30, 0, Math.PI, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(255,190,120,${clamp(s.life, 0, 1)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, GROUND, 9, 18, 0, Math.PI, TAU); ctx.stroke();
  }
}

function drawPickups() {
  for (const k of pickups) {
    if (k.life < 3 && Math.floor(time * 10) % 2 === 0) continue;
    const x = k.x - cam.x, y = k.y + Math.sin(k.t * 3) * 3;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 22);
    g.addColorStop(0, 'rgba(210,180,255,0.6)'); g.addColorStop(1, 'rgba(210,180,255,0)');
    ctx.fillStyle = g; circle(x, y, 22);
    ctx.fillStyle = '#3f7a4a';
    ctx.beginPath(); ctx.ellipse(x - 6, y - 8, 6, 3, -0.5, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#e7d8ff' : '#a985f0';
      circle(x + Math.sin(i * 2.1) * 3, y - 6 + i * 3, 4.2 - i * 0.45);
    }
  }
}

function drawSlashes() {
  const p = player;
  for (const fx of effects) {
    if (fx.type !== 'slash' || p.dead) continue;
    const prog = clamp((fx.t - fx.a0) / (fx.a1 - fx.a0), 0, 1);
    const fade = fx.t > fx.a1 ? 1 - (fx.t - fx.a1) / (fx.life - fx.a1) : 1;
    if (prog <= 0 || fade <= 0) continue;
    const ccw = fx.to < fx.from;
    const a0 = fx.from, a1 = lerp(fx.from, fx.to, easeOut(prog));
    const tail = lerp(a0, a1, clamp((fx.t - fx.a1) / (fx.life - fx.a1), 0, 1));
    ctx.save();
    ctx.translate(p.x - cam.x, p.y - 47);
    ctx.scale(fx.facing, 1);
    ctx.globalAlpha = fade;
    ctx.lineCap = 'round';
    const R = fx.reach * 0.78;
    const arc = (r, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, tail, a1, ccw); ctx.stroke(); };
    ctx.globalCompositeOperation = 'lighter';
    arc(R, fx.heavy ? 24 : 16, `rgba(${CH().fx.glow},0.35)`);
    arc(R, fx.heavy ? 9 : 6, `rgba(${CH().fx.light},0.95)`);
    arc(R + 2, 2, '#ffffff');
    ctx.globalCompositeOperation = 'source-over';
    arc(R - 7, 2.5, 'rgba(15,5,25,0.7)');
    ctx.restore();
  }
}

function drawParticles() {
  for (const pass of [0, 1]) {
    ctx.globalCompositeOperation = pass ? 'lighter' : 'source-over';
    for (const p of particles) {
      const add = p.type === 'spark' || p.type === 'ember' || p.type === 'ring';
      if (add !== !!pass) continue;
      const x = p.x - cam.x, a = clamp(p.life / p.max, 0, 1);
      if (x < -40 || x > W + 40) continue;
      ctx.globalAlpha = a;
      if (p.type === 'spark') {
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.8;
        line(x, p.y, x - p.vx * 0.03, p.y - p.vy * 0.03);
      } else if (p.type === 'ember') {
        ctx.fillStyle = p.color; circle(x, p.y, p.size * (0.5 + a * 0.5));
      } else if (p.type === 'ring') {
        ctx.strokeStyle = p.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, p.y, p.size + (1 - a) * 30, (p.size + (1 - a) * 30) * 0.35, 0, 0, TAU); ctx.stroke();
      } else if (p.type === 'smoke') {
        ctx.globalAlpha = a * 0.5; ctx.fillStyle = p.color; circle(x, p.y, p.size * (1.6 - a * 0.6));
      } else if (p.type === 'petal') {
        ctx.fillStyle = p.color;
        ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, TAU); ctx.fill(); ctx.restore();
      } else if (p.type === 'snow') {
        ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.rot);
        drawFlake(0, 0, p.size * 1.3, p.color, 1.2); ctx.restore();
      } else if (p.type === 'drop') {
        ctx.fillStyle = p.color; ctx.fillRect(x - 1.5, p.y - 1.5, 3, 3);
      }
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function strokeText(t, x, y, fill, stroke = 'rgba(0,0,0,0.85)', lw = 4) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(t, x, y);
  ctx.fillStyle = fill; ctx.fillText(t, x, y);
}

function drawTexts() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of texts) {
    const a = clamp(t.life / t.max * 1.5, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = `800 ${t.size}px ${FONT}`;
    strokeText(t.text, t.x - cam.x, t.y, t.color);
  }
  ctx.globalAlpha = 1;
}

function drawEclipse() {
  const fx = eclipseFx;
  if (!fx) return;
  const t = fx.t;
  const inA = clamp(t / 0.3, 0, 1), outA = clamp((fx.dur - t) / 0.5, 0, 1);
  ctx.fillStyle = `rgba(5,2,12,${0.7 * inA * outA})`;
  ctx.fillRect(0, 0, W, H);
  const x = fx.x - cam.x, y = fx.y;
  const grow = t < 0.8 ? easeOut(t / 0.8) : 1 + (t - 0.8) * 3;
  const R = 70 * grow;
  ctx.save();
  ctx.globalAlpha = outA;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + time * 0.6;
    const len = R * (1.8 + Math.sin(i * 3.7 + time * 8) * 0.4);
    ctx.strokeStyle = i % 2 ? `rgba(${CH().fx.light},0.6)` : `rgba(${CH().fx.glow},0.5)`;
    ctx.lineWidth = 3;
    line(x + Math.cos(a) * R, y + Math.sin(a) * R, x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  const cg = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 1.6);
  const co = CH().fx.corona;
  cg.addColorStop(0, `rgba(${co[0]},0.95)`); cg.addColorStop(0.3, `rgba(${co[1]},0.55)`); cg.addColorStop(1, `rgba(${co[2]},0)`);
  ctx.fillStyle = cg; circle(x, y, R * 1.6);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#05020c'; circle(x, y, R);
  if (t >= 0.8) {
    const k = clamp((t - 0.8) / 0.6, 0, 1);
    ctx.strokeStyle = `rgba(255,230,170,${1 - k})`; ctx.lineWidth = 10 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(x, y, R + k * 600, 0, TAU); ctx.stroke();
  }
  ctx.restore();
  // Sakura: aparece su forma demonio en una franja (corte de anime)
  if (charId === 'sakura' && imgReady(IMG.demon) && t < 1.05) {
    const im = IMG.demon, sIn = easeOut(clamp(t / 0.22, 0, 1)), sOut = clamp((1.05 - t) / 0.25, 0, 1);
    const sc = W / im.naturalWidth, ih = im.naturalHeight * sc, slide = (1 - sIn) * W * 0.6;
    ctx.save();
    ctx.globalAlpha = sOut;
    ctx.beginPath(); ctx.moveTo(0, 175); ctx.lineTo(W, 135); ctx.lineTo(W, 345); ctx.lineTo(0, 385); ctx.closePath();
    ctx.fillStyle = '#ff5fa2'; ctx.save(); ctx.translate(0, -6); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(0, 6); ctx.fill(); ctx.restore();
    ctx.clip();
    ctx.drawImage(im, slide, 260 - ih * 0.4 - t * 20, W, ih);
    ctx.restore();
  }
}

function drawBar(x, y, w, h, v, col, bg = 'rgba(0,0,0,0.55)') {
  ctx.fillStyle = bg; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(v, 0, 1), h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y, w * clamp(v, 0, 1), h * 0.4);
}

function drawEmblem(x, y, r) {
  ctx.fillStyle = '#ffd27a'; circle(x, y, r);
  ctx.fillStyle = '#120d1a'; circle(x + r * 0.28, y - r * 0.18, r * 0.86);
}

function drawHUD() {
  const p = player;
  // Retrato
  ctx.fillStyle = 'rgba(10,6,20,0.7)'; circle(44, 44, 30);
  const pim = IMG[CH().portrait];
  if (imgReady(pim)) {
    ctx.save(); ctx.beginPath(); ctx.arc(44, 44, 29, 0, TAU); ctx.clip();
    ctx.drawImage(pim, 14, 14, 60, 60);
    if (p.hurtT > 0) { ctx.fillStyle = 'rgba(255,0,40,0.35)'; ctx.fillRect(14, 14, 60, 60); }
    ctx.restore();
  } else drawBlossom(44, 44, 18, '#ff8fc4');
  ctx.strokeStyle = CH().fx.main; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(44, 44, 30, 0, TAU); ctx.stroke();
  ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  strokeText(CH().name.toUpperCase(), 44, 82, `rgb(${CH().fx.light})`, 'rgba(0,0,0,0.8)', 3);
  // Vida
  const hpLow = p.hp / p.maxHp < 0.3;
  drawBar(84, 24, 230, 14, p.hp / p.maxHp, hpLow && Math.floor(time * 4) % 2 ? '#ff9a6b' : '#e03b55');
  ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  strokeText(`${Math.ceil(p.hp)} / ${p.maxHp}`, 90, 31, '#fff', 'rgba(0,0,0,0.6)', 3);
  // Aliento
  const bw = 230;
  const bg = ctx.createLinearGradient(84, 0, 84 + bw, 0);
  bg.addColorStop(0, CH().fx.bar[0]); bg.addColorStop(1, CH().fx.bar[1]);
  drawBar(84, 46, bw, 10, p.breath / p.maxBreath, bg);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (const c of [25, 35, 100]) if (c < p.maxBreath) ctx.fillRect(84 + bw * c / p.maxBreath - 1, 44, 2, 14);
  ctx.font = `800 11px ${FONT}`;
  strokeText('ALIENTO', 90, 51, '#fff', 'rgba(0,0,0,0.6)', 3);

  // Formas
  const forms = [['壱', 'K', 25], ['弐', 'L', 35], ['蝕', 'I', 100]];
  forms.forEach(([k, key, cost], i) => {
    const x = 112 + i * 40, y = 82, ok = p.breath >= cost;
    ctx.fillStyle = ok ? 'rgba(255,210,122,0.25)' : 'rgba(0,0,0,0.45)'; circle(x, y, 15);
    ctx.strokeStyle = ok ? '#ffd27a' : '#4a3a60'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.stroke();
    ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillStyle = ok ? '#ffe9b8' : '#6a5a80'; ctx.fillText(k, x, y + 1);
    if (!isTouch) { ctx.font = `700 9px sans-serif`; ctx.fillStyle = ok ? '#fff' : '#6a5a80'; ctx.fillText(key, x + 12, y + 12); }
  });

  // Noche / temporizador
  ctx.textAlign = 'center';
  ctx.font = `800 22px ${FONT}`;
  strokeText(`第${night}夜 · Noche ${night}`, W / 2, 26, isBossNight ? '#ff8a8a' : '#ffe9b8');
  if (!isBossNight && state === 'play') {
    const prog = 1 - nightTimer / nightLength;
    const w = 220;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(W / 2 - w / 2, 44, w, 6);
    const g = ctx.createLinearGradient(W / 2 - w / 2, 0, W / 2 + w / 2, 0);
    g.addColorStop(0, '#2c1446'); g.addColorStop(1, '#ffb070');
    ctx.fillStyle = g; ctx.fillRect(W / 2 - w / 2, 44, w * prog, 6);
    ctx.fillStyle = '#ffe2a8'; circle(W / 2 - w / 2 + w * prog, 47, 5);
    ctx.font = `700 12px ${FONT}`;
    const s = Math.ceil(nightTimer);
    strokeText(`Amanecer en ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, W / 2, 64, '#e8dcff', 'rgba(0,0,0,0.7)', 3);
  }
  // Puntuación
  ctx.textAlign = 'right';
  ctx.font = `800 24px ${FONT}`;
  strokeText(score.toLocaleString('es'), W - 70, 28, '#ffffff');
  ctx.font = `700 12px ${FONT}`;
  strokeText(`Récord ${Math.max(best, score).toLocaleString('es')}`, W - 70, 50, '#bfb0e0', 'rgba(0,0,0,0.7)', 3);
  if (EASY()) strokeText('🌸 Modo fácil', W - 70, 68, '#ffb3d6', 'rgba(0,0,0,0.7)', 3);
  if (!isTouch) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(W - 44, 18, 5, 18); ctx.fillRect(W - 35, 18, 5, 18);
  }
  // Combo
  if (combo >= 3) {
    const pulse = 1 + Math.max(0, comboTimer - 2.1) * 0.8;
    ctx.save(); ctx.translate(W - 70, 92); ctx.scale(pulse, pulse);
    ctx.font = `800 30px ${FONT}`;
    strokeText(`${combo}`, 0, 0, combo >= 30 ? '#ff8a5a' : combo >= 10 ? '#ffd27a' : '#ffffff');
    ctx.font = `800 12px ${FONT}`;
    strokeText(`COMBO ×${comboMult().toFixed(1)}`, 0, 22, '#c9b3ff', 'rgba(0,0,0,0.7)', 3);
    ctx.restore();
    ctx.fillStyle = 'rgba(201,179,255,0.7)'; ctx.fillRect(W - 140, 126, 70 * clamp(comboTimer / 2.4, 0, 1), 3);
  }
  // Jefe
  if (boss && !boss.dead && boss.emerging <= 0) {
    const w = 520, x = W / 2 - w / 2, y = H - 34;
    drawBar(x, y, w, 12, boss.hp / boss.maxHp, '#c0142f');
    ctx.textAlign = 'center'; ctx.font = `800 15px ${FONT}`;
    strokeText('赤月 · Akaitsuki, Demonio de la Luna Carmesí', W / 2, y - 14, '#ffb0b0');
  }
  // Nombre de la técnica
  if (formText) {
    const t = formText.t, a = t < 0.15 ? t / 0.15 : clamp((1.6 - t) / 0.4, 0, 1);
    ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.font = `700 14px ${FONT}`;
    strokeText(`${CH().breath} · ${formText.a}`, W / 2, 112, '#c9b3ff');
    ctx.font = `800 30px ${FONT}`;
    strokeText(formText.b, W / 2 + (1 - a) * 20, 140, '#ffe9b8', 'rgba(20,0,30,0.9)', 6);
    ctx.globalAlpha = 1;
  }
}

function drawBanner() {
  if (!banner) return;
  const t = banner.t, a = t < 0.4 ? t / 0.4 : clamp((banner.dur - t) / 0.6, 0, 1);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, H / 2 - 70, W, 120);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 56px ${FONT}`;
  strokeText(banner.title, W / 2, H / 2 - 22, banner.red ? '#ff6b6b' : '#ffe9b8', 'rgba(0,0,0,0.9)', 7);
  ctx.font = `600 20px ${FONT}`;
  strokeText(banner.sub, W / 2, H / 2 + 26, '#e8dcff');
  ctx.globalAlpha = 1;
}

function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' ');
  let ln = '';
  for (const w of words) {
    const test = ln ? ln + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && ln) { ctx.fillText(ln, x, y); ln = w; y += lh; }
    else ln = test;
  }
  if (ln) ctx.fillText(ln, x, y);
}

const CARD = { w: 240, h: 230, gap: 30, y: 196 };
function cardRect(i) { const x0 = (W - (CARD.w * 3 + CARD.gap * 2)) / 2; return { x: x0 + i * (CARD.w + CARD.gap), y: CARD.y, w: CARD.w, h: CARD.h }; }
function cardAt(x, y) {
  for (let i = 0; i < upgradeOptions.length; i++) { const r = cardRect(i); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return i; }
  return -1;
}

function drawUpgrade() {
  const a = clamp(stateT / 0.5, 0, 1);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,5,20,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 40px ${FONT}`;
  strokeText(`¡Amanece! Noche ${night} superada`, W / 2, 70, '#ffe9b8', 'rgba(0,0,0,0.9)', 6);
  ctx.font = `600 16px ${FONT}`;
  strokeText(`Demonios purificados: ${nightKills}   ·   Puntuación: ${score.toLocaleString('es')}   ·   Combo máx.: ${maxCombo}`, W / 2, 112, '#d8ccf5');
  ctx.font = `700 18px ${FONT}`;
  strokeText('Elige una técnica para tu entrenamiento', W / 2, 160, '#c9b3ff');
  upgradeOptions.forEach((u, i) => {
    const r = cardRect(i), sel = i === upgradeSel;
    const lift = sel ? -8 : 0;
    ctx.fillStyle = sel ? 'rgba(60,36,100,0.95)' : 'rgba(28,18,48,0.92)';
    ctx.fillRect(r.x, r.y + lift, r.w, r.h);
    ctx.strokeStyle = sel ? '#ffd27a' : '#5b4a86'; ctx.lineWidth = sel ? 3 : 1.5;
    ctx.strokeRect(r.x, r.y + lift, r.w, r.h);
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = sel ? 'rgba(255,210,122,0.9)' : 'rgba(201,179,255,0.5)';
    ctx.fillText(u.kanji, r.x + r.w / 2, r.y + 60 + lift);
    ctx.font = `800 19px ${FONT}`; ctx.fillStyle = '#ffe9b8';
    ctx.fillText(u.name, r.x + r.w / 2, r.y + 124 + lift, r.w - 20);
    ctx.font = `600 14px ${FONT}`; ctx.fillStyle = '#d8ccf5';
    wrapText(u.desc, r.x + r.w / 2, r.y + 156 + lift, r.w - 30, 20);
    ctx.font = `700 12px sans-serif`; ctx.fillStyle = '#8f7fb8';
    if (!isTouch) ctx.fillText(`[${i + 1}]`, r.x + r.w / 2, r.y + r.h - 14 + lift);
  });
  ctx.font = `600 14px ${FONT}`;
  strokeText(isTouch ? 'Toca una carta para elegir' : '← → para elegir · ENTER para confirmar', W / 2, H - 50, '#a99cc9');
  ctx.globalAlpha = 1;
}

function drawTitle() {
  ctx.fillStyle = 'rgba(5,2,12,0.35)'; ctx.fillRect(0, 0, W, H);
  if (imgReady(IMG.trio)) {
    const ih = H, iw = IMG.trio.naturalWidth * (H / IMG.trio.naturalHeight), ix = W - iw;
    ctx.drawImage(IMG.trio, ix, 0, iw, ih);
    const fade = ctx.createLinearGradient(ix, 0, ix + 180, 0);
    fade.addColorStop(0, 'rgba(8,4,18,1)'); fade.addColorStop(1, 'rgba(8,4,18,0)');
    ctx.fillStyle = fade; ctx.fillRect(ix - 1, 0, 181, H);
    const bot = ctx.createLinearGradient(0, H - 120, 0, H);
    bot.addColorStop(0, 'rgba(8,4,18,0)'); bot.addColorStop(1, 'rgba(8,4,18,0.9)');
    ctx.fillStyle = bot; ctx.fillRect(ix, H - 120, iw, 120);
  }
  const cx = 250;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 220px ${FONT}`;
  ctx.fillStyle = 'rgba(255,140,200,0.07)';
  ctx.fillText('桜', cx, H * 0.47);
  drawEmblem(cx, 70, 22);
  ctx.font = `800 64px ${FONT}`;
  const g = ctx.createLinearGradient(0, 110, 0, 170);
  g.addColorStop(0, '#fff3f8'); g.addColorStop(1, '#ff7ab8');
  strokeText('ECLIPSE', cx, 128, g, 'rgba(10,0,20,0.95)', 9);
  strokeText('GIRL', cx, 186, g, 'rgba(10,0,20,0.95)', 9);
  ctx.font = `700 20px ${FONT}`;
  strokeText('— La Cazadora de Demonios —', cx, 232, '#ffd6ea');
  ctx.font = `600 15px ${FONT}`;
  const lines = [
    'Sakura, Sumiku y Yuki son',
    'cazadoras de demonios.',
    'Elige a una y resiste',
    'cada noche hasta que',
    'salga el sol.',
  ];
  lines.forEach((l, i) => strokeText(l, cx, 270 + i * 22, '#f2e6ff', 'rgba(0,0,0,0.8)', 4));
  const a = 0.55 + Math.sin(time * 4) * 0.45;
  ctx.globalAlpha = a;
  ctx.font = `800 20px ${FONT}`;
  strokeText(isTouch ? 'Toca la pantalla para comenzar' : 'Pulsa ENTER para comenzar', cx, 410, '#ffe9f3');
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = `600 13px ${FONT}`;
    strokeText(`Récord${EASY() ? ' (modo fácil)' : ''}: ${best.toLocaleString('es')} puntos · Noche ${bestNight}`, cx, 440, '#d8bfe0');
  }
  // Botón para volver a ver la introducción (sirve con dedo y con ratón)
  const r = STORY_BTN, hov = mouseIn(r);
  ctx.fillStyle = hov ? 'rgba(255,111,174,0.9)' : 'rgba(40,14,50,0.85)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = '#ff9ccf'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.font = `700 15px ${FONT}`;
  strokeText('▶ Ver la introducción' + (isTouch ? '' : ' (H)'), r.x + r.w / 2, r.y + r.h / 2 + 1, '#fff3f8', 'rgba(0,0,0,0.6)', 3);
}
const STORY_BTN = { x: 250 - 115, y: 458, w: 230, h: 34 };
let mouseX = -1, mouseY = -1;
function mouseIn(r) { return mouseX >= r.x && mouseX <= r.x + r.w && mouseY >= r.y && mouseY <= r.y + r.h; }

const SEL = { w: 270, h: 370, gap: 24, y: 112 };
function selRect(i) { const x0 = (W - (SEL.w * 3 + SEL.gap * 2)) / 2; return { x: x0 + i * (SEL.w + SEL.gap), y: SEL.y, w: SEL.w, h: SEL.h }; }
function selCardAt(x, y) {
  for (let i = 0; i < 3; i++) { const r = selRect(i); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return i; }
  return -1;
}
function drawSelect() {
  ctx.fillStyle = 'rgba(8,4,18,0.65)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 36px ${FONT}`;
  strokeText('Elige a tu cazadora', W / 2, 56, '#fff3f8', 'rgba(10,0,20,0.95)', 7);
  CHAR_ORDER.forEach((id, i) => {
    const c = CHARS[id], r = selRect(i), sel = i === selectSel, lift = sel ? -10 : 0;
    const y0 = r.y + lift;
    ctx.fillStyle = sel ? 'rgba(40,24,70,0.96)' : 'rgba(22,14,40,0.9)';
    ctx.fillRect(r.x, y0, r.w, r.h);
    ctx.strokeStyle = sel ? c.fx.main : '#4a3a6a'; ctx.lineWidth = sel ? 3 : 1.5;
    ctx.strokeRect(r.x, y0, r.w, r.h);
    ctx.font = `800 120px ${FONT}`; ctx.fillStyle = `rgba(${c.fx.glow},0.10)`;
    ctx.fillText(c.kanji, r.x + r.w / 2, y0 + 250);
    const cx = r.x + 70, cy = y0 + 72;
    const im = IMG[c.portrait];
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 48, 0, TAU); ctx.clip();
    if (imgReady(im)) ctx.drawImage(im, cx - 48, cy - 48, 96, 96); else { ctx.fillStyle = c.fx.main; ctx.fillRect(cx - 48, cy - 48, 96, 96); }
    ctx.restore();
    ctx.strokeStyle = c.fx.main; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 48, 0, TAU); ctx.stroke();
    // sprite en movimiento
    ctx.save(); ctx.translate(r.x + 200, y0 + 128); ctx.scale(1.3, 1.3);
    drawHeroine(0, 0, -1, { swordA: sel ? -0.45 + Math.sin(time * 2) * 0.05 : 0.9, moving: false, walkT: 0, focusing: false, air: false, vy: 0, vx: 0, hurt: false, dodge: false }, null, id);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = `800 30px ${FONT}`;
    strokeText(c.name, r.x + r.w / 2, y0 + 156, sel ? '#ffffff' : '#d8ccf0', 'rgba(0,0,0,0.8)', 5);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = '#bfb0e0';
    ctx.fillText(c.title, r.x + r.w / 2, y0 + 182);
    ctx.font = `800 15px ${FONT}`; ctx.fillStyle = c.fx.main;
    ctx.fillText(c.breath, r.x + r.w / 2, y0 + 208);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = '#e8dcff';
    ctx.fillText(`Arma: ${c.weaponName}`, r.x + r.w / 2, y0 + 230);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = '#d0c4ec';
    wrapText(c.desc, r.x + r.w / 2, y0 + 254, r.w - 30, 17);
    // estadísticas
    const st = [['Vida', c.stats.hp / 120], ['Fuerza', c.stats.dmg / 1.2], ['Velocidad', c.stats.speed / 1.1], ['Alcance', c.stats.reach / 1.3]];
    st.forEach(([n, v], k) => {
      const yy = y0 + 312 + k * 13;
      ctx.textAlign = 'left'; ctx.font = `700 11px ${FONT}`; ctx.fillStyle = '#a99cc9';
      ctx.fillText(n, r.x + 22, yy);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(r.x + 96, yy - 4, 150, 7);
      ctx.fillStyle = c.fx.main; ctx.fillRect(r.x + 96, yy - 4, 150 * clamp(v, 0, 1), 7);
    });
    ctx.textAlign = 'center';
    if (!isTouch) { ctx.font = `700 12px sans-serif`; ctx.fillStyle = '#8f7fb8'; ctx.fillText(`[${i + 1}]`, r.x + r.w / 2, y0 + r.h - 6); }
    if (localStorage.getItem('eclipse_final_' + id)) { ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd27a'; ctx.fillText('★ Final', r.x + r.w - 12, y0 + 18); ctx.textAlign = 'center'; }
  });
  // Botones de modo
  ctx.textBaseline = 'middle';
  for (const m of ['facil', 'normal']) {
    const r = MODE_BTN[m], on = mode === m;
    ctx.fillStyle = on ? (m === 'facil' ? 'rgba(255,120,180,0.9)' : 'rgba(120,90,200,0.9)') : 'rgba(22,14,40,0.85)';
    ctx.strokeStyle = on ? '#ffffff' : '#5a4a7a'; ctx.lineWidth = on ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
    ctx.font = `800 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = on ? '#ffffff' : '#a99cc9';
    ctx.fillText(m === 'facil' ? '🌸 Modo fácil' : '⚔ Modo normal', r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
  ctx.font = `600 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#c9b8e8';
  ctx.fillText(EASY() ? 'Demonios más débiles y lentos, menos daño.' : 'El desafío de siempre.', MODE_BTN.normal.x + MODE_BTN.normal.w + 14, MODE_BTN.normal.y + 15);
  ctx.textAlign = 'center';
  ctx.font = `600 12px ${FONT}`;
  strokeText(isTouch ? 'Toca una cazadora para elegirla (toca otra vez para empezar)' : '← → elegir · F cambiar modo · ENTER empezar · ESC volver', W / 2, H - 9, '#c9b8e8', 'rgba(0,0,0,0.8)', 3);
}
const MODE_BTN = { facil: { x: W / 2 - 250, y: 490, w: 150, h: 30 }, normal: { x: W / 2 - 90, y: 490, w: 150, h: 30 } };
function modeAt(x, y) {
  for (const m in MODE_BTN) { const r = MODE_BTN[m]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return m; }
  return null;
}

// ---------------- Menú de programador (clave: → → → ← ← ←) ----------------
const dev = { god: false, breath: false, night: 1, sel: 0, from: 'title' };
const inGame = s => ['play', 'paused', 'dawn', 'upgrade'].includes(s);
function devItems() {
  const g = inGame(dev.from);
  return [
    { label: `Invencible: ${dev.god ? 'SÍ' : 'no'}`, act: () => { dev.god = !dev.god; } },
    { label: `Aliento infinito: ${dev.breath ? 'SÍ' : 'no'}`, act: () => { dev.breath = !dev.breath; } },
    { label: `◀  Ir a la noche ${dev.night}  ▶`, night: true, act: () => devGo(dev.night, false) },
    { label: `Ver la historia y jugar la noche ${dev.night}`, act: () => devGo(dev.night, true) },
    { label: 'Terminar esta noche (amanecer)', off: !g, act: () => {
      setState('play');
      const hadBoss = enemies.some(e => e.type === 'boss' && !e.dead);
      for (const e of enemies) if (!e.dead) damageEnemy(e, e.hp + 9999, 1, 0, 0, true);
      if (!isBossNight) nightTimer = 0.01; else if (!hadBoss) beginDawn();
    } },
    { label: 'Eliminar a todos los demonios', off: !g, act: () => { setState('play'); for (const e of enemies) if (!e.dead && e.type !== 'boss') damageEnemy(e, e.hp + 9999, 1, 0, 0, true); } },
    { label: 'Ver la introducción', act: () => playCutscene(STORY.intro, () => setState(inGame(dev.from) ? 'play' : 'title'), 'intro') },
    { label: 'Ver la escena final', act: () => playCutscene(STORY.final || [], () => setState(inGame(dev.from) ? 'play' : 'title'), 'final') },
    { label: `Modo: ${EASY() ? 'fácil' : 'normal'}`, act: () => setMode(EASY() ? 'normal' : 'facil') },
    { label: 'Borrar progreso (récords, consejos, intro vista)', act: () => {
      for (const k of Object.keys(localStorage)) if (k.startsWith('eclipse_')) localStorage.removeItem(k);
      tipsSeen.clear(); best = 0; bestNight = 0; addText(player.x, player.y - 100, 'Progreso borrado', '#ffffff', 16);
    } },
    { label: 'Cerrar', act: () => closeDev() },
  ];
}
function openDev() {
  if (state === 'dev' || state === 'intro') return;
  dev.from = state === 'paused' ? pausedFrom : state;
  dev.sel = 0;
  if (inGame(dev.from)) dev.night = night;
  for (const k in keys) keys[k] = false;
  Sound.sfx.shimmer();
  setState('dev');
}
function closeDev() { for (const k in keys) keys[k] = false; setState(dev.from === 'paused' ? 'play' : dev.from); }
function devGo(n, withStory) {
  if (!inGame(dev.from) || !player || player.dead) startGame();
  intro = null; enemies = []; projectiles = []; pickups = []; shockwaves = [];
  if (n >= FINAL_NIGHT + 1) endless = true;
  if (withStory) beginNight(n); else startNight(n);
}
function devRow(i) { return { x: W / 2 - 230, y: 96 + i * 36, w: 460, h: 32 }; }
function devTap(x, y) {
  const items = devItems();
  items.forEach((it, i) => {
    const r = devRow(i);
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return;
    dev.sel = i;
    if (it.night && x < r.x + 70) dev.night = Math.max(1, dev.night - 1);
    else if (it.night && x > r.x + r.w - 70) dev.night = Math.min(30, dev.night + 1);
    else if (!it.off) { Sound.sfx.select(); it.act(); }
  });
}
function updateDev() {
  const items = devItems();
  if (pressed.jump) dev.sel = (dev.sel + items.length - 1) % items.length;
  if (pressed.focus) dev.sel = (dev.sel + 1) % items.length;
  const it = items[dev.sel];
  if (it.night && pressed.left) dev.night = Math.max(1, dev.night - 1);
  if (it.night && pressed.right) dev.night = Math.min(30, dev.night + 1);
  if (pressed.pause) { closeDev(); return; }
  if ((pressed.confirm || pressed.attack) && !it.off) { Sound.sfx.select(); it.act(); }
}
function drawDev() {
  ctx.fillStyle = 'rgba(6,10,20,0.92)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 30px ${FONT}`;
  strokeText('Menú de programador', W / 2, 42, '#9affd0', 'rgba(0,0,0,0.9)', 5);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#8fb3a8';
  ctx.fillText(isTouch ? 'Toca una opción · en la noche, toca ◀ o ▶ para cambiarla' : '↑ ↓ elegir · ← → cambiar la noche · ENTER usar · Esc cerrar', W / 2, 72);
  devItems().forEach((it, i) => {
    const r = devRow(i), sel = i === dev.sel;
    ctx.fillStyle = sel ? 'rgba(80,255,180,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (sel) { ctx.strokeStyle = '#9affd0'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h); }
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = it.off ? '#56606a' : (sel ? '#ffffff' : '#cfe8e0');
    ctx.fillText(it.label, W / 2, r.y + r.h / 2 + 1);
  });
}

function drawPause() {
  ctx.fillStyle = 'rgba(5,2,12,0.6)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 56px ${FONT}`;
  strokeText('Pausa', W / 2, H / 2 - 20, '#ffe9b8');
  ctx.font = `600 18px ${FONT}`;
  strokeText(isTouch ? 'Toca para continuar' : 'Pulsa P, Esc o ENTER para continuar', W / 2, H / 2 + 30, '#d8ccf5');
}

function drawGameOver() {
  const a = clamp(stateT / 1, 0, 1);
  ctx.fillStyle = `rgba(30,0,8,${0.7 * a})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  const goIm = charId === 'sakura' ? IMG.kimono : IMG[CH().portrait];
  if (imgReady(goIm)) {
    const ih = charId === 'sakura' ? 300 : 220, iw = ih * goIm.naturalWidth / goIm.naturalHeight;
    ctx.globalAlpha = a * 0.35;
    ctx.drawImage(goIm, W / 2 - iw / 2, H / 2 - 170, iw, ih);
    ctx.globalAlpha = a;
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 64px ${FONT}`;
  strokeText('La noche te ha vencido', W / 2, H / 2 - 90, '#ff8a8a', 'rgba(0,0,0,0.9)', 8);
  ctx.font = `700 22px ${FONT}`;
  strokeText(`Llegaste a la noche ${night} · ${kills} demonios purificados${EASY() ? ' · Modo fácil' : ''}`, W / 2, H / 2 - 20, '#f0e6ff');
  ctx.font = `800 34px ${FONT}`;
  strokeText(`${score.toLocaleString('es')} puntos`, W / 2, H / 2 + 26, '#ffe9b8');
  if (isNewBest) { ctx.font = `800 18px ${FONT}`; strokeText('¡Nuevo récord!', W / 2, H / 2 + 62, '#ffd27a'); }
  if (endless) { ctx.font = `800 18px ${FONT}`; strokeText('★ Completaste la historia · Modo infinito', W / 2, H / 2 - 150, '#ffd27a'); }
  if (stateT > 1.2) {
    ctx.globalAlpha = 0.55 + Math.sin(time * 4) * 0.45;
    ctx.font = `700 20px ${FONT}`;
    strokeText(isTouch ? 'Toca para intentarlo de nuevo' : 'Pulsa ENTER para intentarlo de nuevo', W / 2, H / 2 + 110, '#e8dcff');
  }
  ctx.globalAlpha = 1;
}

// ---------------- Consejos (aparecen una sola vez) ----------------
const tipsSeen = new Set(JSON.parse(localStorage.getItem('eclipse_tips') || '[]'));
let tipQueue = [], tipNow = null;
const K = (kb, touch) => (isTouch ? touch : kb);
function tip(id) {
  if (tipsSeen.has(id) || tipQueue.includes(id) || (tipNow && tipNow.id === id)) return;
  tipQueue.push(id);
}
function tipText(id) {
  const c = CH();
  return {
    move: K('Muévete con A / D y ataca con J (3 golpes seguidos hacen un combo).', 'Muévete con ◀ ▶ y ataca con 斬 (3 golpes seguidos hacen un combo).'),
    form1: K(`Con Aliento usa la Primera Forma: K · ${c.forms[0]}.`, `Con Aliento usa la Primera Forma: 壱 · ${c.forms[0]}.`),
    focus: K('¿Sin Aliento? Mantén S quieta para concentrarte y recuperarlo.', '¿Sin Aliento? Mantén 息 para concentrarte y recuperarlo.'),
    dodge: K('¡Esquiva con SHIFT! Mientras esquivas, nada te hace daño.', '¡Esquiva con 避! Mientras esquivas, nada te hace daño.'),
    spitter: 'Ese demonio escupe bolas de fuego: ¡golpéalas para desviarlas!',
    brute: 'El ogro no se frena con golpes suaves: usa el 3.er golpe del combo o las Formas.',
    fury: 'Si golpeas sin parar, los demonios se enfurecen (brillo rojo) y atacan igual. ¡Esquiva!',
    ult: K(`¡Aliento lleno! Pulsa I para la Forma Final: ${c.forms[2]}.`, `¡Aliento lleno! Toca 蝕 para la Forma Final: ${c.forms[2]}.`),
    flower: 'Las flores de glicina que sueltan los demonios te curan.',
    eyes: 'Sakura ve y escucha desde sus bumeranes: 👁 = recibe más daño · ¡! = va a atacar.',
    boss: 'Akaitsuki avisa antes de atacar: cuando brille, ¡aléjate o esquiva!',
  }[id];
}
function updateTips(dt) {
  if (tipNow) { tipNow.t += dt; if (tipNow.t > tipNow.dur) tipNow = null; }
  if (!tipNow && tipQueue.length && !banner) {
    const id = tipQueue.shift();
    tipsSeen.add(id); localStorage.setItem('eclipse_tips', JSON.stringify([...tipsSeen]));
    tipNow = { id, text: tipText(id), t: 0, dur: 5 };
  }
}
function drawTip() {
  if (!tipNow) return;
  const a = clamp(tipNow.t / 0.3, 0, 1) * clamp((tipNow.dur - tipNow.t) / 0.5, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = `700 17px ${FONT}`;
  const w = Math.min(W - 80, ctx.measureText(tipNow.text).width + 60), x = (W - w) / 2, y = 106;
  ctx.fillStyle = 'rgba(20,10,30,0.82)'; ctx.strokeStyle = 'rgba(255,210,140,0.7)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, 36, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd27a'; ctx.textAlign = 'left'; ctx.fillText('💡', x + 12, y + 24);
  ctx.fillStyle = '#fff4e0'; ctx.textAlign = 'center'; ctx.fillText(tipNow.text, W / 2 + 12, y + 24);
  ctx.restore();
}

// ---------------- Las compañeras en la otra calle ----------------
// Las otras dos cazadoras pelean al fondo (no interactúan con quien juega, por ahora).
const BACK = { par: 0.5, y: GROUND - 70, s: 0.55 };
let mates = [], backDemons = [];
function initMates() {
  const off = cam.x * BACK.par;
  mates = CHAR_ORDER.filter(id => id !== charId).map((id, i) => ({
    id, home: i === 0 ? 0.18 : 0.82, x: off + W * (i === 0 ? 0.18 : 0.82), y: 0, vy: 0, vx: 0,
    facing: i === 0 ? 1 : -1, walkT: 0, atk: 0, step: 0, cd: rand(0.5, 1.5), dodge: 0, target: null,
  }));
  backDemons = [];
}
function updateMates(dt) {
  const off = cam.x * BACK.par, dawn = state === 'dawn';
  for (const d of backDemons) {
    d.t += dt; d.flash = Math.max(0, d.flash - dt);
    if (d.emerging > 0) { d.emerging -= dt; continue; }
    d.vx *= Math.pow(0.02, dt); d.x += d.vx * dt;
    if (d.state === 'stagger' && (d.timer -= dt) <= 0) d.state = 'walk';
    if (dawn) {
      if ((d.burn -= dt) <= 0) d.dead = true;
      if (Math.random() < 0.4) addParticle(d.x - off + cam.x + rand(-8, 8), BACK.y - rand(0, 30), rand(-10, 10), rand(-80, -30), 0.5, 2, pick(['#ff8a3d', '#ffd27a']), 'ember', -40);
    }
    if (d.dead) for (let i = 0; i < 12; i++) addParticle(d.x - off + cam.x, BACK.y - rand(0, 30), rand(-50, 50), rand(-120, -20), rand(0.5, 1), rand(1.5, 3), pick(['#1b1020', '#ff7a3c', '#4a1a2a']), 'ember', -40, 0.5);
  }
  backDemons = backDemons.filter(d => !d.dead);
  for (const m of mates) {
    const homeX = off + W * m.home, fx = CHARS[m.id].fx;
    m.cd -= dt; m.atk = Math.max(0, m.atk - dt); m.dodge = Math.max(0, m.dodge - dt);
    if (m.y < 0 || m.vy) { m.vy += 1500 * dt; m.y += m.vy * dt; if (m.y >= 0) { m.y = 0; m.vy = 0; } }
    let d = m.target && !m.target.dead ? m.target : null;
    if (!d) {
      m.target = null;
      if (!dawn && state === 'play' && m.cd <= 0 && backDemons.length < 4) {
        const side = Math.random() < 0.5 ? -1 : 1, type = Math.random() < 0.7 ? 'grunt' : 'leaper', T = ETYPES[type];
        d = { type, w: T.w, h: T.h, x: homeX + side * rand(90, 170), hp: 3 + Math.floor(rand(0, 3)), maxHp: 1, t: rand(0, 5), emerging: 0.7,
              flash: 0, facing: -side, state: 'walk', timer: 0, vx: 0, onGround: true, armor: 0, bite: rand(1.2, 2.6), burn: rand(0.1, 1) };
        d.maxHp = d.hp; backDemons.push(d); m.target = d;
      }
    }
    if (m.dodge > 0) { m.x += m.vx * dt; continue; }
    const want = d ? d.x - (Math.sign(d.x - m.x) || 1) * 30 : homeX;
    const dist = want - m.x;
    if (Math.abs(dist) > 5 && m.atk <= 0) { m.vx = Math.sign(dist) * Math.min(Math.abs(homeX - m.x) > W * 0.3 ? 420 : 190, Math.abs(dist) * 4); m.facing = d ? (Math.sign(d.x - m.x) || 1) : Math.sign(dist); }
    else m.vx = 0;
    m.x += m.vx * dt;
    if (Math.abs(m.vx) > 20) m.walkT += dt * Math.abs(m.vx) * 0.09;
    if (d && d.emerging <= 0) {
      d.facing = Math.sign(m.x - d.x) || 1;
      if (Math.abs(d.x - m.x) > 34) d.x += d.facing * 40 * dt;
      // a veces el demonio ataca y ella lo esquiva con un salto
      if ((d.bite -= dt) <= 0 && Math.abs(d.x - m.x) < 50) {
        d.bite = rand(1.5, 3); m.dodge = 0.3; m.vx = -m.facing * 220; m.vy = -380; m.y = -1;
        d.state = 'strike'; d.timer = 0.2;
      } else if (Math.abs(d.x - m.x) < 46 && m.atk <= 0 && !dawn) {
        m.step = (m.step + 1) % 3; m.atk = m.step === 2 ? 0.42 : 0.28;
        d.hp--; d.flash = 0.12; d.vx = m.facing * (m.step === 2 ? 160 : 70); d.state = 'stagger'; d.timer = 0.25;
        for (let i = 0; i < 5; i++) addParticle(d.x - off + cam.x, BACK.y - 18, m.facing * rand(30, 140), rand(-90, 10), 0.35, rand(1.5, 2.5), pick(fx.parts), 'spark');
        if (d.hp <= 0) { d.dead = true; m.target = null; m.cd = rand(0.6, 1.8); }
      }
    }
  }
}
function drawBackStreet() {
  if (!mates.length || state === 'title' || state === 'select') return;
  const off = cam.x * BACK.par, S = BACK.s;
  // la terraza de la otra calle
  const tc = mix('#1c1430', '#6a5a70', skyDawn * 0.5);
  ctx.fillStyle = tc; ctx.fillRect(0, BACK.y, W, 7);
  ctx.fillStyle = mix('#120c22', '#4a3e58', skyDawn * 0.5); ctx.fillRect(0, BACK.y + 7, W, 4);
  ctx.strokeStyle = mix('#2a1f44', '#7a6a80', skyDawn * 0.5); ctx.lineWidth = 2;
  line(0, BACK.y - 14, W, BACK.y - 14);
  const po = off % 60;
  for (let x = -po; x < W + 60; x += 60) line(x, BACK.y - 16, x, BACK.y);
  for (let x = -((off * 1) % 240); x < W + 240; x += 240) {
    const gl = 0.35 + Math.sin(time * 3 + x) * 0.05;
    ctx.fillStyle = `rgba(255,190,110,${gl * (1 - skyDawn)})`; circle(x + 30, BACK.y - 24, 4);
    ctx.fillStyle = `rgba(255,170,90,${0.12 * (1 - skyDawn)})`; circle(x + 30, BACK.y - 24, 14);
  }
  for (const d of backDemons) {
    const sx = d.x - off;
    if (sx < -60 || sx > W + 60) continue;
    ctx.save(); ctx.translate(sx, BACK.y); ctx.scale(S, S);
    drawEnemy({ ...d, x: cam.x, y: 0, hp: d.maxHp, state: d.state === 'strike' ? 'strike' : d.state });
    ctx.restore();
  }
  for (const m of mates) {
    const sx = m.x - off;
    if (sx < -60 || sx > W + 60) continue;
    const k = m.step, A = COMBO[k];
    let swordA = Math.abs(m.vx) > 20 ? 2.5 : -0.45 + Math.sin(time * 2 + m.home * 9) * 0.05;
    if (m.atk > 0) swordA = lerp(A.from, A.to, easeOut(clamp(1 - m.atk / A.dur, 0, 1)));
    if (m.y < 0) swordA = -0.9;
    ctx.save(); ctx.translate(sx, BACK.y); ctx.scale(S, S);
    const hg = ctx.createRadialGradient(0, m.y - 36, 4, 0, m.y - 36, 70);
    hg.addColorStop(0, `rgba(${CHARS[m.id].fx.glow},${0.28 * (1 - skyDawn * 0.7)})`); hg.addColorStop(1, `rgba(${CHARS[m.id].fx.glow},0)`);
    ctx.fillStyle = hg; circle(0, m.y - 36, 70);
    drawHeroine(0, m.y, m.facing, { swordA, moving: Math.abs(m.vx) > 20 && m.y >= 0, walkT: m.walkT, focusing: false, air: m.y < 0, vy: m.vy, vx: m.vx, hurt: false, dodge: false }, null, m.id);
    if (m.atk > 0) {
      ctx.strokeStyle = `rgba(${CHARS[m.id].fx.light},${m.atk * 2})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, m.y - 40, 62, m.facing > 0 ? -1.2 : Math.PI - 0.6, m.facing > 0 ? 0.6 : Math.PI + 1.2); ctx.stroke();
    }
    ctx.restore();
  }
  // bruma: hace que la otra calle se vea lejos
  const g = ctx.createLinearGradient(0, BACK.y - 90, 0, BACK.y + 6);
  g.addColorStop(0, 'rgba(30,20,60,0)'); g.addColorStop(1, `rgba(30,20,60,${0.35 * (1 - skyDawn * 0.6)})`);
  ctx.fillStyle = g; ctx.fillRect(0, BACK.y - 90, W, 96);
}

// Flechas en el borde de la pantalla para los demonios que no se ven
function drawEyeMarks() {
  // círculo de visión alrededor de cada bumerán
  for (const pr of projectiles) {
    if (pr.kind !== 'boomerang') continue;
    const sx = pr.x - cam.x;
    ctx.save();
    ctx.strokeStyle = `rgba(255,140,200,${0.18 + Math.sin(time * 10) * 0.06})`; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.arc(sx, pr.y, EYE.r, time * 2, time * 2 + TAU); ctx.stroke();
    ctx.restore();
  }
  for (const e of enemies) {
    if (!(e.marked > 0) && !(e.warn > 0)) continue;
    const sx = e.x - cam.x;
    if (sx < -60 || sx > W + 60) continue;
    const top = e.y - e.h - (e.type === 'boss' ? 30 : 16);
    ctx.save();
    if (e.marked > 0) {
      // ojito rosado encima del demonio (se abre al marcarlo y parpadea al terminar)
      const open = 1 - (e.markIn || 0) / 0.35, fadeA = e.marked < 1 ? (Math.sin(time * 18) > 0 ? 0.9 : 0.3) : 0.95;
      ctx.globalAlpha = fadeA; ctx.save(); ctx.translate(sx, top - 8);
      ctx.fillStyle = '#fff0f7'; ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 6 * open + 0.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff3d8f'; ctx.beginPath(); ctx.arc(0, 0, 3.6 * open, 0, TAU); ctx.fill();
      ctx.restore();
      // barrita de vida
      if (e.maxHp && e.type !== 'boss') {
        ctx.globalAlpha = 0.85; const bw = 36;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sx - bw / 2, top + 2, bw, 4);
        ctx.fillStyle = '#ff7ab8'; ctx.fillRect(sx - bw / 2, top + 2, bw * clamp(e.hp / e.maxHp, 0, 1), 4);
      }
    }
    if (e.warn > 0) {
      ctx.globalAlpha = 1; ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      strokeText('¡!', sx + 20, top - 18 + Math.sin(time * 30) * 2, '#ffe14a', 'rgba(60,0,20,0.9)', 5);
    }
    ctx.restore();
  }
}

function drawOffscreen() {
  for (const side of [-1, 1]) {
    let n = 0, nearest = 1e9, isBoss = false;
    for (const e of enemies) {
      if (e.dead || e.emerging > 0) continue;
      const sx = e.x - cam.x;
      if ((side < 0 && sx < -10) || (side > 0 && sx > W + 10)) { n++; nearest = Math.min(nearest, side < 0 ? -sx : sx - W); if (e.type === 'boss') isBoss = true; }
    }
    if (!n) continue;
    const x = side < 0 ? 18 : W - 18, y = GROUND - 40;
    const a = clamp(1 - nearest / 900, 0.35, 1) * (0.75 + Math.sin(time * 8) * 0.25);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = isBoss ? '#ff2a2a' : '#ff6a7a';
    if (enemies.some(e => e.marked > 0 && !e.dead && ((side < 0 && e.x - cam.x < -10) || (side > 0 && e.x - cam.x > W + 10)))) {
      ctx.fillStyle = '#ff7ab8'; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; strokeText('👁', x - side * 4, y - 26, '#ffffff', 'rgba(0,0,0,0.7)', 3);
      ctx.fillStyle = '#ff7ab8';
    }
    ctx.beginPath(); ctx.moveTo(x + side * 10, y); ctx.lineTo(x - side * 6, y - 13); ctx.lineTo(x - side * 6, y + 13); ctx.closePath(); ctx.fill();
    if (n > 1) { ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'center'; strokeText('×' + n, x - side * 4, y + 30, '#ffd0d6', 'rgba(0,0,0,0.8)', 3); }
    ctx.restore();
  }
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (state === 'intro') { drawIntro(); return; }
  ctx.save();
  if (shake > 0) ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
  drawSky();
  drawRidge(ridgeFar, PAR.far, mix(isBossNight && state !== 'title' ? '#240a18' : '#1b1236', '#7a6a8e', skyDawn * 0.7));
  drawRidge(ridgeNear, PAR.near, mix(isBossNight && state !== 'title' ? '#1a0711' : '#150d2a', '#5e4e70', skyDawn * 0.7));
  drawMid();
  drawBackStreet();
  drawGround();
  drawPickups();
  if (state !== 'title' && state !== 'select') { for (const e of enemies) drawEnemy(e); drawEyeMarks(); }
  if (state !== 'select') drawPlayer();
  drawProjectiles();
  drawSlashes();
  drawParticles();
  drawTexts();
  drawForeground();
  ctx.restore();

  drawEclipse();
  if (flash > 0) { ctx.fillStyle = `rgba(255,245,220,${flash * 0.6})`; ctx.fillRect(0, 0, W, H); }
  if (hurtFlash > 0) { ctx.fillStyle = `rgba(200,0,30,${hurtFlash * 0.35})`; ctx.fillRect(0, 0, W, H); }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  if (state === 'dev') { drawDev(); }
  else if (state === 'title') drawTitle();
  else if (state === 'select') drawSelect();
  else {
    if (state === 'play') drawOffscreen();
    drawHUD();
    if (state === 'play') drawTip();
    drawBanner();
    if (state === 'upgrade') drawUpgrade();
    if (state === 'paused') drawPause();
    if (state === 'gameover') drawGameOver();
    if (state === 'dawn' && dawnT > 1) {
      ctx.globalAlpha = clamp((dawnT - 1) / 0.6, 0, 1) * clamp((4.6 - dawnT) / 0.5, 0, 1);
      ctx.textAlign = 'center'; ctx.font = `800 60px ${FONT}`;
      strokeText('夜明け · ¡Amanecer!', W / 2, H / 2 - 60, '#fff0c8', 'rgba(80,30,0,0.8)', 8);
      ctx.globalAlpha = 1;
    }
  }
}

// ============================================================
//  INTRODUCCIÓN ANIMADA (el guion está en js/story.js)
// ============================================================
const STORY = window.STORY || { speakers: {}, intro: [] };
let intro = null;

const SAKURA_LOOK = { hair: '#ffa6d0', hairHi: '#ffd0e6', long: 70, fluffy: true, skin: '#f8dfcf', clothes: '#e84d8f', eyeL: '#ff4f9a', eyeR: '#3aa0ff', flower: true };
const FAMILY = {
  mama: { hair: '#6a3f2a', hairHi: '#8a5a3f', bun: true, skin: '#f3d6bd', clothes: '#c96a7a', apron: true, eyeL: '#5a3a2a', eyeR: '#5a3a2a' },
  papa: { hair: '#2a2020', hairHi: '#3a3030', short: true, skin: '#eccdb2', clothes: '#4a6a9a', eyeL: '#2a2020', eyeR: '#2a2020', tie: true },
  mayor: { hair: '#3a2440', hairHi: '#5a3a60', long: 50, skin: '#f3d6bd', clothes: '#7a5ab0', eyeL: '#6a4aa0', eyeR: '#6a4aa0' },
  chiquita: { hair: '#a0683a', hairHi: '#c08850', twin: true, skin: '#f8dfcf', clothes: '#ffd27a', eyeL: '#7a4a2a', eyeR: '#7a4a2a', plush: true },
};

function shade(hex, k) {
  const [r, g, b] = hexToRgb(hex);
  const f = v => Math.round(clamp(k > 0 ? v + (255 - v) * k : v * (1 + k), 0, 255));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

// Personaje de frente, estilo anime
function drawPerson(x, y, s, o, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  if (o.tremble) ctx.translate(Math.sin(t * 45) * 1.3, 0);
  ctx.translate(0, Math.sin(t * 2 + x) * 0.8 - (o.stand || 0));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const hy = -80;
  if (o.glow) {
    const pulse = 0.35 + Math.sin(t * 6) * 0.1;
    const g = ctx.createRadialGradient(0, hy + 10, 10, 0, hy + 10, 130);
    g.addColorStop(0, `rgba(255,120,200,${pulse})`); g.addColorStop(1, 'rgba(255,120,200,0)');
    ctx.fillStyle = g; circle(0, hy + 10, 130);
  }
  const hairGrad = (y0, y1) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, shade(o.hair, 0.12)); g.addColorStop(1, shade(o.hair, -0.25));
    return g;
  };
  // ---- Pelo de atrás (mechones largos)
  if (o.long) {
    const L = o.long, fl = o.float ? 1 : 0;
    ctx.fillStyle = hairGrad(hy - 20, hy + L + 20);
    ctx.beginPath(); ctx.ellipse(0, hy + L * 0.3 - fl * 8, 25 + fl * 8, L * 0.55 + 18, 0, 0, TAU); ctx.fill();
    const n = o.fluffy ? 14 : 10;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) / (n / 2);
      const wob = fl ? Math.sin(t * 5 + i * 1.7) * 10 : Math.sin(t * 1.5 + i) * 1.5;
      const bx = side * (14 + k * 14) + (fl ? side * 10 : 0);
      const tipY = hy + 20 + L * (0.6 + k * 0.5) - (fl ? 30 + Math.abs(wob) * 2 : 0);
      const tipX = side * (22 + k * 18 + (o.fluffy ? 6 : 0)) + wob + (fl ? side * 26 : 0);
      ctx.fillStyle = i % 3 === 0 && o.hairHi ? o.hairHi : shade(o.hair, -0.08 * (i % 2));
      ctx.beginPath();
      ctx.moveTo(bx - side * 8, hy - 6);
      ctx.quadraticCurveTo(tipX + side * 10, (hy + tipY) / 2, tipX, tipY);
      ctx.quadraticCurveTo(tipX - side * 8, (hy + tipY) / 2 + 6, bx + side * 4, hy + 4);
      ctx.closePath(); ctx.fill();
    }
  } else if (o.twin) {
    ctx.fillStyle = hairGrad(hy - 10, hy + 30);
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 16, hy - 10);
      ctx.quadraticCurveTo(sd * 40, hy, sd * 30, hy + 30); ctx.quadraticCurveTo(sd * 24, hy + 10, sd * 14, hy); ctx.fill();
    }
  } else if (o.bun) {
    ctx.fillStyle = hairGrad(hy - 32, hy - 8);
    circle(0, hy - 22, 11);
  }
  // ---- Cuerpo (ropa con sombreado)
  const cg = ctx.createLinearGradient(-26, 0, 26, 0);
  cg.addColorStop(0, shade(o.clothes, -0.2)); cg.addColorStop(0.5, o.clothes); cg.addColorStop(1, shade(o.clothes, -0.3));
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.moveTo(-8, -58); ctx.quadraticCurveTo(-24, -56, -25, -40); ctx.lineTo(-27, 0); ctx.lineTo(27, 0); ctx.lineTo(25, -40); ctx.quadraticCurveTo(24, -56, 8, -58); ctx.closePath(); ctx.fill();
  if (o.apron) { ctx.fillStyle = '#f7f1e8'; ctx.beginPath(); ctx.moveTo(-11, -44); ctx.lineTo(11, -44); ctx.lineTo(14, 0); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill(); }
  if (o.tie) { ctx.fillStyle = '#c0394b'; ctx.beginPath(); ctx.moveTo(-3, -55); ctx.lineTo(3, -55); ctx.lineTo(4, -30); ctx.lineTo(0, -26); ctx.lineTo(-4, -30); ctx.closePath(); ctx.fill(); }
  // cuello de la ropa
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.moveTo(-9, -58); ctx.lineTo(0, -46); ctx.lineTo(9, -58); ctx.lineTo(5, -58); ctx.lineTo(0, -51); ctx.lineTo(-5, -58); ctx.closePath(); ctx.fill();
  // ---- Cuello
  ctx.fillStyle = o.skin; ctx.fillRect(-5, hy + 14, 10, 12);
  ctx.fillStyle = 'rgba(160,90,90,0.25)'; ctx.fillRect(-5, hy + 14, 10, 5);
  // ---- Cara (ovalada con barbilla)
  const fg = ctx.createRadialGradient(-4, hy - 4, 4, 0, hy, 24);
  fg.addColorStop(0, shade(o.skin, 0.25)); fg.addColorStop(1, o.skin);
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-18, hy - 4);
  ctx.bezierCurveTo(-19, hy - 26, 19, hy - 26, 18, hy - 4);
  ctx.bezierCurveTo(17, hy + 8, 8, hy + 17, 0, hy + 19);
  ctx.bezierCurveTo(-8, hy + 17, -17, hy + 8, -18, hy - 4);
  ctx.fill();
  // rubor
  const bl = ctx.createRadialGradient(0, 0, 0, 0, 0, 6);
  bl.addColorStop(0, 'rgba(255,110,140,0.45)'); bl.addColorStop(1, 'rgba(255,110,140,0)');
  for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 11, hy + 7); ctx.scale(1.3, 0.7); ctx.fillStyle = bl; circle(0, 0, 6); ctx.restore(); }
  // ---- Ojos estilo anime
  const ex = 8.2, ey = hy + 2;
  [[-1, o.eyeL], [1, o.eyeR]].forEach(([sd, col]) => {
    const cx = sd * ex;
    ctx.strokeStyle = '#2a1820'; ctx.fillStyle = '#2a1820';
    if (o.expr === 'tired') {
      ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, ey - 2, 5, 0.25, Math.PI - 0.25); ctx.stroke();
      ctx.lineWidth = 1; line(cx - 3, ey + 4, cx + 3, ey + 4.5);
    } else if (o.expr === 'happy') {
      ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, ey + 2, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (o.expr === 'pain') {
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx - 5 * sd, ey - 5); ctx.lineTo(cx + 3 * sd, ey); ctx.lineTo(cx - 5 * sd, ey + 4); ctx.stroke();
    } else {
      const shock = o.expr === 'shock';
      const rx = 5, ry = shock ? 7.5 : o.expr === 'angry' ? 5.6 : 6.8;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, ey, rx, ry, 0, 0, TAU); ctx.fill();
      const oy = o.lookUp ? -2.2 : 0;
      const ir = shock ? 3 : 4.3;
      if (o.expr === 'glow') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, ey, 1, cx, ey, 16);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; circle(cx, ey, 16 + Math.sin(t * 8) * 2);
        ctx.restore();
      }
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, ey, rx, ry, 0, 0, TAU); ctx.clip();
      const ig = ctx.createLinearGradient(0, ey - ir * 1.4 + oy, 0, ey + ir * 1.4 + oy);
      ig.addColorStop(0, shade(col, -0.55)); ig.addColorStop(0.55, col); ig.addColorStop(1, shade(col, 0.45));
      ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(cx, ey + oy + 0.5, ir, ir * 1.35, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = shade(col, -0.7); ctx.beginPath(); ctx.ellipse(cx, ey + oy, ir * 0.42, ir * 0.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(40,20,40,0.25)'; ctx.fillRect(cx - 6, ey - ry, 12, 2.5);
      ctx.restore();
      ctx.fillStyle = '#ffffff'; circle(cx - 1.6, ey - 2.4 + oy, shock ? 1.1 : 1.6); circle(cx + 1.8, ey + 2.6 + oy, 0.8);
      // pestañas
      ctx.strokeStyle = '#2a1820'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(cx, ey + 0.5, rx + 0.4, ry + 0.4, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.lineWidth = 1.4; line(cx + sd * 5.2, ey - 3, cx + sd * 7.5, ey - 5.5);
      ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(cx, ey, rx, ry, 0, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke();
    }
    // cejas
    ctx.strokeStyle = shade(o.hair, -0.2); ctx.lineWidth = 1.2;
    const by = ey - 11 - (o.expr === 'shock' ? 2 : 0);
    if (o.expr === 'angry') { ctx.lineWidth = 2; line(cx - sd * 5, by - 1.5, cx + sd * 3, by + 3); }
    else if (o.expr === 'sad') { ctx.lineWidth = 1.4; line(cx - sd * 4, by + 1, cx + sd * 3, by - 2.5); }
    else {
      const tilt = o.expr === 'pain' ? -2.5 : o.expr === 'shock' ? 1 : 0;
      line(cx - sd * 4, by + tilt, cx + sd * 3, by - 0.5);
    }
    if (o.expr === 'sad' && sd === 1) { ctx.fillStyle = 'rgba(150,210,255,0.85)'; ctx.beginPath(); ctx.ellipse(cx + 2, ey + 9 + (t * 8 % 8), 1.4, 2.4, 0, 0, TAU); ctx.fill(); }
  });
  // nariz y boca
  ctx.strokeStyle = 'rgba(160,90,90,0.5)'; ctx.lineWidth = 1; line(0.5, hy + 7, -0.5, hy + 8.5);
  ctx.strokeStyle = '#8a3a4a'; ctx.lineWidth = 1.3;
  if (o.expr === 'shock') { ctx.fillStyle = '#8a3a4a'; ctx.beginPath(); ctx.ellipse(0, hy + 13, 2.4, 3.2, 0, 0, TAU); ctx.fill(); }
  else if (o.expr === 'pain') { ctx.beginPath(); ctx.moveTo(-4, hy + 13); ctx.lineTo(-1.5, hy + 11.5); ctx.lineTo(1, hy + 13); ctx.lineTo(3.5, hy + 11.5); ctx.stroke(); }
  else if (o.expr === 'tired' || o.expr === 'glow') line(-2.5, hy + 12.5, 2.5, hy + 12.5);
  else if (o.expr === 'happy') { ctx.fillStyle = '#8a3a4a'; ctx.beginPath(); ctx.arc(0, hy + 10, 3.6, 0, Math.PI); ctx.fill(); }
  else if (o.expr === 'sad' || o.expr === 'angry') { ctx.beginPath(); ctx.arc(0, hy + 14.5, 3, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
  else { ctx.beginPath(); ctx.arc(0, hy + 10.5, 2.8, 0.35, Math.PI - 0.35); ctx.stroke(); }
  // ---- Flequillo con mechones en punta y brillo
  ctx.fillStyle = hairGrad(hy - 26, hy);
  {
    const tips = o.short ? [[16, -9], [8, -7], [0, -8], [-8, -7], [-16, -9]] : [[17, 1], [10, -1], [3, 1], [-4, -2], [-11, 0], [-17, 2]];
    ctx.beginPath();
    ctx.moveTo(-19.5, hy + (o.short ? -6 : 4));
    ctx.bezierCurveTo(-23, hy - 31, 23, hy - 31, 19.5, hy + (o.short ? -6 : 4));
    for (let i = 0; i < tips.length; i++) {
      const [tx, ty] = tips[i];
      const nx = i + 1 < tips.length ? tips[i + 1][0] : -19.5;
      ctx.quadraticCurveTo(tx + 2, hy - 6, tx, hy + ty);
      ctx.quadraticCurveTo(tx - 1, hy - 8, (tx + nx) / 2, hy - 11);
    }
    ctx.closePath(); ctx.fill();
  }
  if (o.long || o.twin) {
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 15, hy - 12);
      ctx.quadraticCurveTo(sd * 23, hy + 6, sd * 20, hy + (o.long ? 28 : 14));
      ctx.quadraticCurveTo(sd * 17, hy + 6, sd * 12, hy - 8); ctx.fill();
    }
  }
  // brillo del pelo
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, hy - 4, 16, Math.PI * 1.2, Math.PI * 1.45); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, hy - 4, 16, Math.PI * 1.55, Math.PI * 1.75); ctx.stroke();
  if (o.flower) { drawBlossom(15, hy - 17, 5.5, '#ffffff'); drawBlossom(-17, hy - 11, 4, '#ff6fae'); }
  if (o.orn === 'snowflake') drawFlake(14, hy - 16, 6, '#ffffff', 1.6);
  if (o.orn === 'silver') { ctx.fillStyle = '#e8eef8'; ctx.fillRect(13, hy - 22, 3, 12); ctx.fillRect(10, hy - 14, 9, 2.5); ctx.fillRect(14, hy - 10, 1.5, 8); }
  // ---- Brazos / manos
  if (o.plush) {
    ctx.fillStyle = '#b07a50'; circle(0, -22, 14); circle(-10, -34, 5); circle(10, -34, 5);
    ctx.fillStyle = '#e8c8a8'; circle(0, -19, 6);
    ctx.fillStyle = '#2a1a10'; circle(-5, -25, 1.6); circle(5, -25, 1.6); circle(0, -20, 1.6);
    ctx.fillStyle = o.skin; circle(-14, -16, 5); circle(14, -16, 5);
  } else if (o.write) {
    ctx.fillStyle = o.skin; circle(-18, -4, 5);
    const wx = 14 + Math.sin(t * 9) * 5, wy = -4 + Math.cos(t * 13) * 1.5;
    circle(wx, wy, 5);
    ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 2.5; line(wx + 2, wy, wx + 8, wy - 10);
  } else if (!o.noHands) {
    ctx.fillStyle = o.skin; circle(-22, -4, 5); circle(22, -4, 5);
    if (o.spoon) { ctx.strokeStyle = '#d8d8e8'; ctx.lineWidth = 2; line(22, -4, 30, -18); ctx.fillStyle = '#d8d8e8'; ctx.beginPath(); ctx.ellipse(31, -20, 2.5, 3.5, 0.5, 0, TAU); ctx.fill(); }
  }
  if (o.marks) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const k = o.marks;
    const spots = [[-22, -20], [-20, -36], [22, -22], [21, -38], [-23, -8], [23, -9]];
    spots.forEach(([mx, my], i) => { if (i < k * spots.length) drawBlossom(mx, my, 3.4 + Math.sin(t * 6 + i) * 0.5, '#ff6fd0'); });
    ctx.restore();
  }
  ctx.restore();
}

// Sombra del demonio que sale de la hojita del techo
function drawDemonShadow(t) {
  const a = clamp(t / 1.5, 0, 1);
  ctx.save();
  ctx.globalAlpha = a * 0.85;
  // humo que baja desde la hoja
  ctx.fillStyle = '#12020a';
  ctx.beginPath(); ctx.moveTo(545, 60); ctx.quadraticCurveTo(470 + Math.sin(t * 2) * 10, 120, 480, 170); ctx.lineTo(520, 170); ctx.quadraticCurveTo(560, 110, 575, 60); ctx.fill();
  // cuerpo y cabeza
  const by = 150 + Math.sin(t * 1.5) * 4;
  const g = ctx.createRadialGradient(480, by, 10, 480, by, 170);
  g.addColorStop(0, 'rgba(40,0,20,0.95)'); g.addColorStop(0.7, 'rgba(25,0,15,0.8)'); g.addColorStop(1, 'rgba(20,0,10,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(480, by + 10, 170, 120, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a0410';
  ctx.beginPath(); ctx.ellipse(480, by - 40, 48, 44, 0, 0, TAU); ctx.fill();
  // cuernos
  ctx.beginPath(); ctx.moveTo(450, by - 70); ctx.quadraticCurveTo(420, by - 120, 440, by - 140); ctx.quadraticCurveTo(445, by - 105, 468, by - 80); ctx.fill();
  ctx.beginPath(); ctx.moveTo(510, by - 70); ctx.quadraticCurveTo(540, by - 120, 520, by - 140); ctx.quadraticCurveTo(515, by - 105, 492, by - 80); ctx.fill();
  // garras sobre Sakura
  ctx.strokeStyle = '#1a0410'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const hx = 480 + sd * (70 + Math.sin(t * 3) * 6), hy = 215 + Math.cos(t * 3) * 6;
    line(480 + sd * 60, by, hx, hy);
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) line(hx, hy, hx + sd * i * 8 - sd * 4, hy + 22);
    ctx.lineWidth = 14;
  }
  // ojos rojos
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = 'lighter';
  for (const ex of [462, 498]) {
    const eg = ctx.createRadialGradient(ex, by - 42, 1, ex, by - 42, 22);
    eg.addColorStop(0, 'rgba(255,40,40,0.9)'); eg.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = eg; circle(ex, by - 42, 22);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff3030'; ctx.fillRect(452, by - 44, 18, 4); ctx.fillRect(490, by - 44, 18, 4);
  // sonrisa
  ctx.strokeStyle = '#ff6060'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(480, by - 28, 16, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}

function introPetals(t, n = 30, cols = ['#ffb3d6', '#ffd6ea', '#ff8fc4']) {
  for (let i = 0; i < n; i++) {
    const x = (i * 137 + t * (30 + (i % 5) * 8)) % (W + 40) - 20;
    const y = (i * 71 + t * (40 + (i % 7) * 6)) % (H + 40) - 20;
    ctx.fillStyle = cols[i % cols.length];
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
    ctx.beginPath(); ctx.ellipse(0, 0, 3.5, 1.8, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
}

function drawLeaf(x, y, s, t, glow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (glow > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 60);
    g.addColorStop(0, `rgba(120,255,140,${0.55 * glow})`); g.addColorStop(1, 'rgba(60,255,120,0)');
    ctx.fillStyle = g; circle(0, 0, 60);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.rotate(Math.PI / 2 + Math.sin(t * 1.5) * 0.08);
  ctx.fillStyle = glow > 0 ? '#5dff8a' : '#2e7a40';
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, -10, 16, 0); ctx.quadraticCurveTo(0, 10, -14, 0); ctx.fill();
  ctx.strokeStyle = glow > 0 ? '#d8ffd8' : '#1a4a24'; ctx.lineWidth = 1;
  line(-14, 0, 16, 0);
  for (let i = -1; i <= 1; i++) { line(i * 6, 0, i * 6 + 4, -5); line(i * 6, 0, i * 6 + 4, 5); }
  ctx.restore();
}

function drawBloodDrop(x, y, r, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 3);
  g.addColorStop(0, 'rgba(255,60,90,0.6)'); g.addColorStop(1, 'rgba(255,0,60,0)');
  ctx.fillStyle = g; circle(x, y, r * 3);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#e0143c';
  ctx.beginPath(); ctx.moveTo(x, y - r * 1.8); ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.8); ctx.fill();
  ctx.fillStyle = '#fff6a0';
  for (let i = 0; i < 4; i++) {
    const a = t * 3 + i * 1.6, sx = x + Math.cos(a) * r * 0.45, sy = y - r * 0.2 + Math.sin(a * 1.3) * r * 0.5;
    const ss = (0.5 + Math.abs(Math.sin(t * 6 + i))) * r * 0.18;
    ctx.beginPath(); ctx.moveTo(sx, sy - ss * 2); ctx.lineTo(sx + ss * 0.5, sy); ctx.lineTo(sx, sy + ss * 2); ctx.lineTo(sx - ss * 0.5, sy); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx - ss * 2, sy); ctx.lineTo(sx, sy + ss * 0.5); ctx.lineTo(sx + ss * 2, sy); ctx.lineTo(sx, sy - ss * 0.5); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawHand(x, y, s, t, cut, burn) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.fillStyle = '#e84d8f'; ctx.fillRect(-40, 30, 80, 120);
  ctx.strokeStyle = '#f8dfcf'; ctx.fillStyle = '#f8dfcf';
  ctx.beginPath(); ctx.ellipse(0, 20, 34, 30, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 15;
  line(-22, 4, -26, -32); line(-6, -2, -6, -52); line(10, -2, 14, -46); line(24, 6, 30, -26);
  ctx.lineWidth = 16; line(-30, 26, -52, 6);
  if (cut) {
    ctx.strokeStyle = '#d0203a'; ctx.lineWidth = 1.8;
    line(-10, -36, -2, -40);
  }
  if (burn > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(-6, -38, 2, -6, -38, 140 * burn + 10);
    g.addColorStop(0, `rgba(255,90,170,${0.8 * Math.min(1, burn * 1.5)})`); g.addColorStop(1, 'rgba(255,60,140,0)');
    ctx.fillStyle = g; circle(-6, -38, 140 * burn + 10);
    ctx.strokeStyle = `rgba(255,120,200,${Math.min(1, burn * 1.5)})`; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const len = burn * 120;
      ctx.beginPath(); ctx.moveTo(-6, -38);
      let px = -6, py = -38;
      for (let k = 1; k <= 5; k++) { px += Math.sin(i * 2.3 + k) * 8; py += len / 5; ctx.lineTo(px + (i - 2.5) * k * 2.5, py); }
      ctx.stroke();
    }
    const marks = [[-20, 40], [18, 60], [-6, 90], [12, 120], [-24, 110]];
    marks.forEach(([mx, my], i) => { if (burn > 0.25 + i * 0.12) drawBlossom(mx, my, 6 + Math.sin(t * 6 + i), '#ff6fd0'); });
    ctx.restore();
  }
  ctx.restore();
}

function roomBg(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#4a1c3a'); g.addColorStop(1, '#22101e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // ventana
  ctx.fillStyle = '#2a1020'; ctx.fillRect(620, 70, 230, 180);
  const wg = ctx.createLinearGradient(0, 80, 0, 240);
  wg.addColorStop(0, '#1a1040'); wg.addColorStop(1, '#6a2a60');
  ctx.fillStyle = wg; ctx.fillRect(630, 80, 210, 160);
  ctx.fillStyle = '#ffe2a8'; circle(790, 120, 18);
  ctx.strokeStyle = '#1a0a14'; ctx.lineWidth = 4; line(735, 80, 735, 240); line(630, 160, 840, 160);
  ctx.strokeStyle = '#2a1018'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(630, 110); ctx.quadraticCurveTo(700, 130, 760, 200); ctx.stroke();
  for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#ffb3d6' : '#ff8fc4'; circle(640 + i * 9, 112 + i * 6 + Math.sin(i) * 6, 5); }
  // flor de neón
  const fl = 0.75 + Math.sin(t * 9) * 0.05 + (Math.sin(t * 23) > 0.97 ? -0.4 : 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ng = ctx.createRadialGradient(200, 140, 5, 200, 140, 110);
  ng.addColorStop(0, `rgba(255,100,200,${0.4 * fl})`); ng.addColorStop(1, 'rgba(255,100,200,0)');
  ctx.fillStyle = ng; circle(200, 140, 110);
  ctx.strokeStyle = `rgba(255,170,230,${fl})`; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; ctx.beginPath(); ctx.arc(200 + Math.cos(a) * 22, 140 + Math.sin(a) * 22, 17, 0, TAU); ctx.stroke(); }
  ctx.restore();
  // lucecitas
  for (let i = 0; i < 24; i++) {
    const x = 20 + i * 40, y = 26 + Math.sin(i * 0.6) * 10;
    ctx.fillStyle = `rgba(255,200,230,${0.5 + Math.sin(t * 3 + i) * 0.4})`; circle(x, y, 3);
  }
  // estandarte
  ctx.fillStyle = '#b8285a'; ctx.fillRect(400, 60, 60, 170);
  ctx.fillStyle = '#ffe9f3'; ctx.font = `800 40px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('桜', 430, 110); ctx.font = `800 22px ${FONT}`; ctx.fillText('花', 430, 160); ctx.fillText('夢', 430, 195);
  // suelo
  ctx.fillStyle = '#2a1222'; ctx.fillRect(0, 430, W, H - 430);
}

function diningBg(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3a2418'); g.addColorStop(1, '#1c100a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,220,170,0.12)'; ctx.lineWidth = 2;
  for (let x = 40; x < W; x += 120) { ctx.strokeRect(x, 80, 100, 220); line(x + 50, 80, x + 50, 300); line(x, 190, x + 100, 190); }
  ctx.fillStyle = '#1a0e08'; ctx.fillRect(0, 0, W, 40);
  ctx.strokeStyle = '#2a180e'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) line(x, 0, x, 40);
  // lámpara
  ctx.strokeStyle = '#1a0e08'; line(330, 40, 330, 90);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const lg = ctx.createRadialGradient(330, 110, 5, 330, 110, 260);
  lg.addColorStop(0, 'rgba(255,200,120,0.45)'); lg.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = lg; circle(330, 110, 260);
  ctx.restore();
  ctx.fillStyle = '#e8b070'; ctx.beginPath(); ctx.moveTo(310, 90); ctx.lineTo(350, 90); ctx.lineTo(362, 118); ctx.lineTo(298, 118); ctx.closePath(); ctx.fill();
}

function dinnerTable(t) {
  ctx.fillStyle = '#5a3420'; ctx.fillRect(150, 375, 660, 170);
  ctx.fillStyle = '#f5efe6'; ctx.fillRect(140, 360, 680, 40);
  ctx.fillStyle = '#ff8fc4'; ctx.fillRect(140, 396, 680, 5);
  for (const px of [240, 360, 480, 600, 720]) {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(px, 372, 34, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8a050'; ctx.beginPath(); ctx.ellipse(px, 369, 20, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let k = 0; k < 2; k++) { ctx.globalAlpha = 0.25 + Math.sin(t * 2 + px + k) * 0.15; ctx.fillRect(px - 6 + k * 10, 330 - ((t * 20 + k * 20 + px) % 30), 2, 10); }
    ctx.globalAlpha = 1;
  }
}

const SCENES = {
  // Recuadro del cómic dibujado por las autoras, con movimiento lento de cámara
  panel(t, shot) {
    ctx.fillStyle = '#0a0510'; ctx.fillRect(0, 0, W, H);
    const im = IMG[shot.img];
    if (!imgReady(im)) return;
    // focus: [x, y, w, h] en fracciones de la imagen = acercar a una parte del dibujo
    const f = shot.focus || [0, 0, 1, 1];
    const sx = f[0] * im.naturalWidth, sy = f[1] * im.naturalHeight;
    const iw = f[2] * im.naturalWidth, ih = f[3] * im.naturalHeight;
    const cs = Math.max(W / iw, H / ih) * 1.15;
    if (!im._small) {
      const c = document.createElement('canvas'); c.width = 24; c.height = Math.round(24 * ih / iw);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      im._small = c;
    }
    ctx.save();
    ctx.globalAlpha = 0.4; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im._small, f[0] * im._small.width, f[1] * im._small.height, f[2] * im._small.width, f[3] * im._small.height,
      W / 2 - iw * cs / 2, H / 2 - ih * cs / 2, iw * cs, ih * cs);
    ctx.restore();
    const z = 1 + t * 0.015;
    const sc = Math.min((W - 120) / iw, (H - 90) / ih) * z;
    ctx.save();
    ctx.translate(W / 2, H / 2 + 6);
    if (shot.shake) ctx.translate(Math.sin(t * 47) * 3, Math.cos(t * 39) * 3);
    ctx.rotate(Math.sin(t * 0.4) * 0.006 + (shot.tilt || 0));
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-iw * sc / 2 + 8, -ih * sc / 2 + 10, iw * sc, ih * sc);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-iw * sc / 2 - 6, -ih * sc / 2 - 6, iw * sc + 12, ih * sc + 12);
    ctx.drawImage(im, sx, sy, iw, ih, -iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc);
    if (shot.glow) { // brillo rosado que late (la hoja de la tarea)
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,80,160,${0.12 + Math.sin(t * 4) * 0.1})`;
      ctx.fillRect(-iw * sc / 2, -ih * sc / 2, iw * sc, ih * sc);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    introPetals(t, 16);
    if (shot.tint) { ctx.fillStyle = shot.tint; ctx.fillRect(0, 0, W, H); }
    const dur = shot.dur || 6;
    if (shot.fade === 'out') { // se pone todo oscuro (desmayo)
      const k = clamp((t - 1) / (dur - 2.5), 0, 1);
      ctx.fillStyle = `rgba(0,0,0,${k * 0.92})`; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(120,0,40,${Math.max(0, Math.sin(t * 6)) * 0.18 * (1 - k)})`; ctx.fillRect(0, 0, W, H);
    } else if (shot.fade === 'in') { // abre los ojos poco a poco (parpadeo)
      const o = clamp(t / 3.5, 0, 1) * (1 - Math.max(0, Math.sin(t * 3)) * 0.25 * clamp(2.5 - t * 0.5, 0, 1));
      const hh = (H / 2) * (1 - o);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, hh); ctx.fillRect(0, H - hh, W, hh);
      ctx.fillStyle = `rgba(0,0,0,${0.5 * (1 - o)})`; ctx.fillRect(0, 0, W, H);
    }
  },
  title(t) {
    ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, W, H);
    introPetals(t, 40);
    const a = clamp(t / 1, 0, 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    drawBlossom(W / 2 - 250, H / 2 - 30, 16, '#ff8fc4'); drawBlossom(W / 2 + 250, H / 2 - 30, 16, '#ff8fc4');
    ctx.font = `800 64px ${FONT}`;
    strokeText('SAKURA', W / 2, H / 2 - 40, '#ffd6ea', 'rgba(80,0,40,0.9)', 8);
    ctx.font = `700 30px ${FONT}`;
    strokeText('La Sangre del Demonio', W / 2, H / 2 + 20, '#ff6fae', 'rgba(0,0,0,0.9)', 6);
    ctx.globalAlpha = 1;
  },
  black(t, shot) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  },
  room(t) {
    roomBg(t);
    drawPerson(480, 400, 2.1, { ...SAKURA_LOOK, write: true, expr: t > 3.4 ? 'tired' : 'normal' }, t);
    // escritorio con cuadernos y lápices
    ctx.fillStyle = '#e8c8d8'; ctx.fillRect(220, 390, 520, 24);
    ctx.fillStyle = '#c8a0b8'; ctx.fillRect(240, 414, 18, 120); ctx.fillRect(702, 414, 18, 120);
    const books = [[270, 372, 70, 18, '#7ad0ff', -0.1], [350, 378, 90, 12, '#ffffff', 0.05], [500, 376, 100, 14, '#fff3b0', -0.04], [620, 370, 60, 20, '#b0ffcf', 0.12]];
    for (const [bx, by, bw, bh, c, r] of books) { ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.rotate(r); ctx.fillStyle = c; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.restore(); }
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    [['#ff6fae', 300, 395, 340, 388], ['#ffcf4a', 600, 392, 650, 396], ['#7ad0ff', 460, 396, 490, 389], ['#b07aff', 680, 388, 700, 397]].forEach(([c, a, b, d, e]) => { ctx.strokeStyle = c; line(a, b, d, e); });
    ctx.fillStyle = '#ffb3d6'; ctx.fillRect(250, 330, 8, 60); ctx.beginPath(); ctx.moveTo(234, 330); ctx.lineTo(274, 330); ctx.lineTo(262, 308); ctx.lineTo(246, 308); ctx.closePath(); ctx.fill();
  },
  cut(t) {
    roomBg(t);
    ctx.fillStyle = 'rgba(20,5,15,0.55)'; ctx.fillRect(0, 0, W, H);
    // hoja de papel
    ctx.save(); ctx.translate(560, 320); ctx.rotate(-0.12);
    ctx.fillStyle = '#fffaf2'; ctx.fillRect(-150, -190, 300, 380);
    ctx.strokeStyle = 'rgba(120,160,255,0.5)'; ctx.lineWidth = 1;
    for (let y = -160; y < 180; y += 22) line(-140, y, 140, y);
    ctx.fillStyle = '#5a4a6a'; ctx.font = `600 16px ${FONT}`; ctx.textAlign = 'left';
    ['Tarea de lengua', 'Copiar 3 veces...', 'Había una vez una', 'niña que vivía en', 'una casa con...'].forEach((s, i) => ctx.fillText(s, -130, -150 + i * 44));
    drawBlossom(110, 150, 12, '#ff8fc4');
    ctx.restore();
    const slide = clamp(t / 0.7, 0, 1);
    drawHand(lerp(260, 400, easeOut(slide)), 330, 2.2, t, t > 0.7, 0);
    if (t > 0.7) {
      const k = clamp((t - 0.7) / 1.2, 0, 1);
      drawBloodDrop(400 - 6 * 2.2 - 0, 330 - 40 * 2.2 + k * 6, 2.5 + k * 2, t);
    }
    if (t > 0.6 && t < 0.85) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, W, H); }
  },
  dinner(t, shot) {
    diningBg(t);
    const mode = shot.mode || 'eat';
    const look = mode !== 'eat', tr = mode === 'transform';
    const leafGlow = mode === 'eat' ? 0.15 : 0.6 + Math.sin(t * 5) * 0.3;
    drawLeaf(560, 52, 1.4, t, leafGlow);
    if (shot.demon) drawDemonShadow(t);
    const fam = (o, extra) => ({ ...o, lookUp: look && !tr, ...extra });
    drawPerson(240, 372, 1.55, fam(FAMILY.mama, tr ? { expr: 'shock', stand: 6 } : {}), t);
    drawPerson(360, 372, 1.5, fam(FAMILY.mayor, tr ? { expr: 'shock', tremble: true } : {}), t);
    const sk = { ...SAKURA_LOOK, spoon: !tr, lookUp: look && !tr };
    if (tr) {
      const k = clamp(t / 4, 0, 1);
      Object.assign(sk, { float: true, glow: true, marks: k, expr: t < 1.2 ? 'pain' : 'glow' });
    }
    drawPerson(480, 372, 1.6, sk, t);
    drawPerson(600, 372, 1.25, fam(FAMILY.chiquita, tr ? { expr: 'shock', tremble: true } : {}), t);
    drawPerson(720, 372, 1.65, fam(FAMILY.papa, tr ? { expr: 'shock', stand: 30 } : {}), t);
    dinnerTable(t);
    if (tr) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, y = 380 - ((t * 70 + i * 37) % 300);
        ctx.fillStyle = i % 2 ? 'rgba(255,140,210,0.8)' : 'rgba(255,220,240,0.8)';
        circle(480 + Math.sin(a + t * 2) * (40 + i * 2), y, 2 + (i % 3));
      }
      ctx.restore();
      if (t < 0.6) { ctx.fillStyle = `rgba(255,150,210,${0.6 * (1 - t / 0.6)})`; ctx.fillRect(0, 0, W, H); }
    }
  },
  drop(t) {
    diningBg(t);
    ctx.fillStyle = 'rgba(10,4,8,0.45)'; ctx.fillRect(0, 0, W, H);
    drawLeaf(W / 2, 60, 2.6, t, 0.8 + Math.sin(t * 5) * 0.2);
    drawHand(W / 2 + 13, 470, 1.6, t, true, 0);
    const k = clamp((t - 0.6) / 3.95, 0, 1);
    if (t < 4.55) {
      const y = lerp(100, 470 - 40 * 1.6 - 6, k * k * 0.6 + k * 0.4);
      drawBloodDrop(W / 2 + 13 - 6 * 1.6 + 0, y, 9, t);
    } else {
      const s = clamp((t - 4.55) / 0.8, 0, 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,80,150,${1 - s})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(W / 2 + 3, 470 - 64, 10 + s * 90, 0, TAU); ctx.stroke();
      ctx.restore();
      if (t < 4.8) { ctx.fillStyle = 'rgba(255,60,120,0.4)'; ctx.fillRect(0, 0, W, H); }
    }
  },
  burn(t) {
    const k = clamp(t / 6, 0, 1);
    ctx.fillStyle = '#12060c'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(Math.sin(t * 50) * k * 5, Math.cos(t * 43) * k * 4);
    drawHand(W / 2, 360, 2.0, t, true, k);
    ctx.restore();
    const pulse = Math.max(0, Math.sin(t * Math.PI * 2 * 1.1));
    ctx.fillStyle = `rgba(200,0,60,${0.12 + pulse * 0.2 * k})`; ctx.fillRect(0, 0, W, H);
  },
  eyes(t) {
    ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, W, H);
    const im = IMG.kimono;
    if (imgReady(im)) {
      const z = 1 + t * 0.025;
      const sx = 40, sy = 30, sw = 210, sh = 200;
      const dh = H * z, dw = sw / sh * dh;
      const dx = W / 2 - dw / 2, dy = H / 2 - dh / 2 + 30;
      ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
      const map = (px, py) => [dx + (px - sx) / sw * dw, dy + (py - sy) / sh * dh];
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const p1 = map(128, 128), p2 = map(172, 124);
      const glow = 0.5 + Math.sin(t * 5) * 0.25 + clamp(t / 3, 0, 1) * 0.3;
      for (const [[ex, ey], c] of [[p1, '255,80,170'], [p2, '80,160,255']]) {
        const g = ctx.createRadialGradient(ex, ey, 2, ex, ey, 70);
        g.addColorStop(0, `rgba(${c},${glow})`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; circle(ex, ey, 70);
      }
      ctx.restore();
    }
    introPetals(t, 24);
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(30,0,20,0.75)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  },
  faint(t) {
    // La vista de Sakura se nubla y se apaga; luego se oyen las voces de su familia
    const k = clamp(t / 3.5, 0, 1);
    SCENES.dinner(t, { mode: 'transform' });
    ctx.save();
    ctx.globalAlpha = 0.45 * k;
    ctx.translate(Math.sin(t * 2) * 14 * k, 0);
    SCENES.dinner(t, { mode: 'transform' });
    ctx.restore();
    ctx.fillStyle = `rgba(0,0,0,${0.25 + k * 0.75})`; ctx.fillRect(0, 0, W, H);
    // párpados que se cierran
    const lid = easeOut(k) * H / 2;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(W / 2, 0, W * 0.8, lid + 10, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(W / 2, H, W * 0.8, lid + 10, 0, 0, TAU); ctx.fill();
    if (t > 4) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.25 + Math.sin(t * 3) * 0.1;
      for (const [x, c] of [[W * 0.3, '255,200,160'], [W * 0.7, '160,200,255']]) {
        const g = ctx.createRadialGradient(x, H / 2, 5, x, H / 2, 160);
        g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; circle(x, H / 2, 160);
      }
      ctx.restore();
    }
  },
  wake(t) {
    roomBg(t);
    // cama
    ctx.fillStyle = '#d9508f'; ctx.fillRect(180, 360, 600, 120);
    ctx.fillStyle = '#ffb3d6'; ctx.fillRect(180, 350, 600, 24);
    drawPerson(480, 400, 1.9, { ...SAKURA_LOOK, noHands: true, expr: t < 3.2 ? 'tired' : 'normal' }, t);
    ctx.fillStyle = '#ff8fc4'; ctx.fillRect(160, 390, 640, 110);
    for (let i = 0; i < 6; i++) drawBlossom(210 + i * 110, 440 + (i % 2) * 20, 12, '#ffd6ea');
    // signos de interrogación
    if (t > 3.2) {
      ctx.textAlign = 'center'; ctx.font = `800 44px ${FONT}`;
      [[560, 200, 0], [600, 160, 0.6], [400, 180, 1.2]].forEach(([x, y, d]) => {
        if (t > 3.2 + d) { ctx.globalAlpha = clamp((t - 3.2 - d) / 0.4, 0, 1); strokeText('?', x, y + Math.sin(t * 3 + d) * 6, '#ffffff', '#3a2030', 5); }
      });
      ctx.globalAlpha = 1;
    }
    // párpados que se abren
    const k = clamp(t / 2.5, 0, 1), lid = (1 - easeOut(k)) * H / 2;
    if (lid > 1) {
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(W / 2, 0, W * 0.8, lid + 10, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W / 2, H, W * 0.8, lid + 10, 0, 0, TAU); ctx.fill();
    }
  },
  paper(t) {
    roomBg(t);
    ctx.fillStyle = 'rgba(10,4,12,0.55)'; ctx.fillRect(0, 0, W, H);
    // escritorio
    ctx.fillStyle = '#c8a0b8'; ctx.fillRect(0, 360, W, 180);
    // hoja de la tarea
    const glow = clamp(t / 2, 0, 1) * (0.6 + Math.sin(t * 4) * 0.3);
    ctx.save(); ctx.translate(W / 2, 300); ctx.rotate(-0.06);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 300);
    g.addColorStop(0, `rgba(255,90,150,${0.55 * glow})`); g.addColorStop(1, 'rgba(255,60,120,0)');
    ctx.fillStyle = g; circle(0, 0, 300);
    ctx.restore();
    ctx.fillStyle = '#fffaf2'; ctx.fillRect(-170, -200, 340, 400);
    ctx.strokeStyle = 'rgba(120,160,255,0.5)'; ctx.lineWidth = 1;
    for (let y = -170; y < 190; y += 24) line(-160, y, 160, y);
    ctx.fillStyle = '#5a4a6a'; ctx.font = `600 18px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ['Tarea de lengua', 'Copiar 3 veces...', 'Había una vez una', 'niña que vivía en', 'una casa con...'].forEach((s2, i) => ctx.fillText(s2, -150, -160 + i * 48));
    // manchita de sangre en el borde, brillando
    drawBloodDrop(150, -120, 5 + glow * 3, t);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,120,180,${glow})`; ctx.lineWidth = 3;
    ctx.strokeRect(-170, -200, 340, 400);
    for (let i = 0; i < 12; i++) {
      const a = t * 0.8 + i * 0.52, rr = 190 + Math.sin(t * 3 + i) * 20;
      ctx.fillStyle = `rgba(255,220,240,${glow * 0.8})`; circle(Math.cos(a) * rr, Math.sin(a) * rr * 1.1, 2.5);
    }
    ctx.restore();
    ctx.restore();
  },
  leaf(t) {
    ctx.fillStyle = '#1a0e08'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#2a180e'; ctx.lineWidth = 3;
    for (let x = 0; x < W; x += 90) line(x, 0, x, H);
    const g = 0.5 + Math.sin(t * 4) * 0.4 + clamp(t / 4, 0, 1) * 0.4;
    drawLeaf(W / 2, H / 2 - 40, 5, t, g);
    const k = clamp((t - 2) / 3, 0, 1);
    if (k > 0) drawBloodDrop(W / 2, H / 2 + 40 + k * 10, 4 + k * 6, t);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 0, W, H);
  },
  union(t) {
    ctx.fillStyle = '#07030f'; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2 - 20;
    // luna roja que se rompe
    const crack = clamp((t - 3.6) / 1.2, 0, 1);
    if (crack < 1) {
      ctx.globalAlpha = 1 - crack;
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 130);
      g.addColorStop(0, '#ff6a6a'); g.addColorStop(0.7, '#a3122a'); g.addColorStop(1, 'rgba(120,0,20,0)');
      ctx.fillStyle = g; circle(cx, cy, 130 * (1 + crack * 0.5));
      ctx.globalAlpha = 1;
    }
    const cols = ['255,120,190', '200,210,255', '120,200,255'];
    const k = clamp(t / 3, 0, 1);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 14; j++) {
        const a = t * 3 + i * TAU / 3 - j * 0.07, r = 320 * (1 - easeOut(k)) + 20 - j * 2;
        ctx.fillStyle = `rgba(${cols[i]},${(1 - j / 14) * 0.9})`;
        circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.75, 12 - j * 0.6);
      }
    }
    if (t > 3) {
      const f = clamp((t - 3) / 0.5, 0, 1), fo = clamp((t - 3.5) / 2.5, 0, 1);
      ctx.fillStyle = `rgba(255,250,240,${f * (1 - fo)})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(255,240,250,${1 - fo})`; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, 60 + (t - 3) * 260, 0, TAU); ctx.stroke();
    }
    if (t > 3.8) introPetals(t, 60, ['#ffb3d6', '#ffffff', '#bfe6ff', '#d6dcff']);
  },
  card(t, shot) {
    ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, W, H);
    introPetals(t, 50);
    const a = clamp(t / 1, 0, 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 72px ${FONT}`;
    strokeText(shot.title || '¿CONTINUARÁ...?', W / 2, H / 2 - 20, '#ffd6ea', 'rgba(80,0,40,0.9)', 9);
    if (t > 2) {
      ctx.globalAlpha = clamp((t - 2) / 0.8, 0, 1);
      ctx.font = `700 20px ${FONT}`;
      strokeText(shot.sub || 'Ahora Sakura deberá enfrentarse a los demonios de la noche...', W / 2, H / 2 + 50, '#f2e6ff');
    }
    ctx.globalAlpha = 1;
  },
};

// ---------- Motor de escenas y diálogos ----------
// Reproduce una lista de planos (la intro o los diálogos entre noches).
function playCutscene(shots, onDone, kind = 'story') {
  intro = { shots: shots.map(normalizeShot), shot: 0, t: 0, line: null, shown: 0, exprs: {}, onDone, kind };
  setState('intro');
}
// Permite escribir líneas sin tiempos: ['quién', 'texto', 'gesto']
function normalizeShot(shot) {
  let t = 0.4, out = [];
  for (const l of shot.lines || []) {
    if (typeof l[0] === 'number') { out.push(l); t = l[0] + 1.2 + l[2].length / 20; }
    else { out.push([t, l[0], l[1], l[2]]); t += 1.2 + l[1].length / 20; }
  }
  return { ...shot, lines: out, dur: shot.dur || t + 0.8 };
}
function startIntro() {
  Sound.sfx.select();
  playCutscene(STORY.intro, finishIntro, 'intro');
}
function finishIntro() {
  localStorage.setItem('eclipse_introSeen', '1');
  intro = null;
  openSelect();
}
function endCutscene() {
  const done = intro.onDone;
  intro = null;
  done();
}
function introNext() {
  intro.shot++; intro.t = 0; intro.line = null; intro.shown = 0;
  if (intro.shot >= intro.shots.length) endCutscene();
}
function introLine(shot, t) {
  let cur = null;
  for (const l of shot.lines || []) if (t >= l[0]) cur = l;
  return cur;
}
// Resuelve quién habla: 'heroina' es la cazadora elegida
function whoId(who) { return who === 'heroina' ? charId : who; }
function speakerOf(who) {
  if (who === 'heroina' || CHARS[who]) {
    const c = CHARS[whoId(who)];
    return { name: c.name, color: c.fx.main, pitch: c.voice };
  }
  return STORY.speakers[who] || { name: who, color: '#ffffff', pitch: 400 };
}
function applyLineExpr(ln) {
  const e = ln[3];
  if (!e) return;
  if (typeof e === 'string') intro.exprs[whoId(ln[1])] = e;
  else for (const k in e) intro.exprs[whoId(k)] = e[k];
}
function updateIntro(dt) {
  const I = intro, shot = I.shots[I.shot];
  if (!shot) return endCutscene();
  const prevT = I.t;
  I.t += dt;
  for (const [at, name] of shot.sfx || []) if (I.t >= at && prevT < at && I.t - at < 0.3 && Sound.sfx[name]) Sound.sfx[name]();
  const ln = introLine(shot, I.t);
  if (ln) {
    if (ln !== I.line) { I.line = ln; I.shown = 0; applyLineExpr(ln); }
    const sp = speakerOf(ln[1]);
    const n = Math.min(ln[2].length, Math.floor((I.t - ln[0]) * 32));
    while (I.shown < n) {
      const ch = ln[2][I.shown]; I.shown++;
      if (sp.pitch && !/[\s.,!?¡¿…]/.test(ch) && I.shown % 2) Sound.sfx.voice(sp.pitch);
    }
  }
  if (pressed.pause) return endCutscene();
  if (pressed.confirm || pressed.attack || pressed.jump) return introAdvance();
  if (I.t >= shot.dur) introNext();
}
// ENTER: termina de escribir la línea, pasa a la siguiente o al siguiente plano
function introAdvance() {
  const I = intro, shot = I.shots[I.shot];
  const lines = shot.lines || [];
  const ln = introLine(shot, I.t);
  if (ln) {
    const full = ln[0] + ln[2].length / 32;
    if (I.t < full) { I.t = full + 0.01; I.shown = ln[2].length; return; }
    const nxt = lines[lines.indexOf(ln) + 1];
    if (nxt) { I.t = nxt[0]; return; }
  } else if (lines.length && I.t < lines[0][0]) { I.t = lines[0][0]; return; }
  introNext();
}

// Diálogos antes de cada noche (definidos en STORY.between)
function beginNight(n) {
  const sc = (STORY.between || {})[n];
  if (sc && sc.length) playCutscene(sc, () => startNight(n), 'between');
  else startNight(n);
}

// ---------- Escena de diálogo con personajes y gestos ----------
const EXPR = { normal: 'normal', feliz: 'happy', triste: 'sad', enojada: 'angry', enojado: 'angry', sorpresa: 'shock', cansada: 'tired', cansado: 'tired', dolor: 'pain', brillo: 'glow' };
const POS = { izq: 230, izquierda: 230, centro: 480, der: 730, derecha: 730, izq2: 130, der2: 830 };
const imgCache = {};
function getImg(src) {
  if (!imgCache[src]) { const im = new Image(); im.src = src; imgCache[src] = im; }
  return imgCache[src];
}
function castLook(id) {
  if (id === 'sakura') return SAKURA_LOOK;
  if (id === 'sumiku') return { hair: '#1a1424', hairHi: '#2e2540', long: 72, skin: '#f3dcd0', clothes: '#22336e', eyeL: '#9aa8c8', eyeR: '#9aa8c8', orn: 'snowflake' };
  if (id === 'yuki') return { hair: '#141826', hairHi: '#2f63b8', long: 78, skin: '#f3dcd0', clothes: '#cfe8fa', eyeL: '#4ab0ff', eyeR: '#4ab0ff', orn: 'silver' };
  return FAMILY[id] || { hair: '#444', skin: '#f3d6bd', clothes: '#777', eyeL: '#333', eyeR: '#333', short: true };
}
function drawTalkBg(bg, t) {
  if (!bg || bg === 'negro') { ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, W, H); return; }
  if (bg === 'cuarto') return roomBg(t);
  if (bg === 'comedor') return diningBg(t);
  if (bg === 'amanecer') {
    const sd = skyDawn; skyDawn = 1;
    drawSky(); drawRidge(ridgeFar, PAR.far, '#7a6a8e'); drawRidge(ridgeNear, PAR.near, '#5e4e70'); drawMid(); drawGround();
    skyDawn = sd; return;
  }
  if (bg === 'noche' || bg === 'luna roja') {
    const saveBoss = isBossNight; isBossNight = bg === 'luna roja';
    drawSky(); drawRidge(ridgeFar, PAR.far, '#1b1236'); drawRidge(ridgeNear, PAR.near, '#150d2a'); drawMid(); drawGround();
    isBossNight = saveBoss; return;
  }
  const im = getImg(bg);
  if (imgReady(im)) {
    const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    ctx.drawImage(im, W / 2 - im.naturalWidth * sc / 2, H / 2 - im.naturalHeight * sc / 2, im.naturalWidth * sc, im.naturalHeight * sc);
  } else { ctx.fillStyle = '#120a1e'; ctx.fillRect(0, 0, W, H); }
}
SCENES.talk = (t, shot) => {
  const I = intro;
  drawTalkBg(shot.bg, t);
  const ln = introLine(shot, t);
  const speaking = ln ? whoId(ln[1]) : null;
  const typing = ln && t < ln[0] + ln[2].length / 32;
  for (const c of shot.chars || []) {
    const id = whoId(c.id);
    const x = typeof c.pos === 'number' ? c.pos : (POS[c.pos] ?? 480);
    const exprName = I.exprs[id] || c.expr || 'normal';
    const isSp = speaking === id;
    const hop = isSp && typing ? -Math.abs(Math.sin(t * 9)) * 4 : 0;
    ctx.save();
    ctx.globalAlpha = speaking && !isSp ? 0.8 : 1;
    // 1) Imagen propia (base anime) si existe: STORY.characters[id].images[gesto]
    const imgs = (STORY.characters && STORY.characters[id] && STORY.characters[id].images) || {};
    const src = imgs[exprName] || imgs.normal;
    const im = src && getImg(src);
    // Recuadro de manga con el dibujo original de las autoras: STORY.characters[id].card
    const cardSrc = STORY.characters && STORY.characters[id] && STORY.characters[id].card;
    const cim = !im && cardSrc && getImg(cardSrc);
    if (cim && imgReady(cim)) {
      const h = 330 + (isSp ? 14 : 0), w = h * cim.naturalWidth / cim.naturalHeight;
      const tilt = (x < W / 2 - 50 ? -0.035 : x > W / 2 + 50 ? 0.035 : 0) + Math.sin(t * 0.6 + x) * 0.004;
      ctx.translate(x, H - 75 - h / 2 + hop); ctx.rotate(tilt);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-w / 2 + 8, -h / 2 + 10, w, h);
      ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12);
      ctx.drawImage(cim, -w / 2, -h / 2, w, h);
      if (exprName === 'brillo' || exprName === 'enojada' || exprName === 'dolor') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(${exprName === 'brillo' ? '255,80,170' : '255,40,40'},${0.1 + Math.sin(t * 5) * 0.06})`;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (speaking && !isSp) { ctx.fillStyle = 'rgba(0,0,20,0.4)'; ctx.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); }
      ctx.strokeStyle = '#1a0d1a'; ctx.lineWidth = 3; ctx.strokeRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12);
    } else if (im && imgReady(im)) {
      const h = c.height || 430, w = h * im.naturalWidth / im.naturalHeight;
      ctx.drawImage(im, x - w / 2, H - 60 - h + hop, w, h);
      if (speaking && !isSp) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(0,0,20,0.25)'; ctx.fillRect(x - w / 2, H - 60 - h, w, h); }
    } else if (id === 'akaitsuki') {
      drawBoss({ h: 290, y: H - 100 + hop, emerging: 0, state: exprName === 'enojada' ? 'wind' : 'walk', vx: 0, onGround: true, t, facing: c.facing || (x > W / 2 ? -1 : 1), flash: 0, attack: 'fan' }, x);
    } else {
      // 2) Dibujo hecho con código
      drawPerson(x, H - 70 + hop, 2.7, { ...castLook(id), expr: EXPR[exprName] || exprName, glow: exprName === 'brillo', noHands: true }, t);
    }
    ctx.restore();
  }
};

function drawIntro() {
  const I = intro, shot = I.shots[I.shot];
  if (!shot) return;
  const t = I.t;
  (SCENES[shot.scene] || SCENES.black)(t, shot);
  const fa = Math.max(clamp(1 - t / 0.45, 0, 1), clamp(1 - (shot.dur - t) / 0.45, 0, 1));
  if (fa > 0) { ctx.fillStyle = `rgba(0,0,0,${fa})`; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 30); ctx.fillRect(0, H - 30, W, 30);

  const ln = introLine(shot, t);
  if (ln) {
    const sp = speakerOf(ln[1]);
    const text = ln[2].slice(0, Math.floor((t - ln[0]) * 32));
    ctx.textBaseline = 'middle';
    if (ln[1] === 'narr') {
      if (shot.scene === 'black') {
        ctx.textAlign = 'center'; ctx.font = `700 30px ${FONT}`;
        ctx.fillStyle = '#f2e6ff'; ctx.fillText(text, W / 2, H / 2);
      } else {
        ctx.font = `700 18px ${FONT}`;
        const bw = Math.min(820, ctx.measureText(ln[2]).width + 50), bx = W / 2 - bw / 2;
        const lines2 = ctx.measureText(ln[2]).width > 770 ? 2 : 1;
        // En los recuadros del cómic, la narración va abajo para no tapar los globos
        const cy = shot.bubble ? H - 54 - (24 + lines2 * 24) : 44;
        ctx.fillStyle = 'rgba(255,248,236,0.94)'; ctx.fillRect(bx, cy, bw, 24 + lines2 * 24);
        ctx.strokeStyle = '#3a2030'; ctx.lineWidth = 2; ctx.strokeRect(bx, cy, bw, 24 + lines2 * 24);
        ctx.fillStyle = '#3a2030'; ctx.textAlign = lines2 > 1 ? 'left' : 'center';
        if (lines2 > 1) wrapText(text, bx + 25, cy + 24, bw - 50, 24); else ctx.fillText(text, W / 2, cy + 24);
      }
    } else if (!shot.bubble) {
      const bx = 90, by = H - 140, bw = W - 180, bh = 92;
      ctx.fillStyle = 'rgba(20,8,24,0.88)'; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = sp.color || '#ff8fc4'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
      if (sp.name) {
        ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'left';
        const nw = ctx.measureText(sp.name).width + 30;
        ctx.fillStyle = '#2a1030'; ctx.fillRect(bx + 16, by - 16, nw, 30);
        ctx.strokeStyle = sp.color; ctx.strokeRect(bx + 16, by - 16, nw, 30);
        ctx.fillStyle = sp.color; ctx.fillText(sp.name, bx + 31, by);
      }
      ctx.font = `700 24px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
      wrapText(text, bx + 30, by + 44, bw - 60, 30);
    }
  }
  ctx.font = `600 12px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText(isTouch ? 'Toca: siguiente · ❚❚: saltar' : 'ENTER: siguiente · ESC: saltar', W - 16, H - 14);
}

// ---------------- Bucle principal ----------------
let last = performance.now(), frozen = false;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (frozen) { requestAnimationFrame(frame); return; }
  try { update(dt); render(); }
  catch (err) { console.error(err); }
  for (const k in pressed) delete pressed[k];
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Gancho mínimo para pruebas automatizadas
window.__eclipse = {
  get state() { return state; }, get night() { return night; }, get score() { return score; },
  get player() { return player; }, setChar(id) { charId = id; }, play(shots) { playCutscene(shots, () => setState('title')); }, get enemies() { return enemies; },
  skipNight() { if (state === 'play' && !isBossNight) nightTimer = 0.01; },
  // Simulación rápida para el bot de pruebas
  keys, pressed, get projectiles() { return projectiles; }, get shockwaves() { return shockwaves; },
  get nightTimer() { return nightTimer; }, get boss() { return boss; }, get kills() { return kills; },
  get taken() { return taken; }, get upgradeOptions() { return upgradeOptions; }, get time() { return time; },
  freeze(on) { frozen = on; },
  gotoNight(n) { startNight(n); },
  startFinal() { startFinal(); }, get endless() { return endless; }, get mates() { return mates; },
  setMode(m) { setMode(m); },
  start(id) { charId = id; startGame(); },
  step(n, dt = 1 / 60, brain) {
    for (let i = 0; i < n; i++) {
      if (brain) brain(this);
      update(dt);
      for (const k in pressed) delete pressed[k];
    }
  },
  draw() { render(); },
};
})();
