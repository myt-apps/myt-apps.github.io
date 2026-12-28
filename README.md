# myt-apps.github.io

myT Apps: the download page for our apps. Web apps open in the browser, and
Masjid Time has a download for Android TVs.

## Pages

| Address | What it is |
| --- | --- |
| `/` | The apps page (`index.html`) |
| `/tv` | Short address to type on a TV. It starts the newest Masjid Time download. |
| `/cam` | The same for myTcam: it starts the newest myTcam download. |

## Going live

The repo is private, so the site is off. To publish it:

1. Settings > General > Change visibility > **Public**.
2. Settings > Pages > Build and deployment > Deploy from a branch > **main**, **/ (root)** > Save.

The site then opens at https://myt-apps.github.io/.

## Common changes

- **New myTcam version:** nothing to do. myTcam's own repository (`syedwaheedz/myTcam`, public)
  publishes a release after each merge, and the page and `/cam` link its newest `.apk`.
- **A web app goes live:** in `index.html`, find the app's card, replace its
  `Coming soon` line with `<a class="btn primary" href="https://ITS-ADDRESS/">Open app</a>`
  and set `data-status="live"`.
- **New Masjid Time version:** nothing to do. The page asks GitHub for the newest
  release in `myt-apps/masjid-time-releases` and links its `.apk` file,
  with its size, date and SHA-256 fingerprint.
- **Add an app:** copy a card in `index.html` and add its 192 px icon to `assets/icons/`.

Fonts (Unbounded, Geist; SIL Open Font License, see `assets/fonts/OFL.txt`) are served from this site.

No build step, no tracking, no cookies. The only outside address the page talks to
is `api.github.com`, from the visitor's browser.
