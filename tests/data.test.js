import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

const KEY = 'portfolio_cms_data';
let PortfolioData;

beforeAll(async () => {
  await import('../assets/js/data.js');
  PortfolioData = window.PortfolioData;
});

beforeEach(() => {
  localStorage.clear();
});

describe('PortfolioData.getDefault', () => {
  it('returns the full default content tree', () => {
    const d = PortfolioData.getDefault();
    expect(Object.keys(d).sort()).toEqual(['about', 'contact', 'hero', 'projects', 'skills']);
    expect(d.hero.phrases.length).toBeGreaterThan(0);
    expect(d.about.stats).toHaveLength(4);
    expect(d.skills.length).toBeGreaterThan(0);
    expect(d.projects.length).toBeGreaterThan(0);
  });

  it('returns a deep clone that cannot mutate the shared defaults', () => {
    const a = PortfolioData.getDefault();
    a.hero.name = 'Mutated';
    a.projects[0].stack.push('Fortran');
    const b = PortfolioData.getDefault();
    expect(b.hero.name).not.toBe('Mutated');
    expect(b.projects[0].stack).not.toContain('Fortran');
  });

  it('gives every project the fields the renderer relies on', () => {
    const { projects } = PortfolioData.getDefault();
    const ids = projects.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of projects) {
      expect(p).toMatchObject({
        id: expect.any(String),
        title: expect.any(String),
        desc: expect.any(String),
        filterTags: expect.any(String),
        image: expect.any(String),
        github: expect.any(String),
        demo: expect.any(String),
      });
      expect(Array.isArray(p.stack)).toBe(true);
      expect(Array.isArray(p.badges)).toBe(true);
    }
  });
});

describe('PortfolioData.get', () => {
  it('falls back to defaults when nothing is stored', () => {
    expect(PortfolioData.get()).toEqual(PortfolioData.getDefault());
  });

  it('returns the stored payload when present', () => {
    const stored = PortfolioData.getDefault();
    stored.hero.name = 'Stored';
    localStorage.setItem(KEY, JSON.stringify(stored));
    expect(PortfolioData.get()).toEqual(stored);
  });

  it('falls back to defaults when the stored payload is corrupted', () => {
    localStorage.setItem(KEY, '{not json');
    expect(PortfolioData.get()).toEqual(PortfolioData.getDefault());
  });

  it('falls back to defaults when the stored payload is structurally invalid', () => {
    localStorage.setItem(KEY, JSON.stringify({ hero: { name: 'Stored' } }));
    expect(PortfolioData.get()).toEqual(PortfolioData.getDefault());
  });

  it('reports the failure stage instead of swallowing it', () => {
    const stages = [];
    const listener = e => stages.push(e.detail.stage);
    window.addEventListener('portfoliodata:error', listener);
    localStorage.setItem(KEY, '{not json');
    PortfolioData.get();
    localStorage.setItem(KEY, JSON.stringify({ hero: {} }));
    PortfolioData.get();
    window.removeEventListener('portfoliodata:error', listener);
    expect(stages).toEqual(['parse', 'validate']);
  });
});

describe('PortfolioData.save / reset', () => {
  it('round-trips data through localStorage', () => {
    const data = PortfolioData.getDefault();
    data.contact.email = 'me@example.com';
    PortfolioData.save(data);
    expect(JSON.parse(localStorage.getItem(KEY)).contact.email).toBe('me@example.com');
    expect(PortfolioData.get().contact.email).toBe('me@example.com');
  });

  it('rejects a structurally invalid payload instead of overwriting good data', () => {
    expect(() => PortfolioData.save({ hero: { name: 'Temp' } })).toThrow(PortfolioData.StorageError);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('reset drops the stored payload so defaults come back', () => {
    const data = PortfolioData.getDefault();
    data.hero.name = 'Temp';
    PortfolioData.save(data);
    PortfolioData.reset();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(PortfolioData.get()).toEqual(PortfolioData.getDefault());
  });
});
