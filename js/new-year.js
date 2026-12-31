(() => {
'use strict';

// ============================================================
//  Новогодняя заставка: параллакс из трёх планов,
//  салют между планами и снег поверх всего
// ============================================================

const fxMid   = document.getElementById('fx-mid');    // салют: между средним и передним планом
const fxFront = document.getElementById('fx-front');  // снег: поверх всего
const ctxM = fxMid.getContext('2d');
const ctxF = fxFront.getContext('2d');

const clockEl = document.getElementById('flip-clock');
const daysEl = document.getElementById('days');
const congratsEl = document.getElementById('congrats');
const saluteBtn = document.getElementById('salute');

const DPR = Math.min(window.devicePixelRatio || 1, 2);
let W = 0, H = 0;

const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const LIGHT_COLORS = ['#ff5757', '#ffd257', '#6ee7ff', '#7dff8f', '#ff8fe0', '#ffb35c'];

// ---------- параллакс ----------
const lBack  = document.getElementById('l-back');
const lMid   = document.getElementById('l-mid');
const lFront = document.getElementById('l-front');

const SRC_FRONT = { desktop: './assets/new-year/first-plan.png', mobile: './assets/new-year/first-plan-mobile.png' };

const mobileQuery = window.matchMedia('(max-width: 768px), (orientation: portrait)');

function fileName(url) {
  return url.split('/').pop();
}

function applyFrontLayer() {
  const want = mobileQuery.matches ? SRC_FRONT.mobile : SRC_FRONT.desktop;
  if (fileName(lFront.src) !== fileName(want)) lFront.src = want;
  console.log(want, fileName(lFront.src), fileName(want), lFront.src);
}

// срабатывает при пересечении границы 768px и при повороте экрана
mobileQuery.addEventListener('change', applyFrontLayer);
applyFrontLayer(); // начальная установка при загрузке
const slide = document.getElementById('ny');
if (!slide) return;

const K_BACK = 10, K_MID = 22, K_FRONT = 38; // сила сдвига слоёв, px
let tx = 0, ty = 0, px = 0, py = 0;
const parallaxOn = !!(lBack && lMid && lFront);

if (parallaxOn) {
  slide.addEventListener('pointermove', e => {
    tx = e.clientX / W - 0.5;
    ty = e.clientY / H - 0.5;
  });
  slide.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
}

function applyParallax(k) {
  if (!parallaxOn) return;
  px += (tx - px) * Math.min(1, k);
  py += (ty - py) * Math.min(1, k);
  lBack.style.transform =
    `translate3d(${(-px * K_BACK).toFixed(2)}px, ${(-py * K_BACK * 0.6).toFixed(2)}px, 0)`;
  lMid.style.transform = fxMid.style.transform =
    `translate3d(${(-px * K_MID).toFixed(2)}px, ${(-py * K_MID * 0.6).toFixed(2)}px, 0)`;
  lFront.style.transform = fxFront.style.transform =
    `translate3d(${(-px * K_FRONT).toFixed(2)}px, ${(-py * K_FRONT * 0.6).toFixed(2)}px, 0)`;
}

// ---------- состояние сцены ----------
let stars = [], flakes = [];
let rockets = [], sparks = [], flashes = [];
let celebrating = false, realNY = false, celebrateUntil = 0, lastLaunch = 0;
let nextVolley = 0;
let clockPrimed = false;

// ---------- размеры и пересборка ----------
function sizeFx(cv, c) {
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function resize() {
  W = slide.clientWidth;
  H = slide.clientHeight;
  sizeFx(fxMid, ctxM);
  sizeFx(fxFront, ctxF);
  buildScene();
  buildClock();
}

function buildScene() {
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

  // снежинки: спавним с запасом PAR, чтобы при сдвиге параллакса по краям не оставалось пустых полос
  flakes = [];
  const nFlakes = Math.min(240, Math.max(80, Math.round((W * H) / 9000)));
  for (let i = 0; i < nFlakes; i++) {
    flakes.push({
      x: rand(-PAR, W + PAR),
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

// запас по краям для снега (чуть больше максимального сдвига K_FRONT)
const PAR = 70;

// ---------- отрисовка ----------
function drawStars(t) {
  for (const s of stars) {
    const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
    ctxM.globalAlpha = a;
    ctxM.fillStyle = '#dfe8ff';
    ctxM.beginPath();
    ctxM.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctxM.fill();
  }
  ctxM.globalAlpha = 1;
}

function updateAndDrawSnow(t, dt, wind) {
  for (const f of flakes) {
    f.y += f.vy * dt;
    f.x += Math.sin(t * f.freq + f.phase) * f.drift * dt + wind * dt;
    if (f.y > H + 6) { f.y = -6; f.x = rand(-PAR, W + PAR); }
    if (f.x > W + PAR + 6) f.x = -PAR;
    if (f.x < -PAR - 6) f.x = W + PAR;
    ctxF.globalAlpha = f.alpha;
    ctxF.fillStyle = '#ffffff';
    ctxF.beginPath();
    ctxF.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctxF.fill();
  }
  ctxF.globalAlpha = 1;
}

// ---------- салют ----------
function launchRocket() {
  const rise = H * rand(0.48, 0.74);
  const vy = -Math.sqrt(2 * 1000 * (rise + 10));
  rockets.push({
    x: rand(W * 0.1, W * 0.9),
    y: H + 10,
    vx: rand(-30, 30),
    vy,
    px: 0, py: 0,
    hue: rand(0, 360),
  });
  lastLaunch = performance.now();
}

// вспышка в точке взрыва — добавляет «удар» и подсвечивает небо
function addFlash(x, y, hue, power) {
  flashes.push({ x, y, hue, t: 0, life: 0.35, power });
}

// выбор типа залпа с весами
function pickType() {
  const r = Math.random();
  if (r < 0.38) return 'peony';
  if (r < 0.4) return 'ring';
  if (r < 0.68) return 'willow';
  if (r < 0.82) return 'palm';
  return 'crackle';
}

// мини-искры расщепления
function spawnMini(x, y, hue, n, spMin, spMax, lifeMin, lifeMax, white) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const sp = rand(spMin, spMax);
    sparks.push({
      x, y, px: x, py: y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: rand(lifeMin, lifeMax), t: 0,
      hue: hue + rand(-25, 25),
      r: rand(0.9, 3.7),
      grav: 240,
      dragX: 0.6, dragY: 0.72,
      white: !!white,
      crack: true,
      splitAt: 0, splitDone: 1,
      flick: rand(30, 55),
    });
  }
}

function explode(x, y, hue) {
  const type = pickType();
  addFlash(x, y, hue, type === 'palm' || type === 'willow' ? 1.4 : 1);
  const budget = Math.max(0, 1700 - sparks.length);

  if (type === 'peony') {
    const n = Math.min(budget, 90 + ((Math.random() * 50) | 0));
    const twoTone = Math.random() < 0.4; // половина искр вторым цветом
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.06, 0.06);
      const sp = rand(80, 340);
      sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(1.0, 2.2), t: 0,
        hue: twoTone && i % 2 ? hue + 140 + rand(-15, 15) : hue + rand(-22, 22),
        r: rand(1.4, 3),
        grav: 360,
        dragX: 0.45, dragY: 0.65,
        white: false, crack: false,
        splitAt: Math.random() < 0.3 ? rand(0.5, 0.7) : 0,
        splitDone: 0,
        flick: rand(30, 50),
      });
    }
  } else if (type === 'ring') {
    const n = Math.min(budget, 72);
    const sp = rand(230, 280);
    const tilt = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = 1; // скорость по кругу одинаковая, наклон имитируем сжатием по y
      sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.5,
        life: rand(1.2, 1.7), t: 0,
        hue: hue + rand(-10, 10),
        r: rand(1.4, 2.4),
        grav: 300,
        dragX: 0.55, dragY: 0.7,
        white: false, crack: false,
        splitAt: 0, splitDone: 1,
        flick: rand(30, 50),
      });
    }
  } else if (type === 'willow') {
    const n = Math.min(budget, 55);
    const gold = Math.random() < 0.8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.08, 0.08);
      const sp = rand(90, 220);
      sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: rand(2.4, 3.4), t: 0,
        hue: gold ? rand(28, 52) : hue + rand(-15, 15),
        r: rand(1.6, 2.6),
        grav: 150,
        dragX: 0.72, dragY: 0.86,
        white: false, crack: false,
        splitAt: 0, splitDone: 1,
        flick: rand(20, 40),
      });
    }
  } else if (type === 'palm') {
    const n = Math.min(budget, 34);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.1, 0.1);
      const sp = rand(110, 200);
      sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(1.9, 2.6), t: 0,
        hue: hue + rand(-15, 15),
        r: rand(2.6, 4.2),
        grav: 300,
        dragX: 0.5, dragY: 0.68,
        white: false, crack: false,
        splitAt: rand(0.4, 0.5), splitDone: 0,
        flick: rand(25, 45),
      });
    }
  } else { // crackle
    const n = Math.min(budget, 60);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.08, 0.08);
      const sp = rand(130, 300);
      sparks.push({
        x, y, px: x, py: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(0.7, 1.1), t: 0,
        hue: hue + rand(-15, 15),
        r: rand(1.2, 2.2),
        grav: 260,
        dragX: 0.5, dragY: 0.66,
        white: false, crack: true,
        splitAt: 0, splitDone: 0, // трещит на мини-искры в момент смерти
        crackleDeath: true,
        flick: rand(40, 70),
      });
    }
  }
}

