# 白龍王 — Robotics, VLA & Physical Hardware Portfolio

Visual-first, bilingual (`EN / 繁中`) static engineering portfolio built with vanilla HTML, CSS, and ES modules — zero bundler or external framework dependencies.

## Architecture & Repository Layout

```text
index.html         Visual-first chapter markup, top peripheral chrome, fullscreen split nav overlay,
                   hover-to-swap filmstrip showcases, RK-60 SVG bus architecture, and global lightbox
styles.css         Dark-obsidian robotics atelier & editorial visual system, responsive grid, filmstrip & HUD styles
script.js          ES module choreography: i18n toggle, split nav preview, scroll rail & section indicator,
                   workbench tabs, hover/click filmstrip switcher, RK-60 spec list & benchmark drawer,
                   Neurostim mini-showcase, drag-to-scroll FRC gallery, stack filters, visibility-aware autoplay, lightbox
js/
  i18n.js          Client-side bilingual EN / 繁中 translation engine (`data-i18n`, `data-i18n-caption`, `portfolio:langchange`)
  engine3d.js      Zero-dependency Canvas 2D software 3D projection, orbit camera & painter's-algorithm renderer
  hero-bay.js      Opening display-bay wash behind the in-world title screens
  rk60-explode.js  Scroll-driven RK-60 exploded view (Canvas 2D) bridging the hero into the lab
  rk60-twin.js     Live 3D RK-60 12-DOF quadruped kinematic twin + VEPM / HW1 / HW2 OOD benchmark charts
  tel-lab.js       Interactive 3D SolidWorks/STEP CAD mesh inspector + RPi 5 YOLOv11n / PID turret sandbox
  autoplay.js      Visibility-aware video playback for the hero feed and filmstrip slides
data/
  rk60-gait.json         Verified RK-60 gait trajectories & Z-X-X leg kinematics
  rk60-benchmarks.json   HW1 control, HW2 imitation learning OOD, and VEPM solver benchmark datasets
  cad-meshes.json        Exported triangle meshes from real SolidWorks / STEP assemblies
assets/
  media/           Real hardware photos, SolidWorks CAD renders, Livox 3D LiDAR scan, and award documentation
  videos/          Real benchtop & closed-loop demo MP4s paired with poster frames
```

## Visual-First Desktop Experience

- **Opening display bay**: A bank of in-world screens (scanlines, amber/teal grade, floor reflection). 「白龍王」 is the center title card. The left screen keeps the real RK-60 bench footage, playing only while that screen is in view.
- **Scroll-driven assembly**: After the hero, a sticky sequence eases the RK-60 apart as the page scrolls, holds the open pose, then releases into the RK-60 lab. Normal scrolling — the wheel is never captured. `prefers-reduced-motion` shows the fully open, labeled pose in one viewport.
- **Peripheral Chrome & Split Nav**: Fixed top chrome (`龍.` mark + live section indicator + `EN / 繁中` toggle + fullscreen split navigation with live chapter image preview) paired with a right-edge scroll progress rail.
- **Full-Width Interactive Labs**: Live 3D RK-60 quadruped twin (`Q/W/E/A/S/D` gaits, 0° floor ↔ 90° steel wall, 3-of-4 magnet interlock) and TEL Central D workbench (3D SolidWorks CAD inspector + YOLOv11n/PID ballistics sandbox).
- **Hover-to-Swap Filmstrip Showcases**: Desktop pointer hover (and tap/click on touch devices) over filmstrip thumbnails instantly swaps the active hardware photo, muted video loop, static spec list, or CAN-FD/Modbus SVG diagram. Playback is visibility-aware.
- **Bilingual Engine (`js/i18n.js`)**: Instant `EN / 繁中` switching across every heading, 1-line subtitle, spec chip, filmstrip label, benchmark toggle, and lightbox caption without reloading.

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
- **Contact & Privacy**: GitHub (`https://github.com/EcolOsas`) and Email (`ecolvntw@gmail.com`) are live. No LinkedIn link is published (no profile supplied). Social sharing tags (`og:*` / `twitter:*` / `canonical`) point at the hosted share URL. Zero personal PII beyond the public contact address is stored in this repository.
