/* =============================================
   main.js — Portfolio Interactions
   Runs after render.js has populated the DOM.
   ============================================= */

const { $, $$, toggleClass } = window.PortfolioUtils;

document.addEventListener('DOMContentLoaded', () => {

  // ── Typed text effect ────────────────────────
  const typedEl = $('typed');
  if (typedEl) {
    const data = window.PortfolioData.get();
    const phrases = (data.hero && data.hero.phrases && data.hero.phrases.length)
      ? data.hero.phrases
      : ['Full-Stack Developer'];

    let phraseIdx = 0, charIdx = 0, isDeleting = false;

    function typeLoop() {
      const phrase = phrases[phraseIdx];
      typedEl.textContent = isDeleting
        ? phrase.slice(0, charIdx - 1)
        : phrase.slice(0, charIdx + 1);

      isDeleting ? charIdx-- : charIdx++;

      if (!isDeleting && charIdx > phrase.length) {
        isDeleting = true;
        setTimeout(typeLoop, 1800);
        return;
      }
      if (isDeleting && charIdx < 0) {
        isDeleting = false;
        charIdx = 0;
        phraseIdx = (phraseIdx + 1) % phrases.length;
      }
      setTimeout(typeLoop, isDeleting ? 50 : 90);
    }
    typeLoop();
  }

  // ── Nav: scroll style & active link ──────────
  const nav      = $('nav');
  const navLinks = $$('.nav__links a');

  function getSection() {
    const sections = $$('section[id]');
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 130) current = sec.id;
    });
    return current;
  }

  function updateNav() {
    toggleClass(nav, 'scrolled', window.scrollY > 60);
    const current = getSection();
    navLinks.forEach(a => {
      toggleClass(a, 'active', a.getAttribute('href') === `#${current}`);
    });
  }

  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();

  // ── Mobile hamburger ──────────────────────────
  const hamburger    = $('hamburger');
  const navLinksList = $('navLinks');

  function setMenuOpen(open) {
    toggleClass(hamburger, 'open', open);
    toggleClass(navLinksList, 'open', open);
  }

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      setMenuOpen(!hamburger.classList.contains('open'));
    });
    $$('a', navLinksList).forEach(a => {
      a.addEventListener('click', () => setMenuOpen(false));
    });
  }

  // ── Scroll reveal ─────────────────────────────
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = parseInt(entry.target.dataset.delay || 0);
        setTimeout(() => entry.target.classList.add('visible'), delay);
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  const animSelectors = [
    '.section__title', '.section__sub',
    '.about__avatar-wrap', '.about__text',
    '.skill-group', '.project-card',
    '.contact-card', '.contact__form',
    '.skills__note', '.projects__filters',
  ];
  animSelectors.forEach(sel => {
    $$(sel).forEach((el, i) => {
      el.classList.add('reveal');
      el.dataset.delay = i * 70;
      revealObs.observe(el);
    });
  });

  // ── Project filter ────────────────────────────
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    $$('.filter-btn').forEach(b => toggleClass(b, 'filter-btn--active', b === btn));
    const filter = btn.dataset.filter;
    $$('.project-card').forEach(card => {
      const tags = card.dataset.tags || '';
      toggleClass(card, 'hidden', filter !== 'all' && !tags.includes(filter));
    });
  });

  // ── Contact form (demo) ───────────────────────
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('#contactForm')) return;
    e.preventDefault();

    const EMAIL_RE = /^[^@]+@[^@]+\.[^@]+$/;
    const fields = [
      { el: $('cname'),    isValid: v => !!v },
      { el: $('cemail'),   isValid: v => !!v && EMAIL_RE.test(v) },
      { el: $('cmessage'), isValid: v => !!v },
    ];

    const valid = fields.reduce((ok, { el, isValid }) => {
      if (!el) return ok;
      const fieldOk = isValid(el.value.trim());
      toggleClass(el, 'error', !fieldOk);
      return ok && fieldOk;
    }, true);
    if (!valid) return;

    const btn = $('submitBtn');
    if (!btn) return;
    const orig = btn.innerHTML;
    btn.innerHTML = `${window.PortfolioIcons.svgIcon('check', { size: 18 })} Đã gửi!`;
    btn.disabled = true;
    btn.style.background = 'linear-gradient(135deg,#22c55e,#16a34a)';
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.disabled = false;
      btn.style.background = '';
      e.target.reset();
    }, 3000);
  });

  // ── Smooth scroll for anchor links ───────────
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  console.log('%c Portfolio loaded cleanly ✅', 'color:#8b5cf6;font-weight:bold;font-size:14px;');
});
