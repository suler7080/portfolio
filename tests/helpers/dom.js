import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Loads the <body> of one of the repo's HTML pages into the jsdom document,
 * stripping <script> tags so tests control when modules are evaluated.
 */
export function loadPage(fileName) {
  const html = readFileSync(resolve(process.cwd(), fileName), 'utf8');
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1];
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/gi, '');
}

export function fireDomContentLoaded() {
  document.dispatchEvent(new window.Event('DOMContentLoaded', { bubbles: true }));
}
