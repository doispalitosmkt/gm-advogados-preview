/* ==========================================================================
   Guimarães & Maronato · interações
   GSAP + ScrollTrigger + SplitText + Lenis (hospedados em /assets/vendor)
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  window.__gmReady = true;

  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.remove('js');
    root.classList.add('no-intro', 'reduced');
    return;
  }

  const { gsap, ScrollTrigger } = window;
  const hasSplit = !!window.SplitText;
  gsap.registerPlugin(ScrollTrigger);
  if (hasSplit) gsap.registerPlugin(window.SplitText);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const headerH = () => $('[data-header]').offsetHeight;

  /* ---------------- Scroll suave ---------------- */
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToEl = (el, immediate = false) => {
    const offset = -(headerH() + 8);
    if (lenis) lenis.scrollTo(el, { offset, duration: immediate ? 0 : 1.5, immediate, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: reduced ? 'auto' : 'smooth' });
  };

  /* ---------------- Cabeçalho, progresso, WhatsApp flutuante ---------------- */
  const header = $('[data-header]');
  const progress = $('.progress span');
  const floatWhats = $('.float-whats');
  let menuOpen = false;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      header.classList.toggle('is-scrolled', y > 40);
      header.classList.toggle('is-hidden', !menuOpen && self.direction === 1 && y > 720);
      floatWhats.classList.toggle('is-visible', y > window.innerHeight * 0.85);
      gsap.set(progress, { scaleX: self.progress });
    },
  });

  // Botão flutuante some onde já existe um CTA grande de WhatsApp (faixa final e rodapé)
  ScrollTrigger.create({
    trigger: '.cta',
    start: 'top 75%',
    onEnter: () => floatWhats.classList.add('is-off'),
    onLeaveBack: () => floatWhats.classList.remove('is-off'),
  });

  // Link ativo no menu
  const navLinks = $$('.nav a');
  navLinks.forEach((a) => {
    const sec = document.getElementById(a.getAttribute('href').slice(1));
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle: (self) => {
        if (self.isActive) navLinks.forEach((l) => l.classList.toggle('is-active', l === a));
        else a.classList.remove('is-active');
      },
    });
  });

  /* ---------------- Menu mobile ---------------- */
  const burger = $('.burger');
  const menu = $('#menu');

  const openMenu = () => {
    menuOpen = true;
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Fechar menu');
    header.classList.remove('is-hidden');
    lenis?.stop();
    requestAnimationFrame(() => menu.classList.add('is-open'));
    if (!reduced) {
      gsap.fromTo($$('.menu__nav a', menu), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.07, ease: 'expo.out', delay: 0.25 });
      gsap.fromTo($('.menu__foot', menu), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.55, ease: 'power3.out' });
    }
  };
  const closeMenu = () => {
    if (!menuOpen) return;
    menuOpen = false;
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menu');
    menu.classList.remove('is-open');
    lenis?.start();
    setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 800);
  };
  burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) { closeMenu(); burger.focus(); }
  });

  /* ---------------- Âncoras (inclui abrir área do acordeão) ---------------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    const wasOpen = menuOpen;
    closeMenu();
    if (target.classList.contains('area')) setArea(target, true);
    setTimeout(() => scrollToEl(target.classList.contains('legacy-anchor') ? target.parentElement : target), wasOpen ? 350 : 0);
    history.replaceState(null, '', `#${id}`);
  });

  /* ---------------- Acordeão de áreas ---------------- */
  const areas = $$('.area');
  areas.forEach((li, i) => {
    const btn = $('.area__head', li);
    const panel = $('.area__panel', li);
    btn.id = `area-btn-${i + 1}`;
    panel.id = `area-panel-${i + 1}`;
    btn.setAttribute('aria-controls', panel.id);
    panel.setAttribute('aria-labelledby', btn.id);
    btn.dataset.cursor = 'view';
    btn.addEventListener('click', () => setArea(li, !li.classList.contains('is-open'), true));
  });
  let refreshTimer;
  function setArea(li, open, exclusive = false) {
    if (exclusive && open) areas.forEach((o) => o !== li && toggleArea(o, false));
    toggleArea(li, open);
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 760);
  }
  function toggleArea(li, open) {
    li.classList.toggle('is-open', open);
    $('.area__head', li).setAttribute('aria-expanded', String(open));
    if (open && !reduced) gsap.fromTo($$('.tags li', li), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.025, ease: 'power3.out', delay: 0.12 });
  }

  /* ---------------- Depoimentos: duplica para faixa contínua ---------------- */
  $$('.depo__row').forEach((row) => {
    $$(':scope > li', row).forEach((li) => {
      const clone = li.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      row.appendChild(clone);
    });
  });

  /* ---------------- Tour virtual ---------------- */
  const tour = $('.tour');
  const tourFrame = $('.tour__frame');
  $$('[data-tour-open]').forEach((b) => b.addEventListener('click', () => {
    if (!tourFrame.firstChild) {
      const f = document.createElement('iframe');
      f.src = tourFrame.dataset.src;
      f.title = 'Tour virtual da unidade São Caetano do Sul no Google Street View';
      f.allowFullscreen = true;
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      tourFrame.appendChild(f);
    }
    tour.showModal();
    lenis?.stop();
  }));
  $('[data-tour-close]').addEventListener('click', () => tour.close());
  tour.addEventListener('click', (e) => { if (e.target === tour) tour.close(); });
  tour.addEventListener('close', () => lenis?.start());

  /* ---------------- Ondas de luz (assinatura visual da marca) ---------------- */
  $$('[data-waves]').forEach(initWaves);

  function initWaves(canvas) {
    const ctx = canvas.getContext('2d');
    const mode = canvas.dataset.wavesMode || 'hero';
    const mouse = { x: 0.6, y: 0.5, tx: 0.6, ty: 0.5 };
    let w = 0, h = 0, dpr = 1, raf = 0, visible = false;
    const start = performance.now() - Math.random() * 8000;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now) => {
      const t = (now - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.035;
      mouse.y += (mouse.ty - mouse.y) * 0.035;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const n = w < 760 ? 22 : 36;
      const step = Math.max(10, w / 110);
      const hero = mode === 'hero';
      const baseY = h * (hero ? 0.62 : 0.6);
      const amp = h * (hero ? 0.14 : 0.2);
      const tilt = hero ? -0.32 : -0.18;

      for (let i = 0; i < n; i++) {
        const p = i / (n - 1);
        const r = Math.round(66 + (129 - 66) * p);
        const g = Math.round(96 + (167 - 96) * p);
        const b = Math.round(194 + (232 - 194) * p);
        const glow = Math.pow(Math.sin(p * Math.PI), 2);
        ctx.strokeStyle = `rgba(${r},${g},${b},${0.035 + 0.2 * glow})`;
        ctx.lineWidth = i % 9 === 0 ? 1.4 : 0.75;
        ctx.beginPath();
        for (let x = -step; x <= w + step; x += step) {
          const nx = x / w;
          const y = baseY
            + (nx - 0.5) * tilt * h
            + Math.sin(nx * 2.3 + t * 0.32 + p * 2.1) * amp * (0.55 + 0.45 * p)
            + Math.sin(nx * 5.4 - t * 0.21 + p * 3.7) * amp * 0.26
            + Math.cos(nx * 1.2 + t * 0.14) * amp * 0.4
            + (p - 0.5) * h * 0.2 * (0.65 + 0.35 * Math.sin(nx * 3.1 + t * 0.18))
            + (mouse.y - 0.5) * h * 0.16 * Math.exp(-Math.pow((nx - mouse.x) * 2.6, 2));
          if (x === -step) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      if (visible && !reduced) raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', () => { resize(); if (reduced) draw(performance.now()); });
    if (finePointer) {
      canvas.parentElement.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        mouse.tx = (e.clientX - r.left) / r.width;
        mouse.ty = (e.clientY - r.top) / r.height;
      });
    }
    if (reduced) { draw(performance.now()); return; }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    }, { rootMargin: '100px' }).observe(canvas);
  }

  /* ---------------- Cartões: spotlight e tilt ---------------- */
  if (finePointer) {
    $$('[data-spot]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
    if (!reduced) {
      $$('[data-tilt]').forEach((el) => {
        const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' });
        const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' });
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 7);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
        });
        el.addEventListener('pointerleave', () => { rx(0); ry(0); });
      });
    }
  }

  /* ---------------- Botões magnéticos ---------------- */
  if (finePointer && !reduced) {
    $$('[data-magnetic]').forEach((el) => {
      const inner = el.querySelector('span');
      const strength = el.classList.contains('cta__btn') ? 0.4 : 0.28;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.6, ease: 'power3.out' });
        if (inner) gsap.to(inner, { x: dx * 0.12, y: dy * 0.12, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
        if (inner) gsap.to(inner, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
      });
    });
  }

  /* ---------------- Cursor personalizado ---------------- */
  if (finePointer && !reduced) {
    root.classList.add('has-cursor');
    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
    const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
    const label = $('.cursor__ring em');
    const last = { x: -100, y: -100 };
    const updateState = (t) => {
      if (!t || !t.closest) return;
      const view = t.closest('[data-cursor="view"]');
      const link = !view && t.closest('a, button, [role="button"], summary, label');
      cursor.classList.toggle('is-view', !!view);
      cursor.classList.toggle('is-link', !!link);
      if (view) label.textContent = view.closest('.area.is-open') ? 'Fechar' : 'Abrir';
    };
    window.addEventListener('pointermove', (e) => {
      last.x = e.clientX; last.y = e.clientY;
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      updateState(e.target);
      cursor.classList.remove('is-hidden');
    });
    // Ao rolar sem mexer o mouse, o elemento sob o cursor muda
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { updateState(document.elementFromPoint(last.x, last.y)); ticking = false; });
    }, { passive: true });
    document.addEventListener('click', (e) => setTimeout(() => updateState(e.target), 0));
    document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
  }

  /* ---------------- Faixa de áreas (reage à velocidade do scroll) ---------------- */
  const marquee = $('[data-marquee]');
  if (marquee) {
    const track = $('.marquee__track', marquee);
    track.innerHTML += track.innerHTML;
    if (!reduced) {
      let x = 0, dir = -1;
      const base = window.innerWidth < 760 ? 40 : 60; // px/s
      gsap.ticker.add((time, delta) => {
        const v = lenis ? lenis.velocity : 0;
        if (v > 0.5) dir = -1; else if (v < -0.5) dir = 1;
        const boost = 1 + Math.min(Math.abs(v) * 0.22, 8);
        x += dir * base * boost * (delta / 1000);
        const half = track.scrollWidth / 2;
        if (x <= -half) x += half;
        if (x > 0) x -= half;
        track.style.transform = `translate3d(${x}px,0,0)`;
      });
    }
  }

  /* ---------------- Animações de entrada ---------------- */
  const heroIntro = () => {
    const hero = $('.hero');
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo($('.hero__media img', hero), { scale: 1.32 }, { scale: 1.06, duration: 2.6, ease: 'power3.out' }, 0)
      .fromTo($('.hero__waves', hero), { opacity: 0 }, { opacity: 1, duration: 2.2, ease: 'power2.out' }, 0.2)
      .fromTo($('.hero__eyebrow', hero), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2 }, 0.35);

    const title = $('.hero__title', hero);
    gsap.set(title, { visibility: 'visible' });
    if (hasSplit) {
      window.SplitText.create(title, {
        type: 'lines,words', mask: 'lines', wordsClass: 'w', autoSplit: true,
        onSplit: (self) => gsap.from(self.words, { yPercent: 115, rotate: 3, duration: 1.5, stagger: 0.06, ease: 'expo.out', delay: tl.time() > 0 ? 0 : 0.45 }),
      });
    } else {
      tl.fromTo(title, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.4 }, 0.45);
    }
    tl.fromTo($('.hero__sub', hero), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.3 }, 1)
      .fromTo($('.hero__ctas', hero), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.3 }, 1.1)
      .fromTo($$('.hero__bar > *', hero), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 1.25);
    return tl;
  };

  const runIntro = () => {
    if (reduced) return;
    const loader = $('.loader');
    const skip = root.classList.contains('no-intro') || !loader;
    if (skip) { heroIntro(); return; }
    lenis?.stop();
    window.scrollTo(0, 0);
    const tl = gsap.timeline();
    tl.fromTo('.loader__half--l', { xPercent: -14, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out' }, 0.1)
      .fromTo('.loader__half--r', { xPercent: 14, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out' }, 0.1)
      .fromTo('.loader__bar span', { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power3.inOut' }, 0.1)
      .to('.loader__logo', { scale: 0.94, opacity: 0, duration: 0.6, ease: 'power3.in' }, 1.35)
      .to('.loader__bar', { opacity: 0, duration: 0.4 }, 1.35)
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, 1.6)
      .add(() => { heroIntro(); lenis?.start(); }, 1.85)
      .add(() => { loader.remove(); try { sessionStorage.setItem('gm-intro', '1'); } catch (e) { /* sem storage */ } });
  };

  const setupScrollAnimations = () => {
    if (reduced) {
      $$('[data-count]').forEach((el) => (el.textContent = el.dataset.count));
      return;
    }

    // Hero: parallax ao sair
    gsap.to('.hero__media', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__content', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: '40% top', end: 'bottom top', scrub: true } });

    // Títulos: palavras sobem de dentro de máscaras de linha
    $$('[data-split]').forEach((el) => {
      if (!hasSplit) {
        gsap.from(el, { opacity: 0, y: 40, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
        return;
      }
      window.SplitText.create(el, {
        type: 'lines,words', mask: 'lines', wordsClass: 'w', autoSplit: true,
        onSplit: (self) => gsap.from(self.words, {
          yPercent: 118, rotate: 2.5, duration: 1.3, stagger: 0.035, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        }),
      });
    });

    // Parágrafos: palavras acendem conforme a leitura
    $$('[data-words]').forEach((el) => {
      if (!hasSplit) return;
      window.SplitText.create(el, {
        type: 'words', wordsClass: 'word', autoSplit: true,
        onSplit: (self) => gsap.to(self.words, {
          opacity: 1, stagger: 0.1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: true },
        }),
      });
    });

    // Grupos em cascata
    $$('[data-stagger]').forEach((group) => {
      gsap.from(group.children, {
        y: 70, opacity: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out',
        scrollTrigger: { trigger: group, start: 'top 84%', once: true },
      });
    });

    // Áreas: linhas entram em sequência
    gsap.from('.area', { y: 40, opacity: 0, duration: 1, stagger: 0.05, ease: 'expo.out', scrollTrigger: { trigger: '.areas__list', start: 'top 85%', once: true } });

    // Fundos com parallax
    $$('[data-parallax]').forEach((bg) => {
      gsap.fromTo(bg, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: bg.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Contadores
    $$('[data-count]').forEach((el) => {
      const obj = { v: 0 };
      gsap.to(obj, {
        v: +el.dataset.count, duration: 2, ease: 'power3.out',
        onUpdate: () => (el.textContent = Math.round(obj.v)),
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });

    // Diferenciais: imagem revelada por máscara
    const frame = $('.dif__frame');
    if (frame) {
      gsap.fromTo(frame, { clipPath: 'inset(100% 0% 0% 0% round 30px)' }, { clipPath: 'inset(0% 0% 0% 0% round 30px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: frame, start: 'top 80%', once: true } });
      gsap.fromTo($('img', frame), { yPercent: -12, scale: 1.2 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from('.dif__badge', { x: -40, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.6, scrollTrigger: { trigger: frame, start: 'top 70%', once: true } });
    }

    // Rodapé: assinatura gigante
    gsap.from('.footer__giant > *', { yPercent: 70, opacity: 0, duration: 1.4, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.footer__giant', start: 'top 95%', once: true } });

    // CTA: botão cresce
    gsap.from('.cta__btn', { scale: 0.4, opacity: 0, rotate: -30, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.cta', start: 'top 70%', once: true } });

    // Pontualidade · Estratégia · Frequência
    const mm = gsap.matchMedia();
    const words = $$('.pin__word');
    mm.add('(min-width: 901px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.pin', start: 'top top', end: '+=160%', pin: true, scrub: 0.8, anticipatePin: 1 },
      });
      words.forEach((wd, i) => tl.to(wd, { '--fill': '100%', duration: 1, ease: 'power1.inOut' }, i * 0.9));
      tl.from('.pin__side', { opacity: 0, x: 60, duration: 1 }, 1.6)
        .fromTo('.pin__bg img', { yPercent: 20, scale: 1.15 }, { yPercent: 0, scale: 1, duration: tl.duration(), ease: 'none' }, 0);
    });
    mm.add('(max-width: 900px)', () => {
      words.forEach((wd) => gsap.to(wd, { '--fill': '100%', ease: 'none', scrollTrigger: { trigger: wd, start: 'top 85%', end: 'top 45%', scrub: true } }));
      gsap.from('.pin__side', { opacity: 0, y: 40, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.pin__side', start: 'top 85%', once: true } });
    });
  };

  /* ---------------- Início ---------------- */
  const boot = () => {
    setupScrollAnimations();
    runIntro();

    // Link direto para uma área (ex.: /#direito-civel)
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    if (target) {
      if (target.classList.contains('area')) setArea(target, true);
      setTimeout(() => scrollToEl(target.classList.contains('legacy-anchor') ? target.parentElement : target, true), 120);
    }
  };

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => { boot(); ScrollTrigger.refresh(); });
  } else {
    boot();
  }
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