function drawFireworks(dt) {
  ctxM.globalCompositeOperation = 'lighter';

  // ракеты
  for (let i = rockets.length - 1; i >= 0; i--) {
    const rk = rockets[i];
    rk.px = rk.x; rk.py = rk.y;
    rk.vy += 1000 * dt;
    rk.x += rk.vx * dt;
    rk.y += rk.vy * dt;

    ctxM.strokeStyle = `hsla(${rk.hue}, 90%, 75%, 0.85)`;
    ctxM.lineWidth = 2.6;
    ctxM.lineCap = 'round';
    ctxM.beginPath();
    ctxM.moveTo(rk.px, rk.py);
    ctxM.lineTo(rk.x, rk.y);
    ctxM.stroke();

    // искры двигателя за ракетой
    if (Math.random() < 0.7) {
      sparks.push({
        x: rk.x, y: rk.y, px: rk.x, py: rk.y,
        vx: rand(-15, 15), vy: rand(10, 50),
        life: rand(0.25, 0.55), t: 0,
        hue: 40, r: rand(0.8, 1.4),
        grav: 120, dragX: 0.7, dragY: 0.8,
        white: true, crack: false,
        splitAt: 0, splitDone: 1,
        flick: 40,
      });
    }

    if (rk.vy > -60) {
      explode(rk.x, rk.y, rk.hue);
      rockets.splice(i, 1);
    }
  }

  // вспышки взрывов
  for (let i = flashes.length - 1; i >= 0; i--) {
    const fl = flashes[i];
    fl.t += dt;
    if (fl.t >= fl.life) { flashes.splice(i, 1); continue; }
    const p = fl.t / fl.life;
    const rr = 30 + 110 * p;
    const g = ctxM.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, rr);
    g.addColorStop(0, `hsla(${fl.hue}, 90%, 80%, ${(1 - p) * 0.5 * fl.power})`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctxM.fillStyle = g;
    ctxM.fillRect(fl.x - rr, fl.y - rr, rr * 2, rr * 2);
  }

  // искры
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.t += dt;
    if (s.t >= s.life) {
      if (s.crackleDeath) spawnMini(s.x, s.y, s.hue, 2 + ((Math.random() * 2) | 0), 40, 120, 0.2, 0.45, true);
      sparks.splice(i, 1);
      continue;
    }

    // расщепление: часть искр на полпути распадается на мини-салют
    if (!s.splitDone && s.splitAt && s.t >= s.life * s.splitAt) {
      s.splitDone = 1;
      s.t = s.life; // родительская искра гаснет
      spawnMini(s.x, s.y, s.hue, 3 + ((Math.random() * 3) | 0), 60, 150, 0.4, 0.9, false);
      continue;
    }

    s.vy += s.grav * dt;
    s.vx *= Math.pow(s.dragX, dt);
    s.vy *= Math.pow(s.dragY, dt);

    s.px = s.x;
    s.py = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    const k = 1 - s.t / s.life;
    const flicker = s.crack
      ? (Math.random() < 0.45 ? 1 : 0.15) // рваное трескучее мерцание
      : 0.75 + 0.25 * Math.sin(s.t * s.flick + s.x);
    ctxM.globalAlpha = Math.max(0, k) * flicker;
    ctxM.strokeStyle = s.white
      ? 'hsla(45, 70%, 88%, 1)'
      : `hsl(${s.hue}, 95%, ${58 + 20 * k}%)`;
    ctxM.lineWidth = Math.max(1, s.r * 1.6);
    ctxM.lineCap = 'round';
    ctxM.beginPath();
    ctxM.moveTo(s.px, s.py);
    ctxM.lineTo(s.x, s.y);
    ctxM.stroke();
  }

  ctxM.globalAlpha = 1;
  ctxM.globalCompositeOperation = 'source-over';

  // график запусков: обычный темп + периодические залпы из трёх ракет
  if (celebrating) {
    const now = performance.now();
    if (now >= nextVolley) {
      for (let i = 0; i < 3; i++) launchRocket();
      nextVolley = now + rand(2400, 3600);
    } else if (now - lastLaunch > rand(320, 750) && rockets.length < 9) {
      launchRocket();
      if (Math.random() < 0.3 && rockets.length < 9) launchRocket();
    }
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
  celebrateUntil = isReal ? Infinity : performance.now() + 25000;
  if (congratsEl) congratsEl.hidden = false;
  slide.classList.add('celebrating');
  lastLaunch = 0;
  nextVolley = performance.now() + 500; // первый залп почти сразу
}

function stopCelebration() {
  celebrating = false;
  if (congratsEl) congratsEl.hidden = true;
  slide.classList.remove('celebrating');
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

  // каждый кадр начинаем с чистых холстов
  ctxM.clearRect(0, 0, W, H);
  ctxF.clearRect(0, 0, W, H);

  drawStars(t);
  drawFireworks(dt);
  updateAndDrawSnow(t, dt, wind);
}

window.addEventListener('resize', resize);
resize();
updateClock();
setInterval(updateClock, 250);
requestAnimationFrame(tick);
})();
