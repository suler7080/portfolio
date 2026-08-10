/* ============================================================
   render.js — Renders public portfolio view from PortfolioData
   ============================================================ */

/* ─── SVG icon library ───────────────────────────────────── */
const ICONS = {
  code:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  server:   `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  database: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
  box:      `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`,
  github:   `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>`,
  external: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  mail:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
  linkedin: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>`,
  file:     `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
  send:     `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  info:     `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
};

/* ─── Helpers ────────────────────────────────────────────── */
function mountPoint(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing mount point #${id} in the document`);
  return el;
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function badgeClass(type) {
  return { team: 'project-badge--team', solo: 'project-badge--solo', ai: 'project-badge--ai' }[type] || '';
}

function stripProtocol(url) {
  return String(url || '').replace(/^https?:\/\//, '');
}

/* ─── Section renderers ──────────────────────────────────── */
function renderHero(hero) {
  mountPoint('hero').innerHTML = `
    <div class="hero__bg-grid"></div>
    <div class="hero__blob hero__blob--1"></div>
    <div class="hero__blob hero__blob--2"></div>
    <div class="hero__content">
      <p class="hero__greeting">${hero.greeting}</p>
      <h1 class="hero__name">${hero.name}</h1>
      <p class="hero__role">
        <span class="typed-wrapper">
          <span class="typed" id="typed"></span><span class="cursor">|</span>
        </span>
      </p>
      <p class="hero__tagline">${hero.tagline}</p>
      <div class="hero__cta">
        <a href="#projects" class="btn btn--primary">Xem Projects</a>
        <a href="#contact" class="btn btn--ghost">Liên hệ</a>
      </div>
      <div class="hero__chips">
        ${(hero.chips || []).map(c => `<span class="chip">${c}</span>`).join('')}
      </div>
    </div>
    <div class="hero__scroll">
      <span>Scroll</span>
      <div class="hero__scroll-line"></div>
    </div>`;
}

function renderAbout(about, heroName) {
  const ini = initials(heroName);
  mountPoint('about').innerHTML = `
    <div class="container">
      <h2 class="section__title">About <span class="accent">Me</span></h2>
      <div class="about__grid">
        <div class="about__avatar-wrap">
          <div class="about__avatar">
            <div class="about__avatar-inner"><span>${ini}</span></div>
            <div class="about__avatar-ring"></div>
          </div>
          <div class="about__status">
            <span class="status-dot"></span>
            <span>${about.status}</span>
          </div>
        </div>
        <div class="about__text">
          ${(about.bio || []).map(p => `<p>${p}</p>`).join('')}
          <div class="about__facts">
            ${(about.stats || []).map(s => `
              <div class="fact">
                <span class="fact__num">${s.num}</span>
                <span class="fact__label">${s.label}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>`;
}

function renderSkills(skills) {
  mountPoint('skills').innerHTML = `
    <div class="container">
      <h2 class="section__title">Tech <span class="accent">Stack</span></h2>
      <p class="section__sub">Những công nghệ tôi thực sự đã dùng trong dự án — không liệt kê cho đủ số.</p>
      <div class="skills__grid">
        ${(skills || []).map(g => `
          <div class="skill-group">
            <h3 class="skill-group__title">
              ${ICONS[g.iconType] || ICONS.code}
              ${g.title}
            </h3>
            <div class="skill-tags">
              ${(g.items || []).map(it => `
                <span class="skill-tag${it.primary ? ' skill-tag--primary' : ''}">${it.name}</span>
              `).join('')}
            </div>
          </div>`).join('')}
      </div>
      <div class="skills__note">
        ${ICONS.info}
        <span>Tag <strong>đậm</strong> = dùng hàng ngày. Tag thường = đã dùng trong ít nhất 1 dự án hoàn chỉnh.</span>
      </div>
    </div>`;
}

function renderProjects(projects) {
  mountPoint('projects').innerHTML = `
    <div class="container">
      <h2 class="section__title">Featured <span class="accent">Projects</span></h2>
      <p class="section__sub">Mỗi dự án đều giải quyết bài toán thực tế, không phải clone tutorial.</p>
      <div class="projects__filters">
        <button class="filter-btn filter-btn--active" data-filter="all"       id="filter-all">Tất cả</button>
        <button class="filter-btn"                    data-filter="fullstack" id="filter-fullstack">Full-Stack</button>
        <button class="filter-btn"                    data-filter="frontend"  id="filter-frontend">Frontend</button>
        <button class="filter-btn"                    data-filter="team"      id="filter-team">Nhóm</button>
      </div>
      <div class="projects__grid" id="projectsGrid">
        ${(projects || []).map(p => `
          <article class="project-card" data-tags="${p.filterTags || ''}" id="project-${p.id}">
            <div class="project-card__img-wrap">
              <img src="${p.image || ''}" alt="${p.title}" loading="lazy" />
              <div class="project-card__overlay">
                <div class="project-card__links">
                  <a href="${p.github}" target="_blank" rel="noopener" class="icon-btn" aria-label="GitHub">${ICONS.github}</a>
                  <a href="${p.demo}"   target="_blank" rel="noopener" class="icon-btn" aria-label="Live Demo">${ICONS.external}</a>
                </div>
              </div>
            </div>
            <div class="project-card__body">
              <div class="project-card__meta">
                ${(p.badges || []).map(b => `<span class="project-badge ${badgeClass(b.type)}">${b.text}</span>`).join('')}
              </div>
              <h3 class="project-card__title">${p.title}</h3>
              <p class="project-card__desc">${p.desc}</p>
              ${p.caseStudy ? `
                <details class="case-study">
                  <summary>📋 Case Study</summary>
                  <div class="case-study__content">
                    <div class="case-step"><strong>🎯 Vấn đề:</strong> ${p.caseStudy.problem}</div>
                    <div class="case-step"><strong>💡 Giải pháp:</strong> ${p.caseStudy.solution}</div>
                    <div class="case-step"><strong>📈 Kết quả:</strong> ${p.caseStudy.result}</div>
                  </div>
                </details>` : ''}
              <div class="project-card__stack">
                ${(p.stack || []).map(s => `<code>${s}</code>`).join('')}
              </div>
            </div>
          </article>`).join('')}
      </div>
    </div>`;
}

function renderContact(contact) {
  const ghUser  = stripProtocol(contact.github);
  const liPath  = stripProtocol(contact.linkedin);
  mountPoint('contact').innerHTML = `
    <div class="container">
      <h2 class="section__title">Get In <span class="accent">Touch</span></h2>
      <p class="section__sub">Tôi đang tìm cơ hội thực tập / fresher. Hãy liên hệ — tôi trả lời trong 24h!</p>
      <div class="contact__grid">
        <div class="contact__links">
          <a href="mailto:${contact.email}" class="contact-card" id="contact-email">
            <div class="contact-card__icon">${ICONS.mail}</div>
            <div>
              <p class="contact-card__label">Email</p>
              <p class="contact-card__value">${contact.email}</p>
            </div>
          </a>
          <a href="${contact.github}" target="_blank" rel="noopener" class="contact-card" id="contact-github">
            <div class="contact-card__icon">${ICONS.github}</div>
            <div>
              <p class="contact-card__label">GitHub</p>
              <p class="contact-card__value">${ghUser}</p>
            </div>
          </a>
          <a href="${contact.linkedin}" target="_blank" rel="noopener" class="contact-card" id="contact-linkedin">
            <div class="contact-card__icon">${ICONS.linkedin}</div>
            <div>
              <p class="contact-card__label">LinkedIn</p>
              <p class="contact-card__value">${liPath}</p>
            </div>
          </a>
          <a href="assets/cv-nguyen-minh-khoa.pdf" download class="contact-card contact-card--highlight" id="contact-cv">
            <div class="contact-card__icon">${ICONS.file}</div>
            <div>
              <p class="contact-card__label">Resume / CV</p>
              <p class="contact-card__value">Tải xuống PDF</p>
            </div>
          </a>
        </div>
        <form class="contact__form" id="contactForm" novalidate>
          <div class="form-group">
            <label for="cname">Họ và tên</label>
            <input type="text" id="cname" name="name" placeholder="Nguyễn Văn A" required />
          </div>
          <div class="form-group">
            <label for="cemail">Email</label>
            <input type="email" id="cemail" name="email" placeholder="you@company.com" required />
          </div>
          <div class="form-group">
            <label for="cmessage">Lời nhắn</label>
            <textarea id="cmessage" name="message" rows="4" placeholder="Bạn đang tìm kiếm một developer cho dự án..." required></textarea>
          </div>
          <button type="submit" class="btn btn--primary btn--full" id="submitBtn">
            ${ICONS.send} Gửi tin nhắn
          </button>
          <p class="form-note">* Form demo — email thực tế: ${contact.email}</p>
        </form>
      </div>
    </div>`;
}

function renderFooter(name) {
  mountPoint('footer').innerHTML = `
    <div class="container">
      <p class="footer__copy">Designed &amp; built by <strong>${name}</strong> · ${new Date().getFullYear()}</p>
      <p class="footer__stack">Built with <span class="accent">HTML · CSS · Vanilla JS</span> — No framework overhead.</p>
    </div>`;
}

/* ─── Failure surface ────────────────────────────────────── */
function renderSectionError(sectionId, error) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  el.innerHTML = `
    <div class="container">
      <p class="render-error" role="alert">
        Không hiển thị được phần này. Thử <button type="button" class="render-error__reset">khôi phục dữ liệu mặc định</button>.
      </p>
    </div>`;
  el.querySelector('.render-error__reset')?.addEventListener('click', () => {
    try {
      window.PortfolioData.reset();
    } catch (resetErr) {
      console.error('[render] reset failed:', resetErr);
    }
    location.reload();
  });
  console.error(`[render] section "${sectionId}" failed:`, error);
}

/* Renders one section in isolation so a bad payload can't blank the whole page. */
function renderSection(sectionId, fn) {
  try {
    fn();
    return true;
  } catch (err) {
    renderSectionError(sectionId, err);
    return false;
  }
}

/* ─── Entry point ────────────────────────────────────────── */
function renderAll() {
  const data = window.PortfolioData.get();
  const heroName = data.hero?.name || 'Portfolio';
  document.title = `${heroName} — Full-Stack Developer`;

  const results = [
    renderSection('hero',     () => renderHero(data.hero)),
    renderSection('about',    () => renderAbout(data.about, heroName)),
    renderSection('skills',   () => renderSkills(data.skills)),
    renderSection('projects', () => renderProjects(data.projects)),
    renderSection('contact',  () => renderContact(data.contact)),
    renderSection('footer',   () => renderFooter(heroName)),
  ];
  return results.every(Boolean);
}

document.addEventListener('DOMContentLoaded', renderAll);

/* ─── Exposed for tests ──────────────────────────────────── */
window.PortfolioRender = {
  ICONS,
  initials, badgeClass, stripProtocol,
  renderHero, renderAbout, renderSkills, renderProjects, renderContact, renderFooter, renderAll,
};
