# Flipkit

[Open Flipkit on GitHub Pages](https://brent-broeckx.github.io/sprite-animation-studio/). GitHub Actions builds every push and pull request. Successful pushes to `main` publish the same build to Pages without the optional local logo.

Run `npm ci` and `npm run dev` with Node.js 22.12+ and open the URL Vite prints. `npm run build` creates `dist`; `npm run preview` serves the build.

Press Space to play Moonhop, then pause, select a thumbnail and choose Tween. Use the project name to start a blank canvas or restore Moonhop. Import accepts multiple still images in selection order. Replace fits the first image within 1024 × 1024; Insert uses the current canvas. Both preserve aspect ratios.

**Optional Cegeka Flow template:** the logo is not distributed with this repository. If authorized, place the official full-colour `cegeka-logo-colour.svg` beside `index.html` before starting or building. Choose **Moonhop → Cegeka Flow → Start project** for a four-second, 640 × 360 loop with the brand palette and 30 FPS playback. Export at 1×. The GIF alternates 30 and 40 ms delays to average 30 FPS.

Draw with Pencil (B), Eraser (E), Fill (F), or sample a color (I). Drag to create a line (L), rectangle (R), or ellipse (C). Move (V) drags the top matching shape or the underlying image. Painting, filling or erasing bakes existing shapes into pixels. Delete clears the current frame; the timeline trash button removes it.

Use N for a blank frame, D to duplicate, arrow keys to step, O to overlay the previous frame, and drag thumbnails to reorder. To animate a drawing, duplicate it, move it on the copy, then select the original and click Tween. The last frame tweens toward the first. Matching shapes on a shared image interpolate geometry; unrelated images crossfade. Unedited Moonhop frames use the original animation poses.

Export downloads a GIF at the playback speed and loop setting or a row-major PNG sheet with adjustable columns. GIF supports only binary transparency and 256 colors per frame. Export excludes the grid and onion skin. Keep the tab open: projects are in memory only, and exports are flattened. Large sequences are limited by browser memory; reduce image dimensions, frame count or export scale if needed.
