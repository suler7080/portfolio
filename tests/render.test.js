import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadPage } from './helpers/dom.js';

let R;
let data;

beforeAll(async () => {
  loadPage('index.html');
  await import('../assets/js/data.js');
  await import('../assets/js/render.js');
  R = window.PortfolioRender;
});

beforeEach(() => {
  localStorage.clear();
  loadPage('index.html');
  data = window.PortfolioData.getDefault();
});

describe('helpers', () => {
  it('initials takes the first letter of the first and last word', () => {
    expect(R.initials('Nguyễn Minh Khoa')).toBe('NK');
    expect(R.initials('  ada   lovelace  ')).toBe('AL');
    expect(R.initials('Cher')).toBe('CC');
  });

  it('badgeClass maps known types and ignores unknown ones', () => {
    expect(R.badgeClass('team')).toBe('project-badge--team');
    expect(R.badgeClass('solo')).toBe('project-badge--solo');
    expect(R.badgeClass('ai')).toBe('project-badge--ai');
    expect(R.badgeClass('')).toBe('');
    expect(R.badgeClass('unknown')).toBe('');
  });

  it('stripProtocol removes only a leading http(s) scheme', () => {
    expect(R.stripProtocol('https://github.com/me')).toBe('github.com/me');
    expect(R.stripProtocol('http://github.com/me')).toBe('github.com/me');
    expect(R.stripProtocol('github.com/me')).toBe('github.com/me');
    expect(R.stripProtocol('ftp://github.com/me')).toBe('ftp://github.com/me');
  });
});

describe('renderHero', () => {
  it('renders greeting, name, tagline, chips and the typed placeholder', () => {
    R.renderHero(data.hero);
    const hero = document.getElementById('hero');
    expect(hero.querySelector('.hero__greeting').textContent).toBe(data.hero.greeting);
    expect(hero.querySelector('.hero__name').textContent).toBe(data.hero.name);
    expect(hero.querySelector('.hero__tagline strong')).not.toBeNull();
    expect([...hero.querySelectorAll('.chip')].map(c => c.textContent)).toEqual(data.hero.chips);
    expect(hero.querySelector('#typed').textContent).toBe('');
  });

  it('renders no chips when the list is empty', () => {
    R.renderHero({ ...data.hero, chips: [] });
    expect(document.querySelectorAll('#hero .chip')).toHaveLength(0);
  });
});

describe('renderAbout', () => {
  it('renders avatar initials, status, bio paragraphs and stats', () => {
    R.renderAbout(data.about, 'Ada Lovelace');
    const about = document.getElementById('about');
    expect(about.querySelector('.about__avatar-inner span').textContent).toBe('AL');
    expect(about.querySelector('.about__status').textContent).toContain(data.about.status);
    expect(about.querySelectorAll('.about__text > p')).toHaveLength(data.about.bio.length);
    const facts = [...about.querySelectorAll('.fact')];
    expect(facts).toHaveLength(data.about.stats.length);
    expect(facts[0].querySelector('.fact__num').textContent).toBe(data.about.stats[0].num);
    expect(facts[0].querySelector('.fact__label').textContent).toBe(data.about.stats[0].label);
  });
});

describe('renderSkills', () => {
  it('renders one group per entry and marks primary skills', () => {
    R.renderSkills(data.skills);
    const groups = [...document.querySelectorAll('.skill-group')];
    expect(groups).toHaveLength(data.skills.length);
    expect(groups[0].querySelector('.skill-group__title').textContent).toContain(data.skills[0].title);
    const primaries = data.skills[0].items.filter(i => i.primary).length;
    expect(groups[0].querySelectorAll('.skill-tag--primary')).toHaveLength(primaries);
  });

  it('falls back to the code icon for an unknown iconType', () => {
    R.renderSkills([
      { title: 'Other', iconType: 'nope', items: [{ name: 'Bash' }] },
      { title: 'Frontend', iconType: 'code', items: [{ name: 'React' }] },
    ]);
    const [fallback, explicit] = document.querySelectorAll('.skill-group__title');
    expect(fallback.querySelector('svg').outerHTML).toBe(explicit.querySelector('svg').outerHTML);
  });
});

describe('renderProjects', () => {
  it('renders a card per project with filter tags, links and stack', () => {
    R.renderProjects(data.projects);
    const cards = [...document.querySelectorAll('.project-card')];
    expect(cards).toHaveLength(data.projects.length);
    const first = data.projects[0];
    const card = document.getElementById(`project-${first.id}`);
    expect(card.dataset.tags).toBe(first.filterTags);
    expect(card.querySelector('.project-card__title').textContent).toBe(first.title);
    expect(card.querySelector('img').getAttribute('src')).toBe(first.image);
    expect(card.querySelector('a[aria-label="GitHub"]').getAttribute('href')).toBe(first.github);
    expect(card.querySelector('a[aria-label="Live Demo"]').getAttribute('href')).toBe(first.demo);
    expect([...card.querySelectorAll('.project-card__stack code')].map(c => c.textContent)).toEqual(first.stack);
    expect(document.querySelectorAll('.filter-btn')).toHaveLength(4);
  });

  it('renders the case study block only when the project has one', () => {
    R.renderProjects([
      { ...data.projects[0], id: 'with-cs' },
      { ...data.projects[1], id: 'without-cs', caseStudy: null },
    ]);
    expect(document.querySelector('#project-with-cs .case-study')).not.toBeNull();
    expect(document.querySelector('#project-without-cs .case-study')).toBeNull();
    expect(document.querySelector('#project-with-cs .case-study').textContent)
      .toContain(data.projects[0].caseStudy.result);
  });
});

describe('renderContact', () => {
  it('renders contact cards with protocol-stripped labels and the form', () => {
    R.renderContact(data.contact);
    expect(document.getElementById('contact-email').getAttribute('href')).toBe(`mailto:${data.contact.email}`);
    expect(document.querySelector('#contact-github .contact-card__value').textContent.trim())
      .toBe(R.stripProtocol(data.contact.github));
    expect(document.querySelector('#contact-linkedin .contact-card__value').textContent.trim())
      .toBe(R.stripProtocol(data.contact.linkedin));
    expect(document.getElementById('contact-cv').hasAttribute('download')).toBe(true);
    for (const id of ['cname', 'cemail', 'cmessage', 'submitBtn', 'contactForm']) {
      expect(document.getElementById(id)).not.toBeNull();
    }
  });
});

describe('renderFooter', () => {
  it('renders the author name and the current year', () => {
    R.renderFooter('Ada Lovelace');
    const copy = document.querySelector('.footer__copy').textContent;
    expect(copy).toContain('Ada Lovelace');
    expect(copy).toContain(String(new Date().getFullYear()));
  });
});

describe('renderAll', () => {
  it('renders every section from stored data and sets the page title', () => {
    const stored = window.PortfolioData.getDefault();
    stored.hero.name = 'Stored Name';
    window.PortfolioData.save(stored);

    R.renderAll();

    expect(document.title).toBe('Stored Name — Full-Stack Developer');
    expect(document.querySelector('#hero .hero__name').textContent).toBe('Stored Name');
    for (const id of ['about', 'skills', 'projects', 'contact', 'footer']) {
      expect(document.getElementById(id).innerHTML.trim()).not.toBe('');
    }
  });
});
