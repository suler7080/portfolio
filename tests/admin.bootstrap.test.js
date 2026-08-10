import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireDomContentLoaded, loadPage } from './helpers/dom.js';

/**
 * Bootstrap-time behaviour (auto-login from sessionStorage, logout, image upload)
 * lives in its own file because admin.js only bootstraps once per document.
 */
let reload;

beforeAll(async () => {
  loadPage('admin.html');
  await import('../assets/js/utils.js');
  await import('../assets/js/icons.js');
  await import('../assets/js/data.js');
  await import('../assets/js/admin.js');

  reload = vi.fn();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...window.location, reload },
  });

  sessionStorage.setItem('admin_auth', 'true');
  fireDomContentLoaded();
});

afterAll(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('bootstrap', () => {
  it('skips the login overlay when the session is already authenticated', () => {
    expect(document.getElementById('loginOverlay').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('adminShell').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('hero-name').value).toBe(window.AdminApp.data.hero.name);
  });

  it('logging out clears the session and reloads', () => {
    document.getElementById('logoutBtn').click();
    expect(sessionStorage.getItem('admin_auth')).toBeNull();
    expect(reload).toHaveBeenCalled();
  });
});

describe('image upload', () => {
  it('forwards the upload button click to the hidden file input', () => {
    const input = document.getElementById('imgFileInput');
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    document.getElementById('btnUploadImg').click();
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it('reads the selected file into the image url field and preview', async () => {
    const input = document.getElementById('imgFileInput');
    const file = new File(['pixels'], 'shot.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });

    input.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => {
      expect(document.getElementById('proj-image-url').value).toMatch(/^data:image\/png;base64,/);
    });
    expect(document.querySelector('#imgPreviewWrap img')).not.toBeNull();
  });

  it('ignores a change event with no file selected', () => {
    const input = document.getElementById('imgFileInput');
    const field = document.getElementById('proj-image-url');
    field.value = 'kept';
    Object.defineProperty(input, 'files', { configurable: true, value: [] });

    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(field.value).toBe('kept');
  });
});
