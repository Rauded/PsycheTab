# PsycheTab Chrome Extension

PsycheTab is a Manifest V3 Chrome extension that replaces the New Tab page with rotating, user-built collage backgrounds.

## Features
- New Tab override with saved collage layouts
- Local collage builder with drag, resize, rotate, and layer ordering
- Local image library (user-uploaded images)
- Rotation frequency options (`every tab`, `15 min`, `1 hour`, `1 day`)
- Popup shortcuts for settings and support link

## Tech
- Manifest V3
- Vanilla HTML/CSS/JS
- `localforage` for local browser storage (IndexedDB fallback stack)

## Project Structure
- `InspireTab/` extension source
- `InspireTab/dist/` release artifacts
- `InspireTab/scripts/build_release.sh` packaging script
- `chrome-store-stuff/` store listing assets/material

## Run Locally
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `InspireTab` folder

## Build Release ZIP
From repo root:

```bash
./InspireTab/scripts/build_release.sh
```

Output:
- `InspireTab/dist/PsycheTab-v1.0.1.zip`

Upload that ZIP to the Chrome Web Store (do not zip the entire repository).

## Privacy Summary
- User images and layout data are stored locally in the browser.
- The extension does not execute remote JS/Wasm.
- Support links may open external websites when clicked by the user.

Full policy: `InspireTab/PRIVACY_POLICY.md`

## License
Proprietary unless you add an explicit OSS license file.
