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
const nyUI = document.getElementById('ny-ui');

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

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.min(255, Math.round(r * k));
  g = Math.min(255, Math.round(g * k));
  b = Math.min(255, Math.round(b * k));
  return `rgb(${r},${g},${b})`;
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
      px: x,
      py: y,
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

    // запоминаем прошлую позицию до движения
    s.px = s.x;
    s.py = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    const k = 1 - s.t / s.life;
    const flicker = 0.75 + 0.25 * Math.sin(s.t * 40 + s.x);
    ctx.globalAlpha = Math.max(0, k) * flicker;
    ctx.strokeStyle = `hsl(${s.hue}, 95%, ${58 + 20 * k}%)`;
    ctx.lineWidth = Math.max(1, s.r * 1.6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.px, s.py);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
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
  slide.classList.add('celebrating');   // <-- добавить
  lastLaunch = 0;
}

function stopCelebration() {
  celebrating = false;
  if (congratsEl) congratsEl.hidden = true;
  slide.classList.remove('celebrating'); // <-- добавить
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

  // каждый кадр начинаем с чистого холста
  ctx.clearRect(0, 0, W, H);

  drawFireworks(dt);
  updateAndDrawSnow(t, dt, wind);
}


window.addEventListener('resize', resize);
resize();
updateClock();
setInterval(updateClock, 250);
requestAnimationFrame(tick);
})();
