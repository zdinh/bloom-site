(function () {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const overlay = document.querySelector('.nav-overlay');
  const body = document.body;

  let menuScrollY = 0;

  function setMenu(open) {
    if (open) {
      const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      document.documentElement.style.setProperty('--sbw', `${sbw}px`);
      menuScrollY = window.scrollY;
      body.style.top = `-${menuScrollY}px`;
      body.classList.add('menu-open');
    } else {
      body.classList.remove('menu-open');
      body.style.top = '';
      document.documentElement.style.setProperty('--sbw', '0px');
      window.scrollTo(0, menuScrollY);
    }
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

  // About project carousel — smooth infinite loop (3 across / 1 on mobile)
  const track = document.querySelector('.project-track');
  const viewport = document.querySelector('.project-viewport');
  const prevBtn = document.querySelector('.carousel-btn.prev');
  const nextBtn = document.querySelector('.carousel-btn.next');

  if (track && viewport && prevBtn && nextBtn) {
    const originals = Array.from(track.children);
    if (!originals.length) return;

    const setSize = originals.length;
    const head = document.createDocumentFragment();
    const tail = document.createDocumentFragment();
    originals.forEach((card) => head.appendChild(card.cloneNode(true)));
    originals.forEach((card) => tail.appendChild(card.cloneNode(true)));
    track.insertBefore(head, track.firstChild);
    track.appendChild(tail);

    const cards = Array.from(track.children);
    const GAP = 32;
    let index = setSize; // start on the real middle set
    let cardWidth = 0;
    let animating = false;

    const perView = () => (viewport.clientWidth >= 800 ? 3 : 1);

    function offsetFor(i) {
      return i * (cardWidth + GAP);
    }

    function applyTransform(animate) {
      track.style.transition = animate ? '' : 'none';
      track.style.transform = `translateX(-${offsetFor(index)}px)`;
      if (!animate) {
        void track.offsetWidth;
        track.style.transition = '';
      }
    }

    function equalizeHeights() {
      cards.forEach((card) => {
        card.style.minHeight = '';
      });
      let tallest = 0;
      cards.forEach((card) => {
        tallest = Math.max(tallest, card.offsetHeight);
      });
      cards.forEach((card) => {
        card.style.minHeight = `${tallest}px`;
      });
    }

    function layout() {
      const count = perView();
      cardWidth = (viewport.clientWidth - GAP * (count - 1)) / count;
      cards.forEach((card) => {
        card.style.flex = `0 0 ${cardWidth}px`;
        card.style.width = `${cardWidth}px`;
      });
      track.style.gap = `${GAP}px`;
      equalizeHeights();
      // Keep index inside middle strip after resize
      if (index < setSize || index >= setSize * 2) {
        index = setSize + (index % setSize);
      }
      applyTransform(false);
      animating = false;
    }

    function move(delta) {
      if (animating || !cardWidth) return;
      animating = true;
      index += delta;
      applyTransform(true);
    }

    track.addEventListener('transitionend', (event) => {
      if (event.target !== track || event.propertyName !== 'transform') return;
      // Seamlessly jump back into the middle set when we slide into clones
      if (index >= setSize * 2) {
        index -= setSize;
        applyTransform(false);
      } else if (index < setSize) {
        index += setSize;
        applyTransform(false);
      }
      animating = false;
    });

    prevBtn.addEventListener('click', () => move(-1));
    nextBtn.addEventListener('click', () => move(1));
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    requestAnimationFrame(layout);
  }

  // Contact form → Formspree
  const form = document.querySelector('.contact-form');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const note = document.querySelector('.contact-submit .form-note');
    const button = document.querySelector('.contact-submit button[type="submit"]');
    if (!form.action.includes('/f/') || form.action.endsWith('/FORM_ID')) {
      if (note) {
        note.textContent =
          'Formspree is not configured yet. Add your form ID in contact.html.';
      }
      return;
    }

    if (button) button.disabled = true;
    if (note) note.textContent = 'Sending…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        form.reset();
        if (note) note.textContent = 'Thanks — your message was sent.';
      } else {
        if (note) note.textContent = 'Something went wrong. Please try again.';
      }
    } catch {
      if (note) note.textContent = 'Something went wrong. Please try again.';
    } finally {
      if (button) button.disabled = false;
    }
  });
})();
