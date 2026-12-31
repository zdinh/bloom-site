(function () {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const overlay = document.querySelector('.nav-overlay');
  const body = document.body;
  const navLinks = overlay ? Array.from(overlay.querySelectorAll('.nav-list a[href^="#"]')) : [];
  const sections = ['home', 'services', 'bloom', 'about', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function setMenu(open) {
    const root = document.documentElement;
    if (open) {
      root.classList.add('menu-open');
      body.classList.add('menu-open');
    } else {
      root.classList.remove('menu-open');
      body.classList.remove('menu-open');
      syncPageScrollbarWidth();
    }
    header?.classList.toggle('menu-open', open);
    overlay?.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    toggle?.setAttribute('aria-label', open ? 'Close Menu' : 'Open Menu');
  }

  function headerOffset() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--header-h');
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : (header?.offsetHeight || 72);
  }

  // Extra space below the fixed header when landing on non-home sections.
  const SECTION_TOP_GAP = 40;

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;

    const wasOpen = body.classList.contains('menu-open');
    if (wasOpen) setMenu(false);

    const go = () => {
      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        // Land on the section title with breathing room under the header.
        const anchor = target.querySelector('.page-title') || target;
        const top =
          anchor.getBoundingClientRect().top + window.scrollY - headerOffset() - SECTION_TOP_GAP;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
      history.replaceState(null, '', `#${id}`);
      setActiveNav(id);
    };

    // Let overflow unlock settle before measuring/scrolling.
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
      const TRANSITION_MS = 350;
      let index = setSize; // start on the real middle set
      let cardWidth = 0;
      let layoutWidth = -1;
      let animating = false;
      let animTimer = 0;
      let dragX = 0;
      let pointerId = null;
      let startX = 0;
      let startY = 0;
      let dragging = false;
      let axis = null; // 'x' | 'y' once gesture direction is known

      const perView = () => (viewport.clientWidth >= 800 ? 3 : 1);

      function offsetFor(i, extra = 0) {
        return i * (cardWidth + GAP) - extra;
      }

      function applyTransform(animate, extra = 0) {
        track.style.transition = animate ? `transform ${TRANSITION_MS}ms ease` : 'none';
        track.style.transform = `translateX(-${offsetFor(index, extra)}px)`;
        if (!animate) {
          void track.offsetWidth;
        }
      }

      function clearAnimTimer() {
        if (animTimer) {
          window.clearTimeout(animTimer);
          animTimer = 0;
        }
      }

      function normalizeIndex() {
        // Jump from clone strip back into the real middle set (seamless loop)
        if (index >= setSize * 2) {
          index -= setSize;
          applyTransform(false);
        } else if (index < setSize) {
          index += setSize;
          applyTransform(false);
        }
      }

      function unlock() {
        if (!animating) return;
        clearAnimTimer();
        normalizeIndex();
        animating = false;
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

      function layout({ force = false } = {}) {
        const width = viewport.clientWidth;
        // Ignore height-only resizes (images / equalizeHeights). Those used to
        // re-enter layout mid-slide, cancel the transition, and stick buttons.
        if (!force && width === layoutWidth && cardWidth) {
          equalizeHeights();
          return;
        }
        layoutWidth = width;

        const count = perView();
        cardWidth = (width - GAP * (count - 1)) / count;
        cards.forEach((card) => {
          card.style.flex = `0 0 ${cardWidth}px`;
          card.style.width = `${cardWidth}px`;
        });
        track.style.gap = `${GAP}px`;
        equalizeHeights();
        // Keep index inside middle strip after resize
        if (index < setSize || index >= setSize * 2) {
          index = setSize + (((index % setSize) + setSize) % setSize);
        }
        dragX = 0;
        clearAnimTimer();
        animating = false;
        applyTransform(false);
      }

      function move(delta) {
        if (animating || !cardWidth || dragging) return;
        animating = true;
        index += delta;
        applyTransform(true);
        // Mobile Safari often skips transitionend — always unlock on a timer
        clearAnimTimer();
        animTimer = window.setTimeout(unlock, TRANSITION_MS + 100);
      }

      track.addEventListener('transitionend', (event) => {
        if (event.target !== track || event.propertyName !== 'transform') return;
        unlock();
      });

      function onPointerDown(event) {
        if (animating || !cardWidth || event.button) return;
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        dragX = 0;
        dragging = false;
        axis = null;
        try {
          viewport.setPointerCapture?.(pointerId);
        } catch {
          /* synthetic / unsupported capture */
        }
      }

      function onPointerMove(event) {
        if (pointerId !== event.pointerId || !cardWidth) return;
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;

        if (!axis) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          if (axis === 'y') {
            try {
              viewport.releasePointerCapture?.(pointerId);
            } catch {
              /* already released */
            }
            pointerId = null;
            return;
          }
          dragging = true;
        }

        if (axis !== 'x') return;
        event.preventDefault();
        dragX = dx;
        applyTransform(false, dragX);
      }

      function onPointerUp(event) {
        if (pointerId !== event.pointerId) return;
        const wasDragging = dragging;
        const dx = dragX;
        pointerId = null;
        dragging = false;
        axis = null;
        dragX = 0;

        if (!wasDragging) {
          applyTransform(false);
          return;
        }

        const threshold = Math.min(80, cardWidth * 0.18);
        if (dx <= -threshold) {
          move(1);
        } else if (dx >= threshold) {
          move(-1);
        } else {
          applyTransform(true);
        }
      }

      function onPointerCancel(event) {
        if (pointerId !== event.pointerId) return;
        pointerId = null;
        dragging = false;
        axis = null;
        dragX = 0;
        applyTransform(true);
      }

      viewport.addEventListener('pointerdown', onPointerDown);
      viewport.addEventListener('pointermove', onPointerMove, { passive: false });
      viewport.addEventListener('pointerup', onPointerUp);
      viewport.addEventListener('pointercancel', onPointerCancel);

      prevBtn.addEventListener('click', () => move(-1));
      nextBtn.addEventListener('click', () => move(1));

      // Heights only — do not reset the slide index / animation lock
      track.querySelectorAll('img').forEach((img) => {
        if (!img.complete) {
          img.addEventListener('load', () => equalizeHeights(), { once: true });
        }
      });
      window.addEventListener('load', () => layout({ force: true }));

      if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => layout()).observe(viewport);
      } else {
        window.addEventListener('resize', () => layout());
      }
      requestAnimationFrame(() => layout({ force: true }));
    }
  }

  // LAND/LAB photo carousel — same prev/next pattern as zackdinh.com
  const landlabCarousel = document.querySelector('.landlab-hero.image-carousel');
  if (landlabCarousel) {
    const slides = Array.from(landlabCarousel.querySelectorAll('.image-carousel-slide'));
    const prevBtn = landlabCarousel.querySelector('.image-carousel-control--prev');
    const nextBtn = landlabCarousel.querySelector('.image-carousel-control--next');
    let index = 0;

    // Renumbering files keeps the same URLs, so reload the current image bytes.
    const cacheBust = Date.now();
    slides.forEach((slide) => {
      const src = slide.getAttribute('src');
      if (src) slide.src = `${src}?v=${cacheBust}`;
    });

    const paintedRect = (img) => {
      const rect = img.getBoundingClientRect();
      const naturalWidth = img.naturalWidth;
      const naturalHeight = img.naturalHeight;
      if (!naturalWidth || !naturalHeight || !rect.width || !rect.height) return rect;
      const scale = Math.min(rect.width / naturalWidth, rect.height / naturalHeight);
      const width = naturalWidth * scale;
      const height = naturalHeight * scale;
      return {
        left: rect.left + (rect.width - width) / 2,
        width,
      };
    };

    const placeControls = () => {
      const slide = slides[index];
      if (!slide || !prevBtn || !nextBtn) return;
      const carouselRect = landlabCarousel.getBoundingClientRect();
      const imageRect = paintedRect(slide);
      const inset = 12;
      prevBtn.style.left = `${Math.max(inset, imageRect.left - carouselRect.left + inset)}px`;
      nextBtn.style.right = `${Math.max(inset, carouselRect.right - (imageRect.left + imageRect.width) + inset)}px`;
    };

    const showSlide = (nextIndex) => {
      if (slides.length < 2) return;
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.hidden = i !== index;
      });
      placeControls();
    };

    prevBtn?.addEventListener('click', () => showSlide(index - 1));
    nextBtn?.addEventListener('click', () => showSlide(index + 1));
    slides.forEach((slide) => slide.addEventListener('load', placeControls));
    window.addEventListener('resize', placeControls);
    placeControls();

    landlabCarousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showSlide(index - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showSlide(index + 1);
      }
    });

    let startX = 0;
    let startY = 0;
    let tracking = false;
    landlabCarousel.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length !== 1) return;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        tracking = true;
      },
      { passive: true }
    );
    landlabCarousel.addEventListener(
      'touchend',
      (event) => {
        if (!tracking) return;
        tracking = false;
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - startX;
        const deltaY = touch.clientY - startY;
        if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY)) return;
        if (deltaX < 0) showSlide(index + 1);
        else showSlide(index - 1);
      },
      { passive: true }
    );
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

    const fieldValue = (name) => {
      const el = form.querySelector(`[name="${name}"]`);
      return el && 'value' in el ? String(el.value).trim() : '';
    };

    const name = fieldValue('name');
    let message = '';

    if (form.classList.contains('landlab-form')) {
      const selectedDates = new Set(
        Array.from(form.querySelectorAll('[name="meetup_date"]:checked')).map((el) => el.value)
      );
      const overnightDates = new Set(
        Array.from(form.querySelectorAll('[name="overnight"]:checked')).map((el) => el.value)
      );
      const allDates = Array.from(form.querySelectorAll('[name="meetup_date"]')).map((el) => el.value);
      const dateLines = allDates.map((date) => {
        const applying = selectedDates.has(date) ? 'Yes' : 'No';
        const overnight = overnightDates.has(date) ? 'Yes' : 'No';
        return `- ${date}: ${applying} — Overnight stay: ${overnight}`;
      });

      message = [
        `Full name: ${name}`,
        `Email: ${fieldValue('email') || '—'}`,
        `Instagram handle: ${fieldValue('instagram') || '—'}`,
        '',
        'Which meetup date(s) are you applying for?:',
        ...dateLines,
        '',
        `Dietary restrictions or allergies: ${fieldValue('dietary') || '—'}`,
        '',
        `Why are you interested in LAND/LAB?: ${fieldValue('interest') || '—'}`,
        '',
        `What relevant expertise will you bring to LAND/LAB?: ${fieldValue('expertise') || '—'}`,
        '',
        `What are you hoping to gain through LAND/LAB?: ${fieldValue('gain') || '—'}`,
        '',
        `Anything else you'd like to share?: ${fieldValue('anything_else') || '—'}`,
        '',
        'Acknowledgements:',
        `- Pre-Meetup Video Call: ${form.querySelector('[name="disclaimer_video"]')?.checked ? 'Agreed' : 'Not agreed'}`,
        `- Off-Grid Conditions: ${form.querySelector('[name="disclaimer_conditions"]')?.checked ? 'Agreed' : 'Not agreed'}`,
        `- Preparedness & Personal Responsibility: ${form.querySelector('[name="disclaimer_responsibility"]')?.checked ? 'Agreed' : 'Not agreed'}`,
      ].join('\n');
    } else {
      const userMessage = form.message?.value?.trim() || '';
      message = name ? `${name}\n\n${userMessage}` : userMessage;
    }

    const body = {
      email: form.email?.value?.trim() || '',
      name,
      message,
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
