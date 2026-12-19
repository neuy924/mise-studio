# Mise V1.2.0 — validation report

19 December 2026. Headless Chromium 138, Playwright mobile viewport emulation, WebGL SwiftShader. Physical iPhone/Safari GPU and Photos sharing not tested.

## New tests passed
- Actual image changes with barrel, pincushion and mustache distortion.
- Full-frame equidistant fisheye and circular fisheye; black circular border verified; 210° coverage changes output.
- Focal preset; shift; anamorphic horizontal field; depth-informed blur.
- Advanced ray orientation aligned with standard camera (off-centre object centroid compared at near-zero lens shift).
- Camera lens shortcut; output preview vs independent edit view.
- Camera and lens prompt copied with exact settings.
- Lens-processed PNG downloaded with expected dimensions and nonwhite pixels; Compose annotation changes final image; grid retained; offline reload preserves state and produces output.
- No uncaught page JavaScript errors or Three.js/WebGL shader errors in lens test.

## Regression tests passed
- Prior original core test: Sketch, shapes/freehand, undo/redo, aspect, JPEG, stage creation and object dragging, independent editing orbit, 3D rendering, camera adjustment, Compose, PNG, offline reload, persisted state, text, arrows, eraser, custom ratio, object transform, duplicate/delete, landscape.
- Grid test: Stage/Compose export only, actual pixel differences, stale preview invalidation, synchronized grid controls, annotation preservation and offline preference.
- Spray test: stored spread/density/spacing, held spray, undo/redo, pixel-identical PNG after offline reload, live camera view and Compose spray.

Limitations: advanced lens output is cubemap sampled, not calibrated glass optics. DOF is approximate depth-informed screen-space blur; anamorphic is a geometric viewing-field multiplier; physical mobile performance not stress-tested. Preview/export cubemap face limits are 512/1024 px; 4096 px image files may have limited optical detail.

Upgrade test also passed: deployed a real V1.0.3 to V1.2.0 replacement in a GitHub-style subdirectory, used the existing in-app updater, verified all old project/camera data retained and neutral lens settings added, then reloaded offline.
