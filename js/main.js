(function () {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const overlay = document.querySelector('.nav-overlay');
  const body = document.body;

  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    header?.classList.toggle('menu-open', open);
    overlay?.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Close Menu' : 'Open Menu');
  }

  toggle?.addEventListener('click', () => {
    setMenu(!body.classList.contains('menu-open'));
  });

  overlay?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });

  function onScroll() {
    const scrolled = window.scrollY > 12;
    body.classList.toggle('scrolled', scrolled);
    header?.classList.toggle('is-solid', scrolled || !body.classList.contains('page-home'));
  }

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // About project carousel
  const cards = Array.from(document.querySelectorAll('.project-card'));
  const prevBtn = document.querySelector('.carousel-btn.prev');
  const nextBtn = document.querySelector('.carousel-btn.next');

  if (cards.length && prevBtn && nextBtn) {
    let index = 0;
    const perView = () => (window.matchMedia('(min-width: 900px)').matches ? 2 : 1);

    function render() {
      const count = perView();
      cards.forEach((card, i) => {
        const active = i >= index && i < index + count;
        card.classList.toggle('is-active', active);
      });
    }

    function move(delta) {
      const count = perView();
      const max = Math.max(0, cards.length - count);
      index = (index + delta + max + 1) % (max + 1);
      render();
    }

    prevBtn.addEventListener('click', () => move(-1));
    nextBtn.addEventListener('click', () => move(1));
    window.addEventListener('resize', render);
    render();
  }

  // Contact form placeholder (email wiring later)
  const form = document.querySelector('.contact-form');
  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const note = form.querySelector('.form-note');
    if (note) {
      note.textContent =
        'Thanks — form submission will be wired up next. For now, email us directly once contact is configured.';
    }
  });
})();
