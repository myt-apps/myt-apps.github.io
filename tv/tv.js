// Short address for TVs: myt-apps.github.io/tv starts the newest Masjid Time download, and
// myt-apps.github.io/cam the newest myTcam download (its page names the repo in data-tv-repo).
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var REPO = document.body.getAttribute('data-tv-repo') || 'myt-apps/masjid-time-releases';
    var status = document.getElementById('status');
    var manual = document.getElementById('manual');
    window.latestApk(REPO).then(function (apk) {
      if (!apk) {
        status.textContent = 'The TV download is coming soon.';
        manual.hidden = true;
        return;
      }
      manual.href = apk.url;
      status.textContent = 'Downloading version ' + apk.version + '. If nothing happens, press Download.';
      location.replace(apk.url);
    }).catch(function () {
      status.textContent = 'Could not reach GitHub. Press Download to try the release page.';
    });
  });
})();
