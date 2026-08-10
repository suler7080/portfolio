import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireDomContentLoaded, loadPage } from './helpers/dom.js';

const observed = [];

class IntersectionObserverStub {
  constructor(cb) {
    this.cb = cb;
    IntersectionObserverStub.instances.push(this);
  }
  observe(el) { observed.push(el); }
  unobserve() {}
  disconnect() {}
  trigger(el) { this.cb([{ isIntersecting: true, target: el }], this); }
}
IntersectionObserverStub.instances = [];

let scrollIntoView;

beforeAll(async () => {
  vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
  scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.useFakeTimers();

  loadPage('index.html');
  await import('../assets/js/utils.js');
  await import('../assets/js/icons.js');
  await import('../assets/js/data.js');
  await import('../assets/js/render.js');
  await import('../assets/js/main.js');
  // render.js and main.js both bootstrap on DOMContentLoaded.
  fireDomContentLoaded();
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(() => {
  window.scrollY = 0;
  scrollIntoView.mockClear();
});

describe('typed text effect', () => {
  it('types the first phrase of the stored hero data character by character', () => {
    const typed = document.getElementById('typed');
    const [firstPhrase] = window.PortfolioData.get().hero.phrases;

    vi.advanceTimersByTime(90 * 3);
    expect(firstPhrase.startsWith(typed.textContent)).toBe(true);
    expect(typed.textContent.length).toBeGreaterThan(0);

    vi.advanceTimersByTime(90 * firstPhrase.length);
    expect(typed.textContent).toBe(firstPhrase);
  });

  it('deletes the finished phrase and moves on to the next one', () => {
    const typed = document.getElementById('typed');
    const [first, second] = window.PortfolioData.get().hero.phrases;

    expect(first[0]).not.toBe(second[0]);

    let ticks = 0;
    const limit = 200 + first.length * 4;
    while (!(typed.textContent && second.startsWith(typed.textContent)) && ticks++ < limit) {
      vi.advanceTimersByTime(50);
    }

    expect(ticks).toBeLessThan(limit);
    expect(second.startsWith(typed.textContent)).toBe(true);
  });
});

describe('navigation', () => {
  it('adds the scrolled class only past 60px', () => {
    const nav = document.getElementById('nav');
    window.scrollY = 10;
    window.dispatchEvent(new Event('scroll'));
    expect(nav.classList.contains('scrolled')).toBe(false);

    window.scrollY = 120;
    window.dispatchEvent(new Event('scroll'));
    expect(nav.classList.contains('scrolled')).toBe(true);
  });

  it('highlights the link of the section currently in view', () => {
    document.querySelectorAll('section[id]').forEach((sec, i) => {
      Object.defineProperty(sec, 'offsetTop', { value: i * 1000, configurable: true });
    });
    // #projects is the 4th section (hero, about, skills, projects, contact).
    window.scrollY = 3500;
    window.dispatchEvent(new Event('scroll'));

    const active = document.querySelector('.nav__links a.active');
    expect(active.getAttribute('href')).toBe('#projects');
  });
});

describe('mobile hamburger', () => {
  it('toggles the menu open and closes it when a link is clicked', () => {
    const hamburger = document.getElementById('hamburger');
    const list = document.getElementById('navLinks');

    hamburger.click();
    expect(hamburger.classList.contains('open')).toBe(true);
    expect(list.classList.contains('open')).toBe(true);

    hamburger.click();
    expect(list.classList.contains('open')).toBe(false);

    hamburger.click();
    list.querySelector('a').click();
    expect(hamburger.classList.contains('open')).toBe(false);
    expect(list.classList.contains('open')).toBe(false);
  });
});

describe('scroll reveal', () => {
  it('observes animated elements and reveals them after their delay', () => {
    const card = document.querySelector('.project-card');
    expect(card.classList.contains('reveal')).toBe(true);
    expect(observed).toContain(card);

    const [obs] = IntersectionObserverStub.instances;
    obs.trigger(card);
    expect(card.classList.contains('visible')).toBe(false);
    vi.advanceTimersByTime(Number(card.dataset.delay) + 1);
    expect(card.classList.contains('visible')).toBe(true);
  });
});

describe('project filter', () => {
  it('shows only cards matching the active filter and restores them with "all"', () => {
    const frontendBtn = document.getElementById('filter-frontend');
    frontendBtn.click();

    expect(frontendBtn.classList.contains('filter-btn--active')).toBe(true);
    expect(document.querySelectorAll('.filter-btn--active')).toHaveLength(1);
    for (const card of document.querySelectorAll('.project-card')) {
      expect(card.classList.contains('hidden')).toBe(!card.dataset.tags.includes('frontend'));
    }

    document.getElementById('filter-all').click();
    expect([...document.querySelectorAll('.project-card')].some(c => c.classList.contains('hidden'))).toBe(false);
  });
});

describe('contact form', () => {
  const fill = (name, email, message) => {
    document.getElementById('cname').value = name;
    document.getElementById('cemail').value = email;
    document.getElementById('cmessage').value = message;
  };
  const submit = () => document.getElementById('contactForm')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

  it('flags every empty field', () => {
    fill('', '', '');
    submit();
    for (const id of ['cname', 'cemail', 'cmessage']) {
      expect(document.getElementById(id).classList.contains('error')).toBe(true);
    }
    expect(document.getElementById('submitBtn').disabled).toBe(false);
  });

  it('flags a malformed email only', () => {
    fill('Ada', 'not-an-email', 'Hello');
    submit();
    expect(document.getElementById('cemail').classList.contains('error')).toBe(true);
    expect(document.getElementById('cname').classList.contains('error')).toBe(false);
    expect(document.getElementById('cmessage').classList.contains('error')).toBe(false);
  });

  it('confirms the submission and restores the button after 3s', () => {
    const btn = document.getElementById('submitBtn');
    const original = btn.innerHTML;
    fill('Ada', 'ada@example.com', 'Hello there');
    submit();

    expect(document.querySelectorAll('#contactForm .error')).toHaveLength(0);
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toContain('Đã gửi!');

    vi.advanceTimersByTime(3000);
    expect(btn.disabled).toBe(false);
    expect(btn.innerHTML).toBe(original);
    expect(document.getElementById('cname').value).toBe('');
  });
});

describe('smooth scroll', () => {
  it('scrolls to the target section instead of following the anchor', () => {
    const link = document.querySelector('.nav__links a[href="#about"]');
    const event = new window.MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('ignores anchors whose target does not exist', () => {
    const link = document.createElement('a');
    link.href = '#does-not-exist';
    document.body.appendChild(link);
    const event = new window.MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(scrollIntoView).not.toHaveBeenCalled();
    link.remove();
  });
});
