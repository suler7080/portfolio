/* ============================================================
   admin.js — Portfolio CMS Admin Logic
   ============================================================ */
'use strict';

const {
  $, $$, setHtml,
  getValue, setValue, isChecked, setChecked, toggleClass,
  escapeHtml, slugify,
} = window.PortfolioUtils;
const { svgIcon } = window.PortfolioIcons;

const ADMIN_PASSWORD = 'admin123';

/* ── State ─────────────────────────────────────────────────── */
let currentData    = null;   // working copy (modified but not yet saved)
let currentSection = 'hero';
let editingProjectId = null; // null = add new

/* Tag-input instances */
const tagInputs = {};

/* ── Small DOM helpers ─────────────────────────────────────── */
function onClick(id, handler) {
  const el = $(id);
  if (el) el.addEventListener('click', handler);
}

/* Reads/writes a { key: elementId } map to/from a plain object. */
function fillFields(fieldMap, obj) {
  Object.entries(fieldMap).forEach(([key, id]) => setValue(id, obj[key] || ''));
}

function collectFields(fieldMap, target) {
  Object.entries(fieldMap).forEach(([key, id]) => { target[key] = getValue(id); });
  return target;
}

/* Markup for a removable chip (tag input + skill items). */
function chipHtml({ className = '', label, dataAttrs = '', extraButtons = '', removeAttrs = '' }) {
  return `
    <span class="${className}" ${dataAttrs}>
      ${escapeHtml(label)}
      ${extraButtons}
      <button type="button" class="tag-remove" ${removeAttrs}>×</button>
    </span>`;
}

/* ── Bootstrap ─────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  currentData = window.PortfolioData.get();

  /* Login form */
  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const ok = getValue('loginPassword', { trim: false }) === ADMIN_PASSWORD;
    toggleClass('loginError', 'hidden', ok);
    if (ok) {
      sessionStorage.setItem('admin_auth', 'true');
      showAdmin();
    } else {
      setValue('loginPassword', '');
      $('loginPassword').focus();
    }
  });

  /* Logout */
  onClick('logoutBtn', () => {
    sessionStorage.removeItem('admin_auth');
    location.reload();
  });

  /* Sidebar nav */
  $$('.sidebar-link').forEach(btn => {
    btn.addEventListener('click', () => {
      switchSection(btn.dataset.section);
      closeSidebar();
    });
  });

  /* Mobile sidebar toggle */
  onClick('sidebarToggle', () => toggleClass('adminSidebar', 'open'));

  /* Top bar buttons */
  onClick('btnSaveSection', () => saveSection(currentSection));
  onClick('btnResetSection', () => {
    if (!confirm('Reset section này về mặc định? Thay đổi của bạn sẽ mất.')) return;
    const defaults = window.PortfolioData.getDefault();
    currentData[currentSection] = defaults[currentSection];
    loadSectionForms(currentSection);
    setDirty(currentSection, false);
    showToast('Đã reset về mặc định', 'success');
  });

  /* Project modal */
  onClick('modalClose', closeModal);
  onClick('modalCancel', closeModal);
  onClick('btnSaveProject', saveProjectFromModal);
  onClick('btnAddProject', () => openModal(null));

  /* Image URL preview */
  $('proj-image-url').addEventListener('input', e => {
    updateImagePreview(e.target.value);
  });

  /* Image file upload */
  onClick('btnUploadImg', () => $('imgFileInput').click());
  $('imgFileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setValue('proj-image-url', ev.target.result);
      updateImagePreview(ev.target.result);
    };
    reader.readAsDataURL(file);
  });

  /* Close modal on overlay click */
  $('projectModal').addEventListener('click', e => {
    if (e.target === $('projectModal')) closeModal();
  });

  /* Add skill group */
  onClick('btnAddSkillGroup', addSkillGroup);

  /* Init tag inputs (hero) */
  tagInputs.phrases = createTagInput('hero-phrases-list', 'hero-phrases-input');
  tagInputs.chips   = createTagInput('hero-chips-list',   'hero-chips-input');
  tagInputs.stack   = createTagInput('proj-stack-list',   'proj-stack-input');

  /* Restore an existing session — after the tag inputs the forms depend on exist */
  if (sessionStorage.getItem('admin_auth') === 'true') {
    showAdmin();
  }
});

