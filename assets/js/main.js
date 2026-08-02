/* =============================================
   main.js — Portfolio Interactions
   Runs after render.js has populated the DOM.
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  // ── Typed text effect ────────────────────────
  const typedEl = document.getElementById('typed');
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
  const nav      = document.getElementById('nav');
  const navLinks = document.querySelectorAll('.nav__links a');

  function getSection() {
    const sections = document.querySelectorAll('section[id]');
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 130) current = sec.id;
    });
    return current;
  }

  function updateNav() {
    nav.classList.toggle('scrolled', window.scrollY > 60);
    const current = getSection();
    navLinks.forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === `#${current}`);
    });
  }

  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();

  // ── Mobile hamburger ──────────────────────────
  const hamburger    = document.getElementById('hamburger');
  const navLinksList = document.getElementById('navLinks');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      navLinksList.classList.toggle('open');
    });
    navLinksList.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        hamburger.classList.remove('open');
        navLinksList.classList.remove('open');
      });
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
    document.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add('reveal');
      el.dataset.delay = i * 70;
      revealObs.observe(el);
    });
  });

  // ── Project filter ────────────────────────────
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('filter-btn--active'));
    btn.classList.add('filter-btn--active');
    const filter = btn.dataset.filter;
    document.querySelectorAll('.project-card').forEach(card => {
      const tags = card.dataset.tags || '';
      card.classList.toggle('hidden', filter !== 'all' && !tags.includes(filter));
    });
  });

  // ── Contact form (demo) ───────────────────────
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('#contactForm')) return;
    e.preventDefault();

    const nameEl    = document.getElementById('cname');
    const emailEl   = document.getElementById('cemail');
    const messageEl = document.getElementById('cmessage');
    let valid = true;

    [nameEl, emailEl, messageEl].forEach(el => el && el.classList.remove('error'));

    if (!nameEl?.value.trim())                                           { nameEl.classList.add('error');    valid = false; }
    if (!emailEl?.value.trim() || !/^[^@]+@[^@]+\.[^@]+$/.test(emailEl.value)) { emailEl.classList.add('error');   valid = false; }
    if (!messageEl?.value.trim())                                        { messageEl.classList.add('error'); valid = false; }
    if (!valid) return;

    const btn = document.getElementById('submitBtn');
    if (!btn) return;
    const orig = btn.innerHTML;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Đã gửi!`;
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
