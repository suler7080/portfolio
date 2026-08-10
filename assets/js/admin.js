/* ============================================================
   admin.js — Portfolio CMS Admin Logic
   ============================================================ */
'use strict';

const { escapeHtml, safeUrl, sha256Hex } = window.PortfolioSecurity;

/* SHA-256 of the admin passphrase. The panel is a purely client-side
   editor of localStorage, so this gate only prevents casual poking —
   it is not authentication. Never put real secrets in this repo, and
   do not deploy admin.html anywhere it protects sensitive data.
   Rotate with: printf '%s' 'new-pass' | shasum -a 256 */
const ADMIN_PASSWORD_SHA256 = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';
const DEFAULT_PASSWORD_SHA256 = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'];

/* ── State ─────────────────────────────────────────────────── */
let currentData    = null;   // working copy (modified but not yet saved)
let currentSection = 'hero';
let editingProjectId = null; // null = add new

/* Tag-input instances */
const tagInputs = {};

/* ── Bootstrap ─────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  currentData = window.PortfolioData.get();

  if (sessionStorage.getItem('admin_auth') === 'true') {
    showAdmin();
  }

  /* Login form */
  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const pwField = document.getElementById('loginPassword');
    const err = document.getElementById('loginError');
    let digest;
    try {
      digest = await sha256Hex(pwField.value);
    } catch {
      err.textContent = 'Cần chạy qua https:// hoặc localhost để đăng nhập.';
      err.classList.remove('hidden');
      return;
    }
    if (digest === ADMIN_PASSWORD_SHA256) {
      sessionStorage.setItem('admin_auth', 'true');
      err.classList.add('hidden');
      showAdmin();
    } else {
      err.classList.remove('hidden');
      pwField.value = '';
      pwField.focus();
    }
  });

  /* Logout */
  document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('admin_auth');
    location.reload();
  });

  /* Sidebar nav */
  document.querySelectorAll('.sidebar-link').forEach(btn => {
    btn.addEventListener('click', () => {
      switchSection(btn.dataset.section);
      closeSidebar();
    });
  });

  /* Mobile sidebar toggle */
  document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('adminSidebar').classList.toggle('open');
  });

  /* Top bar buttons */
  document.getElementById('btnSaveSection').addEventListener('click', () => saveSection(currentSection));
  document.getElementById('btnResetSection').addEventListener('click', () => {
    if (!confirm('Reset section này về mặc định? Thay đổi của bạn sẽ mất.')) return;
    const defaults = window.PortfolioData.getDefault();
    currentData[currentSection] = defaults[currentSection];
    loadSectionForms(currentSection);
    markClean(currentSection);
    showToast('Đã reset về mặc định', 'success');
  });

  /* Project modal */
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('btnSaveProject').addEventListener('click', saveProjectFromModal);
  document.getElementById('btnAddProject').addEventListener('click', () => openModal(null));

  /* Image URL preview */
  document.getElementById('proj-image-url').addEventListener('input', e => {
    updateImagePreview(e.target.value);
  });

  /* Image file upload */
  document.getElementById('btnUploadImg').addEventListener('click', () => {
    document.getElementById('imgFileInput').click();
  });
  document.getElementById('imgFileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showToast('⚠️ Chỉ nhận ảnh PNG, JPEG, GIF, WebP hoặc AVIF', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('proj-image-url').value = ev.target.result;
      updateImagePreview(ev.target.result);
    };
    reader.readAsDataURL(file);
  });

  /* Close modal on overlay click */
  document.getElementById('projectModal').addEventListener('click', e => {
    if (e.target === document.getElementById('projectModal')) closeModal();
  });

  /* Add skill group */
  document.getElementById('btnAddSkillGroup').addEventListener('click', addSkillGroup);

  /* Init tag inputs (hero) */
  tagInputs.phrases = createTagInput('hero-phrases-list', 'hero-phrases-input');
  tagInputs.chips   = createTagInput('hero-chips-list',   'hero-chips-input');
  tagInputs.stack   = createTagInput('proj-stack-list',   'proj-stack-input');
});

