const slides = document.querySelectorAll('.slide');
const dotsBox = document.querySelector('.dots');
let current = 0;

// создаём точки индикатора по числу слайдов (если контейнер есть)
function initUI() {
  if (dotsBox) {
    if(slides.length < 2) return;
    slides.forEach((_, i) => {
      const dot = document.createElement('div');
      dot.classList.add('dot');
      dot.addEventListener('click', () => goTo(i));
      dotsBox.appendChild(dot);
    });
    
    const prevBtn = document.getElementById('prev');
    const nextBtn = document.getElementById('next');

    prevBtn.style.display = "block";
    nextBtn.style.display = "block";

    if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));
    if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') goTo(current + 1);
      if (e.key === 'ArrowLeft')  goTo(current - 1);
    });
  }
}

function goTo(index) {
  current = Math.max(0, Math.min(slides.length - 1, index));
  slides.forEach((s, i) => s.classList.toggle('active', i === current));
  if (dotsBox) {
    dotsBox.querySelectorAll('.dot').forEach((d, i) =>
      d.classList.toggle('active', i === current));
  }
}

initUI();
goTo(0);
