# Sports Feed Filter

A Manifest V3 Chrome extension with separate switches for men's sports, women's sports, 31 sports, and one experimental custom keyword. It runs on ESPN, Sporting News, CBS Sports, Fox Sports, NBC Sports, Yahoo Sports, Sports Illustrated, Bleacher Report, The Athletic, Sky Sports, and BBC Sport (`bbc.com/sport` and `bbc.co.uk/sport`).

The filter reads each story's headline, category, and article URL. The sport checklist includes team sports, individual sports, combat sports, racing, and more. The custom keyword matches literal text without regard to case; enter a sport or phrase such as `pickleball`, then turn on its switch. All filters are off by default. Existing explicit choices are kept.

Story text and links are processed locally and are not saved or transmitted. Filter selections and the custom keyword are stored locally. See the [privacy policy](PRIVACY.md).

Men's coverage is often not labeled as such, so the men's switch cannot catch every story. Stories identified only by an athlete's name may also remain visible. Site layouts can change, so some cards may remain visible or be hidden imperfectly.

On BBC Sport's featured grid, visible cards move forward to fill slots left by filtered stories. Turning filters off restores the site's original order and layout.

## Install locally

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this directory.
4. The settings page opens on first install. Choose which categories to hide, then visit a supported sports news site. You can reopen settings from the toolbar popup or the browser's extension details.

After changing extension files, click **Reload** on `chrome://extensions`, then refresh the sports site.

## Development

There are no dependencies or build steps. `manifest.json` declares the supported sites and storage permission. `background.js` opens the settings page on first install. `matcher.js` contains the shared sport catalog and classification rules; `content.js` finds and hides whole story cards, including cards loaded later. `popup.html`, `popup.css`, and `popup.js` provide the filter controls.

Run the tests with `node --test tests/*.test.js`. Check JavaScript syntax with `node --check content.js`, `node --check popup.js`, `node --check matcher.js`, and `node --check background.js`.

For a Chrome Web Store upload, run `python3 scripts/package.py`. It creates a ZIP in `dist/` with `manifest.json` at the root and only the runtime files. The store listing draft and promotional image are in `store-assets/`; a real screenshot must be captured separately. Regenerate the image assets with `python3 scripts/generate_assets.py` (requires Pillow).