/* ── Auth helpers ───────────────────────────────────────────── */
function showAdmin() {
  document.getElementById('loginOverlay').classList.add('hidden');
  document.getElementById('adminShell').classList.remove('hidden');
  loadSectionForms('hero');
  if (ADMIN_PASSWORD_SHA256 === DEFAULT_PASSWORD_SHA256) {
    showToast('⚠️ Đang dùng passphrase mặc định — hãy đổi ADMIN_PASSWORD_SHA256', 'error');
  }
}

function closeSidebar() {
  document.getElementById('adminSidebar').classList.remove('open');
}

/* ── Section navigation ─────────────────────────────────────── */
const SECTION_META = {
  hero:     { title: 'Hero Section',     sub: 'Phần đầu trang — tên, tagline, typed phrases' },
  about:    { title: 'About Section',    sub: 'Giới thiệu bản thân, số liệu nổi bật' },
  skills:   { title: 'Skills Section',   sub: 'Nhóm kỹ năng và công nghệ' },
  projects: { title: 'Projects Section', sub: 'Danh sách dự án — thêm, sửa, xoá, sắp xếp' },
  contact:  { title: 'Contact Section',  sub: 'Thông tin liên hệ' },
};

function switchSection(name) {
  document.querySelectorAll('.sidebar-link').forEach(b => b.classList.toggle('active', b.dataset.section === name));
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`panel-${name}`).classList.add('active');

  const meta = SECTION_META[name] || {};
  document.getElementById('topbarTitle').textContent = meta.title || name;
  document.getElementById('topbarSub').textContent   = meta.sub   || '';

  currentSection = name;
  loadSectionForms(name);
}

/* ── Load data into forms ───────────────────────────────────── */
function loadSectionForms(section) {
  switch (section) {
    case 'hero':     loadHero();     break;
    case 'about':    loadAbout();    break;
    case 'skills':   loadSkills();   break;
    case 'projects': loadProjects(); break;
    case 'contact':  loadContact();  break;
  }
}

function loadHero() {
  const h = currentData.hero;
  document.getElementById('hero-name').value     = h.name     || '';
  document.getElementById('hero-greeting').value = h.greeting || '';
  document.getElementById('hero-tagline').value  = h.tagline  || '';
  tagInputs.phrases.set(h.phrases || []);
  tagInputs.chips.set(h.chips   || []);
}

function loadAbout() {
  const a = currentData.about;
  document.getElementById('about-status').value = a.status || '';
  (a.bio || []).forEach((text, i) => {
    const el = document.getElementById(`about-bio-${i}`);
    if (el) el.value = text;
  });
  renderStatsEditor(a.stats || []);
}

function loadSkills() {
  renderSkillGroups(currentData.skills || []);
}

function loadProjects() {
  renderProjectsAdminList(currentData.projects || []);
}

function loadContact() {
  const c = currentData.contact;
  document.getElementById('contact-email').value    = c.email    || '';
  document.getElementById('contact-github').value   = c.github   || '';
  document.getElementById('contact-linkedin').value = c.linkedin || '';
}

/* ── Save section ───────────────────────────────────────────── */
function saveSection(section) {
  switch (section) {
    case 'hero':     saveHero();     break;
    case 'about':    saveAbout();    break;
    case 'skills':   saveSkills();   break;
    case 'projects': /* projects save on modal */ break;
    case 'contact':  saveContact();  break;
  }
  if (section !== 'projects') {
    window.PortfolioData.save(currentData);
    markClean(section);
    showToast('✅ Đã lưu thành công!', 'success');
  }
}

function saveHero() {
  currentData.hero.name     = document.getElementById('hero-name').value.trim();
  currentData.hero.greeting = document.getElementById('hero-greeting').value.trim();
  currentData.hero.tagline  = document.getElementById('hero-tagline').value.trim();
  currentData.hero.phrases  = tagInputs.phrases.get();
  currentData.hero.chips    = tagInputs.chips.get();
}

