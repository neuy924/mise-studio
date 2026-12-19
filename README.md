# Mise — Composition Studio V1.2.0

A standalone, iPhone-first composition sketchpad and schematic 3D stage. No account, server-side code, API key, cloud sync, external CDN, or runtime network dependency. Three.js r180 is shipped locally under MIT (see THREE-LICENSE.txt).

## GitHub Pages: easiest installation on iPhone

1. Unzip the package in Files.
2. In your GitHub repository, choose Add file → Upload files. Select all extracted files together; there are no subfolders.
3. Commit them to the Pages publishing branch. Under Settings → Pages, select that branch and / (root).
4. Open your GitHub Pages HTTPS address in Safari and add it to your Home Screen.
5. Check offline launch after the initial download.

If updating an existing V1.0 repository, upload the new files to the **same root and same repository**. Existing vendor/ files may remain; they are unused by V1.0.2. No need to delete the previous installation or browser storage.

## In-app updates

Tap **1.2.0 ↻** in the top left to open App updates. Choose Check for updates. If new files have been successfully downloaded, the version button turns green with an up arrow. Tap Update & relaunch to activate the staged service worker and reload. The editor saves its current project before reloading; undo/redo history starts fresh. Offline checks report that connectivity is required. Updates need an internet connection to download, but no network is needed for normal editing.

For the one-time upgrade **from V1.0.0**, which has no update button, open the existing app online after GitHub Pages finishes deployment. Allow time for the new worker to download, then close every Mise Safari tab and Home Screen instance and reopen. Repeat once if still on V1.0.0. Do not clear website data or remove the app to force an update; doing so could erase the saved project.

Future releases must increment the version shown in the HTML/app and the VERSION constant in sw.js, and deploy all changed files together. The service worker stages a complete new cache before activation and scopes cache names to the hosting path. The current project remains in the same localStorage key.

## Install on your iPhone

**Netlify (simplest)**
1. Unzip the deployment archive. The extracted folder contains index.html plus its assets.
2. On Netlify, create a new site using manual deployment / drag-and-drop (Netlify Drop). Upload the **extracted folder**, not just index.html. Ensure index.html is at the deployed root. Desktop may be easier for this one-time step.
3. Open the resulting HTTPS URL in Safari on the iPhone. Wait for the first load to complete.
4. Safari Share → Add to Home Screen; choose “Open as Web App” if offered. Launch Mise from its icon.
5. Reopen once while online, then enable Airplane Mode and relaunch to verify offline caching.

**GitHub Pages**
1. Create a repository and place the extracted files directly in the repository root (or chosen Pages directory).
2. In repository Settings → Pages, configure deployment from the main branch and root folder. Wait for the published HTTPS URL.
3. Follow steps 3–5 above. Relative paths also support project subdirectories.

Do not open index.html as a local file: ES modules and service workers need a web origin. For local desktop testing, run `python3 -m http.server 8000` from the extracted directory and visit http://localhost:8000. Hosting is static; no need to leave a computer on. The host receives requests for app assets, not your drawings.

## V1.2.0 camera and lens workflow

This release combines the planned V1.1 and V1.2 lens features. The original drawing and grid tools remain available.

1. In Stage, tap **Lens** to open the camera-lens panel and switch to live output camera view.
2. Select Rectilinear, Full-frame fisheye or Circular fisheye. Rectilinear has full-frame-diagonal-equivalent 14/24/35/50/85/135/200 mm presets and a custom vertical FOV slider (under Output camera). Fish projections are equidistant: radial image distance is proportional to the ray angle. Coverage is measured along the diagonal for full-frame fisheye or across the circle for circular fisheye. Choose 90–220 degrees. The circular mode deliberately keeps black pixels outside the circle.
3. Choose distortion (None, Barrel, Pincushion, Mustache) and strength. Auto fit compensates for change in corner framing; it is not a calibrated lens correction profile. Fisheye curves lines by projection even with distortion off.
4. Lens shift moves the optical framing horizontally and vertically without moving the camera. Positive values shift the viewing direction right/up. Anamorphic multiplies horizontal viewing field (1×, 1.33×, 1.5×, 2×); this is a geometric approximation, not a physical lens model with flares or oval bokeh.
5. Increase Depth of field blur, then change Focus distance. Focus is measured in radial stage units from the camera. This is a depth-informed screen-space blur, not physical ray-traced aperture/bokeh. Zero is sharp.
6. Copy camera prompt to use the current camera geometry, projection, lens settings, ratio and focus alongside your exported sketch. The Compose copy-prompt button also includes camera settings.
7. Switch back to Edit view for undistorted stage manipulation. Compose marks are applied after lens projection; altering camera settings afterwards may misalign marks. Export uses the same camera-lens pipeline and optional grid checkbox.

