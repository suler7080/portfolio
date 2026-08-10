/* ============================================================
   admin.js — Portfolio CMS Admin Logic
   ============================================================ */
'use strict';

const ADMIN_PASSWORD = 'admin123';

/* Base64 images are stored in localStorage, whose quota is ~5MB. */
const MAX_IMAGE_BYTES = 512 * 1024;

/* ── State ─────────────────────────────────────────────────── */
let currentData    = null;   // working copy (modified but not yet saved)
let currentSection = 'hero';
let editingProjectId = null; // null = add new

/* Tag-input instances */
const tagInputs = {};

/* DOM / storage access helpers */
/** Required element — throws a descriptive error instead of a bare TypeError. */
function el(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id} in admin.html`);
  return node;
}

/** Runs one bootstrap step in isolation so one missing element can't abort init. */
function initStep(name, fn) {
  try {
    fn();
  } catch (err) {
    reportError(`Không khởi tạo được "${name}"`, err);
  }
}

/** Surfaces an error to the user (toast) and to the console. */
function reportError(message, err) {
  console.error(`[admin] ${message}`, err);
  const detail = err && err.message ? `: ${err.message}` : '';
  try {
    showToast(`⚠️ ${message}${detail}`, 'error');
  } catch (toastErr) {
    console.error('[admin] toast unavailable:', toastErr);
  }
}

/** sessionStorage access throws in some privacy modes — degrade, don't crash. */
function sessionGet(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch (err) {
    console.warn(`[admin] sessionStorage read failed for "${key}":`, err);
    return null;
  }
}

function sessionSet(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`[admin] sessionStorage write failed for "${key}":`, err);
    return false;
  }
}

function sessionRemove(key) {
  try {
    window.sessionStorage.removeItem(key);
  } catch (err) {
    console.warn(`[admin] sessionStorage remove failed for "${key}":`, err);
  }
}

/**
 * Persists currentData, surfacing any storage failure to the user.
 * Returns true only when the data actually reached localStorage.
 */
function persist(actionLabel) {
  try {
    window.PortfolioData.save(currentData);
    return true;
  } catch (err) {
    reportError(`${actionLabel} thất bại`, err);
    return false;
  }
}

/* ── Bootstrap ─────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  currentData = window.PortfolioData.get();

  /* Login form */
  initStep('login form', () => {
    el('loginForm').addEventListener('submit', e => {
      e.preventDefault();
      const pw = el('loginPassword').value;
      const errEl = el('loginError');
      if (pw === ADMIN_PASSWORD) {
        if (!sessionSet('admin_auth', 'true')) {
          showToast('⚠️ Không lưu được phiên đăng nhập — bạn sẽ phải đăng nhập lại sau khi tải lại trang.', 'error');
        }
        errEl.classList.add('hidden');
        showAdmin();
      } else {
        errEl.classList.remove('hidden');
        el('loginPassword').value = '';
        el('loginPassword').focus();
      }
    });
  });

  /* Logout */
  initStep('logout button', () => {
    el('logoutBtn').addEventListener('click', () => {
      sessionRemove('admin_auth');
      location.reload();
    });
  });

  /* Sidebar nav */
  initStep('sidebar nav', () => {
    document.querySelectorAll('.sidebar-link').forEach(btn => {
      btn.addEventListener('click', () => {
        try {
          switchSection(btn.dataset.section);
        } catch (err) {
          reportError(`Không mở được section "${btn.dataset.section}"`, err);
        }
        closeSidebar();
      });
    });
  });

  /* Mobile sidebar toggle */
  initStep('sidebar toggle', () => {
    el('sidebarToggle').addEventListener('click', () => {
      el('adminSidebar').classList.toggle('open');
    });
  });

  /* Top bar buttons */
  initStep('save button', () => {
    el('btnSaveSection').addEventListener('click', () => saveSection(currentSection));
  });
  initStep('reset button', () => {
    el('btnResetSection').addEventListener('click', () => {
      if (!confirm('Reset section này về mặc định? Thay đổi của bạn sẽ mất.')) return;
      try {
        const defaults = window.PortfolioData.getDefault();
        currentData[currentSection] = defaults[currentSection];
        loadSectionForms(currentSection);
        markClean(currentSection);
        showToast('Đã reset về mặc định', 'success');
      } catch (err) {
        reportError('Reset section thất bại', err);
      }
    });
  });

  /* Project modal */
  initStep('project modal', () => {
    el('modalClose').addEventListener('click', closeModal);
    el('modalCancel').addEventListener('click', closeModal);
    el('btnSaveProject').addEventListener('click', saveProjectFromModal);
    el('btnAddProject').addEventListener('click', () => {
      try {
        openModal(null);
      } catch (err) {
        reportError('Không mở được form project', err);
      }
    });

    const modal = el('projectModal');
    modal.addEventListener('click', e => {
      if (e.target === modal) closeModal();
    });
  });

  /* Image URL preview */
  initStep('image preview', () => {
    el('proj-image-url').addEventListener('input', e => {
      updateImagePreview(e.target.value);
    });
  });

  /* Image file upload */
  initStep('image upload', () => {
    el('btnUploadImg').addEventListener('click', () => {
      el('imgFileInput').click();
    });
    el('imgFileInput').addEventListener('change', e => {
      const input = e.target;
      const file = input.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('⚠️ File không phải là ảnh', 'error');
        input.value = '';
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast(`⚠️ Ảnh quá lớn (${Math.round(file.size / 1024)}KB). Giới hạn ${MAX_IMAGE_BYTES / 1024}KB — hãy dùng URL ảnh.`, 'error');
        input.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          el('proj-image-url').value = ev.target.result;
          updateImagePreview(ev.target.result);
        } catch (err) {
          reportError('Không hiển thị được ảnh vừa chọn', err);
        }
        input.value = '';
      };
      reader.onerror = () => {
        reportError('Không đọc được file ảnh', reader.error);
        input.value = '';
      };
      reader.onabort = () => {
        showToast('⚠️ Đã huỷ đọc file ảnh', 'error');
        input.value = '';
      };
      try {
        reader.readAsDataURL(file);
      } catch (err) {
        reportError('Không đọc được file ảnh', err);
        input.value = '';
      }
    });
  });

  /* Add skill group */
  initStep('add skill group', () => {
    el('btnAddSkillGroup').addEventListener('click', addSkillGroup);
  });

  /* Init tag inputs (hero) */
  initStep('tag inputs', () => {
    tagInputs.phrases = createTagInput('hero-phrases-list', 'hero-phrases-input');
    tagInputs.chips   = createTagInput('hero-chips-list',   'hero-chips-input');
    tagInputs.stack   = createTagInput('proj-stack-list',   'proj-stack-input');
  });

  /* Restore an existing session — after the tag inputs the forms depend on exist */
  if (sessionGet('admin_auth') === 'true') {
    initStep('admin shell', showAdmin);
  }
});

/* ── Auth helpers ───────────────────────────────────────────── */
function showAdmin() {
  el('loginOverlay').classList.add('hidden');
  el('adminShell').classList.remove('hidden');
  loadSectionForms('hero');
}

function closeSidebar() {
  document.getElementById('adminSidebar')?.classList.remove('open');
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
  if (!SECTION_META[name]) throw new Error(`Unknown section "${name}"`);
  document.querySelectorAll('.sidebar-link').forEach(b => b.classList.toggle('active', b.dataset.section === name));
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
  el(`panel-${name}`).classList.add('active');

  const meta = SECTION_META[name];
  el('topbarTitle').textContent = meta.title;
  el('topbarSub').textContent   = meta.sub;

  currentSection = name;
  loadSectionForms(name);
}

/* ── Load data into forms ───────────────────────────────────── */
function loadSectionForms(section) {
  try {
    switch (section) {
      case 'hero':     loadHero();     break;
      case 'about':    loadAbout();    break;
      case 'skills':   loadSkills();   break;
      case 'projects': loadProjects(); break;
      case 'contact':  loadContact();  break;
      default: throw new Error(`Unknown section "${section}"`);
    }
  } catch (err) {
    reportError(`Không nạp được dữ liệu section "${section}"`, err);
  }
}

function loadHero() {
  const h = currentData.hero;
  el('hero-name').value     = h.name     || '';
  el('hero-greeting').value = h.greeting || '';
  el('hero-tagline').value  = h.tagline  || '';
  if (!tagInputs.phrases || !tagInputs.chips) throw new Error('Tag inputs không khởi tạo được');
  tagInputs.phrases.set(h.phrases || []);
  tagInputs.chips.set(h.chips   || []);
}

function loadAbout() {
  const a = currentData.about;
  el('about-status').value = a.status || '';
  (a.bio || []).forEach((text, i) => {
    const field = document.getElementById(`about-bio-${i}`);
    if (field) field.value = text;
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
  el('contact-email').value    = c.email    || '';
  el('contact-github').value   = c.github   || '';
  el('contact-linkedin').value = c.linkedin || '';
}

/* ── Save section ───────────────────────────────────────────── */
function saveSection(section) {
  if (section === 'projects') return true;  /* projects are saved from the modal */

  /* Collecting form values must not leave a half-updated working copy persisted. */
  const snapshot = JSON.parse(JSON.stringify(currentData));
  try {
    switch (section) {
      case 'hero':    saveHero();    break;
      case 'about':   saveAbout();   break;
      case 'skills':  saveSkills();  break;
      case 'contact': saveContact(); break;
      default: throw new Error(`Unknown section "${section}"`);
    }
  } catch (err) {
    currentData = snapshot;
    reportError(`Không đọc được dữ liệu form "${section}"`, err);
    return false;
  }

  if (!persist('Lưu thay đổi')) {
    currentData = snapshot;
    loadSectionForms(section);
    return false;
  }
  markClean(section);
  showToast('✅ Đã lưu thành công!', 'success');
  return true;
}

function saveHero() {
  if (!tagInputs.phrases || !tagInputs.chips) throw new Error('Tag inputs không khởi tạo được');
  currentData.hero.name     = el('hero-name').value.trim();
  currentData.hero.greeting = el('hero-greeting').value.trim();
  currentData.hero.tagline  = el('hero-tagline').value.trim();
  currentData.hero.phrases  = tagInputs.phrases.get();
  currentData.hero.chips    = tagInputs.chips.get();
}

function saveAbout() {
  currentData.about.status = el('about-status').value.trim();
  currentData.about.bio = [0,1,2].map(i => {
    const field = document.getElementById(`about-bio-${i}`);
    return field ? field.value.trim() : '';
  }).filter(Boolean);
  currentData.about.stats = getStatsFromEditor();
}

function saveSkills() {
  currentData.skills = getSkillGroupsFromDOM();
}

function saveContact() {
  currentData.contact.email    = el('contact-email').value.trim();
  currentData.contact.github   = el('contact-github').value.trim();
  currentData.contact.linkedin = el('contact-linkedin').value.trim();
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
  const wrap = el('about-stats-wrap');
  const normalized = stats.length ? stats : [{num:'',label:''},{num:'',label:''},{num:'',label:''},{num:'',label:''}];
  wrap.innerHTML = normalized.map((s,i) => `
    <div class="form-row" style="margin-bottom:12px">
      <div class="form-group" style="margin-bottom:0">
        <label>Số liệu ${i+1} — Giá trị</label>
        <input type="text" class="stat-num" data-idx="${i}" value="${s.num || ''}" placeholder="4+" />
      </div>
      <div class="form-group" style="margin-bottom:0">
        <label>Nhãn</label>
        <input type="text" class="stat-label" data-idx="${i}" value="${s.label || ''}" placeholder="Dự án thực tế" />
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
  const wrap = el('skills-groups-wrap');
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
        ${ICON_OPTIONS.map(o => `<option value="${o}" ${o===group.iconType?'selected':''}>${o}</option>`).join('')}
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
    const ii = parseInt(chipEl.dataset.chipIdx, 10);
    if (!Number.isInteger(ii) || !currentData.skills[gi]?.items[ii]) {
      reportError('Không xác định được skill đã chọn', new Error(`invalid chip index "${chipEl.dataset.chipIdx}" in group ${gi}`));
      return;
    }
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
      <button type="button" class="btn-primary-toggle" title="${item.primary ? 'Bỏ primary' : 'Đặt primary'}">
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
  if (!currentData.skills[gi]) {
    reportError('Không thêm được skill', new Error(`skill group ${gi} no longer exists`));
    return;
  }
  currentData.skills[gi].items.push({ name, primary });
  renderSingleGroupItems(gi);
  markDirty('skills');
}

