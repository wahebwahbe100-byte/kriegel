const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');

function setMenu(open) {
  mobileNav.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
}

menuToggle.addEventListener('click', () => setMenu(mobileNav.hidden));
mobileNav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !mobileNav.hidden) {
    setMenu(false);
    menuToggle.focus();
  }
});
window.matchMedia('(min-width: 741px)').addEventListener('change', event => {
  if (event.matches) setMenu(false);
});

// Match the reference site's smooth, staggered entrance as each section appears.
(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  if (preference.matches || !('IntersectionObserver' in window)) return;

  const targets = new Set();
  let observer;
  const register = (selector, { direction = '', stagger = 0, columns = 1 } = {}) => {
    document.querySelectorAll(selector).forEach((element, index) => {
      if (targets.has(element) || element.closest('dialog, [hidden]')) return;
      if (element.parentElement?.closest('.motion-item')) return;
      element.classList.add('motion-item');
      const side = typeof direction === 'function' ? direction(element) : direction;
      if (side) element.dataset.motionDirection = side;
      element.style.setProperty('--motion-delay', `${Math.min((index % columns) * stagger, 360)}ms`);
      targets.add(element);
    });
  };
  const reveal = (element, immediate = false) => {
    if (immediate) element.style.setProperty('--motion-delay', '0ms');
    element.classList.add('motion-visible');
    observer?.unobserve(element);
  };
  const revealAll = () => {
    root.classList.remove('motion-ready');
    observer?.disconnect();
    targets.forEach(element => reveal(element, true));
  };

  try {
    // Let hero headings animate with their existing line-by-line entrance.
    register('.section-head', { stagger: 90, columns: 2 });
    register('.service-group, .more-services .service-card', { stagger: 110, columns: 3 });
    register('.project', { stagger: 100, columns: 2 });
    register('.about-visual', { direction: 'left' });
    register('.about-copy', { direction: 'right' });
    register('.process-steps > li', { stagger: 130, columns: 3 });
    register('.faq-intro', { direction: 'left' });
    register('.home-faq .faq-list details, .faq-list details', { stagger: 100, columns: 4 });
    register('.contact-grid > *, .service-contact-inner > *', { stagger: 100, columns: 2 });
    register('.scope-intro', { direction: 'left' });
    register('.scope-list', { direction: 'right' });
    register('.example-grid > img', { direction: 'left' });
    register('.example-grid > div', { direction: 'right' });
    register('.footer-grid > *', { stagger: 80, columns: 3 });

    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) reveal(entry.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -3% 0px' });

    root.classList.add('motion-ready');
    requestAnimationFrame(() => {
      targets.forEach(element => {
        const bounds = element.getBoundingClientRect();
        if (bounds.bottom <= 0) reveal(element, true);
        else if (bounds.top < window.innerHeight) reveal(element);
        else observer.observe(element);
      });
    });
    document.addEventListener('focusin', event => {
      const element = event.target.closest?.('.motion-item');
      if (element) reveal(element, true);
    });
    window.addEventListener('beforeprint', revealAll);
    window.addEventListener('pageshow', event => {
      if (event.persisted) targets.forEach(element => {
        if (element.getBoundingClientRect().top < window.innerHeight) reveal(element, true);
      });
    });
    preference.addEventListener('change', event => { if (event.matches) revealAll(); });
  } catch {
    revealAll();
  }
})();
