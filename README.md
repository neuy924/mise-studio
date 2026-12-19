# Mise — Composition Studio V1.0.1

A standalone, iPhone-first composition sketchpad and schematic 3D stage. No account, server-side code, API key, cloud sync, external CDN, or runtime network dependency. Three.js r180 is shipped locally under MIT (see THREE-LICENSE.txt).

## GitHub Pages: easiest installation on iPhone

1. Unzip the package in Files.
2. In your GitHub repository, choose Add file → Upload files. Select all extracted files together; there are no subfolders.
3. Commit them to the Pages publishing branch. Under Settings → Pages, select that branch and / (root).
4. Open your GitHub Pages HTTPS address in Safari and add it to your Home Screen.
5. Check offline launch after the initial download.

If updating an existing V1.0 repository, upload the new files to the **same root and same repository**. Existing vendor/ files may remain; they are unused by V1.0.1. No need to delete the previous installation or browser storage.

## In-app updates

Tap **1.0.1 ↻** in the top left to open App updates. Choose Check for updates. If new files have been successfully downloaded, the version button turns green with an up arrow. Tap Update & relaunch to activate the staged service worker and reload. The editor saves its current project before reloading; undo/redo history starts fresh. Offline checks report that connectivity is required. Updates need an internet connection to download, but no network is needed for normal editing.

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

V1.0.1 supports static mannequins and primitives, basic neutral lighting, 2D vector-backed drawing, rasterized outputs, one current project and offline cache. No articulated posing, complex mesh editing, photorealistic lighting, multiple projects, or cloud sync. 3D requires WebGL2; Sketch works independently if 3D cannot initialize. Very large scenes/high-resolution exports may exceed mobile graphics memory; try a 2048 or 1024 pixel export.

The app is tested in headless Chromium with a mobile viewport and local WebGL software rendering, not on physical iOS hardware. Verify touch gestures, Home Screen installation, offline launch and the Photos share sheet on your own iPhone. The native share sheet may vary by iOS version; the file download fallback is provided.

## Source structure

- index.html — UI
- style.css — portrait and landscape mobile layout
- app.js — state, drawing, stage, cameras, export
- manifest.json / sw.js / icons — PWA installation and offline asset cache
- three.module.min.js / three.core.min.js / THREE-LICENSE.txt — locally bundled Three.js and MIT license
- TEST_REPORT.md — validation results
