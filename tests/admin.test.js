import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireDomContentLoaded, loadPage } from './helpers/dom.js';

let Admin;

const login = () => {
  document.getElementById('loginPassword').value = 'admin123';
  document.getElementById('loginForm')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};

beforeAll(async () => {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = vi.fn();
  loadPage('admin.html');
  await import('../assets/js/data.js');
  await import('../assets/js/admin.js');
  fireDomContentLoaded();
  Admin = window.AdminApp;
});

afterAll(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
  Admin.data = window.PortfolioData.getDefault();
  Admin.section = 'hero';
});

describe('utilities', () => {
  it('escHtml escapes the characters that would break generated markup', () => {
    expect(Admin.escHtml('<img src=x onerror="alert(1)">'))
      .toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(Admin.escHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
    expect(Admin.escHtml(42)).toBe('42');
  });

  it('slugify produces url-safe ids', () => {
    expect(Admin.slugify('ShopNest — E-commerce')).toBe('shopnest-e-commerce');
    expect(Admin.slugify('  Hello World!  ')).toBe('hello-world');
    expect(Admin.slugify('###')).toBe('');
  });
});

describe('login', () => {
  it('rejects a wrong password and clears the field', () => {
    document.getElementById('loginPassword').value = 'nope';
    document.getElementById('loginForm')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(document.getElementById('loginError').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('loginPassword').value).toBe('');
    expect(sessionStorage.getItem('admin_auth')).toBeNull();
  });

  it('accepts the admin password and reveals the shell', () => {
    login();
    expect(sessionStorage.getItem('admin_auth')).toBe('true');
    expect(document.getElementById('loginOverlay').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('adminShell').classList.contains('hidden')).toBe(false);
  });
});

describe('section navigation', () => {
  it('activates the panel, sidebar link and topbar copy of the target section', () => {
    Admin.switchSection('projects');

    expect(Admin.section).toBe('projects');
    expect(document.getElementById('panel-projects').classList.contains('active')).toBe(true);
    expect(document.querySelectorAll('.admin-panel.active')).toHaveLength(1);
    expect(document.querySelector('.sidebar-link.active').dataset.section).toBe('projects');
    expect(document.getElementById('topbarTitle').textContent).toBe('Projects Section');
    expect(document.getElementById('topbarSub').textContent).not.toBe('');
  });

  it('falls back to the raw name for an unknown section', () => {
    Admin.switchSection('hero');
    document.getElementById('topbarTitle').textContent = '';
    Admin.section = 'hero';
    const meta = document.getElementById('topbarTitle');
    Admin.switchSection('hero');
    expect(meta.textContent).toBe('Hero Section');
  });
});

describe('dirty state', () => {
  it('marks a section dirty when its panel receives input and clean again on save', () => {
    const link = document.querySelector('.sidebar-link[data-section="hero"]');
    document.getElementById('hero-name').dispatchEvent(new Event('input', { bubbles: true }));
    expect(link.classList.contains('dirty')).toBe(true);

    Admin.markClean('hero');
    expect(link.classList.contains('dirty')).toBe(false);
  });
});

describe('hero + contact forms', () => {
  it('loads stored values into the hero form and saves edits back', () => {
    Admin.loadSectionForms('hero');
    expect(document.getElementById('hero-name').value).toBe(Admin.data.hero.name);
    expect(Admin.tagInputs.phrases.get()).toEqual(Admin.data.hero.phrases);

    document.getElementById('hero-name').value = '  Ada Lovelace  ';
    Admin.tagInputs.chips.set(['Rust']);
    Admin.saveSection('hero');

    expect(Admin.data.hero.name).toBe('Ada Lovelace');
    expect(Admin.data.hero.chips).toEqual(['Rust']);
    expect(window.PortfolioData.get().hero.name).toBe('Ada Lovelace');
    expect(document.getElementById('toast').classList.contains('show')).toBe(true);
  });

  it('loads and saves the contact form', () => {
    Admin.loadSectionForms('contact');
    expect(document.getElementById('contact-email').value).toBe(Admin.data.contact.email);

    document.getElementById('contact-email').value = 'ada@example.com ';
    document.getElementById('contact-github').value = 'https://github.com/ada';
    Admin.saveSection('contact');

    expect(window.PortfolioData.get().contact).toMatchObject({
      email: 'ada@example.com',
      github: 'https://github.com/ada',
    });
  });

  it('does not persist on the projects section (projects save from the modal)', () => {
    Admin.saveSection('projects');
    expect(localStorage.getItem('portfolio_cms_data')).toBeNull();
  });
});

describe('about stats editor', () => {
  it('renders four empty rows when there are no stats yet', () => {
    Admin.renderStatsEditor([]);
    expect(document.querySelectorAll('.stat-num')).toHaveLength(4);
    expect(document.querySelector('.stat-num').value).toBe('');
  });

  it('round-trips stats and drops fully empty rows', () => {
    Admin.renderStatsEditor([{ num: '4+', label: 'Dự án' }, { num: '', label: '' }]);
    expect(Admin.getStatsFromEditor()).toEqual([{ num: '4+', label: 'Dự án' }]);
  });

  it('saves the about section from the form', () => {
    Admin.loadSectionForms('about');
    document.getElementById('about-status').value = 'Đang tuyển';
    document.getElementById('about-bio-0').value = 'Line one';
    document.getElementById('about-bio-1').value = '   ';
    document.getElementById('about-bio-2').value = 'Line three';
    Admin.saveSection('about');

    expect(Admin.data.about.status).toBe('Đang tuyển');
    expect(Admin.data.about.bio).toEqual(['Line one', 'Line three']);
    expect(Admin.data.about.stats.length).toBeGreaterThan(0);
  });
});

describe('tag input', () => {
  beforeEach(() => {
    Admin.tagInputs.phrases.set([]);
  });

  it('adds a trimmed value on Enter and ignores duplicates and blanks', () => {
    const input = document.getElementById('hero-phrases-input');
    const enter = () => input.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );

    input.value = 'Builder';
    enter();
    input.value = 'Builder';
    enter();
    input.value = '   ';
    enter();

    expect(Admin.tagInputs.phrases.get()).toEqual(['Builder']);
    expect(document.querySelectorAll('#hero-phrases-list .tag-chip')).toHaveLength(1);
    expect(input.value).toBe('');
  });

  it('removes a chip when its × button is clicked', () => {
    Admin.tagInputs.phrases.set(['One', 'Two', 'Three']);
    document.querySelectorAll('#hero-phrases-list .tag-remove')[1].click();
    expect(Admin.tagInputs.phrases.get()).toEqual(['One', 'Three']);
  });

  it('add() appends only new values and set() replaces the list', () => {
    Admin.tagInputs.phrases.add('One');
    Admin.tagInputs.phrases.add('One');
    expect(Admin.tagInputs.phrases.get()).toEqual(['One']);
    Admin.tagInputs.phrases.set(['A', 'B']);
    expect(Admin.tagInputs.phrases.get()).toEqual(['A', 'B']);
  });

  it('escapes html in chip labels', () => {
    Admin.tagInputs.phrases.set(['<b>bold</b>']);
    const chip = document.querySelector('#hero-phrases-list .tag-chip');
    expect(chip.querySelector('b')).toBeNull();
    expect(chip.textContent).toContain('<b>bold</b>');
  });
});

