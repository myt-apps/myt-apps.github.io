// Checks the apps page with fake GitHub answers: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const site = read('assets/site.js');
const tv = read('tv/tv.js');
const REPO = 'myt-apps/masjid-time-releases';
const apkUrl = `https://github.com/${REPO}/releases/download/v1.11.0-build42/MasjidTime-1.11.0.apk`;

const release = {
  tag_name: 'v1.11.0-build42', published_at: '2026-12-20T10:00:00Z',
  assets: [
    { name: 'latest.json', size: 1, browser_download_url: `https://github.com/${REPO}/releases/download/v1.11.0-build42/latest.json` },
    { name: 'MasjidTime-1.11.0.apk', size: 23456789, digest: 'sha256:' + 'ab'.repeat(32), browser_download_url: apkUrl },
  ],
};

const PLOT = 'myt-apps/plot-map-releases';
const plotApk = `https://github.com/${PLOT}/releases/download/v0.1.0-build105/PlotMap-0.1.0.apk`;
const plotRelease = {
  tag_name: 'v0.1.0-build105', published_at: '2026-12-28T10:00:00Z',
  assets: [{ name: 'PlotMap-0.1.0.apk', size: 5242880, digest: 'sha256:' + 'cd'.repeat(32), browser_download_url: plotApk }],
};

function fakeFetch(mode) {
  return async (url) => {
    if (mode === 'ok' && String(url).includes(PLOT)) return { status: 200, ok: true, json: async () => plotRelease };
    if (mode === 'offline') throw new Error('offline');
    if (mode === 'missing') return { status: 404, ok: false, json: async () => ({}) };
    if (mode === 'limited') return { status: 403, ok: false, json: async () => ({}) };
    if (mode === 'foreign') return { status: 200, ok: true, json: async () => ({ tag_name: 'v9', assets: [{ name: 'x.apk', size: 1, browser_download_url: 'https://example.com/x.apk' }] }) };
    return { status: 200, ok: true, json: async () => release };
  };
}

async function load(file, mode, extra) {
  const dom = new JSDOM(read(file), { runScripts: 'outside-only', url: 'https://myt-apps.github.io/' + (file.startsWith('tv') ? 'tv/' : '') });
  const w = dom.window;
  w.fetch = fakeFetch(mode);
  w.eval(site);
  if (extra) w.eval(extra.replace('location.replace(apk.url)', 'window.__went = apk.url'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  await new Promise((r) => setTimeout(r, 50));
  return w;
}

const card = (w) => w.document.querySelector('#masjid-time');
const button = (w) => card(w).querySelector('.actions .btn');

test('a release fills in the download button, version, size and fingerprint', async () => {
  const w = await load('index.html', 'ok');
  assert.equal(button(w).getAttribute('href'), apkUrl);
  assert.match(card(w).querySelector('[data-meta]').textContent, /^Version 1\.11\.0 · 22\.4 MB/);
  assert.equal(card(w).querySelector('[data-sha]').textContent, 'ab'.repeat(32));
  assert.equal(card(w).querySelector('[data-check]').hidden, false);
  w.close();
});

test('Plot Map fills in from its own releases repo', async () => {
  const w = await load('index.html', 'ok');
  const plot = w.document.querySelector('#plot-map');
  assert.equal(plot.querySelector('[data-download]').getAttribute('href'), plotApk);
  assert.match(plot.querySelector('[data-meta]').textContent, /^Version 0\.1\.0 · 5\.0 MB/);
  assert.equal(plot.querySelector('[data-sha]').textContent, 'cd'.repeat(32));
  // Masjid Time still links its own file, not Plot Map's.
  assert.equal(button(w).getAttribute('href'), apkUrl);
  w.close();
});

test('no release yet shows "Download coming soon"', async () => {
  const w = await load('index.html', 'missing');
  assert.equal(button(w).textContent, 'Download coming soon');
  assert.equal(button(w).getAttribute('href'), null);
  w.close();
});

for (const mode of ['offline', 'limited']) {
  test(`GitHub ${mode}: the button keeps the releases page link`, async () => {
    const w = await load('index.html', mode);
    assert.equal(button(w).getAttribute('href'), `https://github.com/${REPO}/releases/latest`);
    w.close();
  });
}

test('a file from anywhere else is never linked', async () => {
  const w = await load('index.html', 'foreign');
  assert.equal(button(w).textContent, 'Download coming soon');
  w.close();
});

test('the TV address starts the newest download', async () => {
  const w = await load('tv/index.html', 'ok', tv);
  assert.equal(w.__went, apkUrl);
  w.close();
});

test('the TV address says "coming soon" with no release', async () => {
  const w = await load('tv/index.html', 'missing', tv);
  assert.equal(w.document.getElementById('status').textContent, 'The TV download is coming soon.');
  w.close();
});

test('every local file the pages point to exists', () => {
  for (const page of ['index.html', 'tv/index.html', '404.html']) {
    const dir = path.dirname(path.join(root, page));
    for (const [, ref] of read(page).matchAll(/(?:src|href)="([^"#:]+)"/g)) {
      const target = ref.startsWith('/') ? path.join(root, ref) : path.join(dir, ref);
      const file = fs.existsSync(target) && fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
      assert.ok(fs.existsSync(file), `${page} points to missing ${ref}`);
    }
  }
});
