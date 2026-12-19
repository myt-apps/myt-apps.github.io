// Fills in the download button for apps whose files are published as GitHub releases.
// Runs only in the visitor's browser; it talks to api.github.com and nothing else.
(function () {
  'use strict';

  var CACHE_MINUTES = 15;

  function formatSize(bytes) {
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  // Asks GitHub for the newest release of a public repo and picks its .apk file.
  // Resolves to null when there is no release yet.
  function latestApk(repo) {
    var key = 'release:' + repo;
    try {
      var saved = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (saved && Date.now() - saved.at < CACHE_MINUTES * 60000) return Promise.resolve(saved.data);
    } catch (e) { /* storage may be blocked; fetch instead */ }

    return fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (res) {
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('GitHub answered ' + res.status);
      return res.json();
    }).then(function (release) {
      var data = null;
      if (release && Array.isArray(release.assets)) {
        var prefix = 'https://github.com/' + repo + '/releases/download/';
        var apk = release.assets.filter(function (a) {
          return /\.apk$/i.test(a.name) && typeof a.browser_download_url === 'string' &&
            a.browser_download_url.indexOf(prefix) === 0;
        })[0];
        if (apk) {
          var sha = typeof apk.digest === 'string' && /^sha256:[0-9a-f]{64}$/.test(apk.digest) ? apk.digest.slice(7) : '';
          var version = String(release.tag_name || '').replace(/^v/, '').replace(/-build\d+$/, '');
          data = { url: apk.browser_download_url, size: apk.size, sha256: sha, version: version,
                   date: release.published_at || apk.updated_at };
        }
      }
      try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
      return data;
    });
  }

  window.latestApk = latestApk;

  function fillCard(actions) {
    var repo = actions.getAttribute('data-release-repo');
    var card = actions.closest('.app');
    var button = actions.querySelector('[data-download]');
    var meta = card.querySelector('[data-meta]');
    var check = card.querySelector('[data-check]');

    latestApk(repo).then(function (apk) {
      if (!apk) {
        var soon = document.createElement('span');
        soon.className = 'btn disabled';
        soon.setAttribute('aria-disabled', 'true');
        soon.textContent = 'Download coming soon';
        button.replaceWith(soon);
        return;
      }
      button.href = apk.url;
      button.setAttribute('download', '');
      meta.textContent = ['Version ' + apk.version, formatSize(apk.size), formatDate(apk.date)]
        .filter(Boolean).join(' · ');
      meta.hidden = false;
      if (apk.sha256) {
        check.querySelector('[data-sha]').textContent = apk.sha256;
        check.hidden = false;
      }
    }).catch(function () {
      // GitHub unreachable or rate-limited: the button still links to the releases page.
    });
  }

  function openHelpFromLink() {
    var target = document.getElementById(this.getAttribute('data-open-help'));
    if (target) target.open = true;
  }

  function openHelpFromHash() {
    var id = location.hash.slice(1);
    var el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Fades sections in as they scroll into view.
  function setUpReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add('in'); });
      return;
    }
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); seen.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(items, function (el) { seen.observe(el); });
  }

  // Moves each tile's soft glow toward the finger or pointer.
  function setUpGlow() {
    Array.prototype.forEach.call(document.querySelectorAll('.tile'), function (tile) {
      tile.addEventListener('pointermove', function (e) {
        var r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        tile.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    });
  }

  // The TV picture's countdown is decoration only: it counts down from 12:40 and starts again.
  function setUpCountdown() {
    var el = document.querySelector('[data-countdown]');
    if (!el || reduceMotion) return;
    var left = 12 * 60 + 40;
    setInterval(function () {
      left = left > 0 ? left - 1 : 12 * 60 + 40;
      var m = Math.floor(left / 60), s = left % 60;
      el.textContent = m + ':' + (s < 10 ? '0' : '') + s;
    }, 1000);
  }

  document.documentElement.classList.add('js');

  document.addEventListener('DOMContentLoaded', function () {
    setUpReveal();
    setUpGlow();
    setUpCountdown();
    Array.prototype.forEach.call(document.querySelectorAll('[data-release-repo]'), fillCard);
    Array.prototype.forEach.call(document.querySelectorAll('[data-open-help]'), function (a) {
      a.addEventListener('click', openHelpFromLink);
    });
    openHelpFromHash();
    window.addEventListener('hashchange', openHelpFromHash);
  });
})();