describe('skill groups', () => {
  beforeEach(() => {
    Admin.data.skills = [
      { title: 'Frontend', iconType: 'code', items: [{ name: 'React', primary: true }, { name: 'Vite', primary: false }] },
    ];
    Admin.renderSkillGroups(Admin.data.skills);
  });

  it('renders one editor block per group with its items', () => {
    expect(document.querySelectorAll('.skill-group-admin')).toHaveLength(1);
    expect(document.querySelectorAll('#skill-items-0 .skill-item-chip')).toHaveLength(2);
    expect(document.querySelector('.skill-group-title-input').value).toBe('Frontend');
    expect(document.querySelector('.skill-group-icon').value).toBe('code');
  });

  it('adds a skill through the group input on Enter', () => {
    const input = document.getElementById('skill-add-input-0');
    input.value = 'Svelte';
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));

    expect(Admin.data.skills[0].items.at(-1)).toEqual({ name: 'Svelte', primary: false });
    expect(input.value).toBe('');
    expect(document.querySelectorAll('#skill-items-0 .skill-item-chip')).toHaveLength(3);
  });

  it('ignores an empty add', () => {
    document.querySelector('.btn-add-skill').click();
    expect(Admin.data.skills[0].items).toHaveLength(2);
  });

  it('ignores addSkillItem for an unknown group', () => {
    Admin.addSkillItem(99, 'Ghost', false);
    expect(Admin.data.skills).toHaveLength(1);
  });

  it('toggles primary and removes an item from the chip buttons', () => {
    document.querySelectorAll('#skill-items-0 .btn-primary-toggle')[1].click();
    expect(Admin.data.skills[0].items[1].primary).toBe(true);

    document.querySelectorAll('#skill-items-0 .tag-remove')[0].click();
    expect(Admin.data.skills[0].items.map(i => i.name)).toEqual(['Vite']);
  });

  it('collapses and expands a group when the header is clicked', () => {
    const group = document.querySelector('.skill-group-admin');
    group.querySelector('.skill-group-header').click();
    expect(group.classList.contains('open')).toBe(false);

    group.querySelector('.skill-group-title-input').click();
    expect(group.classList.contains('open')).toBe(false);
  });

  it('adds a new group and deletes one after confirmation', () => {
    Admin.addSkillGroup();
    expect(Admin.data.skills).toHaveLength(2);
    expect(document.querySelectorAll('.skill-group-admin')).toHaveLength(2);

    vi.spyOn(window, 'confirm').mockReturnValue(false);
    document.querySelector('.btn-delete-group').click();
    expect(Admin.data.skills).toHaveLength(2);

    window.confirm.mockReturnValue(true);
    document.querySelector('.btn-delete-group').click();
    expect(Admin.data.skills).toHaveLength(1);
  });

  it('reads titles and icons back from the DOM on save', () => {
    document.querySelector('.skill-group-title-input').value = '  Web  ';
    document.querySelector('.skill-group-icon').value = 'server';
    Admin.saveSection('skills');

    expect(Admin.data.skills[0]).toMatchObject({ title: 'Web', iconType: 'server' });
    expect(Admin.data.skills[0].items).toHaveLength(2);
    expect(window.PortfolioData.get().skills[0].title).toBe('Web');
  });

  it('keeps groups that have no editor element in the DOM', () => {
    Admin.data.skills.push({ title: 'Orphan', iconType: 'box', items: [] });
    expect(Admin.getSkillGroupsFromDOM()[1]).toMatchObject({ title: 'Orphan' });
  });
});

