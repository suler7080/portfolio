import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

let U;
let Icons;

beforeAll(async () => {
  await import('../assets/js/utils.js');
  await import('../assets/js/icons.js');
  U = window.PortfolioUtils;
  Icons = window.PortfolioIcons;
});

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('string helpers', () => {
  it('escapeHtml escapes the characters that would break generated markup', () => {
    expect(U.escapeHtml('<img src=x onerror="alert(1)">'))
      .toBe('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
    expect(U.escapeHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
    expect(U.escapeHtml(42)).toBe('42');
    expect(U.escapeHtml(null)).toBe('');
  });

  it('slugify produces url-safe ids', () => {
    expect(U.slugify('ShopNest — E-commerce')).toBe('shopnest-e-commerce');
    expect(U.slugify('  Hello World!  ')).toBe('hello-world');
    expect(U.slugify('###')).toBe('');
  });

  it('stripProtocol removes only a leading http(s) scheme', () => {
    expect(U.stripProtocol('https://github.com/me')).toBe('github.com/me');
    expect(U.stripProtocol('http://github.com/me')).toBe('github.com/me');
    expect(U.stripProtocol('github.com/me')).toBe('github.com/me');
    expect(U.stripProtocol('ftp://github.com/me')).toBe('ftp://github.com/me');
  });
});

describe('DOM helpers', () => {
  it('reads and writes form values, trimming by default', () => {
    document.body.innerHTML = '<input id="field" value="  hello  "/>';
    expect(U.getValue('field')).toBe('hello');
    expect(U.getValue('field', { trim: false })).toBe('  hello  ');
    expect(U.getValue('missing')).toBe('');

    U.setValue('field', 'bye');
    expect(U.$('field').value).toBe('bye');
    U.setValue('field', undefined);
    expect(U.$('field').value).toBe('');
  });

  it('reads and writes checkbox state', () => {
    document.body.innerHTML = '<input type="checkbox" id="box"/>';
    expect(U.isChecked('box')).toBe(false);
    U.setChecked('box', true);
    expect(U.isChecked('box')).toBe(true);
    expect(U.isChecked('missing')).toBe(false);
  });

  it('toggleClass accepts an id or an element and tolerates missing nodes', () => {
    document.body.innerHTML = '<div id="panel"></div>';
    U.toggleClass('panel', 'open', true);
    expect(U.$('panel').classList.contains('open')).toBe(true);
    U.toggleClass(U.$('panel'), 'open', false);
    expect(U.$('panel').classList.contains('open')).toBe(false);
    expect(() => U.toggleClass('missing', 'open', true)).not.toThrow();
  });

  it('$$ returns an array and can be scoped to a root', () => {
    document.body.innerHTML = '<ul id="list"><li>a</li><li>b</li></ul><li>c</li>';
    expect(U.$$('li')).toHaveLength(3);
    expect(U.$$('li', U.$('list')).map(li => li.textContent)).toEqual(['a', 'b']);
  });

  it('setHtml fills a node by id and ignores unknown ids', () => {
    document.body.innerHTML = '<div id="slot"></div>';
    U.setHtml('slot', '<span>hi</span>');
    expect(U.$('slot').querySelector('span').textContent).toBe('hi');
    expect(U.setHtml('missing', 'x')).toBeNull();
  });
});

describe('icons', () => {
  it('builds stroked icons with the requested size and stroke width', () => {
    const svg = Icons.svgIcon('info', { size: 16, strokeWidth: 1.5 });
    expect(svg).toContain('width="16" height="16"');
    expect(svg).toContain('stroke-width="1.5"');
    expect(svg).toContain('fill="none"');
  });

  it('builds filled icons without a stroke', () => {
    const svg = Icons.svgIcon('github', { size: 20 });
    expect(svg).toContain('fill="currentColor"');
    expect(svg).not.toContain('stroke-width');
  });

  it('falls back to the code icon for an unknown name', () => {
    expect(Icons.svgIcon('nope')).toBe(Icons.svgIcon('code'));
  });

  it('hydrates <i data-icon> placeholders into real svg elements', () => {
    document.body.innerHTML = '<button><i data-icon="mail" data-icon-size="14"></i>Contact</button>';
    Icons.hydrateIcons();
    const svg = document.querySelector('button svg');
    expect(svg).not.toBeNull();
    expect(svg.getAttribute('width')).toBe('14');
    expect(document.querySelector('[data-icon]')).toBeNull();
  });
});
