(() => {
'use strict';

// ============================================================
//  Новогодняя заставка: ёлка, подарки, снег, гирлянды,
//  обратный отсчёт и салют с надписью «С новым годом!»
// ============================================================

const slide = document.getElementById('ny');
if (!slide) return;

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const clockEl = document.getElementById('flip-clock');
const daysEl = document.getElementById('days');
const congratsEl = document.getElementById('congrats');
const saluteBtn = document.getElementById('salute');

const DPR = Math.min(window.devicePixelRatio || 1, 2);
let W = 0, H = 0;

const rand = (a, b) => a + Math.random() * (b - a);
const LIGHT_COLORS = ['#ff5757', '#ffd257', '#6ee7ff', '#7dff8f', '#ff8fe0', '#ffb35c'];

// ---------- состояние сцены ----------
let tree = null, gifts = [], airGarlands = [], stars = [], flakes = [], treeLights = [];
let rockets = [], sparks = [];
let celebrating = false, realNY = false, celebrateUntil = 0, lastLaunch = 0;
let clockPrimed = false;

// ---------- размеры и пересборка ----------
function resize() {
  W = slide.clientWidth;
  H = slide.clientHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  buildScene();
  buildClock();
}

function buildScene() {
  const w = Math.min(H * 0.46, W * 0.34);   // полуширина ёлки в основании
  const h = Math.min(H * 0.55, w * 1.55);   // высота ёлки
  tree = { x: W / 2, baseY: H * 0.9, w, h, layers: 4 };

  // огоньки-гирлянда на ёлке
  treeLights = [];
  const segH = h / 4.5;
  for (let i = 0; i < tree.layers; i++) {
    const apexY = tree.baseY - (i + 1) * segH * 1.12;
    const yBot = tree.baseY - i * segH;
    const bw = w * (1 - i * 0.21);
    for (const side of [-1, 1]) {
      [0.32, 0.58, 0.82].forEach((f, k) => {
        treeLights.push({
          x: tree.x + side * bw * f,
          y: apexY + (yBot - apexY) * f,
          color: LIGHT_COLORS[(i * 3 + k + (side > 0 ? 3 : 0)) % LIGHT_COLORS.length],
          phase: Math.random() * Math.PI * 2,
          speed: rand(2, 4.2),
          r: rand(2.4, 3.6),
        });
      });
    }
  }

  // подарки под ёлкой
  gifts = [
    { dx: -w * 0.72, bw: w * 0.34, bh: w * 0.28, box: '#c0392b', ribbon: '#ffd257' },
    { dx: -w * 0.30, bw: w * 0.24, bh: w * 0.20, box: '#2e86de', ribbon: '#ffe066' },
    { dx: w * 0.34,  bw: w * 0.30, bh: w * 0.26, box: '#27ae60', ribbon: '#fff3b0' },
    { dx: w * 0.74,  bw: w * 0.20, bh: w * 0.17, box: '#8e44ad', ribbon: '#f1c40f' },
  ];

  // гирлянды-растяжки в воздухе
  airGarlands = [
    { y0: H * 0.10, dip: H * 0.13, n: Math.max(8, Math.round(W / 90)), lights: [] },
    { y0: H * 0.22, dip: H * 0.11, n: Math.max(6, Math.round(W / 120)), lights: [] },
  ];
  airGarlands.forEach((g, gi) => {
    for (let i = 0; i < g.n; i++) {
      const t = (i + 0.5) / g.n;
      const x = t * W;
      const y = g.y0 + Math.sin(t * Math.PI) * g.dip;
      g.lights.push({
        x, y,
        color: LIGHT_COLORS[(i * 2 + gi) % LIGHT_COLORS.length],
        phase: Math.random() * Math.PI * 2,
        speed: rand(1.6, 3),
        r: rand(2, 3.2),
      });
    }
  });

  // звёзды на небе
  stars = [];
  const nStars = Math.round((W * H) / 16000);
  for (let i = 0; i < nStars; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H * 0.6,
      r: rand(0.5, 1.6),
      phase: Math.random() * Math.PI * 2,
      speed: rand(0.6, 2),
    });
  }

  // снежинки
  flakes = [];
  const nFlakes = Math.min(240, Math.max(80, Math.round((W * H) / 9000)));
  for (let i = 0; i < nFlakes; i++) {
    flakes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: rand(1, 3.4),
      vy: rand(18, 70),
      drift: rand(6, 26),
      phase: Math.random() * Math.PI * 2,
      freq: rand(0.3, 1.1),
      alpha: rand(0.4, 0.95),
    });
  }
}