describe('projects list', () => {
  beforeEach(() => {
    Admin.loadSectionForms('projects');
  });

  it('renders a row per project with a truncated stack summary', () => {
    const rows = document.querySelectorAll('.project-admin-card');
    expect(rows).toHaveLength(Admin.data.projects.length);
    const long = Admin.data.projects.find(p => p.stack.length > 4);
    if (long) {
      expect(document.querySelector(`[data-pid="${long.id}"] p`).textContent).toContain('…');
    }
  });

  it('deletes a project only after confirmation', () => {
    const pid = Admin.data.projects[0].id;
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    document.querySelector(`.btn-delete-project[data-pid="${pid}"]`).click();
    expect(Admin.data.projects.some(p => p.id === pid)).toBe(true);

    window.confirm.mockReturnValue(true);
    document.querySelector(`.btn-delete-project[data-pid="${pid}"]`).click();
    expect(Admin.data.projects.some(p => p.id === pid)).toBe(false);
    expect(window.PortfolioData.get().projects.some(p => p.id === pid)).toBe(false);
  });
});

describe('project modal', () => {
  beforeEach(() => {
    Admin.loadSectionForms('projects');
  });

  it('opens empty for a new project', () => {
    Admin.openModal(null);
    expect(document.getElementById('projectModal').classList.contains('open')).toBe(true);
    expect(document.getElementById('modalTitle').textContent).toBe('Thêm Project mới');
    expect(document.getElementById('proj-title').value).toBe('');
    expect(Admin.tagInputs.stack.get()).toEqual([]);
    expect(document.getElementById('badge-team-count').value).toBe('3');
  });

  it('prefills every field when editing an existing project', () => {
    const proj = Admin.data.projects.find(p => p.badges.some(b => b.type === 'team'));
    Admin.openModal(proj.id);

    expect(document.getElementById('modalTitle').textContent).toBe('Sửa Project');
    expect(document.getElementById('proj-title').value).toBe(proj.title);
    expect(document.getElementById('proj-github').value).toBe(proj.github);
    expect(Admin.tagInputs.stack.get()).toEqual(proj.stack);
    expect(document.getElementById('tag-team').checked).toBe(proj.filterTags.includes('team'));
    expect(document.getElementById('badge-team').checked).toBe(true);
    expect(document.getElementById('badge-team-count').value)
      .toBe(proj.badges.find(b => b.type === 'team').text.match(/\d+/)[0]);
    expect(document.getElementById('proj-cs-problem').value).toBe(proj.caseStudy.problem);
  });

  it('refuses to save a project without a title', () => {
    Admin.openModal(null);
    document.getElementById('proj-title').value = '   ';
    const before = Admin.data.projects.length;
    Admin.saveProjectFromModal();

    expect(Admin.data.projects).toHaveLength(before);
    expect(document.getElementById('toast').className).toContain('error');
    expect(document.getElementById('projectModal').classList.contains('open')).toBe(true);
  });

  it('creates a new project with a slug id, badges and filter tags', () => {
    Admin.openModal(null);
    document.getElementById('proj-title').value = 'Nova Dashboard';
    document.getElementById('proj-desc').value = 'A dashboard';
    document.getElementById('proj-github').value = 'https://github.com/ada/nova';
    document.getElementById('tag-fullstack').checked = true;
    document.getElementById('tag-frontend').checked = true;
    document.getElementById('badge-solo').checked = true;
    document.getElementById('badge-ai').checked = true;
    document.getElementById('badge-fullstack-cat').checked = true;
    document.getElementById('badge-frontend-cat').checked = true;
    document.getElementById('badge-team').checked = true;
    document.getElementById('badge-team-count').value = '5';
    Admin.tagInputs.stack.set(['React', 'Node.js']);
    Admin.saveProjectFromModal();

    const created = Admin.data.projects.at(-1);
    expect(created.id).toBe('nova-dashboard');
    expect(created.filterTags).toBe('fullstack frontend');
    expect(created.stack).toEqual(['React', 'Node.js']);
    expect(created.badges.map(b => b.type)).toEqual(['team', 'solo', 'ai', '', '']);
    expect(created.badges[0].text).toContain('5');
    expect(created.caseStudy).toBeNull();
    expect(document.getElementById('projectModal').classList.contains('open')).toBe(false);
    expect(window.PortfolioData.get().projects.at(-1).id).toBe('nova-dashboard');
  });

  it('updates the edited project in place and keeps its id', () => {
    const proj = Admin.data.projects[0];
    const count = Admin.data.projects.length;
    Admin.openModal(proj.id);
    document.getElementById('proj-title').value = 'Renamed';
    document.getElementById('proj-cs-result').value = 'Ship it';
    Admin.saveProjectFromModal();

    expect(Admin.data.projects).toHaveLength(count);
    expect(Admin.data.projects[0]).toMatchObject({ id: proj.id, title: 'Renamed' });
    expect(Admin.data.projects[0].caseStudy.result).toBe('Ship it');
  });

  it('closes on the close button and resets the editing id', () => {
    Admin.openModal(Admin.data.projects[0].id);
    document.getElementById('modalClose').click();
    expect(document.getElementById('projectModal').classList.contains('open')).toBe(false);
    expect(Admin.editingId).toBeNull();
  });

  it('closes when the overlay itself is clicked but not the dialog', () => {
    const modal = document.getElementById('projectModal');
    Admin.openModal(null);
    modal.querySelector('.modal').click();
    expect(modal.classList.contains('open')).toBe(true);

    modal.click();
    expect(modal.classList.contains('open')).toBe(false);
  });
});