function saveAbout() {
  currentData.about.status = document.getElementById('about-status').value.trim();
  currentData.about.bio = [0,1,2].map(i => {
    const el = document.getElementById(`about-bio-${i}`);
    return el ? el.value.trim() : '';
  }).filter(Boolean);
  currentData.about.stats = getStatsFromEditor();
}

function saveSkills() {
  currentData.skills = getSkillGroupsFromDOM();
}

function saveContact() {
  currentData.contact.email    = document.getElementById('contact-email').value.trim();
  currentData.contact.github   = safeUrl(document.getElementById('contact-github').value);
  currentData.contact.linkedin = safeUrl(document.getElementById('contact-linkedin').value);
}

/* ── Dirty indicator ────────────────────────────────────────── */
function markDirty(section) {
  const link = document.querySelector(`.sidebar-link[data-section="${section}"]`);
  if (link) link.classList.add('dirty');
}
function markClean(section) {
  const link = document.querySelector(`.sidebar-link[data-section="${section}"]`);
  if (link) link.classList.remove('dirty');
}

/* Watch inputs for dirty state */
document.addEventListener('input', e => {
  const panel = e.target.closest('.admin-panel');
  if (panel) {
    const section = panel.id.replace('panel-', '');
    markDirty(section);
  }
});

/* ── Stats editor (About) ───────────────────────────────────── */
function renderStatsEditor(stats) {
  const wrap = document.getElementById('about-stats-wrap');
  const normalized = stats.length ? stats : [{num:'',label:''},{num:'',label:''},{num:'',label:''},{num:'',label:''}];
  wrap.innerHTML = normalized.map((s,i) => `
    <div class="form-row" style="margin-bottom:12px">
      <div class="form-group" style="margin-bottom:0">
        <label>Số liệu ${i+1} — Giá trị</label>
        <input type="text" class="stat-num" data-idx="${i}" value="${escHtml(s.num || '')}" placeholder="4+" />
      </div>
      <div class="form-group" style="margin-bottom:0">
        <label>Nhãn</label>
        <input type="text" class="stat-label" data-idx="${i}" value="${escHtml(s.label || '')}" placeholder="Dự án thực tế" />
      </div>
    </div>
  `).join('');
}

function getStatsFromEditor() {
  const nums   = [...document.querySelectorAll('.stat-num')];
  const labels = [...document.querySelectorAll('.stat-label')];
  return nums.map((el, i) => ({
    num:   el.value.trim(),
    label: labels[i]?.value.trim() || '',
  })).filter(s => s.num || s.label);
}

/* ── Skill groups ───────────────────────────────────────────── */
const ICON_OPTIONS = ['code','server','database','box'];

function renderSkillGroups(groups) {
  const wrap = document.getElementById('skills-groups-wrap');
  wrap.innerHTML = '';
  groups.forEach((g, gi) => {
    wrap.appendChild(buildSkillGroupEl(g, gi));
  });
}

