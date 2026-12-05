const carousel = document.querySelector('.showcase');
const panels = Array.from(carousel.querySelectorAll('.hero-panel'));
const topics = Array.from(carousel.querySelectorAll('[data-index]'));
const rotateButton = document.querySelector('#rotation');
const galleryImages = document.querySelector('#gartenbilder');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentSlide = 0;
let rotationEnabled = !motion.matches;
let hovering = false;
let visible = true;
let timer;
let slideChanging = false;
let queuedSlide = null;

function scheduleSlide() {
  window.clearTimeout(timer);
  if (rotationEnabled && visible && !hovering && !document.hidden && !slideChanging) {
    timer = window.setTimeout(() => selectSlide(currentSlide + 1), 8500);
  }
}

function setRotation(enabled) {
  rotationEnabled = enabled;
  rotateButton.classList.toggle('is-paused', !enabled);
  rotateButton.setAttribute('aria-label', enabled ? 'Diashow pausieren' : 'Diashow abspielen');
  rotateButton.title = rotateButton.getAttribute('aria-label');
  scheduleSlide();
}

async function selectSlide(index, manual = false) {
  const nextSlide = (index + panels.length) % panels.length;
  if (manual) setRotation(false);
  if (slideChanging) {
    queuedSlide = { index: nextSlide, manual };
    return;
  }
  if (nextSlide === currentSlide) {
    scheduleSlide();
    return;
  }

  window.clearTimeout(timer);
  slideChanging = true;
  const incoming = panels[nextSlide];
  const outgoing = panels[currentSlide];
  const image = incoming.querySelector('img');
  image.loading = 'eager';
  // Keep the current image fully visible until the next image is decoded.
  try {
    await image.decode();
  } catch {
    if (!image.complete || !image.naturalWidth) {
      finishSlide();
      return;
    }
  }

  outgoing.classList.add('is-leaving');
  currentSlide = nextSlide;
  panels.forEach((panel, i) => {
    const active = currentSlide === i;
    panel.classList.toggle('is-active', active);
    panel.inert = !active;
    panel.setAttribute('aria-hidden', String(!active));
    topics[i].setAttribute('aria-pressed', String(active));
  });
  if (manual) {
    document.querySelector('#slide-status').textContent = panels[currentSlide].getAttribute('aria-label');
  }

  if (motion.matches) {
    finishSlide();
    return;
  }
  let settled = false;
  let settleTimer;
  const settle = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(settleTimer);
    incoming.removeEventListener('transitionend', onTransitionEnd);
    finishSlide();
  };
  const onTransitionEnd = event => {
    if (event.target === incoming && event.propertyName === 'opacity') settle();
  };
  incoming.addEventListener('transitionend', onTransitionEnd);
  settleTimer = window.setTimeout(settle, 1100);
}

function finishSlide() {
  panels.forEach(panel => panel.classList.remove('is-leaving'));
  slideChanging = false;
  if (queuedSlide) {
    const next = queuedSlide;
    queuedSlide = null;
    selectSlide(next.index, next.manual);
  } else {
    scheduleSlide();
  }
}

topics.forEach((button, index) => {
  button.addEventListener('click', () => selectSlide(index, true));
});
carousel.querySelectorAll('[data-slide]').forEach(button => {
  button.addEventListener('click', () => selectSlide(currentSlide + Number(button.dataset.slide), true));
});
rotateButton.addEventListener('click', () => setRotation(!rotationEnabled));
carousel.addEventListener('focusin', event => {
  // Leave the playback control's current action intact when it receives focus.
  if (event.target !== rotateButton) setRotation(false);
});
galleryImages.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') {
    hovering = true;
    scheduleSlide();
  }
});
galleryImages.addEventListener('pointerleave', () => {
  hovering = false;
  scheduleSlide();
});
carousel.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    selectSlide(currentSlide + (event.key === 'ArrowRight' ? 1 : -1), true);
    if (event.target.closest('.gallery-topics')) topics[currentSlide].focus({ preventScroll: true });
    if (event.target.closest('.hero-panel')) panels[currentSlide].querySelector('.photo-action').focus({ preventScroll: true });
  }
});

let touchStart = null;
carousel.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 && !event.target.closest('button,a') ? event.touches[0] : null;
}, { passive: true });
carousel.addEventListener('touchcancel', () => { touchStart = null; });
carousel.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.clientX;
  const dy = event.changedTouches[0].clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.6) {
    selectSlide(currentSlide + (dx < 0 ? 1 : -1), true);
  }
}, { passive: true });
document.addEventListener('visibilitychange', scheduleSlide);
motion.addEventListener('change', event => {
  if (event.matches) setRotation(false);
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    scheduleSlide();
  });
  observer.observe(carousel);
}
carousel.querySelector('.gallery-toolbar').hidden = false;
setRotation(rotationEnabled);
const projects = [
  {
    image: 'assets/terrasse.webp',
    alt: 'Helle Terrassenplatten, ein schmaler Pflasterrand und Trittsteine im angrenzenden Rasen.',
    category: 'Terrassenbau',
    title: 'Eine Terrasse im Grünen',
    description: 'Großformatige, helle Platten fassen den Sitzbereich am Haus ein. Ein schmaler Rand aus dunklem Pflaster trennt die Terrasse vom Rasen. Einzelne Trittsteine führen weiter durch den Garten.'
  },
  {
    image: 'assets/vorgarten.webp',
    alt: 'Gepflasterter Zugang mit Stufen, rosa Blüten und Lavendel vor der Haustür.',
    category: 'Wegebau und Bepflanzung',
    title: 'Ein blühender Empfang',
    description: 'Breite Pflasterstufen führen von der Straße zur Haustür. Lavendel und rosa Blüten begleiten den Weg. Eine niedrige Steineinfassung hält das Beet und die benachbarte Einfahrt voneinander getrennt.'
  }
];
const dialog = document.querySelector('#project-dialog');
const projectImage = document.querySelector('#project-image');
let projectIndex = 0;
let trigger = null;

function displayProject(index) {
  projectIndex = (index + projects.length) % projects.length;
  const project = projects[projectIndex];
  projectImage.src = project.image;
  projectImage.alt = project.alt;
  document.querySelector('#project-category').textContent = project.category;
  document.querySelector('#project-title').textContent = project.title;
  document.querySelector('#project-description').textContent = project.description;
  document.querySelector('#project-counter').textContent = (projectIndex + 1) + ' / ' + projects.length;
}

document.querySelectorAll('[data-project]').forEach(button => {
  button.addEventListener('click', () => {
    trigger = button;
    displayProject(Number(button.dataset.project));
    dialog.showModal();
    document.body.classList.add('dialog-open');
  });
});
document.querySelectorAll('[data-project-step]').forEach(button => {
  button.addEventListener('click', () => displayProject(projectIndex + Number(button.dataset.projectStep)));
});
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    displayProject(projectIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
dialog.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  trigger?.focus({ preventScroll: true });
});
