// Checks the myTcam card and the /cam address with fake GitHub answers: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const site = read('assets/site.js');
const tv = read('tv/tv.js');
const REPO = 'syedwaheedz/myTcam';
const apkUrl = `https://github.com/${REPO}/releases/download/v1.8.0/mytcam-android-1.8.0.apk`;

const release = {
  tag_name: 'v1.8.0', published_at: '2026-12-28T10:00:00Z',
  assets: [
    { name: 'com.mytcam.app_1.8.0_all.ipk', size: 90000, browser_download_url: `https://github.com/${REPO}/releases/download/v1.8.0/com.mytcam.app_1.8.0_all.ipk` },
    { name: 'mytcam-android-1.8.0.apk', size: 48234567, digest: 'sha256:' + 'cd'.repeat(32), browser_download_url: apkUrl },
  ],
};

// Answers like GitHub, and remembers which repos were asked for.
function fakeFetch(asked) {
  return async (url) => {
    asked.push(url);
    if (url.includes('/repos/' + REPO + '/')) return { status: 200, ok: true, json: async () => release };
    return { status: 404, ok: false, json: async () => ({}) };
  };
}

async function load(file, extra) {
  const dom = new JSDOM(read(file), { runScripts: 'outside-only', url: 'https://myt-apps.github.io/' + (file.includes('/') ? path.dirname(file) + '/' : '') });
  const w = dom.window, asked = [], errors = [];
  w.fetch = fakeFetch(asked);
  w.addEventListener('error', (e) => errors.push(e.message));
  w.eval(site);
  if (extra) w.eval(extra.replace('location.replace(apk.url)', 'window.__went = apk.url'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  await new Promise((r) => setTimeout(r, 50));
  return { w, asked, errors };
}

test('the myTcam card links the newest Android file from its own releases', async () => {
  const { w } = await load('index.html');
  const card = w.document.querySelector('#mytcam');
  assert.equal(card.querySelector('[data-download]').getAttribute('href'), apkUrl);
  assert.match(card.querySelector('[data-meta]').textContent, /^Version 1\.8\.0 · 46\.0 MB/);
  assert.equal(card.querySelector('[data-sha]').textContent, 'cd'.repeat(32));
  assert.ok(w.document.getElementById('mytcam-help'), 'the install help is on the page');
  w.close();
});

test('myt-apps.github.io/cam starts the newest myTcam download', async () => {
  const { w, asked, errors } = await load('cam/index.html', tv);
  assert.equal(w.__went, apkUrl);
  assert.ok(asked.every((u) => u.includes(REPO)), 'only myTcam releases are asked for');
  assert.deepEqual(errors, []);
  w.close();
});

test('every local file the myTcam page points to exists', () => {
  const page = 'cam/index.html', dir = path.dirname(path.join(root, page));
  for (const [, ref] of read(page).matchAll(/(?:src|href)="([^"#:]+)"/g)) {
    assert.ok(fs.existsSync(path.join(dir, ref)), `${page} points to missing ${ref}`);
  }
});