function buildSkillGroupEl(group, gi) {
  const el = document.createElement('div');
  el.className = 'skill-group-admin open';
  el.dataset.gi = gi;
  el.innerHTML = `
    <div class="skill-group-header">
      <input class="skill-group-title-input" type="text" value="${escHtml(group.title)}" placeholder="Tên nhóm" title="Tên nhóm skill"/>
      <select class="icon-select skill-group-icon">
        ${ICON_OPTIONS.map(o => `<option value="${escHtml(o)}" ${o===group.iconType?'selected':''}>${escHtml(o)}</option>`).join('')}
      </select>
      <svg class="skill-group-caret" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
    </div>
    <div class="skill-group-body">
      <div class="skill-items-list" id="skill-items-${gi}">
        ${group.items.map((it, ii) => buildSkillChipHtml(it, gi, ii)).join('')}
      </div>
      <div class="skill-add-row">
        <input type="text" placeholder="Thêm skill... (Enter)" id="skill-add-input-${gi}"/>
        <button class="btn-add-skill" data-gi="${gi}">+ Thêm</button>
        <button class="btn-delete-group" data-gi="${gi}">🗑️ Xoá nhóm</button>
      </div>
    </div>
  `;

  /* Toggle open/close */
  el.querySelector('.skill-group-header').addEventListener('click', ev => {
    if (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT') return;
    el.classList.toggle('open');
  });

  /* Add skill */
  const addInput = el.querySelector(`#skill-add-input-${gi}`);
  const addBtn   = el.querySelector(`.btn-add-skill[data-gi="${gi}"]`);
  function doAdd() {
    const val = addInput.value.trim();
    if (!val) return;
    addSkillItem(gi, val, false);
    addInput.value = '';
  }
  addInput.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); doAdd(); } });
  addBtn.addEventListener('click', doAdd);

  /* Delete group */
  el.querySelector(`.btn-delete-group[data-gi="${gi}"]`).addEventListener('click', () => {
    if (!confirm('Xoá nhóm skill này?')) return;
    currentData.skills.splice(gi, 1);
    renderSkillGroups(currentData.skills);
    markDirty('skills');
  });

  /* Event delegation for chip actions */
  el.querySelector(`#skill-items-${gi}`).addEventListener('click', ev => {
    const chipEl = ev.target.closest('[data-chip-idx]');
    if (!chipEl) return;
    const ii = parseInt(chipEl.dataset.chipIdx);
    if (ev.target.classList.contains('tag-remove')) {
      currentData.skills[gi].items.splice(ii, 1);
      renderSingleGroupItems(gi);
      markDirty('skills');
    } else if (ev.target.classList.contains('btn-primary-toggle')) {
      currentData.skills[gi].items[ii].primary = !currentData.skills[gi].items[ii].primary;
      renderSingleGroupItems(gi);
      markDirty('skills');
    }
  });

  return el;
}

function buildSkillChipHtml(item, gi, ii) {
  return `
    <span class="skill-item-chip ${item.primary ? 'is-primary' : ''}" data-chip-idx="${ii}">
      ${escHtml(item.name)}
      <button type="button" class="btn-primary-toggle" title="${escHtml(item.primary ? 'Bỏ primary' : 'Đặt primary')}">
        ${item.primary ? '★' : '☆'}
      </button>
      <button type="button" class="tag-remove" title="Xoá">×</button>
    </span>`;
}

function renderSingleGroupItems(gi) {
  const listEl = document.getElementById(`skill-items-${gi}`);
  if (!listEl) return;
  listEl.innerHTML = currentData.skills[gi].items.map((it,ii) => buildSkillChipHtml(it,gi,ii)).join('');
}

function addSkillItem(gi, name, primary) {
  if (!currentData.skills[gi]) return;
  currentData.skills[gi].items.push({ name, primary });
  renderSingleGroupItems(gi);
  markDirty('skills');
}