// ---------- отрисовка ----------
// ---------- луна ----------
const MOON = { x: 0.78, y: 0.14, r: 0.062 }; // позиция и радиус в долях экрана

// «моря» — тёмные пятна на диске (координаты и размеры в долях радиуса)
const MOON_MARIA = [
  { x: -0.32, y: -0.08, rx: 0.34, ry: 0.26, a: 0.20 },
  { x:  0.22, y:  0.12, rx: 0.24, ry: 0.19, a: 0.16 },
  { x: -0.05, y:  0.40, rx: 0.17, ry: 0.12, a: 0.14 },
  { x:  0.42, y: -0.30, rx: 0.12, ry: 0.10, a: 0.12 },
  { x: -0.48, y: -0.38, rx: 0.11, ry: 0.09, a: 0.10 },
];

// кратеры (координаты и радиус в долях радиуса луны)
const MOON_CRATERS = [
  { x: -0.12, y: -0.45, r: 0.10 },
  { x:  0.38, y:  0.28, r: 0.08 },
  { x: -0.55, y:  0.18, r: 0.07 },
  { x:  0.10, y: -0.10, r: 0.06 },
  { x: -0.25, y:  0.55, r: 0.05 },
];

function drawStars(t) {
  for (const s of stars) {
    const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(t) {
  const mx = W * MOON.x, my = H * MOON.y;
  const mr = Math.min(W, H) * MOON.r;
  const pulse = 1 + 0.04 * Math.sin(t * 0.7); // медленное «дыхание» ореола

  // 1. широкий холодный ореол — свечение неба вокруг луны
  let glow = ctx.createRadialGradient(mx, my, mr * 0.7, mx, my, mr * 7 * pulse);
  glow.addColorStop(0, 'rgba(205, 220, 255, 0.17)');
  glow.addColorStop(0.45, 'rgba(185, 205, 250, 0.07)');
  glow.addColorStop(1, 'rgba(185, 205, 250, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 7 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 2. внутренний тёплый ореол
  glow = ctx.createRadialGradient(mx, my, mr * 0.9, mx, my, mr * 3.1 * pulse);
  glow.addColorStop(0, 'rgba(255, 244, 212, 0.34)');
  glow.addColorStop(0.55, 'rgba(255, 240, 205, 0.12)');
  glow.addColorStop(1, 'rgba(255, 240, 205, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(mx, my, mr * 3.1 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 3. диск с объёмным градиентом (свет сверху-слева)
  const disc = ctx.createRadialGradient(mx - mr * 0.28, my - mr * 0.32, mr * 0.1, mx, my, mr * 1.05);
  disc.addColorStop(0, '#fffdf0');
  disc.addColorStop(0.45, '#f6f0d6');
  disc.addColorStop(0.8, '#e6dcb8');
  disc.addColorStop(1, '#cfc49e');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();

  // внутри диска — моря и кратеры (обрезаем по кругу)
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, mr * 0.995, 0, Math.PI * 2);
  ctx.clip();

  for (const m of MOON_MARIA) {
    ctx.fillStyle = 'rgba(148, 148, 128, ' + m.a + ')';
    ctx.beginPath();
    ctx.ellipse(mx + m.x * mr, my + m.y * mr, m.rx * mr, m.ry * mr, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const c of MOON_CRATERS) {
    const cx = mx + c.x * mr, cy = my + c.y * mr, cr = c.r * mr;
    let cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
    cg.addColorStop(0, 'rgba(120, 118, 96, 0.35)');
    cg.addColorStop(0.7, 'rgba(130, 128, 104, 0.15)');
    cg.addColorStop(1, 'rgba(130, 128, 104, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    // светлая кромка кратера сверху-слева
    ctx.strokeStyle = 'rgba(255, 252, 235, 0.32)';
    ctx.lineWidth = Math.max(1, cr * 0.12);
    ctx.beginPath();
    ctx.arc(cx, cy, cr * 0.82, Math.PI * 0.85, Math.PI * 1.75);
    ctx.stroke();
  }

  // лёгкое затемнение к краю диска — объём
  const limb = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr);
  limb.addColorStop(0, 'rgba(0,0,0,0)');
  limb.addColorStop(1, 'rgba(60, 62, 60, 0.22)');
  ctx.fillStyle = limb;
  ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  ctx.restore();

  // 4. тонкий светящийся ободок по краю
  ctx.strokeStyle = 'rgba(255, 250, 225, 0.55)';
  ctx.lineWidth = Math.max(1.5, mr * 0.05);
  ctx.beginPath();
  ctx.arc(mx, my, mr * 1.01, 0, Math.PI * 2);
  ctx.stroke();

  // 5. редкая дымка, проплывающая перед луной
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, mr * 2.2, 0, Math.PI * 2);
  ctx.clip();
  const drift = ((t * 7) % (W + 500)) - 250;
  ctx.fillStyle = 'rgba(170, 190, 225, 0.06)';
  ctx.beginPath();
  ctx.ellipse(drift, my + mr * 0.4, mr * 3.5, mr * 0.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(drift + mr * 1.6, my - mr * 0.25, mr * 2.6, mr * 0.35, 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070b24');
  sky.addColorStop(0.55, '#101a3e');
  sky.addColorStop(1, '#1b2a52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // сначала звёзды, поверх них — луна со свечением
  drawStars(t);
  drawMoon(t);
}

function drawGround() {
  const mounds = [
    { cx: W * 0.18, rx: W * 0.5, ry: H * 0.055 },
    { cx: W * 0.85, rx: W * 0.45, ry: H * 0.045 },
    { cx: W * 0.5,  rx: W * 0.75, ry: H * 0.04 },
  ];
  ctx.fillStyle = '#eef4ff';
  for (const m of mounds) {
    ctx.beginPath();
    ctx.ellipse(m.cx, H * 1.02, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGift(g, i) {
  const x = tree.x + g.dx;
  const yBot = tree.baseY + 2;
  const w = g.bw, h = g.bh;

  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, yBot + 4, w * 0.62, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, yBot - h, 0, yBot);
  grad.addColorStop(0, shade(g.box, 1.15));
  grad.addColorStop(1, shade(g.box, 0.8));
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2, yBot - h, w, h, 4);
  else ctx.rect(x - w / 2, yBot - h, w, h);
  ctx.fill();

  ctx.fillStyle = g.ribbon;
  ctx.fillRect(x - w * 0.09, yBot - h, w * 0.18, h);

  // бант
  ctx.fillStyle = g.ribbon;
  ctx.beginPath();
  ctx.ellipse(x - w * 0.1, yBot - h - w * 0.055, w * 0.11, w * 0.06, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + w * 0.1, yBot - h - w * 0.055, w * 0.11, w * 0.06, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(g.ribbon, 0.85);
  ctx.beginPath();
  ctx.arc(x, yBot - h - w * 0.03, w * 0.04, 0, Math.PI * 2);
  ctx.fill();
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.min(255, Math.round(r * k));
  g = Math.min(255, Math.round(g * k));
  b = Math.min(255, Math.round(b * k));
  return `rgb(${r},${g},${b})`;
}

function drawTree(t) {
  const { x, baseY, w, h, layers } = tree;
  const segH = h / 4.5;

  // ствол
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(x - w * 0.06, baseY - segH * 0.1, w * 0.12, h * 0.09);

  for (let i = 0; i < layers; i++) {
    const apexY = baseY - (i + 1) * segH * 1.12;
    const yBot = baseY - i * segH;
    const bw = w * (1 - i * 0.21);

    const grad = ctx.createLinearGradient(x - bw, yBot, x + bw, yBot);
    grad.addColorStop(0, '#0a5c38');
    grad.addColorStop(0.5, '#158552');
    grad.addColorStop(1, '#0b663f');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, apexY);
    ctx.lineTo(x - bw, yBot);
    ctx.lineTo(x + bw, yBot);
    ctx.closePath();
    ctx.fill();

    // снежок на нижней кромке яруса
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.85)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - bw * 0.92, yBot - segH * 0.06);
    ctx.lineTo(x + bw * 0.92, yBot - segH * 0.06);
    ctx.stroke();
  }

  // мерцающие огоньки
  for (const L of treeLights) {
    const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * L.speed + L.phase));
    ctx.globalAlpha = a * 0.35;
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.arc(L.x, L.y, L.r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // звезда на макушке
  const topY = baseY - h * 0.99;
  const pulse = 1 + 0.12 * Math.sin(t * 2.4);
  drawStar(x, topY - 14, 5, 13 * pulse, 5.5 * pulse, t);
}

function drawStar(cx, cy, spikes, R, r, t) {
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, R * 3.2);
  glow.addColorStop(0, 'rgba(255, 230, 130, 0.5)');
  glow.addColorStop(1, 'rgba(255, 230, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd84d';
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? R : r;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

function drawGarlands(t) {
  for (const g of airGarlands) {
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, g.y0);
    ctx.lineTo(W, g.y0);
    ctx.stroke();
    for (const L of g.lights) {
      const a = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * L.speed + L.phase));
      ctx.globalAlpha = a * 0.3;
      ctx.fillStyle = L.color;
      ctx.beginPath();
      ctx.arc(L.x, L.y, L.r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function updateAndDrawSnow(t, dt, wind) {
  for (const f of flakes) {
    f.y += f.vy * dt;
    f.x += Math.sin(t * f.freq + f.phase) * f.drift * dt + wind * dt;
    if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
    if (f.x > W + 6) f.x = -6;
    if (f.x < -6) f.x = W + 6;
    ctx.globalAlpha = f.alpha;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- салют ----------
function launchRocket() {
  const rise = H * rand(0.42, 0.68);
  const vy = -Math.sqrt(2 * 900 * (rise + 10));
  rockets.push({
    x: rand(W * 0.12, W * 0.88),
    y: H + 10,
    vx: rand(-25, 25),
    vy,
    px: 0, py: 0,
    hue: rand(0, 360),
  });
  lastLaunch = performance.now();
}

function explode(x, y, hue) {
  const n = 60 + ((Math.random() * 40) | 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-0.06, 0.06);
    const sp = rand(60, 290);
    sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rand(1.0, 2.1),
      t: 0,
      hue: hue + rand(-22, 22),
      r: rand(1.4, 3),
    });
  }
}

function drawFireworks(dt) {
  // ракеты
  for (let i = rockets.length - 1; i >= 0; i--) {
    const rk = rockets[i];
    rk.px = rk.x; rk.py = rk.y;
    rk.vy += 900 * dt;
    rk.x += rk.vx * dt;
    rk.y += rk.vy * dt;

    ctx.strokeStyle = `hsla(${rk.hue}, 90%, 75%, 0.85)`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rk.px, rk.py);
    ctx.lineTo(rk.x, rk.y);
    ctx.stroke();

    if (rk.vy > -60) {
      explode(rk.x, rk.y, rk.hue);
      rockets.splice(i, 1);
    }
  }

  // искры
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.t += dt;
    if (s.t >= s.life) { sparks.splice(i, 1); continue; }
    s.vy += 360 * dt;
    s.vx *= Math.pow(0.45, dt);
    s.vy *= Math.pow(0.65, dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    const k = 1 - s.t / s.life;
    const flicker = 0.75 + 0.25 * Math.sin(s.t * 40 + s.x);
    ctx.globalAlpha = Math.max(0, k) * flicker;
    ctx.fillStyle = `hsl(${s.hue}, 95%, ${58 + 20 * k}%)`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (celebrating && performance.now() - lastLaunch > rand(420, 900) && rockets.length < 7) {
    launchRocket();
  }
}

// ---------- flip-clock: таймер из перелистывающихся карточек ----------
const fmt = n => String(n).padStart(2, '0');
const FLIP_MS = 420;
const cards = []; // 6 карточек: чч, чч, мм, мм, сс, сс

function buildClock() {
  if (!clockEl) return;
  clockEl.innerHTML = '';
  cards.length = 0;

  ['hh', 'mm', 'ss'].forEach((unit, gi) => {
    if (gi > 0) {
      const sep = document.createElement('div');
      sep.className = 'colon';
      sep.innerHTML = '<i></i><i></i>';
      clockEl.appendChild(sep);
    }
    for (let p = 0; p < 2; p++) {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.value = '0';
      card.innerHTML =
        '<div class="half top"><span>0</span></div>' +
        '<div class="half bottom"><span>0</span></div>' +
        '<span class="hinge left"></span>' +
        '<span class="hinge right"></span>';
      clockEl.appendChild(card);
      cards.push(card);
    }
  });
}

// установить цифру без анимации (для первичной инициализации)
function setDigitSilent(card, v) {
  card.dataset.value = v;
  card.querySelector('.half.top span').textContent = v;
  card.querySelector('.half.bottom span').textContent = v;
}

// Порядок действий здесь — суть эффекта:
// 1) передняя грань петли получает ВЕРХ СТАРОЙ цифры и накрывает статичный верх;
// 2) только после этого статичный верх меняется на НОВУЮ цифру (смена невидима —
//    он накрыт петлёй);
// 3) нижняя статичная половинка остаётся со СТАРОЙ цифрой до конца анимации;
// 4) петля падает: до 90° зритель видит старый верх (петля) и старый низ —
//    одна цельная СТАРАЯ цифра; после 90° задняя грань петли (низ НОВОЙ цифры)
//    раскрывается на нижнюю половинку — карточка целиком показывает НОВУЮ цифру;
// 5) в конце нижнюю половинку фиксируем на новой цифре и петлю убираем.
function setDigit(card, next) {
  const cur = card.dataset.value;
  if (cur === next) return;
  card.dataset.value = next;

  const topSpan = card.querySelector('.half.top span');
  const botSpan = card.querySelector('.half.bottom span');

  // если предыдущая петля ещё не докрутилась — завершаем её мгновенно
  const oldFold = card.querySelector('.fold');
  if (oldFold) {
    botSpan.textContent = cur;
    oldFold.remove();
  }

  const fold = document.createElement('div');
  fold.className = 'fold';
  fold.innerHTML =
    '<div class="fold-front"><span>' + cur + '</span></div>' +
    '<div class="fold-back"><span>' + next + '</span></div>';
  card.appendChild(fold);

  topSpan.textContent = next; // невидимо: накрыто fold-front со старой цифрой

  void fold.offsetWidth; // фиксируем стартовое состояние, чтобы transition сработал
  fold.classList.add('flipping');

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    botSpan.textContent = next;
    fold.remove();
  };
  fold.addEventListener('transitionend', e => {
    if (e.target === fold) finish();
  });
  setTimeout(finish, FLIP_MS + 150); // страховка, если transitionend не сработает
}

function setAll(h, m, s, silent) {
  const vals = [h[0], h[1], m[0], m[1], s[0], s[1]];
  vals.forEach((v, i) => {
    if (silent) setDigitSilent(cards[i], v);
    else setDigit(cards[i], v);
  });
}

function pluralDays(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дня';
  return 'дней';
}

function updateClock() {
  if (!clockEl || cards.length === 0) return;
  const now = new Date();
  const isJan1 = now.getMonth() === 0 && now.getDate() === 1;
  const ms = isJan1 ? 0 : new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0) - now;

  if (ms <= 0) {
    setAll('00', '00', '00', !clockPrimed);
    clockPrimed = true;
    if (!celebrating) celebrate(true);
    return;
  }
  if (celebrating && realNY) return;

  const d  = Math.floor(ms / 86400000);
  const hh = Math.floor(ms / 3600000) % 24;
  const mm = Math.floor(ms / 60000) % 60;
  const ss = Math.floor(ms / 1000) % 60;

  if (!clockPrimed) {
    setAll(fmt(hh), fmt(mm), fmt(ss), true);
    clockPrimed = true;
  } else {
    setAll(fmt(hh), fmt(mm), fmt(ss), false);
  }

  if (daysEl) {
    if (d > 0) {
      daysEl.hidden = false;
      daysEl.querySelector('.days-num').textContent = d;
      daysEl.querySelector('.days-word').textContent = pluralDays(d);
    } else {
      daysEl.hidden = true;
    }
  }
}

function celebrate(isReal) {
  celebrating = true;
  if (isReal) realNY = true;
  celebrateUntil = isReal ? Infinity : performance.now() + 9000;
  if (congratsEl) congratsEl.hidden = false;
  lastLaunch = 0;
}

function stopCelebration() {
  celebrating = false;
  if (congratsEl) congratsEl.hidden = true;
}

if (saluteBtn) {
  saluteBtn.addEventListener('click', () => celebrate(false));
}

// ---------- главный цикл ----------
let last = performance.now();

function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  requestAnimationFrame(tick);

  if (!slide.classList.contains('active')) return;
  if (celebrating && now > celebrateUntil && !realNY) stopCelebration();

  const t = now / 1000;
  const wind = celebrating ? 26 : 8;

  drawSky(t);
  drawFireworks(dt);
  drawGround();
  gifts.forEach(drawGift);
  drawTree(t);
  drawGarlands(t);
  updateAndDrawSnow(t, dt, wind);
}

window.addEventListener('resize', resize);
resize();
updateClock();
setInterval(updateClock, 250);
requestAnimationFrame(tick);
})();
