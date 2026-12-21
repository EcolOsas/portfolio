# 白龍王 — Robotics, VLA & Physical Hardware Portfolio

Visual-first, bilingual (`EN / 繁中`) static engineering portfolio built with vanilla HTML, CSS, and ES modules — zero bundler or external framework dependencies.

See [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for the rendering pipeline, performance baseline, evidence boundaries and browser checks. The page also loads an optional WorkBuddy analytics script from jsDelivr.

## RK-60 clip export

Open **Capture** on the exploded CAD view. Choose landscape, portrait or square, then select **Record reel** and **Save clip**. The silent 4.5 s MP4 includes the model and trails. Controls stay outside the video. Export uses a local WebCodecs H.264 encoder on compatible browsers over HTTPS or localhost. Keep the tab visible until the file is ready.

## Architecture & Repository Layout

```text
index.html         Visual-first chapter markup, Blade Runner cinematic layers & HUD corners, top peripheral chrome,
                   fullscreen split nav overlay, scroll-driven RK-60 exploded runway, hover-to-swap filmstrip showcases,
                   RK-60 SVG bus architecture, and global lightbox
styles.css         Neo-noir obsidian & Blade Runner ember/teal visual system, sticky exploded runway, responsive grid,
                   filmstrip & anamorphic HUD styles
script.js          ES module choreography: i18n toggle, split nav preview, localized chapter strip and progress indicator
                   (`#brDots`, `#hudReel`), section indicator, workbench tabs, hover/click filmstrip switcher,
                   RK-60 benchmark drawer, Neurostim mini-showcase, drag-to-scroll FRC gallery, stack filters,
                   radial card mouse-spotlights, video autoplay, lightbox, and safe atmosphere/3D lab initialization
js/
  atmo-fx.js       Blade Runner neo-noir atmospheric visual layer: ambient rain/ember canvas (`#atmoCanvas`),
                   live CST HUD clock (`#hudClock`), and custom reticle cursor (`#cur`)
  rk60-explode.js  WebGL 2 scroll-driven 588-part (69 unique STEP component types) RK-60 exploded CAD viewer with
                   2D kinetic blast trails (`#explodeGl`, `#explodeTrails`), orbit camera, and detonation replay
  reel-capture.js  Framing, preview and fixed-step WebCodecs recording
  reel-mp4.js      Single-track AVC packaging for local clips
  chapter-studies.js  Eggshell path viewer and chassis comparison
  portfolio-arcade.js  Nine-ring game and putting easter egg
  i18n.js          Client-side bilingual EN / 繁中 translation engine (`data-i18n`, `data-i18n-caption`, `portfolio:langchange`)
  engine3d.js      Zero-dependency Canvas 2D software 3D projection, orbit camera & painter's-algorithm renderer
  rk60-twin.js     RK-60 12-DOF kinematic playback + VEPM / HW1 / HW2 OOD benchmark charts
  tel-lab.js       Interactive 3D SolidWorks/STEP CAD mesh inspector + RPi 5 YOLOv11n / PID turret sandbox
  autoplay.js      IntersectionObserver & slide-aware smart video autoplay/pause controller
  joint-chart.js   12-joint angle trace plotter synchronized to the 3D RK-60 gait playhead
  render-loop.js   Shared visibility-gated requestAnimationFrame scheduler
data/
  rk60-exploded.gzbin      Gzipped binary WebGL 2 position buffer (588 RK-60 STEP parts)
  rk60-exploded-meta.json  Part manifest, transforms, paths and grouping metadata for the 588-part RK-60 CAD
  rk60-gait.json           Bundled RK-60 gait trajectories & Z-X-X leg kinematics
  rk60-benchmarks.json     HW1 control, HW2 imitation learning OOD, and VEPM solver benchmark datasets
  cad-meshes.json          Exported triangle meshes from real SolidWorks / STEP assemblies
assets/
  media/           Real hardware photos, SolidWorks CAD renders, RK-60 exploded still, Livox 3D LiDAR scan, and awards
  videos/          Real benchtop & closed-loop demo MP4s paired with poster frames
```

## Visual-First Desktop Experience

- **Blade Runner Neo-Noir Atmosphere (`js/atmo-fx.js`)**: Ambient atmospheric canvas (`#atmoCanvas`), subtle vignette/scanline/grain layers, letterbox intro bars, live Shanghai CST clock (`#hudClock`), bottom anamorphic HUD coordinates & reel counter (`#hudReel`), top chapter and scroll progress strip (`#brDots`), and radial pointer spotlights (`--mx`, `--my`) across cards and lab shells.
- **Scroll-Driven 588-Part RK-60 Exploded View (`js/rk60-explode.js`)**: Sticky full-width WebGL 2 runway (`#rk60-explode`) decoupling all 588 STEP CAD parts across 69 component types from `data/rk60-exploded.gzbin` and `data/rk60-exploded-meta.json`, complete with blast-vector trails, detonation replay trigger, and drag-to-orbit inspection.
- **Peripheral Chrome & Split Nav**: Fixed top chrome (`龍.` mark + live `/00..06` section indicator + `EN / 繁中` toggle + fullscreen split navigation with live chapter image preview) paired with a fixed chapter strip.
- **Full-Width Interactive Labs**: Interactive RK-60 gait playback (`Q/W/E/A/S/D` gaits, 0° floor ↔ 90° steel wall, planned foot support) and TEL Central D workbench (3D SolidWorks CAD inspector + YOLOv11n/PID ballistics sandbox).
- **Hover-to-Swap Filmstrip Showcases**: Desktop pointer hover (and tap/click on touch devices) over filmstrip thumbnails instantly swaps the active hardware photo, muted video loop, hardware spec list, or CAN-FD/Modbus SVG diagram while auto-pausing inactive videos.
- **Bilingual Engine (`js/i18n.js`)**: Instant `EN / 繁中` switching across every heading, 1-line subtitle, spec chip, filmstrip label, hardware spec list, benchmark toggle, and lightbox caption without reloading.

## Local Preview

Because `script.js` uses native ES modules and loads JSON datasets via `fetch()`, serve over HTTP rather than opening `index.html` via `file://`:

```bash
python -m http.server 4318
```

Then open `http://127.0.0.1:4318`.

## Asset Provenance & Honest Disclosures

- **RK-60 (Shanghai Port & Fudan Lab)**: Real benchtop hardware photos, 12-DOF position-control video, PyTorch IL deployment video, and verified benchmark logs. **VEPM wall climbing** is explicitly labeled as *Solver & Sim Verified · Full Wall Hardware Protocol In Progress*.
- **Central D (2024 TEL Robot Combat & NCU Capstone)**: Real 54.5 kg hardware photos, SolidWorks assembly captures, exported 3D CAD meshes, YOLOv11n + NetworkTables PID tracking videos, and National Finals Finalist certificate.
- **FRC Team 6998 (Unipards)**: Real field photos, NNKIEH workshop photo, Gen 4 "Star Leopard", shooter CAD drawing, and 2020 regional trophies.
- **Livox LiDAR & Golf**: Real lab Livox 3D LiDAR top-down scan (`0.45–0.75 m` height colormap) and real golf practice photo.
- **Neurostim Headband v2**: Explicitly labeled as a **Hardware CAD & Architecture Concept** (32 watertight SolidWorks 2024 manifold parts, ~215 g; acoustic simulation and PCB not yet fabricated).
- **Contact and sharing** — [X](https://x.com/shinOsaska), [GitHub](https://github.com/EcolOsas) and email are linked. Social metadata uses the custom domain and [RK-60 preview](assets/media/rk60-social.jpg).