function addSkillGroup() {
  currentData.skills.push({ title: 'Nhóm mới', iconType: 'code', items: [] });
  renderSkillGroups(currentData.skills);
  markDirty('skills');
  /* Auto scroll to new group */
  const wrap = document.getElementById('skills-groups-wrap');
  wrap.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function getSkillGroupsFromDOM() {
  return currentData.skills.map((g, gi) => {
    const groupEl = document.querySelector(`.skill-group-admin[data-gi="${gi}"]`);
    if (!groupEl) return g;
    return {
      title:    groupEl.querySelector('.skill-group-title-input')?.value.trim() || g.title,
      iconType: groupEl.querySelector('.skill-group-icon')?.value || g.iconType,
      items:    g.items,  // maintained in currentData directly
    };
  });
}

/* ── Projects list ──────────────────────────────────────────── */
function renderProjectsAdminList(projects) {
  const list = document.getElementById('projectsAdminList');
  list.innerHTML = projects.map((p, i) => `
    <div class="project-admin-card" data-pid="${escHtml(p.id)}">
      <span class="drag-handle" title="Kéo để sắp xếp">⠿</span>
      <img class="project-admin-thumb"
           src="${escHtml(safeUrl(p.image, { allowDataImage: true }))}"
           alt="${escHtml(p.title)}"
      />
      <div class="project-admin-info">
        <h4>${escHtml(p.title)}</h4>
        <p>${escHtml((p.stack || []).slice(0,4).join(' · '))}${p.stack?.length > 4 ? ' …' : ''}</p>
      </div>
      <div class="project-admin-actions">
        <button class="btn-edit-project" data-pid="${escHtml(p.id)}">✏️ Sửa</button>
        <button class="btn-delete-project" data-pid="${escHtml(p.id)}">🗑️</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.project-admin-thumb').forEach(img => {
    img.addEventListener('error', () => { img.style.background = '#1a1a2e'; });
  });

  list.querySelectorAll('.btn-edit-project').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.pid));
  });
  list.querySelectorAll('.btn-delete-project').forEach(btn => {
    btn.addEventListener('click', () => deleteProject(btn.dataset.pid));
  });
}

function deleteProject(pid) {
  if (!confirm('Xoá project này? Không thể hoàn tác.')) return;
  currentData.projects = currentData.projects.filter(p => p.id !== pid);
  window.PortfolioData.save(currentData);
  renderProjectsAdminList(currentData.projects);
  showToast('🗑️ Đã xoá project', 'success');
}

/* ── Project modal ──────────────────────────────────────────── */
function openModal(pid) {
  editingProjectId = pid;
  const modal = document.getElementById('projectModal');
  document.getElementById('modalTitle').textContent = pid ? 'Sửa Project' : 'Thêm Project mới';

  const proj = pid ? currentData.projects.find(p => p.id === pid) : null;

  /* Fill form */
  document.getElementById('proj-title').value    = proj?.title  || '';
  document.getElementById('proj-desc').value     = proj?.desc   || '';
  document.getElementById('proj-github').value   = proj?.github || '';
  document.getElementById('proj-demo').value     = proj?.demo   || '';

  const imgUrl = proj?.image || '';
  document.getElementById('proj-image-url').value = imgUrl;
  updateImagePreview(imgUrl);

  /* Stack */
  tagInputs.stack.set(proj?.stack || []);

  /* Filter tags */
  const tags = proj?.filterTags || '';
  document.getElementById('tag-fullstack').checked = tags.includes('fullstack');
  document.getElementById('tag-frontend').checked  = tags.includes('frontend');
  document.getElementById('tag-team').checked      = tags.includes('team');

  /* Badges */
  const badges = proj?.badges || [];
  const teamBadge = badges.find(b => b.type === 'team');
  document.getElementById('badge-team').checked         = !!teamBadge;
  document.getElementById('badge-team-count').value     = teamBadge ? (teamBadge.text.match(/\d+/)?.[0] || 3) : 3;
  document.getElementById('badge-solo').checked         = badges.some(b => b.type === 'solo');
  document.getElementById('badge-ai').checked           = badges.some(b => b.type === 'ai');
  document.getElementById('badge-fullstack-cat').checked = badges.some(b => b.text === 'Full-Stack');
  document.getElementById('badge-frontend-cat').checked  = badges.some(b => b.text === 'Frontend');

  /* Case study */
  document.getElementById('proj-cs-problem').value  = proj?.caseStudy?.problem  || '';
  document.getElementById('proj-cs-solution').value = proj?.caseStudy?.solution || '';
  document.getElementById('proj-cs-result').value   = proj?.caseStudy?.result   || '';

  modal.classList.add('open');
  document.getElementById('proj-title').focus();
}

function closeModal() {
  document.getElementById('projectModal').classList.remove('open');
  editingProjectId = null;
}

function saveProjectFromModal() {
  const title = document.getElementById('proj-title').value.trim();
  if (!title) { showToast('⚠️ Tên dự án không được để trống', 'error'); return; }

  /* Build filter tags string */
  const tagParts = [];
  if (document.getElementById('tag-fullstack').checked) tagParts.push('fullstack');
  if (document.getElementById('tag-frontend').checked)  tagParts.push('frontend');
  if (document.getElementById('tag-team').checked)      tagParts.push('team');

  /* Build badges */
  const badges = [];
  if (document.getElementById('badge-team').checked) {
    const count = document.getElementById('badge-team-count').value || '3';
    badges.push({ text: `👥 Nhóm ${count} người`, type: 'team' });
  }
  if (document.getElementById('badge-solo').checked)         badges.push({ text: '👤 Solo',    type: 'solo' });
  if (document.getElementById('badge-ai').checked)           badges.push({ text: '🤖 AI',      type: 'ai'   });
  if (document.getElementById('badge-fullstack-cat').checked)badges.push({ text: 'Full-Stack', type: ''     });
  if (document.getElementById('badge-frontend-cat').checked) badges.push({ text: 'Frontend',   type: ''     });

  /* Build case study */
  const csP = document.getElementById('proj-cs-problem').value.trim();
  const csS = document.getElementById('proj-cs-solution').value.trim();
  const csR = document.getElementById('proj-cs-result').value.trim();
  const caseStudy = (csP || csS || csR)
    ? { problem: csP, solution: csS, result: csR }
    : null;

  const proj = {
    id:          editingProjectId || slugify(title),
    title,
    desc:        document.getElementById('proj-desc').value.trim(),
    filterTags:  tagParts.join(' '),
    image:       safeUrl(document.getElementById('proj-image-url').value, { allowDataImage: true }),
    stack:       tagInputs.stack.get(),
    badges,
    caseStudy,
    github:      safeUrl(document.getElementById('proj-github').value),
    demo:        safeUrl(document.getElementById('proj-demo').value),
  };

  if (editingProjectId) {
    const idx = currentData.projects.findIndex(p => p.id === editingProjectId);
    if (idx >= 0) currentData.projects[idx] = proj;
  } else {
    currentData.projects.push(proj);
  }

  window.PortfolioData.save(currentData);
  renderProjectsAdminList(currentData.projects);
  closeModal();
  showToast('✅ Đã lưu project!', 'success');
}

/* ── Image preview ──────────────────────────────────────────── */
function updateImagePreview(src) {
  const wrap = document.getElementById('imgPreviewWrap');
  if (!src) {
    wrap.innerHTML = `
      <div class="img-preview-placeholder">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        <span>Chưa có ảnh</span>
      </div>`;
    return;
  }
  const img = document.createElement('img');
  img.src = safeUrl(src, { allowDataImage: true });
  img.alt = 'Preview';
  img.onerror = () => {
    wrap.innerHTML = `<div class="img-preview-placeholder" style="color:#ef4444"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg><span>Không tải được ảnh</span></div>`;
  };
  wrap.innerHTML = '';
  wrap.appendChild(img);
}

/* ── Tag input factory ──────────────────────────────────────── */
function createTagInput(listId, inputId) {
  let items = [];
  const listEl  = document.getElementById(listId);
  const inputEl = document.getElementById(inputId);

  function render() {
    listEl.innerHTML = items.map((item, i) => `
      <span class="tag-chip">
        ${escHtml(item)}
        <button type="button" class="tag-remove" data-idx="${i}">×</button>
      </span>`).join('');
  }

  listEl.addEventListener('click', e => {
    if (e.target.classList.contains('tag-remove')) {
      const idx = parseInt(e.target.dataset.idx);
      items.splice(idx, 1);
      render();
      inputEl.closest('.admin-panel')?.dispatchEvent(new Event('input', {bubbles:true}));
    }
  });

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = inputEl.value.trim();
      if (val && !items.includes(val)) {
        items.push(val);
        render();
        inputEl.dispatchEvent(new Event('input', {bubbles:true}));
      }
      inputEl.value = '';
    }
  });

  return {
    set(arr) { items = [...arr]; render(); },
    get()    { return [...items]; },
    add(v)   { if (!items.includes(v)) { items.push(v); render(); } },
  };
}

/* ── Toast ──────────────────────────────────────────────────── */
let toastTimer = null;
function showToast(msg, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type} show`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

/* ── Utilities ──────────────────────────────────────────────── */
const escHtml = escapeHtml;

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
