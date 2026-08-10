/* ============================================================
   utils.js — Shared DOM & string helpers used by render.js,
   main.js and admin.js.
   Exposes: window.PortfolioUtils
   ============================================================ */
(function () {
  'use strict';

  function $(id) {
    return document.getElementById(id);
  }

  function $$(selector, root = document) {
    return [...root.querySelectorAll(selector)];
  }

  function setHtml(id, html) {
    const el = $(id);
    if (el) el.innerHTML = html;
    return el;
  }

  function getValue(id, { trim = true } = {}) {
    const el = $(id);
    if (!el) return '';
    return trim ? el.value.trim() : el.value;
  }

  function setValue(id, value) {
    const el = $(id);
    if (el) el.value = value ?? '';
    return el;
  }

  function isChecked(id) {
    const el = $(id);
    return !!(el && el.checked);
  }

  function setChecked(id, checked) {
    const el = $(id);
    if (el) el.checked = !!checked;
    return el;
  }

  function toggleClass(target, className, force) {
    const el = typeof target === 'string' ? $(target) : target;
    if (el) el.classList.toggle(className, force);
    return el;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugify(str) {
    return String(str ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function stripProtocol(url) {
    return String(url ?? '').replace(/^https?:\/\//, '');
  }

  window.PortfolioUtils = {
    $, $$, setHtml,
    getValue, setValue, isChecked, setChecked, toggleClass,
    escapeHtml, slugify, stripProtocol,
  };
})();
