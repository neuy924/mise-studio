# Mise V1.0.1 — validation report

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


## V1.0.1 regression and update checks

- Original functional regression suite passed using the flattened file structure.
- Simulated GitHub Pages project subdirectory /mise-studio/ passed.
- Manual update check correctly reported no newer version.
- Simulated a future V1.0.2 deployment; detected and staged the update without activating it prematurely.
- Update & relaunch activated the complete new cache and loaded the updated interface.
- Current sketch and 3D object data remained identical across the update.
- Reloaded the new version offline; offline update check produced explicit connectivity feedback.
- Migrated a V1.0.0 install to V1.0.1 after the old page was closed and reopened; saved sketch and offline launch verified.
- No uncaught JavaScript errors in the main regression or staged-update test.
- Source paths and ZIP verified: all files in root, no subdirectories.

The migration test required a short pause after closure before reopening; on a physical iPhone the one-time migration may require reopening again. Physical iOS/Safari verification remains outstanding.
