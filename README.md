# 白龍王 — Robotics & Mechatronics Portfolio

Single-page static engineering portfolio built with vanilla HTML, CSS, and ES modules — no bundler or build step required.

## Repository Layout

```text
index.html         Semantic markup, engineering narratives, SVG CAN-FD/Modbus schematic, lightbox modal
styles.css         Visual system, typography, responsive layout, workbench & HUD styles
script.js          ES module entry point: nav, scroll reveals, workbench tabs, hotspots, FRC timeline, stack filters, video auto-pause, lightbox
js/
  rk60-twin.js     Live 3D RK-60 quadruped kinematic twin + VEPM / HW1 / HW2 benchmark charts
  tel-lab.js       Interactive 3D CAD part inspector + YOLO/PID turret tracking sandbox
data/
  rk60-gait.json         Verified RK-60 gait trajectories & leg kinematics
  rk60-benchmarks.json   HW1 control, HW2 imitation learning OOD, and VEPM solver benchmark datasets
  cad-meshes.json        Exported triangle meshes from real SolidWorks / STEP assemblies
assets/
  media/           Verified real hardware photos, CAD renders, LiDAR scans, and award documentation
  videos/          Real benchtop & closed-loop demo MP4s with poster frames
```

## Local Preview

Because `script.js` uses native ES modules and loads JSON datasets via `fetch()`, serve the folder over HTTP rather than opening `index.html` directly via `file://`:

```bash
python -m http.server 4318
```

Then open `http://127.0.0.1:4318`.

## Asset Provenance & Honest Disclosures

- **Shanghai Port / Fudan Lab (`RK-60`)**: All benchtop hardware photos, 12-DOF position-control video, imitation-learning deployment video, and benchmark figures come from real lab runs and verified simulation/solver logs. **VEPM wall climbing** is explicitly labeled as *Solver & Sim Verified; Full Wall Hardware Protocol In Progress*.
- **2024 TEL Robot Combat & NCU Capstone (`Team Central D`)**: All turret/chassis photos, SolidWorks assembly captures, exported 3D CAD meshes, YOLOv11n + NetworkTables PID tracking videos, and the National Finals Finalist Award photo are from the actual 54.5 kg hardware build.
- **FRC Team 6998 (`Unipards`)**: Field photos, workshop debugging photo, Gen 4 "Star Leopard" photo, shooter CAD drawing, and 2020 regional trophies are real team artifacts.
- **Livox LiDAR & Golf**: Real lab Livox 3D LiDAR top-down point cloud (`0.45–0.75 m` height colormap) and real golf practice photograph.
- **Neurostim Headband v2**: Explicitly labeled as a **Hardware CAD & Architecture Concept** (32 watertight SolidWorks 2024 manifold parts, zero interference verified; acoustic simulation and PCB not yet fabricated).
- **Contact Links**: GitHub (`https://github.com/EcolOsas`) is live; Email and LinkedIn links in `index.html` remain placeholders until updated with preferred public addresses. No personal PII (phone number, home address, student ID, DOB, or certificate numbers) is stored in this repository.
