// Short address for TVs: myt-apps.github.io/tv starts the newest Masjid Time download.
(function () {
  'use strict';
  var REPO = 'storetmobiles2-code/myTime-releases';
  document.addEventListener('DOMContentLoaded', function () {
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
