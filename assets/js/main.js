/* =============================================
   main.js — Portfolio Interactions
   Runs after render.js has populated the DOM.
   ============================================= */

/* Runs one init step in isolation: a failure in one feature must not leave the
   remaining interactions unbound, and must not disappear without a trace. */
function initStep(name, fn) {
  try {
    fn();
  } catch (err) {
    console.error(`[main] "${name}" initialisation failed:`, err);
  }
}

function initTypedText() {
  const typedEl = document.getElementById('typed');
  if (!typedEl) return;

  const data = window.PortfolioData.get();
  const phrases = (Array.isArray(data.hero?.phrases) ? data.hero.phrases : [])
    .filter(p => typeof p === 'string' && p.length);
  if (!phrases.length) phrases.push('Full-Stack Developer');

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

function initNav() {
  const nav      = document.getElementById('nav');
  const navLinks = document.querySelectorAll('.nav__links a');
  if (!nav) throw new Error('Missing #nav element');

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
}

function initHamburger() {
  const hamburger    = document.getElementById('hamburger');
  const navLinksList = document.getElementById('navLinks');
  if (!hamburger) return;
  if (!navLinksList) throw new Error('Missing #navLinks element — hamburger cannot toggle the menu');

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

function initScrollReveal() {
  if (typeof IntersectionObserver === 'undefined') {
    /* Without observer support, reveal everything instead of hiding content forever. */
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    throw new Error('IntersectionObserver unsupported — scroll reveal disabled');
  }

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
}

function initProjectFilter() {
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
}

function initContactForm() {
  document.addEventListener('submit', (e) => {
    if (!e.target.matches('#contactForm')) return;
    e.preventDefault();

    const form      = e.target;
    const nameEl    = document.getElementById('cname');
    const emailEl   = document.getElementById('cemail');
    const messageEl = document.getElementById('cmessage');

    const missing = { cname: nameEl, cemail: emailEl, cmessage: messageEl };
    const missingIds = Object.keys(missing).filter(id => !missing[id]);
    if (missingIds.length) {
      console.error(`[main] contact form is missing field(s): ${missingIds.join(', ')}`);
      return;
    }

    [nameEl, emailEl, messageEl].forEach(el => el.classList.remove('error'));

    let valid = true;
    if (!nameEl.value.trim())                                                 { nameEl.classList.add('error');    valid = false; }
    if (!emailEl.value.trim() || !/^[^@]+@[^@]+\.[^@]+$/.test(emailEl.value)) { emailEl.classList.add('error');   valid = false; }
    if (!messageEl.value.trim())                                              { messageEl.classList.add('error'); valid = false; }
    if (!valid) {
      [nameEl, emailEl, messageEl].find(el => el.classList.contains('error'))?.focus();
      return;
    }

    const btn = document.getElementById('submitBtn');
    if (!btn) {
      console.error('[main] contact form is missing #submitBtn — cannot show submit feedback');
      return;
    }
    const orig = btn.innerHTML;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> Đã gửi!`;
    btn.disabled = true;
    btn.style.background = 'linear-gradient(135deg,#22c55e,#16a34a)';
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.disabled = false;
      btn.style.background = '';
      form.reset();
    }, 3000);
  });
}

function initSmoothScroll() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href === '#') return;

    let target = null;
    try {
      target = document.querySelector(href);
    } catch (err) {
      /* href is not a valid CSS selector (e.g. "#2024") — fall back to id lookup. */
      target = document.getElementById(href.slice(1));
      if (!target) console.warn(`[main] anchor target not found for "${href}":`, err);
    }
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initStep('typed text',    initTypedText);
  initStep('nav',           initNav);
  initStep('hamburger',     initHamburger);
  initStep('scroll reveal', initScrollReveal);
  initStep('project filter',initProjectFilter);
  initStep('contact form',  initContactForm);
  initStep('smooth scroll', initSmoothScroll);
});
