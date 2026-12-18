# Robotics portfolio · project context

**Audit snapshot · 13 December 2026** · Local `main` at `299faa0` · [Public site](https://whitedragonhho.xyz/) · [Repository](https://github.com/EcolOsas/portfolio)

This is a bilingual engineering portfolio for a Fudan CS master's student working across robotics, embodied AI, manipulation and physical hardware. Its strongest sequence is a real RK-60 prototype, an exploded CAD assembly, then an interactive explanation of how the legs move. Preserve the connection between those views and make the source of each claim clear.

This document describes the audited code. Recommendations below are proposals. No runtime fixes or deployment were part of this audit.

## Start here

Serve the repository root over HTTP. Native module imports and relative data requests require an HTTP origin for a reliable local preview. With Python 3 available, run the following and open [localhost](http://127.0.0.1:4318/).

```sh
python -m http.server 4318 --bind 127.0.0.1
```

There is no package install, build step, framework, router, backend or checked-in test runner. The page uses system font stacks, browser APIs, local media and native ES modules. One external dependency is an asynchronous jsDelivr script for `@tencent-ai/workbuddy-analytics@latest` in `index.html`. The renderer works without it. Review whether to keep it and pin a reviewed version if retained. The CSS header's claim of complete CDN independence is stale.

## Source map

| Path | Responsibility |
| --- | --- |
| [index.html](index.html) | Initial English document, metadata, anchored chapters, controls, video sources, inline RK-60 bus SVG, nav and lightbox dialogs |
| [styles.css](styles.css) | Tokens, layout, atmosphere, adaptive breakpoints, motion preferences, studies and arcade overrides. Later rules override earlier chrome and game styling. |
| [script.js](script.js) | Entry point, language and menu controls, chapter state, tabs, media, drawer, gallery, filters, lightbox, pointer effects and lab startup |
| [js/i18n.js](js/i18n.js) | English and Traditional Chinese dictionaries, stored preference, translated DOM attributes and language event |
| [js/atmo-fx.js](js/atmo-fx.js) | Letterbox reveal, Shanghai clock, reticle, procedural skyline, lighting, rain and fog |
| [js/rk60-explode.js](js/rk60-explode.js) | WebGL 2 shaders, geometry loading, instancing, camera, scroll mapping, replay, trail canvas and fallback |
| [js/engine3d.js](js/engine3d.js) | Vector and matrix math, perspective orbit camera, projection, shading, depth-sorted Canvas 2D primitives and grid |
| [js/rk60-twin.js](js/rk60-twin.js) | Gait sampling, forward kinematics, simplified geometry, HUD, playback and benchmark HTML with injected styles |
| [js/joint-chart.js](js/joint-chart.js) | Cached trace plot and live playhead for the current gait sample |
| [js/tel-lab.js](js/tel-lab.js) | Central D mesh inspection and a separate illustrative simulation tab |
| [js/render-loop.js](js/render-loop.js) | Per-view animation gates using intersection and document visibility, with an optional frame cap |
| [js/autoplay.js](js/autoplay.js) | Video playback policy, active slide tracking, manual pause and hero reveal |
| [js/chapter-studies.js](js/chapter-studies.js) | Eggshell path illustration, chassis image comparison and arcade initialization |
| [js/portfolio-arcade.js](js/portfolio-arcade.js) | Nine-ring game, hidden putting game, keyboard and pointer input, game visibility effects |
| [data/](data/) | Five runtime files for the exploded assembly, trajectories, benchmarks and small CAD meshes |
| [assets/](assets/) | Dragon favicon, four legacy PNGs, 22 files in `media/` and five MP4/poster pairs in `videos/` |
| [README.md](README.md), [.gitignore](.gitignore) | Earlier design and provenance notes, local editor and preview exclusions |

The README predates the games, chapter studies and current top navigation strip. The hardware slide now uses a static spec list. Legacy names such as `hotspot` and `brDots` remain in use.

## Runtime and interaction contracts

1. The browser parses the chapter markup and loads `script.js` as a module. Static imports resolve before `bootstrap()`. A failed import can prevent the entire bootstrap.
2. Bootstrap initializes translations, navigation, studies, scroll state, workbenches, media controls and lightbox. It starts atmosphere, exploded CAD, RK-60 and Central D through parallel guarded initializers. These guards catch initialization errors after import. The exploded asset load has its own asynchronous error path.
3. `data-section-key` controls the header label. `data-dot` generates eight links in `#brDots`. A passive scroll listener schedules a frame to update `--read`, the active link and `#hudReel` at a 35% viewport threshold. Strip clicks smooth-scroll without updating the hash. The hero reel explicitly pushes its hash.
4. `portfolio_lang` in local storage selects `en` or `zh`. The root language becomes `en` or `zh-Hant`. Keep HTML defaults, both dictionaries, captions and dynamic controls synchronized. `portfolio:langchange` refreshes dependent UI. Both dictionaries cover the HTML translation keys checked in this snapshot.
5. `workbench:tabchange` carries the workbench and tab names. `portfolio:slidechange` triggers playback reconciliation. Fine pointers can preview media on hover. Click and tap also select slides. Autoplay considers intersection, slide state, tab visibility, manual pause, motion preference and connection hints. Playback gating alone does not prevent video requests.

| Anchor | Visitor experience |
| --- | --- |
| `#top` | Real bench footage over a still, identity, reel shortcut and split chapter menu |
| `#rk60-explode` | Sticky exploded assembly, mouse orbit, replay, pause and reset |
| `#shanghai-port` | Kinematic playback, joint chart, hardware filmstrip, bus diagram and benchmark drawer |
| `#tel-frisbee` | Chassis comparison, CAD workbench, simulation, `#ring-court` and project media |
| `#frc-6998` | Draggable photo gallery with arrows and team history |
| `#research` | Interactive illustrated eggshell study at `#kansai`, LiDAR scan, research interests and Neurostim concept |
| `#life` | Tools, interests, language skills, filters and golf-ball button. `#putting-green` also opens the hidden game directly. |
| `#contact` | GitHub, email, disclosures and return to top |

## Rendering pipeline

### Exploded RK-60

The manifest [rk60-exploded-meta.json](data/rk60-exploded-meta.json) pairs 69 mesh definitions with 588 instance transforms and 588 motion records. Array order ties each item to its motion. The [binary](data/rk60-exploded.gzbin) contains positions. No source STEP files, export program, semantic part names or joint-to-instance map are included.

1. Fetch both assets together. Check gzip magic and decompress through `DecompressionStream`. The 1,732,224-byte file expands to 5,197,698 bytes. The contiguous definition ranges account for that entire buffer at six bytes per vertex.
2. Decode normalized unsigned 16-bit XYZ positions using each definition's minimum and dimensions. There are 288,761 stored triangles and **995,336 triangle submissions per complete assembled draw** after instancing, before clipping or depth rejection.
3. Group instances by definition, precompute path distances and keep transforms and pivot seeds static. Sample the timed paths on the CPU, then upload one 7,056-byte XYZ shift array per rendered frame. Each group has a vertex array object and one instanced draw, giving 69 calls per frame.
4. The inline vertex shader reconstructs geometry, applies the instance transform, pivot rotation and displacement, then projects with an orthographic orbit basis. The fragment shader derives face normals from screen derivatives and combines part color, warm key, cyan fill, backlight, specular highlights, Fresnel rims and a filmic curve. No UV textures, normal maps, environment map or external shader files are used. A separate 2D canvas draws trails.
5. The sticky runway is 420vh, or 340vh at widths up to 640px. Progress comes from runway position divided by available scroll travel. The opening 5% holds the assembly, separation runs to about 66%, then the stylized burst takes over. Replay advances over a nominal 4.5 seconds and moves the document. Wheel, touch movement and navigation keys interrupt it. Mouse drag orbits while touch keeps vertical scrolling. The loop sleeps when settled.

### Kinematic workbench and charts

[rk60-gait.json](data/rk60-gait.json) contains six modes and 947 frames. Each frame stores time `t`, phase `p`, body pose `b`, 12 joint angles `q` in degrees and four support flags `s`. Leg order is FL, FR, RL, RR. Binary search selects adjacent samples. Body pose and angles interpolate linearly while phase and support flags come from the preceding sample.

Z-X-X forward kinematics positions the legs. The Canvas 2D engine projects and depth-sorts simplified primitives. The side panel, support indicators and joint plot share the same sample. The chart caches static curves offscreen and redraws its playhead and markers. Gait selection, speeds, scrubbing and camera presets are local controls.

**Evidence boundary.** The wall switch rotates the displayed motion. Support flags drive the lock display. Neither establishes physical adhesion, safety or a successful wall trial. The viewer reads bundled trajectories and has no live connection to a robot. The files do not establish that these frames are measured encoder logs. Keep the existing wall-trial qualification visible near the control. Keep the eggshell study labeled as illustrated and Neurostim labeled as a concept.

[rk60-benchmarks.json](data/rk60-benchmarks.json) supplies VEPM, HW1 and HW2 summaries. The noise slider selects precomputed rows. The 15 mm example image shows a **single** 1.64 mm result while the corresponding ACT-Lite aggregate reports a **2.54 mm mean**. Preserve that distinction. The 100% headline describes nominal success. At 20 mm the data reports 90% success. Identify conditions beside headline numbers.

### Other layers

- [cad-meshes.json](data/cad-meshes.json) contains five indexed meshes including an RK-60 foot. Vertex and face counts and index bounds checked out. The inspector uses the software renderer for solid, wire and X-ray modes. Its companion simulation is separate from recorded media.
- The atmosphere composites three cached skyline layers with procedural effects. CSS adds vignette, scanlines, SVG noise, letterbox and a marquee. The atmosphere stops continuous animation on hidden tabs and under reduced motion. The studies and games have their own drawing schedules.
- Preserve the sized parent and absolutely positioned stage canvases. Sizing the bitmap from an unconstrained canvas can feed back into its own resize observer. DPR ceilings are 1.5 for atmosphere, 1.75 for the reel, 2 for the chart and studies, and 2.5 for the software 3D views. The shared gate sets a 30 fps cap when initialized below 768px. It does not cap the entire page.

## Deployment, discovery and identity

The initial working tree was clean. Local `main` was one commit ahead of the local `origin/main` reference at `371fc18`. The extra commit revises the golf ball. The public homepage returned HTTP 200 with GitHub hosting headers and a 600-second cache lifetime. The HTML matched local HTML after line-ending normalization. Public CSS and arcade JS matched `371fc18`, differing from local HEAD. There is no tracked CNAME, deploy workflow or hosting configuration. GitHub Pages is the likely host. The publishing branch and domain settings were not independently confirmed. **Do not deploy without explicit approval.**

| Finding | Proposed change |
| --- | --- |
| Local and public HTML point canonical and `og:url` at the old WorkBuddy share URL. Both social image URLs use that host too. | Set the page URLs to `https://whitedragonhho.xyz/`. Use absolute first-party image URLs with no share code. Verify the returned HTML and image after any approved release. |
| The existing [1600 × 901 image](assets/media/rk60-hw2-deploy.jpg) is a six-panel experiment figure. Its OG alt describes a bench photograph. | Use a legible landscape hardware or assembled CAD frame with accurate OG and X alt text. Retain the detailed figure inside the project. |
| Contact only links GitHub and email. No X attribution is present. | Link [@shinOsaska](https://x.com/shinOsaska) in contact and after the RK-60 sequence. Set `twitter:creator` and, if this is the site account, `twitter:site`. Update both contact translations. |
| The page uses 白龍王 and 龍. Neither WhiteDragon nor Osas Zero appears as a display name in the audited runtime. | Proposed identity hierarchy pending owner choice — keep 白龍王 as the visual signature, add WhiteDragon as a searchable English name, and use account handles at the links. Add Osas Zero only if it is an intentional public alias. |
| All chapters share one document head. Public robots.txt and sitemap.xml returned 404. | Prioritize a static RK-60 entry page with its own title, summary, image and canonical. Reuse the modules and resolve asset paths from the new URL. A hash can restore a view but cannot supply separate server HTML. Add a sitemap when there are multiple pages to discover. |

## Browser audit and repair order

Local headless Chrome 158 ran against a temporary HTTP server with range support. The audit used desktop viewports and touch emulation including 390 × 844, with width checks down to 320px. The reel completed at 588/588. Language switching, gait selection, wall view, filmstrip playback handoff, all benchmark tabs, noise slider, workbench switching, gallery arrows, eggshell playback, filters and putting responded. All 32 image assets decoded, the five unique videos returned dimensions and durations, and the HTML checks found no duplicate IDs or broken internal anchor targets.

### First fixes

1. **Keep the first paint visible.** Blocking only `js/portfolio-arcade.js` prevented module startup. At 1280 × 800 each intro bar remained 400px tall, covering the content. Default to a visible document and opt into the curtain only after a working reveal is scheduled. Isolate optional studies from core navigation.
2. **Give mobile hardware a real image area.** At 390 × 844 the first hardware photo measured 20 × 26 CSS pixels. At 320 × 844 it collapsed to zero. The column layout squeezes the image between the fixed filmstrip height and the nonshrinking spec card. Put the specs below the image stage or let the active hardware layout grow. Verify both languages and shorter screens.
3. **Keep the timeline usable on phones.** With the chart centered and the 3D stage above the viewport, time and joint values froze despite active playback. Observe the full workbench or the union of stage and chart visibility. Update the visible chart independently of expensive hidden 3D draws.
4. **Fail clearly.** Disabling WebGL 2 showed a still, yet retained the long runway, 0% readout and enabled replay controls. Without `DecompressionStream`, gzip bytes were treated as positions and produced corrupt geometry. Validate decoded length against the manifest before upload. Use a short, labeled fallback with a path to the workbench. Handle context restoration or offer retry.
5. **Protect evidence quality.** Some benchmark fields default to plausible numbers when absent. The online count uses total motors as both numerator and denominator. Validate fields, display unavailable values explicitly and derive badges from data. Explain the scope or revisions behind the 623-solid spec and the 588-instance viewer before drawing equivalence.

### Navigation and accessibility

- Keyboard focus escaped both dialogs. Eleven inactive slide images retained a nonnegative tab index. Contain focus while dialogs are open, restore it on close and make inactive slides inert. Verify keyboard access to media and alternate navigation.
- The top strip stays English in Traditional Chinese. Contact uses /06 in the menu and /05 in the header. At 390 × 844 the last scroll position still selected PLAY. Use one translated chapter list and select the last item at document end.
- Fixed controls overlap small chapter kickers on phones. Reserve space below the strip, enlarge the 8px labels and improve contrast on the bottom HUD. The CAD turntable and explicit smooth-scroll calls also merit reduced-motion checks.

## Performance and memory baseline

These are development observations from one machine. They do not establish production Core Web Vitals, total GPU allocation, battery cost or a leak.

| Observation | Interpretation and next step |
| --- | --- |
| Tracked files totaled 20.64 MB before this document. Four unused root PNGs and one unused gallery JPEG account for 9.31 MB. | These files affect repository size. They did not appear in the page request path. Check historical uses before any cleanup. |
| All five data files load at startup. The compressed reel and metadata total 1.90 MB. All five MP4 URLs were requested before visiting their chapters. | Keep the hero available. Attach inactive video sources on approach or selection. Prewarm CAD near the hero, on reel intent and on deep links. Give an immediate reel click a loading state. |
| On Intel Arc at 1440 × 900, short callback samples were about 121/s at the hero and 86/s late in the burst. The settled reel issued no further draws. The paused, visible joint chart still cleared 109 times in roughly 1.1 seconds. | Callback rates are not presented-frame measurements. Stop redundant paused draws and DOM writes after camera easing completes. Profile full-screen atmosphere and compositing on real phones before changing mesh fidelity. |
| Separate initial Chrome heap samples showed roughly 5.5 MB desktop and 4.3 MB emulated phone JS heap used. Ten DOM canvas dimensions imply about 21.6 MiB desktop and 18.5 MiB phone for one RGBA8 surface each. | The surface calculation is an estimate. It excludes depth, multisampling, extra buffers, offscreen layers and decoded media. Do not add these figures as a process total. Repeat on physical devices with a memory timeline. |

## Creative direction and next milestone

Keep the ivory serif titles, 龍 mark, obsidian ground, restrained amber and cyan lighting, technical mono labels and Shanghai detail. Give the hardware more light than the overlays. The 480 × 854 hero clip suits portrait viewing. At 1440 × 900, cover scaling shows about 35% of its vertical extent. A dedicated landscape shot with the robot clear of the title would improve the opening considerably.

**Make one step of the RK-60 the signature experience.** Let the visitor pause separation, follow one leg into the kinematic view, inspect its joint traces and open a related bench clip. A verified part-to-link map is needed for accurate CAD highlighting. Only synchronize video with traces when a shared run ID and timestamps exist. Until then, present the clip as separate evidence. Use a stable project URL with optional view state and a clean portrait capture mode for X. End with a small invitation to follow the next experiment.

The eggshell study already makes a research idea tangible. Apply that discipline to VLA work by publishing one documented task, input, observed outcome and failure case when available. Prioritize this over adding another interface layer or a general AI terminal.

### Regression checklist for future changes

- Test cold load, direct anchors, interrupted replay, reset, back navigation, missing module, unavailable WebGL, invalid data and reduced motion.
- Check both languages, keyboard-only dialogs, narrow portrait and landscape layouts, mobile scrolling and chart playback. Include physical iOS Safari and Android Chrome before release. This audit used Chrome emulation only for mobile.
- Recheck motion and media when switching tabs, leaving the viewport and returning. Verify benchmark labels against source rows and keep concepts, simulations, recordings and live measurements distinct.
- Check the raw share HTML and image on the approved host. Inspect Git status before and after testing, preserve unrelated changes and obtain separate approval before publishing.