/* ── Auth helpers ───────────────────────────────────────────── */
function showAdmin() {
  toggleClass('loginOverlay', 'hidden', true);
  toggleClass('adminShell', 'hidden', false);
  loadSectionForms('hero');
}

function closeSidebar() {
  toggleClass('adminSidebar', 'open', false);
}

/* ── Sections ───────────────────────────────────────────────
   One declarative table drives the top bar copy, the form
   loaders and the savers for every section.
   ─────────────────────────────────────────────────────────── */
const HERO_FIELDS    = { name: 'hero-name', greeting: 'hero-greeting', tagline: 'hero-tagline' };
const CONTACT_FIELDS = { email: 'contact-email', github: 'contact-github', linkedin: 'contact-linkedin' };
const BIO_FIELD_IDS  = ['about-bio-0', 'about-bio-1', 'about-bio-2'];

const SECTIONS = {
  hero: {
    title: 'Hero Section',
    sub: 'Phần đầu trang — tên, tagline, typed phrases',
    load() {
      fillFields(HERO_FIELDS, currentData.hero);
      tagInputs.phrases.set(currentData.hero.phrases || []);
      tagInputs.chips.set(currentData.hero.chips || []);
    },
    save() {
      collectFields(HERO_FIELDS, currentData.hero);
      currentData.hero.phrases = tagInputs.phrases.get();
      currentData.hero.chips   = tagInputs.chips.get();
    },
  },
  about: {
    title: 'About Section',
    sub: 'Giới thiệu bản thân, số liệu nổi bật',
    load() {
      setValue('about-status', currentData.about.status || '');
      (currentData.about.bio || []).forEach((text, i) => setValue(BIO_FIELD_IDS[i], text));
      renderStatsEditor(currentData.about.stats || []);
    },
    save() {
      currentData.about.status = getValue('about-status');
      currentData.about.bio    = BIO_FIELD_IDS.map(id => getValue(id)).filter(Boolean);
      currentData.about.stats  = getStatsFromEditor();
    },
  },
  skills: {
    title: 'Skills Section',
    sub: 'Nhóm kỹ năng và công nghệ',
    load() { renderSkillGroups(currentData.skills || []); },
    save() { currentData.skills = getSkillGroupsFromDOM(); },
  },
  projects: {
    title: 'Projects Section',
    sub: 'Danh sách dự án — thêm, sửa, xoá, sắp xếp',
    load() { renderProjectsAdminList(currentData.projects || []); },
    /* Projects are persisted from the modal, not from the top bar. */
    save: null,
  },
  contact: {
    title: 'Contact Section',
    sub: 'Thông tin liên hệ',
    load() { fillFields(CONTACT_FIELDS, currentData.contact); },
    save() { collectFields(CONTACT_FIELDS, currentData.contact); },
  },
};

function switchSection(name) {
  $$('.sidebar-link').forEach(b => toggleClass(b, 'active', b.dataset.section === name));
  $$('.admin-panel').forEach(p => toggleClass(p, 'active', false));
  toggleClass(`panel-${name}`, 'active', true);

  const meta = SECTIONS[name] || {};
  $('topbarTitle').textContent = meta.title || name;
  $('topbarSub').textContent   = meta.sub   || '';

  currentSection = name;
  loadSectionForms(name);
}

function loadSectionForms(section) {
  SECTIONS[section]?.load();
}

function saveSection(section) {
  const save = SECTIONS[section]?.save;
  if (!save) return;
  save();
  window.PortfolioData.save(currentData);
  setDirty(section, false);
  showToast('✅ Đã lưu thành công!', 'success');
}