function addSkillGroup() {
  try {
    currentData.skills.push({ title: 'Nhóm mới', iconType: 'code', items: [] });
    renderSkillGroups(currentData.skills);
    markDirty('skills');
    /* Auto scroll to new group */
    el('skills-groups-wrap').lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (err) {
    reportError('Không thêm được nhóm skill', err);
  }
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
  const list = el('projectsAdminList');
  list.innerHTML = projects.map((p, i) => `
    <div class="project-admin-card" data-pid="${p.id}">
      <span class="drag-handle" title="Kéo để sắp xếp">⠿</span>
      <img class="project-admin-thumb"
           src="${p.image || ''}"
           alt="${escHtml(p.title)}"
           onerror="this.style.background='#1a1a2e'"
      />
      <div class="project-admin-info">
        <h4>${escHtml(p.title)}</h4>
        <p>${(p.stack || []).slice(0,4).join(' · ')}${p.stack?.length > 4 ? ' …' : ''}</p>
      </div>
      <div class="project-admin-actions">
        <button class="btn-edit-project" data-pid="${p.id}">✏️ Sửa</button>
        <button class="btn-delete-project" data-pid="${p.id}">🗑️</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.btn-edit-project').forEach(btn => {
    btn.addEventListener('click', () => {
      try {
        openModal(btn.dataset.pid);
      } catch (err) {
        reportError('Không mở được project', err);
      }
    });
  });
  list.querySelectorAll('.btn-delete-project').forEach(btn => {
    btn.addEventListener('click', () => deleteProject(btn.dataset.pid));
  });
}

function deleteProject(pid) {
  if (!confirm('Xoá project này? Không thể hoàn tác.')) return;
  const previous = currentData.projects;
  if (!previous.some(p => p.id === pid)) {
    reportError('Không xoá được project', new Error(`project "${pid}" not found`));
    return;
  }
  currentData.projects = previous.filter(p => p.id !== pid);
  if (!persist('Xoá project')) {
    currentData.projects = previous;   /* keep the UI in sync with what is stored */
    return;
  }
  renderProjectsAdminList(currentData.projects);
  showToast('🗑️ Đã xoá project', 'success');
}

/* ── Project modal ──────────────────────────────────────────── */
function openModal(pid) {
  const proj = pid ? currentData.projects.find(p => p.id === pid) : null;
  if (pid && !proj) throw new Error(`project "${pid}" not found`);
  if (!tagInputs.stack) throw new Error('Tag input "stack" không khởi tạo được');

  editingProjectId = pid;
  const modal = el('projectModal');
  el('modalTitle').textContent = pid ? 'Sửa Project' : 'Thêm Project mới';

  /* Fill form */
  el('proj-title').value    = proj?.title  || '';
  el('proj-desc').value     = proj?.desc   || '';
  el('proj-github').value   = proj?.github || '';
  el('proj-demo').value     = proj?.demo   || '';

  const imgUrl = proj?.image || '';
  el('proj-image-url').value = imgUrl;
  updateImagePreview(imgUrl);

  /* Stack */
  tagInputs.stack.set(proj?.stack || []);

  /* Filter tags */
  const tags = proj?.filterTags || '';
  el('tag-fullstack').checked = tags.includes('fullstack');
  el('tag-frontend').checked  = tags.includes('frontend');
  el('tag-team').checked      = tags.includes('team');

  /* Badges */
  const badges = proj?.badges || [];
  const teamBadge = badges.find(b => b.type === 'team');
  el('badge-team').checked          = !!teamBadge;
  el('badge-team-count').value      = teamBadge ? (teamBadge.text.match(/\d+/)?.[0] || 3) : 3;
  el('badge-solo').checked          = badges.some(b => b.type === 'solo');
  el('badge-ai').checked            = badges.some(b => b.type === 'ai');
  el('badge-fullstack-cat').checked = badges.some(b => b.text === 'Full-Stack');
  el('badge-frontend-cat').checked  = badges.some(b => b.text === 'Frontend');

  /* Case study */
  el('proj-cs-problem').value  = proj?.caseStudy?.problem  || '';
  el('proj-cs-solution').value = proj?.caseStudy?.solution || '';
  el('proj-cs-result').value   = proj?.caseStudy?.result   || '';

  modal.classList.add('open');
  el('proj-title').focus();
}

function closeModal() {
  document.getElementById('projectModal')?.classList.remove('open');
  editingProjectId = null;
}

function saveProjectFromModal() {
  let proj;
  try {
    proj = readProjectFromModal();
  } catch (err) {
    reportError('Không đọc được dữ liệu project', err);
    return false;
  }
  if (!proj) return false;   /* validation already reported to the user */

  const previous = currentData.projects;
  if (editingProjectId) {
    const idx = previous.findIndex(p => p.id === editingProjectId);
    if (idx < 0) {
      reportError('Không lưu được project', new Error(`project "${editingProjectId}" no longer exists`));
      return false;
    }
    currentData.projects = previous.map((p, i) => (i === idx ? proj : p));
  } else {
    if (previous.some(p => p.id === proj.id)) {
      showToast('⚠️ Đã có project với tên tương tự — hãy đổi tên dự án', 'error');
      return false;
    }
    currentData.projects = [...previous, proj];
  }

  if (!persist('Lưu project')) {
    currentData.projects = previous;   /* keep the UI in sync with what is stored */
    return false;
  }
  renderProjectsAdminList(currentData.projects);
  closeModal();
  showToast('✅ Đã lưu project!', 'success');
  return true;
}

/** Reads the modal form. Returns null when user-facing validation fails. */
function readProjectFromModal() {
  if (!tagInputs.stack) throw new Error('Tag input "stack" không khởi tạo được');

  const title = el('proj-title').value.trim();
  if (!title) { showToast('⚠️ Tên dự án không được để trống', 'error'); return null; }

  const id = editingProjectId || slugify(title);
  if (!id) { showToast('⚠️ Tên dự án phải chứa ít nhất một chữ cái hoặc số', 'error'); return null; }

  /* Build filter tags string */
  const tagParts = [];
  if (el('tag-fullstack').checked) tagParts.push('fullstack');
  if (el('tag-frontend').checked)  tagParts.push('frontend');
  if (el('tag-team').checked)      tagParts.push('team');

  /* Build badges */
  const badges = [];
  if (el('badge-team').checked) {
    const count = el('badge-team-count').value || '3';
    badges.push({ text: `👥 Nhóm ${count} người`, type: 'team' });
  }
  if (el('badge-solo').checked)          badges.push({ text: '👤 Solo',    type: 'solo' });
  if (el('badge-ai').checked)            badges.push({ text: '🤖 AI',      type: 'ai'   });
  if (el('badge-fullstack-cat').checked) badges.push({ text: 'Full-Stack', type: ''     });
  if (el('badge-frontend-cat').checked)  badges.push({ text: 'Frontend',   type: ''     });

  /* Build case study */
  const csP = el('proj-cs-problem').value.trim();
  const csS = el('proj-cs-solution').value.trim();
  const csR = el('proj-cs-result').value.trim();
  const caseStudy = (csP || csS || csR)
    ? { problem: csP, solution: csS, result: csR }
    : null;

  return {
    id,
    title,
    desc:       el('proj-desc').value.trim(),
    filterTags: tagParts.join(' '),
    image:      el('proj-image-url').value.trim(),
    stack:      tagInputs.stack.get(),
    badges,
    caseStudy,
    github:     el('proj-github').value.trim(),
    demo:       el('proj-demo').value.trim(),
  };
}

/* ── Image preview ──────────────────────────────────────────── */
function updateImagePreview(src) {
  const wrap = el('imgPreviewWrap');
  if (!src) {
    wrap.innerHTML = `
      <div class="img-preview-placeholder">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        <span>Chưa có ảnh</span>
      </div>`;
    return;
  }
  const img = document.createElement('img');
  img.src = src;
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
  const listEl  = el(listId);
  const inputEl = el(inputId);

  function render() {
    listEl.innerHTML = items.map((item, i) => `
      <span class="tag-chip">
        ${escHtml(item)}
        <button type="button" class="tag-remove" data-idx="${i}">×</button>
      </span>`).join('');
  }

  listEl.addEventListener('click', e => {
    if (e.target.classList.contains('tag-remove')) {
      const idx = parseInt(e.target.dataset.idx, 10);
      if (!Number.isInteger(idx) || idx < 0 || idx >= items.length) {
        reportError('Không xoá được tag', new Error(`invalid tag index "${e.target.dataset.idx}" in #${listId}`));
        return;
      }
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
  const toastEl = document.getElementById('toast');
  if (!toastEl) {
    /* No toast host: still make the message visible somewhere. */
    console[type === 'error' ? 'error' : 'log'](`[admin] ${msg}`);
    if (type === 'error') alert(msg);
    return;
  }
  toastEl.textContent = msg;
  toastEl.className = `toast ${type} show`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
}

/* ── Utilities ──────────────────────────────────────────────── */
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}

/* ── Exposed for tests ──────────────────────────────────────── */
window.AdminApp = {
  escHtml, slugify, showToast, createTagInput,
  switchSection, loadSectionForms, saveSection,
  markDirty, markClean,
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