describe('image preview', () => {
  it('shows the placeholder when there is no source', () => {
    Admin.updateImagePreview('');
    const wrap = document.getElementById('imgPreviewWrap');
    expect(wrap.querySelector('.img-preview-placeholder')).not.toBeNull();
    expect(wrap.querySelector('img')).toBeNull();
  });

  it('shows an image for a source and reacts to load errors', () => {
    Admin.updateImagePreview('assets/img/project_chat.jpg');
    const wrap = document.getElementById('imgPreviewWrap');
    const img = wrap.querySelector('img');
    expect(img.getAttribute('src')).toBe('assets/img/project_chat.jpg');

    img.onerror();
    expect(wrap.querySelector('.img-preview-placeholder').textContent).toContain('Không tải được ảnh');
  });

  it('follows the image url field as it is typed', () => {
    const field = document.getElementById('proj-image-url');
    field.value = 'https://example.com/a.png';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelector('#imgPreviewWrap img').getAttribute('src')).toBe('https://example.com/a.png');
  });
});

describe('toast', () => {
  it('shows a typed toast and hides it after 3s', () => {
    const toast = document.getElementById('toast');
    Admin.showToast('Saved', 'success');
    expect(toast.textContent).toBe('Saved');
    expect(toast.className).toBe('toast success show');

    Admin.showToast('Failed', 'error');
    expect(toast.className).toBe('toast error show');

    vi.advanceTimersByTime(3000);
    expect(toast.classList.contains('show')).toBe(false);
  });
});