/* ── Dirty indicator ────────────────────────────────────────── */
function setDirty(section, dirty = true) {
  toggleClass(document.querySelector(`.sidebar-link[data-section="${section}"]`), 'dirty', dirty);
}

/* Watch inputs for dirty state */
document.addEventListener('input', e => {
  const panel = e.target.closest('.admin-panel');
  if (panel) setDirty(panel.id.replace('panel-', ''));
});

/* ── Stats editor (About) ───────────────────────────────────── */
function renderStatsEditor(stats) {
  const normalized = stats.length ? stats : Array.from({ length: 4 }, () => ({ num: '', label: '' }));
  setHtml('about-stats-wrap', normalized.map((s, i) => `
    <div class="form-row" style="margin-bottom:12px">
      <div class="form-group" style="margin-bottom:0">
        <label>Số liệu ${i + 1} — Giá trị</label>
        <input type="text" class="stat-num" data-idx="${i}" value="${escapeHtml(s.num || '')}" placeholder="4+" />
      </div>
      <div class="form-group" style="margin-bottom:0">
        <label>Nhãn</label>
        <input type="text" class="stat-label" data-idx="${i}" value="${escapeHtml(s.label || '')}" placeholder="Dự án thực tế" />
      </div>
    </div>
  `).join(''));
}

function getStatsFromEditor() {
  const nums   = $$('.stat-num');
  const labels = $$('.stat-label');
  return nums.map((el, i) => ({
    num:   el.value.trim(),
    label: labels[i]?.value.trim() || '',
  })).filter(s => s.num || s.label);
}

/* ── Skill groups ───────────────────────────────────────────── */
const ICON_OPTIONS = ['code', 'server', 'database', 'box'];

function renderSkillGroups(groups) {
  const wrap = $('skills-groups-wrap');
  wrap.innerHTML = '';
  groups.forEach((g, gi) => wrap.appendChild(buildSkillGroupEl(g, gi)));
}

function buildSkillGroupEl(group, gi) {
  const el = document.createElement('div');
  el.className = 'skill-group-admin open';
  el.dataset.gi = gi;
  el.innerHTML = `
    <div class="skill-group-header">
      <input class="skill-group-title-input" type="text" value="${escapeHtml(group.title)}" placeholder="Tên nhóm" title="Tên nhóm skill"/>
      <select class="icon-select skill-group-icon">
        ${ICON_OPTIONS.map(o => `<option value="${o}" ${o === group.iconType ? 'selected' : ''}>${o}</option>`).join('')}
      </select>
      ${svgIcon('caret', { size: 16, className: 'skill-group-caret' })}
    </div>
    <div class="skill-group-body">
      <div class="skill-items-list" id="skill-items-${gi}">
        ${renderSkillChips(group.items)}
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
    setDirty('skills');
  });

  /* Event delegation for chip actions */
  el.querySelector(`#skill-items-${gi}`).addEventListener('click', ev => {
    const chipEl = ev.target.closest('[data-chip-idx]');
    if (!chipEl) return;
    const ii = parseInt(chipEl.dataset.chipIdx);
    const items = currentData.skills[gi].items;
    if (ev.target.classList.contains('tag-remove')) {
      items.splice(ii, 1);
    } else if (ev.target.classList.contains('btn-primary-toggle')) {
      items[ii].primary = !items[ii].primary;
    } else {
      return;
    }
    renderSingleGroupItems(gi);
    setDirty('skills');
  });

  return el;
}

function buildSkillChipHtml(item, ii) {
  return chipHtml({
    className: `skill-item-chip ${item.primary ? 'is-primary' : ''}`,
    label: item.name,
    dataAttrs: `data-chip-idx="${ii}"`,
    extraButtons: `
      <button type="button" class="btn-primary-toggle" title="${item.primary ? 'Bỏ primary' : 'Đặt primary'}">
        ${item.primary ? '★' : '☆'}
      </button>`,
    removeAttrs: 'title="Xoá"',
  });
}

