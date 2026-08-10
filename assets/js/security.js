/* ============================================================
   security.js — Shared output-encoding helpers
   Loaded before render.js / admin.js on every page.
   ============================================================ */
(() => {
'use strict';

const SAFE_URL_SCHEMES = ['http:', 'https:', 'mailto:'];

/* Escapes every HTML-significant character. Use for any value
   interpolated into markup, including attribute values. */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Escapes markup but keeps a small allowlist of formatting tags
   (<strong>, <b>, <em>, <i>, <br>) so editorial copy can be styled. */
function sanitizeInlineHtml(value) {
  return escapeHtml(value)
    .replace(/&lt;(\/?)(strong|b|em|i)&gt;/gi, '<$1$2>')
    .replace(/&lt;br\s*\/?&gt;/gi, '<br>');
}

/* Returns the URL when it uses a safe scheme (or is relative),
   otherwise an empty string. `allowDataImage` additionally permits
   base64 image data URIs, used for locally uploaded thumbnails. */
function safeUrl(value, { allowDataImage = false } = {}) {
  const url = String(value ?? '').trim();
  if (!url) return '';

  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  if (!scheme) return url.startsWith('//') ? '' : url;

  const proto = scheme[1].toLowerCase() + ':';
  if (SAFE_URL_SCHEMES.includes(proto)) return url;
  if (allowDataImage && /^data:image\/(png|jpeg|gif|webp|avif);base64,[a-z0-9+/=\s]+$/i.test(url)) return url;
  return '';
}

/* SHA-256 hex digest. Requires a secure context (https:// or localhost). */
async function sha256Hex(value) {
  if (!window.crypto?.subtle) {
    throw new Error('Web Crypto unavailable — serve this page over https:// or localhost');
  }
  const bytes = new TextEncoder().encode(String(value));
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

window.PortfolioSecurity = { escapeHtml, sanitizeInlineHtml, safeUrl, sha256Hex };
})();
