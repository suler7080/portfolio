/* ============================================================
   render.js — Renders public portfolio view from PortfolioData
   ============================================================ */
const { setHtml, stripProtocol } = window.PortfolioUtils;
const { svgIcon } = window.PortfolioIcons;

/* ─── Helpers ────────────────────────────────────────────── */
function initials(name) {
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function badgeClass(type) {
  return { team: 'project-badge--team', solo: 'project-badge--solo', ai: 'project-badge--ai' }[type] || '';
}

/* ─── Section renderers ──────────────────────────────────── */
function renderHero(hero) {
  setHtml('hero', `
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
        ${hero.chips.map(c => `<span class="chip">${c}</span>`).join('')}
      </div>
    </div>
    <div class="hero__scroll">
      <span>Scroll</span>
      <div class="hero__scroll-line"></div>
    </div>`);
}

function renderAbout(about, heroName) {
  const ini = initials(heroName);
  setHtml('about', `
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
          ${about.bio.map(p => `<p>${p}</p>`).join('')}
          <div class="about__facts">
            ${about.stats.map(s => `
              <div class="fact">
                <span class="fact__num">${s.num}</span>
                <span class="fact__label">${s.label}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>`);
}

function renderSkills(skills) {
  setHtml('skills', `
    <div class="container">
      <h2 class="section__title">Tech <span class="accent">Stack</span></h2>
      <p class="section__sub">Những công nghệ tôi thực sự đã dùng trong dự án — không liệt kê cho đủ số.</p>
      <div class="skills__grid">
        ${skills.map(g => `
          <div class="skill-group">
            <h3 class="skill-group__title">
              ${svgIcon(g.iconType, { size: 18 })}
              ${g.title}
            </h3>
            <div class="skill-tags">
              ${g.items.map(it => `
                <span class="skill-tag${it.primary ? ' skill-tag--primary' : ''}">${it.name}</span>
              `).join('')}
            </div>
          </div>`).join('')}
      </div>
      <div class="skills__note">
        ${svgIcon('info', { size: 16 })}
        <span>Tag <strong>đậm</strong> = dùng hàng ngày. Tag thường = đã dùng trong ít nhất 1 dự án hoàn chỉnh.</span>
      </div>
    </div>`);
}

function renderProjects(projects) {
  setHtml('projects', `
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
        ${projects.map(p => `
          <article class="project-card" data-tags="${p.filterTags}" id="project-${p.id}">
            <div class="project-card__img-wrap">
              <img src="${p.image}" alt="${p.title}" loading="lazy" />
              <div class="project-card__overlay">
                <div class="project-card__links">
                  <a href="${p.github}" target="_blank" rel="noopener" class="icon-btn" aria-label="GitHub">${svgIcon('github', { size: 20 })}</a>
                  <a href="${p.demo}"   target="_blank" rel="noopener" class="icon-btn" aria-label="Live Demo">${svgIcon('external', { size: 20 })}</a>
                </div>
              </div>
            </div>
            <div class="project-card__body">
              <div class="project-card__meta">
                ${p.badges.map(b => `<span class="project-badge ${badgeClass(b.type)}">${b.text}</span>`).join('')}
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
                ${p.stack.map(s => `<code>${s}</code>`).join('')}
              </div>
            </div>
          </article>`).join('')}
      </div>
    </div>`);
}

function contactCard({ href, id, icon, label, value, extraClass = '', attrs = '' }) {
  return `
    <a href="${href}" ${attrs} class="contact-card${extraClass}" id="${id}">
      <div class="contact-card__icon">${svgIcon(icon, { size: 24 })}</div>
      <div>
        <p class="contact-card__label">${label}</p>
        <p class="contact-card__value">${value}</p>
      </div>
    </a>`;
}

function renderContact(contact) {
  const externalAttrs = 'target="_blank" rel="noopener"';
  const cards = [
    { href: `mailto:${contact.email}`, id: 'contact-email', icon: 'mail', label: 'Email', value: contact.email },
    { href: contact.github,   id: 'contact-github',   icon: 'github',   label: 'GitHub',   value: stripProtocol(contact.github),   attrs: externalAttrs },
    { href: contact.linkedin, id: 'contact-linkedin', icon: 'linkedin', label: 'LinkedIn', value: stripProtocol(contact.linkedin), attrs: externalAttrs },
    { href: 'assets/cv-nguyen-minh-khoa.pdf', id: 'contact-cv', icon: 'file', label: 'Resume / CV', value: 'Tải xuống PDF', attrs: 'download', extraClass: ' contact-card--highlight' },
  ];

  setHtml('contact', `
    <div class="container">
      <h2 class="section__title">Get In <span class="accent">Touch</span></h2>
      <p class="section__sub">Tôi đang tìm cơ hội thực tập / fresher. Hãy liên hệ — tôi trả lời trong 24h!</p>
      <div class="contact__grid">
        <div class="contact__links">
          ${cards.map(contactCard).join('')}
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
            ${svgIcon('send', { size: 18 })} Gửi tin nhắn
          </button>
          <p class="form-note">* Form demo — email thực tế: ${contact.email}</p>
        </form>
      </div>
    </div>`);
}

function renderFooter(name) {
  setHtml('footer', `
    <div class="container">
      <p class="footer__copy">Designed &amp; built by <strong>${name}</strong> · ${new Date().getFullYear()}</p>
      <p class="footer__stack">Built with <span class="accent">HTML · CSS · Vanilla JS</span> — No framework overhead.</p>
    </div>`);
}

/* ─── Entry point ────────────────────────────────────────── */
function renderAll() {
  const data = window.PortfolioData.get();
  document.title = `${data.hero.name} — Full-Stack Developer`;
  renderHero(data.hero);
  renderAbout(data.about, data.hero.name);
  renderSkills(data.skills);
  renderProjects(data.projects);
  renderContact(data.contact);
  renderFooter(data.hero.name);
}

document.addEventListener('DOMContentLoaded', renderAll);

/* ─── Exposed for tests ──────────────────────────────────── */
window.PortfolioRender = {
  initials, badgeClass, contactCard,
  renderHero, renderAbout, renderSkills, renderProjects, renderContact, renderFooter, renderAll,
};