function renderSkillChips(items) {
  return (items || []).map(buildSkillChipHtml).join('');
}

function renderSingleGroupItems(gi) {
  const listEl = $(`skill-items-${gi}`);
  if (!listEl) return;
  listEl.innerHTML = renderSkillChips(currentData.skills[gi].items);
}

function addSkillItem(gi, name, primary) {
  if (!currentData.skills[gi]) return;
  currentData.skills[gi].items.push({ name, primary });
  renderSingleGroupItems(gi);
  setDirty('skills');
}

function addSkillGroup() {
  currentData.skills.push({ title: 'Nhóm mới', iconType: 'code', items: [] });
  renderSkillGroups(currentData.skills);
  setDirty('skills');
  /* Auto scroll to new group */
  $('skills-groups-wrap').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
  const list = $('projectsAdminList');
  list.innerHTML = projects.map(p => `
    <div class="project-admin-card" data-pid="${p.id}">
      <span class="drag-handle" title="Kéo để sắp xếp">⠿</span>
      <img class="project-admin-thumb"
           src="${p.image || ''}"
           alt="${escapeHtml(p.title)}"
           onerror="this.style.background='#1a1a2e'"
      />
      <div class="project-admin-info">
        <h4>${escapeHtml(p.title)}</h4>
        <p>${(p.stack || []).slice(0, 4).join(' · ')}${p.stack?.length > 4 ? ' …' : ''}</p>
      </div>
      <div class="project-admin-actions">
        <button class="btn-edit-project" data-pid="${p.id}">✏️ Sửa</button>
        <button class="btn-delete-project" data-pid="${p.id}">🗑️</button>
      </div>
    </div>
  `).join('');

  $$('.btn-edit-project', list).forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.pid));
  });
  $$('.btn-delete-project', list).forEach(btn => {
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
const PROJECT_FIELDS = {
  title:  'proj-title',
  desc:   'proj-desc',
  github: 'proj-github',
  demo:   'proj-demo',
  image:  'proj-image-url',
};

const CASE_STUDY_FIELDS = {
  problem:  'proj-cs-problem',
  solution: 'proj-cs-solution',
  result:   'proj-cs-result',
};

/* Filter tag checkboxes: checkbox id ↔ tag written into filterTags */
const FILTER_TAGS = [
  { id: 'tag-fullstack', tag: 'fullstack' },
  { id: 'tag-frontend',  tag: 'frontend'  },
  { id: 'tag-team',      tag: 'team'      },
];

/* Badge checkboxes: how to detect an existing badge and how to build a new one */
const BADGE_DEFS = [
  {
    id: 'badge-team',
    matches: b => b.type === 'team',
    build: () => ({ text: `👥 Nhóm ${getValue('badge-team-count') || '3'} người`, type: 'team' }),
    onLoad: badge => setValue('badge-team-count', badge ? (badge.text.match(/\d+/)?.[0] || 3) : 3),
  },
  { id: 'badge-solo',           matches: b => b.type === 'solo',            build: () => ({ text: '👤 Solo',    type: 'solo' }) },
  { id: 'badge-ai',             matches: b => b.type === 'ai',              build: () => ({ text: '🤖 AI',      type: 'ai'   }) },
  { id: 'badge-fullstack-cat',  matches: b => b.text === 'Full-Stack',      build: () => ({ text: 'Full-Stack', type: ''     }) },
  { id: 'badge-frontend-cat',   matches: b => b.text === 'Frontend',        build: () => ({ text: 'Frontend',   type: ''     }) },
];

function openModal(pid) {
  editingProjectId = pid;
  $('modalTitle').textContent = pid ? 'Sửa Project' : 'Thêm Project mới';

  const proj = pid ? currentData.projects.find(p => p.id === pid) : null;

  fillFields(PROJECT_FIELDS, proj || {});
  updateImagePreview(proj?.image || '');
  tagInputs.stack.set(proj?.stack || []);
  fillFields(CASE_STUDY_FIELDS, proj?.caseStudy || {});

  const tags = proj?.filterTags || '';
  FILTER_TAGS.forEach(({ id, tag }) => setChecked(id, tags.includes(tag)));

  const badges = proj?.badges || [];
  BADGE_DEFS.forEach(def => {
    const badge = badges.find(def.matches);
    setChecked(def.id, !!badge);
    def.onLoad?.(badge);
  });

  toggleClass('projectModal', 'open', true);
  $('proj-title').focus();
}

function closeModal() {
  toggleClass('projectModal', 'open', false);
  editingProjectId = null;
}

function saveProjectFromModal() {
  const fields = collectFields(PROJECT_FIELDS, {});
  if (!fields.title) { showToast('⚠️ Tên dự án không được để trống', 'error'); return; }

  const caseStudyFields = collectFields(CASE_STUDY_FIELDS, {});
  const hasCaseStudy = Object.values(caseStudyFields).some(Boolean);

  const proj = {
    ...fields,
    id:         editingProjectId || slugify(fields.title),
    filterTags: FILTER_TAGS.filter(t => isChecked(t.id)).map(t => t.tag).join(' '),
    stack:      tagInputs.stack.get(),
    badges:     BADGE_DEFS.filter(def => isChecked(def.id)).map(def => def.build()),
    caseStudy:  hasCaseStudy ? caseStudyFields : null,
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
function imgPlaceholder(icon, text, { size = 32, strokeWidth = 1.5, style = '' } = {}) {
  return `
    <div class="img-preview-placeholder"${style ? ` style="${style}"` : ''}>
      ${svgIcon(icon, { size, strokeWidth })}
      <span>${text}</span>
    </div>`;
}

function updateImagePreview(src) {
  const wrap = $('imgPreviewWrap');
  if (!src) {
    wrap.innerHTML = imgPlaceholder('image', 'Chưa có ảnh');
    return;
  }
  const img = document.createElement('img');
  img.src = src;
  img.alt = 'Preview';
  img.onerror = () => {
    wrap.innerHTML = imgPlaceholder('xCircle', 'Không tải được ảnh', { size: 24, strokeWidth: 2, style: 'color:#ef4444' });
  };
  wrap.innerHTML = '';
  wrap.appendChild(img);
}

/* ── Tag input factory ──────────────────────────────────────── */
function createTagInput(listId, inputId) {
  let items = [];
  const listEl  = $(listId);
  const inputEl = $(inputId);

  function render() {
    listEl.innerHTML = items
      .map((item, i) => chipHtml({ className: 'tag-chip', label: item, removeAttrs: `data-idx="${i}"` }))
      .join('');
  }

  listEl.addEventListener('click', e => {
    if (e.target.classList.contains('tag-remove')) {
      items.splice(parseInt(e.target.dataset.idx), 1);
      render();
      inputEl.closest('.admin-panel')?.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const val = inputEl.value.trim();
      if (val && !items.includes(val)) {
        items.push(val);
        render();
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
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
  const el = $('toast');
  el.textContent = msg;
  el.className = `toast ${type} show`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

/* ── Exposed for tests ──────────────────────────────────────── */
window.AdminApp = {
  showToast, createTagInput,
  switchSection, loadSectionForms, saveSection,
  setDirty,
  renderStatsEditor, getStatsFromEditor,
  renderSkillGroups, renderSingleGroupItems, addSkillItem, addSkillGroup, getSkillGroupsFromDOM,
  renderProjectsAdminList, deleteProject,
  openModal, closeModal, saveProjectFromModal, updateImagePreview,
  tagInputs,
  get data()          { return currentData; },
  set data(v)         { currentData = v; },
  get section()       { return currentSection; },
  set section(v)      { currentSection = v; },
  get editingId()     { return editingProjectId; },
};
