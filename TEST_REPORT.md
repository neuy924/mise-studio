# Mise V1.0 — validation report

Date: 19 December 2026

Environment: Chromium 138 headless, Playwright mobile emulation (393 × 852 CSS px, DPR 2, touch enabled), local HTTP origin, SwiftShader WebGL. The desktop Chromium binary supplied in the environment was missing; a packaged Chromium test binary was used instead. No external runtime requests were needed by the app.

## Passed automated checks

- Blank Sketch frame; vector freehand drawing and undo/redo.
- Ratio change to 9:16; JPEG export verified by decoding the downloaded image (1152 × 2048 pixels, actual JPEG, non-white content).
- Add mannequin and cube; actual pointer drag changes object world coordinates.
- Orbit editing viewpoint without changing stored output camera.
- Three.js WebGL rendering; camera azimuth adjustment and camera preview.
- Compose overlay; PNG export decoded (1152 × 2048 pixels, PNG, non-white content).
- After service worker takes control, disable network and reload; saved 3D objects and annotations restored and rendered.
- Offline text tool opened via touch tap; annotation persisted; arrows and eraser operations persisted.
- Custom ratio 1.85:1; object position slider; undo/redo; duplicate and delete.
- Landscape viewport 852 × 393; canvas remains visible.
- No uncaught page JavaScript errors.
- Visual inspection of mobile stage and composed export.

## Not verified

Physical iPhone/Safari Home Screen installation, real multitouch and Apple Web Share / Photos saving were not available. Download was verified in Chromium. iOS storage eviction, maximum 4096 px exports and long/heavy scenes were not stress tested. No claim of physical device validation is made.

## Reproduce

Run `python3 -m http.server 8765` from the deployment directory.
In another terminal with Python Playwright, Pillow and a compatible Chromium executable installed:
`CHROMIUM_PATH=/path/to/chromium python tests/smoke_test.py`
The test writes local screenshots for inspection. It does not modify the source.