Technical details: true fisheye and other advanced rays are sampled from a world-aligned 3D cubemap. Colour capture is cached by camera position/scene, with preview faces capped at 512 pixels and exports at 1024 pixels per face to limit mobile GPU memory; depth cube uses at most 512 pixels per face. Large 4096 px image files can therefore be limited by cubemap sampling resolution. Ordinary unmodified perspective rendering remains direct. Full-frame-equivalent presets use the 43.27 mm diagonal of a 36×24 mm sensor scaled to frame aspect; changing aspect keeps the original vertical FOV convention, so equivalent focal length may change. The app preserves existing projects and migrates older camera settings to a neutral lens. Physical iPhone GPU performance remains to be validated.

## V1.0.3 changes

- In the Export dialog for Stage and Compose, **Keep grid and guide lines** explicitly includes the 3D floor grid and its centre lines in the final image. It is unchecked by default for new projects. The choice is synchronized with the Preview / export grid switch in Stage and remembered with the current project. Changing it invalidates a previously prepared export, so prepare the image again.
- The edit-view selection bounding box and other editing UI never appear in the export. Sketch exports do not show the grid option.
- Lens distortion was not included in V1.0.3.

## V1.0.2 changes

- In Stage, moving any output-camera slider (or resetting the output camera) immediately switches to **Camera view**, and the frame changes live while the slider moves. Select Edit view to resume dragging objects or orbiting independently.
- Sketch and Compose now include **Spray**. Spread sets the diameter of the spray area, Density sets dots per burst, and Spacing controls distance between bursts (more spacing = sparser texture). Hold your finger still to build up paint. Each stroke stores its seed and brush parameters, making the dot pattern deterministic through redraw, undo, reload and JPEG/PNG export. The spray pattern is editable as one undoable stroke. The footprint scales with the frame. Long continuous strokes have a safety limit of 1200 bursts.
- Existing projects retain the same storage key and format. The app update system from V1.0.1 remains included.

## Quick workflow

- **Sketch:** start with a blank white frame; choose ratio, tool, stroke width and colour. Draw with finger, mouse or stylus. Select Text, tap the anchor point, then enter a label. Eraser removes ink, not the underlying 3D scene.
- **Stage:** add a standing, sitting or lying schematic human, cube, sphere, cylinder, or wall. In Edit view, drag an object to move it in the X/Z plane, drag empty background to orbit, pinch to zoom, two-finger drag to pan. Use the Selected object panel for precise position, elevation, yaw, independent dimensions and colour. Person models face +Z (nose indicator). Delete or duplicate the selected item. Edit viewport is independent of the output camera.
- **Camera view:** use azimuth, elevation, distance, clockwise image roll, vertical FOV and aim X/Y/Z sliders. Azimuth 0 is along +Z looking toward aim; positive azimuth moves toward +X; positive elevation means looking downward. Units are arbitrary stage units; a standard standing figure is approximately 1.8 units tall. Output grid is optional. Camera view is not the editing viewpoint.
- **Compose:** the current output camera image is the background. Draw arrows and labels over it. The annotation layer is screen-space, not attached to objects. If you change the camera later, annotations remain in the image frame and may no longer correspond to objects.
- **Aspect ratio:** choose a preset or Custom. Drawing geometry is stored relative to the shorter edge around the frame center; changing ratio preserves proportions and may crop marks outside the new frame (not delete them). Switch back to recover them. The 3D camera retains vertical FOV while horizontal coverage changes.
- **Undo/redo:** up to 60 in-session changes, shared across modes; drawing operations, scene edits and camera/ratio changes. Navigating modes and orbiting the edit viewpoint do not create undo entries. History does not survive reopening.
- **Export:** open Export, choose JPEG or PNG and 1024/2048/4096 px longest edge, then Prepare image. Use Share / Save to Photos if supported, or Download to Files. Stage exports always use the output camera, regardless of the edit viewport. Sketch exports its drawing; Compose exports camera + annotations. The UI, edit grid and selection outline never appear in the export unless the output grid option is enabled (selection outlines are never exported). JPEG has a white background. Use the LLM prompt copy button from Sketch or Compose.
- **Autosave:** the current sketch, stage, overlay, ratio, output camera and active mode are saved in localStorage. No cloud backup or multi-project library in V1.0. Clearing website data, changing URL/origin or iOS storage eviction can erase edits. Export important work before doing so. Images are not editable project backups.

## Version boundaries

V1.0.2 supports static mannequins and primitives, basic neutral lighting, 2D vector-backed drawing, rasterized outputs, one current project and offline cache. No articulated posing, complex mesh editing, photorealistic lighting, multiple projects, or cloud sync. 3D requires WebGL2; Sketch works independently if 3D cannot initialize. Very large scenes/high-resolution exports may exceed mobile graphics memory; try a 2048 or 1024 pixel export.

The app is tested in headless Chromium with a mobile viewport and local WebGL software rendering, not on physical iOS hardware. Verify touch gestures, Home Screen installation, offline launch and the Photos share sheet on your own iPhone. The native share sheet may vary by iOS version; the file download fallback is provided.

## Source structure

- index.html — UI
- style.css — portrait and landscape mobile layout
- app.js — state, drawing, stage, cameras, export
- manifest.json / sw.js / icons — PWA installation and offline asset cache
- three.module.min.js / three.core.min.js / THREE-LICENSE.txt — locally bundled Three.js and MIT license
- TEST_REPORT.md — validation results