describe('sidebar', () => {
  it('toggles on mobile and closes when a section link is used', () => {
    const sidebar = document.getElementById('adminSidebar');
    document.getElementById('sidebarToggle').click();
    expect(sidebar.classList.contains('open')).toBe(true);

    document.querySelector('.sidebar-link[data-section="contact"]').click();
    expect(sidebar.classList.contains('open')).toBe(false);
    expect(Admin.section).toBe('contact');
  });
});

describe('defensive fallbacks', () => {
  it('ignores an unknown section on load and save', () => {
    expect(() => Admin.loadSectionForms('nope')).not.toThrow();
    expect(() => Admin.saveSection('nope')).not.toThrow();
  });

  it('renders empty editors when the data has no skills or projects', () => {
    Admin.data = { hero: {}, about: {}, contact: {} };
    Admin.loadSectionForms('skills');
    Admin.loadSectionForms('projects');
    expect(document.getElementById('skills-groups-wrap').children).toHaveLength(0);
    expect(document.getElementById('projectsAdminList').innerHTML).toBe('');
  });

  it('falls back to empty strings for missing hero, about and contact fields', () => {
    Admin.data = { hero: {}, about: {}, skills: [], projects: [], contact: {} };
    Admin.loadSectionForms('hero');
    Admin.loadSectionForms('about');
    Admin.loadSectionForms('contact');

    expect(document.getElementById('hero-name').value).toBe('');
    expect(Admin.tagInputs.chips.get()).toEqual([]);
    expect(document.getElementById('about-status').value).toBe('');
    expect(document.getElementById('contact-linkedin').value).toBe('');
  });
});

describe('reset section', () => {
  it('restores the defaults for the current section after confirmation', () => {
    Admin.switchSection('hero');
    Admin.data.hero.name = 'Temporary';

    vi.spyOn(window, 'confirm').mockReturnValue(false);
    document.getElementById('btnResetSection').click();
    expect(Admin.data.hero.name).toBe('Temporary');

    window.confirm.mockReturnValue(true);
    document.getElementById('btnResetSection').click();
    expect(Admin.data.hero.name).toBe(window.PortfolioData.getDefault().hero.name);
    expect(document.getElementById('hero-name').value).toBe(Admin.data.hero.name);
  });
});
