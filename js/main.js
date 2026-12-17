(function () {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const overlay = document.querySelector('.nav-overlay');
  const body = document.body;
  const navLinks = overlay ? Array.from(overlay.querySelectorAll('.nav-list a[href^="#"]')) : [];
  const sections = ['home', 'services', 'bloom', 'about', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let menuScrollY = 0;

  function setMenu(open, { restoreScroll = true } = {}) {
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
      if (restoreScroll) window.scrollTo(0, menuScrollY);
      syncPageScrollbarWidth();
    }
    header?.classList.toggle('menu-open', open);
    overlay?.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Close Menu' : 'Open Menu');
  }

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;

    const wasOpen = body.classList.contains('menu-open');
    if (wasOpen) {
      setMenu(false, { restoreScroll: true });
    }

    const go = () => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', `#${id}`);
      setActiveNav(id);
    };

    // Let the fixed-body unlock settle before scrolling to the target.
    if (wasOpen) {
      requestAnimationFrame(() => requestAnimationFrame(go));
    } else {
      go();
    }
  }

  function setActiveNav(id) {
    navLinks.forEach((link) => {
      const match = link.getAttribute('href') === `#${id}`;
      if (match) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  toggle?.addEventListener('click', () => {
    setMenu(!body.classList.contains('menu-open'));
  });

  overlay?.querySelectorAll('a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    if (href.startsWith('#')) {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        const id = href.slice(1) || 'home';
        scrollToSection(id);
      });
      return;
    }
    link.addEventListener('click', () => setMenu(false));
  });

  document.querySelector('.brand')?.addEventListener('click', (event) => {
    const href = event.currentTarget.getAttribute('href') || '';
    if (!href.startsWith('#')) return;
    event.preventDefault();
    scrollToSection(href.slice(1) || 'home');
  });

  document.querySelectorAll('main a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href') || '';
      const id = href.slice(1);
      if (!id || !document.getElementById(id)) return;
      event.preventDefault();
      scrollToSection(id);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });

  const splash = document.getElementById('home');

  function syncPageScrollbarWidth() {
    // While the menu locks body scroll, keep the last measured width to avoid a jump.
    if (body.classList.contains('menu-open')) return;
    const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.documentElement.style.setProperty('--sbw-page', `${sbw}px`);
  }

  function onScroll() {
    const scrolled = window.scrollY > 12;
    body.classList.toggle('scrolled', scrolled);
    header?.classList.toggle('is-solid', scrolled);

    // Header brand fades in only after most of the splash cover is past.
    let showBrand = scrolled;
    if (splash) {
      const threshold = Math.max(160, splash.offsetHeight * 0.8);
      showBrand = window.scrollY >= threshold;
    }
    body.classList.toggle('show-header-brand', showBrand);
  }

  syncPageScrollbarWidth();
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    syncPageScrollbarWidth();
    onScroll();
  }, { passive: true });

  if (sections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveNav(visible.target.id);
      },
      {
        rootMargin: `-${Math.round(window.innerHeight * 0.35)}px 0px -${Math.round(window.innerHeight * 0.45)}px 0px`,
        threshold: [0.1, 0.25, 0.5],
      }
    );
    sections.forEach((section) => observer.observe(section));
  }

  const hashId = window.location.hash.replace(/^#/, '');
  if (hashId && document.getElementById(hashId)) {
    requestAnimationFrame(() => scrollToSection(hashId));
  } else {
    setActiveNav('home');
  }

  // About project carousel — smooth infinite loop (3 across / 1 on mobile)
  const track = document.querySelector('.project-track');
  const viewport = document.querySelector('.project-viewport');
  const prevBtn = document.querySelector('.carousel-btn.prev');
  const nextBtn = document.querySelector('.carousel-btn.next');

  if (track && viewport && prevBtn && nextBtn) {
    const originals = Array.from(track.children);
    if (originals.length) {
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
  }

  // Contact form → Supabase Edge Function → Resend
  const form = document.querySelector('.contact-form');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const note = document.querySelector('.contact-submit .form-note');
    const button = document.querySelector('.contact-submit button[type="submit"]');
    const endpoint = (form.getAttribute('action') || '').trim();
    if (!endpoint || endpoint.includes('FORM_ID') || endpoint.includes('formspree.io')) {
      if (note) {
        note.textContent =
          'Contact form is not configured yet. Deploy the Supabase contact function.';
      }
      return;
    }

    if (button) button.disabled = true;
    if (note) note.textContent = 'Sending…';

    const body = {
      email: form.email?.value?.trim() || '',
      message: form.message?.value?.trim() || '',
      _subject: form._subject?.value || 'Superbloom website contact',
      _gotcha: form._gotcha?.value || '',
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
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
