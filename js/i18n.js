// Bilingual EN / Traditional Chinese (繁體中文) i18n module for Portfolio
// Persists preference under localStorage key 'portfolio_lang' (default 'en')

const STORAGE_KEY = 'portfolio_lang';

const DICT = {
  en: {
    'game.court': "Nine-ring court",
    'game.instructions': "Aim with the arrows or tap the court. Launch nine rings and catch the late left hook.",
    'game.fire': "Launch ring",
    'game.reload': "New rack",
    'game.stock': "Rings left",
    'game.score': "Hoops hit",
    'game.open': "Play nine rings ↓",
    'game.putt': "Putt with me",
    'game.hold': "Hold to putt",
    'game.golfTip': "Hold the button or Space. Release when the meter reaches the gold band.",
    'game.power': "Power",
    'game.sunk': "In the cup!",
    'game.short': "Short. Try a little more power.",
    'game.long': "Past the cup. Ease off a little.",
    'game.roll': "Rolling…",
    'game.ready': "Ready to putt",
    'game.charging': "Release to putt",
    'game.left': "Aim left",
    'game.right': "Aim right",
    'game.up': "Aim up",
    'game.down': "Aim down",

    'hero.browse': "Browse projects",
    'cd.built': "Built chassis",
    'cd.model': "SolidWorks assembly",
    'cd.compare': "Compare the chassis views",
    'cd.rear': "Behind the rear panel",
    'cd.rearText': "The RoboRIO, power distribution hub and two 12 V batteries share the rear of the chassis.",
    'egg.label': "Kansai University · July 2025",
    'egg.title': "A “K” on an eggshell",
    'egg.text': "I used Lie-group inverse kinematics to guide a three-joint Dynamixel XL-430 arm across an eggshell. Turn the view sideways to see how the tip follows the curve.",
    'egg.model': "Illustrated path study",
    'egg.play': "Draw the K",
    'egg.pause': "Pause",
    'egg.stroke': "Pen stroke",
    'egg.view': "Viewing angle",
    'golf.try': "Try a putt",
    'golf.result': "Still chasing 90.",
    // nav
    'nav.menu': 'NAV',
    'nav.close': 'CLOSE',
    'nav.intro': '00 · INTRO',
    'nav.explode': '01 · RK-60 EXPLODED',
    'nav.rk60': '01 · RK-60',
    'nav.tel': '02 · CENTRAL D',
    'nav.frc': '03 · FRC 6998',
    'nav.research': '04 · RESEARCH & CAD',
    'nav.beyond': '05 · STACK & BEYOND',
    'nav.contact': '06 · CONTACT',
    'nav.previewHint': 'HOVER CHAPTER TO PREVIEW',

    // sec
    'sec.life': '/05 SIDE QUESTS',
    'sec.s00': '/00 INTRO',
    'sec.s01e': '/01 EXPLODED CAD',
    'sec.s01': '/01 RK-60',
    'sec.s02': '/02 CENTRAL D',
    'sec.s03': '/03 FRC 6998',
    'sec.s04': '/04 RESEARCH',
    'sec.s05': '/05 CONTACT',

    // hero
    'hero.eyebrow': 'FUDAN UNIVERSITY · SHANGHAI · NCU ME',
    'hero.sub': 'Robotics, VLA manipulation & physical hardware — built from CAD to closed-loop control.',
    'hero.cta': 'Watch the RK-60 reel →',
    'hero.contact': 'Contact',
    'hero.scroll': 'SCROLL',
    'hero.m1v': '12-DOF',
    'hero.m1l': 'RK-60 Climbing Quadruped',
    'hero.m2v': '54.5 kg',
    'hero.m2l': 'TEL Vision Frisbee Turret',
    'hero.m3v': 'FRC 6998',
    'hero.m3l': 'Regional Winner · Houston Coach',
    'hero.m4v': '4 LANG',
    'hero.m4l': '繁中 · EN 7.5 · JA N2 · VI',

    // rk60
    'rk60.kicker': '/01 · SHANGHAI PORT & FUDAN LAB · 2026',
    'rk60.sub': '12-DOF magnetic wall-climbing quadruped · Jetson AGX Orin · Dual CAN-FD · 3-of-4 Modbus lock.',
    'rk60.gaitLabel': 'GAIT (W/S/A/D/Q/E)',
    'rk60.playLabel': 'TIMELINE',
    'rk60.surfaceLabel': 'SURFACE',
    'rk60.magLabel': 'MAGNET INTERLOCK',
    'rk60.jointChartLabel': 'JOINT ANGLE TRACE · 12 DOF',
    'rk60.jointChartNote': 'Verified gait trajectories · playhead follows the 3D twin',
    'rk60.telemLabel': '12-JOINT TELEMETRY (°)',
    'rk60.keyHint': 'Drag orbit · Keys W/A/S/D/Q/E',
    'rk60.dragHint': 'DRAG TO ORBIT',
    'rk60.play': 'Play',
    'rk60.pause': 'Pause',
    'rk60.wall0': '0° Flat Floor → 90° Wall',
    'rk60.wall90': '90° Steel Wall → 0° Floor',
    'rk60.lockSafe': '3-OF-4 MAGNET LOCK: SAFE',
    'rk60.lockAll': '4/4 MAGNETS LOCKED',
    'rk60.lockWarn': 'INTERLOCK WARNING',
    'rk60.phasePrefix': 'PHASE:',
    'rk60.benchBtn': 'Benchmarks & OOD Data ↓',
    'rk60.benchHide': 'Hide Benchmarks ↑',
    'rk60.m1v': '12× WHJ60',
    'rk60.m1l': '23V Harmonic Drives',
    'rk60.m2v': '0.0565°',
    'rk60.m2l': '4-Leg Sync Diff',
    'rk60.m3v': '40 ms',
    'rk60.m3l': 'Fault-Halt Latency',
    'rk60.m4v': '100% / 0%',
    'rk60.m4l': 'ACT-Lite Pass / Col',
    'rk60.t0': 'Hardware',
    'rk60.t1': '12-DOF Video',
    'rk60.t2': 'IL Rollout',
    'rk60.t3': 'Keyframes',
    'rk60.t4': 'OOD Eval',
    'rk60.t5': 'CAN-FD Arch',
    'rk60.t6': 'Exploded CAD',
    'rk60.c0': 'Physical RK-60 12-DOF benchtop prototype on the lab bench.',
    'rk60.c1': 'Real 14.5 s 12-DOF synchronized 90° swing at 50 Hz SocketCAN FD.',
    'rk60.c2': 'PyTorch obstacle-clearing foot placement: BC-MLP vs DAgger vs ACT-Lite.',
    'rk60.c3': 'Real benchtop trajectory keyframes (0.0 s → 13.8 s, 0 errors across 12 motors).',
    'rk60.c4': '15 mm OOD perturbation rollout: ACT-Lite holds 0% collision & 1.64 mm error.',
    'rk60.c5': 'Dual CAN-FD + Modbus RTU relay: E-Stop freezes actuators without ever demagnetizing.',
    'rk60.c6': '69 CAD part types × 588 mounted instances exported directly from SolidWorks STEP.',
    'rk60.expKicker': '/01 · SHANGHAI PORT · SCROLL-DRIVEN EXPLODED CAD',
    'rk60.expTitle': 'EXPLODED',
    'rk60.expBlast': '⚡ Trigger Blast',
    'rk60.expStop': 'Ⅱ Pause Blast',
    'rk60.expPhase0': 'ASSEMBLED · 69 TYPES · 588 PARTS',
    'rk60.expPhaseDecouple': 'DECOUPLING',
    'rk60.expPhaseDone': 'DECOUPLED · 588 / 588 READY',
    'rk60.expPhaseBlast': 'SHOCKWAVE DETONATION · 588 / 588',
    'rk60.expPhaseGone': 'DETONATION COMPLETE · 588 / 588',
    'rk60.expM0': '01 ASSEMBLED',
    'rk60.expM1': '02 DECOUPLE (588)',
    'rk60.expM2': '03 BOMB DETONATION',
    'rk60.expHint': 'Scroll to detonate · Drag to orbit 3D',
    'rk60.hs1t': '12× RealMan WHJ60 Drives',
    'rk60.hs1d': '3-DOF/leg · 23.0 V bus · 30/60/60 N·m · 12/12 online @ 27–35 °C, 0 errors.',
    'rk60.hs2t': '3K Carbon Links (L2=281 mm)',
    'rk60.hs2d': 'Z-X-X chain verified against 623-solid STEP CAD · ±90° pitch stop calibrated to ready_2.2.2.',
    'rk60.hs3t': 'LS-P80/38 Magnetic Feet',
    'rk60.hs3d': 'Ø80 mm switchable magnets (236.3 N adhesion, μ=0.468) + 45° passive spherical ankle.',
    'rk60.hs4t': 'Dual CAN-FD & Power Bus',
    'rk60.hs4d': 'can2 Left / can3 Right @ 1M/5M on Jetson AGX Orin · E-Stop never drops magnet hold.',
    'rk60.hsHint': 'Click pins 1–4',
    'rk60.specLabel': 'HARDWARE SPEC · 4 SUBSYSTEMS',
    'rk60.hsZoom': 'Zoom Photo ↗',
    'rk60.bHw2': 'Imitation Learning OOD',
    'rk60.bVepm': 'VEPM Wall Planning',
    'rk60.bHw1': '12-DOF Control & Safety',
    'rk60.oodLabel': 'OOD Noise',
    'rk60.vepmStatus': 'Solver & Sim Verified · Full Wall Hardware Protocol In Progress',
    // rk60 dynamic telemetry & benchmark labels
    'rk60.thLeg': 'Leg',
    'rk60.thYaw': 'Yaw',
    'rk60.vepmE4Title': 'E4 · Locked-Arm Step Recovery (Margin λ*)',
    'rk60.vepmE4Sub': 'Direct vs VEPM Shift',
    'rk60.vepmE3Title': 'E3 · Wall Tool Positioning Error (T1–T4)',
    'rk60.vepmDirect': 'Direct',
    'rk60.vepmInfeasible': '0.00 INFEASIBLE',
    'rk60.vepmNominal': 'Nominal',
    'rk60.vepmShift': 'shift',
    'rk60.vepmNullspace': 'Nullspace QPs',
    'rk60.vepmDuality': 'Duality',
    'rk60.vepmStiffness': 'Stiffness Res',
    'rk60.lowerBetter': 'Lower is better',
    'rk60.hw1Rms': 'RMS Tracking Error',
    'rk60.hw1Torque': 'Peak Joint Torque',
    'rk60.hw1Viol': 'Safety Guard Violations',
    'rk60.hw1Events': 'events',
    'rk60.hw1Sync': '4-Leg Sync Max Diff',
    'rk60.hw1Halt': 'CAN Fault-Halt Latency',
    'rk60.hw1Clamp': 'Hard-Stop Angle Clamp',
    'rk60.hw1Bus': 'WHJ60 Bus Online',
    'rk60.hw1Errors': 'Errors',
    'rk60.hw2Succ': 'Success Rate',
    'rk60.hw2MeanErr': 'Mean Landing Err',
    'rk60.hw2P95Err': 'p95 Landing Err',
    'rk60.hw2Coll': 'Collision Rate',
    'rk60.hw2ZeroColl': '0.0% Collisions',
    'rk60.hw2CpuInf': 'CPU Inference',
    'rk60.hw2Dataset': 'Dataset',
    'rk60.hw2Demos': 'Demos',
    'rk60.hw2TestEps': 'Test Eps',
    'rk60.hw2Perturb': 'Perturbation',
    'rk60.hw2BadgeColl': '0.0% COLL',

    // tel
    'tel.kicker': '/02 · 2024 TEL ROBOT COMBAT & NCU CAPSTONE · 2024–2026',
    'tel.sub': 'National Finalist · 54.5 kg omnidirectional frisbee turret upgraded with RPi 5 YOLOv11n + PID tracking.',
    'tel.tabCad': '01 · 3D CAD PARTS',
    'tel.tabPid': '02 · YOLO + PID LAB',
    'tel.partsLabel': 'EXPORTED STL / 3MF MESHES',
    'tel.modeLabel': 'SHADING',
    'tel.modeSolid': 'Solid',
    'tel.modeWire': 'Wire',
    'tel.modeXray': 'X-Ray',
    'tel.resetView': 'Reset',
    'tel.cadHint': 'Drag orbit · Dbl-click reset',
    'tel.trisUnit': 'triangles',
    'tel.pFeeder': 'Frisbee Feeder',
    'tel.pAim': 'Cannon Aim Hold',
    'tel.pPitch': 'Pitch Linkage',
    'tel.pHolder': 'MG995 Servo Holder',
    'tel.pFoot': 'RK-60 Foot Fit',
    'tel.pFeederRole': 'Dual-MG995 servo pusher feeding top disc from dual-SFU1605 magazine into flywheel track.',
    'tel.pAimRole': '3D-printed turret sensor & alignment bracket mounted atop the 360° 1:5 gear ring.',
    'tel.pPitchRole': '30° elevation linkage connecting MG995 pitch servos to the curved launcher hood.',
    'tel.pHolderRole': 'Rigid mounting bracket holding MG995 actuators onto 25×50 mm aluminum extrusion.',
    'tel.pFootRole': 'Ø80×37.5 mm 3D-printed M8 test-fit foot from RK-60 ground walking calibration.',
    'tel.pidPresets': 'TUNING PRESETS',
    'tel.pidReal': 'Real Kp=0.006',
    'tel.pidOsc': 'Oscillate',
    'tel.pidAuto': 'Auto Runner',
    'tel.pidGains': 'PID GAINS',
    'tel.pidBallistics': 'FLYWHEEL & PITCH',
    'tel.pidPitch': 'Pitch',
    'tel.pidFlywheel': 'Flywheel',
    'tel.pidFire': 'Fire Frisbee ↗',
    'tel.pidHint': 'Auto Runner',
    'tel.pidLocked': 'LOCKED · ON TARGET',
    'tel.pidTracking': 'SLEWING · TRACKING',
    'tel.pidOscState': 'OSCILLATING',
    'tel.t0': 'Turret Demo',
    'tel.t1': 'PID Chase',
    'tel.t2': 'YOLO Split',
    'tel.t3': 'Full Robot',
    'tel.t4': 'Full CAD',
    'tel.t5': 'Top Turret',
    'tel.t6': 'RoboRIO Bus',
    'tel.t7': 'YOLO Lock',
    'tel.t8': 'TEL Award',
    'tel.c0': 'Live benchtop test of 360° yaw ring, feeder pusher & flywheel.',
    'tel.c1': 'Closed-loop PID human tracking on the 54.5 kg Mecanum chassis.',
    'tel.c2': 'Split-screen robot motion + RPi 5 YOLOv11n live lock (22+ FPS).',
    'tel.c3': 'Assembled Central D frisbee tank (60×61×86 cm, 54.5 kg).',
    'tel.c4': 'SolidWorks assembly: 360° turret, dual SFU1605 ball screws & Mecanum base.',
    'tel.c5': 'Laser-cut CENTRAL D hexagonal turret, 1:5 gear ring & curved track.',
    'tel.c6': 'Rear acrylic electronics panel: NI RoboRIO, PDH, Wi-Fi AP & dual 12V SLA.',
    'tel.c7': 'Single-target largest-box YOLOv11n lock streaming over NetworkTables.',
    'tel.c8': '2024 TEL Robot Combat National Finals Finalist Award — Team Central D.',
    'tel.m1v': '54.5 kg',
    'tel.m1l': 'Mecanum Tank',
    'tel.m2v': '360° / 30°',
    'tel.m2l': 'Yaw · Pitch Turret',
    'tel.m3v': '10 Discs',
    'tel.m3l': 'Dual SFU1605 Lift',
    'tel.m4v': '20+ FPS',
    'tel.m4l': 'RPi 5 YOLOv11n · Kp 0.006',

    // frc
    'frc.kicker': '/03 · FIRST ROBOTICS COMPETITION · 2020–2023',
    'frc.sub': 'FRC Team 6998 Unipards · Drivetrain Lead (LabVIEW + OpenCV) → 2023 Houston Worlds Alumni Coach.',
    'frc.dragHint': '01 — 05 · DRAG / ARROWS',
    'frc.e1d': '2020.02',
    'frc.e1t': 'STSP Kickoff',
    'frc.e1s': 'Winning Alliance + Best Design · navX PID & signed-square drive.',
    'frc.e2d': '2020.11',
    'frc.e2t': 'Taichung 5G Regional',
    'frc.e2s': 'Regional Winner + Judges Award · Gen 4 "Star Leopard" (<71 cm CG).',
    'frc.e3d': '2021.04',
    'frc.e3t': 'STSP & Outreach',
    'frc.e3s': '3rd Place Drive Coach · NT$100k raised · COVID sanitizer robot.',
    'frc.e4d': '2023.04',
    'frc.e4t': 'Houston Worlds',
    'frc.e4s': 'Invited Alumni Traveling Coach after 6998 won Monterey Bay Regional.',
    'frc.c0': 'Robot 6998 on field with glowing green Limelight targeting LEDs.',
    'frc.c1': 'In the NNKIEH workshop, I worked on the LabVIEW drivetrain code for 6998. The robot is on the bench behind me.',
    'frc.c2': '2020 Taichung 5G Regional Winner & Judges Award wooden trophies.',
    'frc.c3': 'Gen 4 "Star Leopard" — <71 cm trench-clearing chassis & 6-in flywheel.',
    'frc.c4': 'SolidWorks CAD of the 4-gen adjustable-hood flywheel shooter.',

    // res
    'res.kicker': '/04 · RESEARCH & HARDWARE CONCEPTS',
    'res.title': 'MANIPULATION & CAD',
    'res.lidarCap': 'Real Livox 3D LiDAR lab scan (0.45–0.75 m height colormap).',
    'res.r1t': 'VLA & VLM Policies',
    'res.r1s': 'Perception + instruction to continuous robot control.',
    'res.r2t': 'Deformable Objects',
    'res.r2s': 'Manipulation without fixed rigid geometry.',
    'res.r3t': 'Thin-Sheet Origami',
    'res.r3s': 'Contact-rich planning, creasing & tight error margins.',
    'res.r4t': 'Kansai Univ. Lab (2025.07)',
    'res.r4s': '3-DOF Dynamixel XL-430 Lie-group IK drawing "K" on a curved egg.',
    'res.nsBadge': 'CAD CONCEPT · 32 SOLID PARTS',
    'res.nsTitle': 'Neurostim Headband v2',
    'res.nsSub': 'SolidWorks 2024 · Dual 500 kHz LIFU + O1/O2 EEG · Architecture concept (not fabricated).',
    'res.nsT0': 'Hero',
    'res.nsT1': 'Exploded',
    'res.nsT2': 'LIFU Section',
    'res.nsC0': 'Neurostim v2 matte-black & brushed-aluminum CAD hero render.',
    'res.nsC1': '32-part zero-interference exploded assembly.',
    'res.nsC2': 'Acoustic cross-section targeting prefrontal cortex (AF3/AF4).',

    // life
    'life.kicker': '/05 · STACK & BEYOND',
    'life.title': 'TOOLS & SIDE QUESTS',
    'life.aboutLine': '23 · Fudan CS M.S. (ex-NCU ME) · Fast iteration, candid peer pushback, zero corporate fluff.',
    'life.golfCap': 'Chasing break-90, then 80.',
    'life.q1': 'CareGap Hackathon · 3rd Prize (RPi 5 elder-care agent)',
    'life.q2': 'Sim Racing · Manual H-pattern (DR2.0 / AC / GT7)',
    'life.q3': 'Golf · Short-game grind',
    'life.q4': 'Competitive Badminton',
    'life.q5': 'KDP Activity Books & Unity Indie Dev',
    'life.q6': 'Chess · Mahjong · Avalon',
    'life.q7': 'Crypto & Equities',
    'life.stackTitle': 'STACK',
    'life.fAll': 'All',
    'life.fRob': 'Robotics',
    'life.fAi': 'AI & Vision',
    'life.fHw': 'CAD & HW',
    'life.langTitle': 'LANGUAGES',
    'life.lZh': 'Native',
    'life.lEn': 'Fluent · IELTS 7.5 / TOEIC 955',
    'life.lJa': 'JLPT N2',
    'life.lVi': 'Conversational',

    // contact
    'contact.kicker': '/06 · CONTACT',
    'contact.title': "LET'S BUILD.",
    'contact.sub': 'Robotics, VLA research & ambitious hardware side quests. Direct messages welcome.',
    'contact.note': 'GitHub & Email live · Collaboration inquiries welcome.',
    'contact.top': 'BACK TO TOP ↑',
    'contact.footerNote': 'Real hardware media & telemetry · Neurostim v2 is a CAD concept · VEPM wall trials in progress.',
  },

  zh: {
    'sec.life': '/05 支線任務',
    'game.court': "九環挑戰",
    'game.instructions': "用方向鍵或點選場地瞄準。投出九個飛環，掌握末段左彎。",
    'game.fire': "投出飛環",
    'game.reload': "補滿九環",
    'game.stock': "剩餘飛環",
    'game.score': "命中次數",
    'game.open': "玩九環挑戰 ↓",
    'game.putt': "一起推桿",
    'game.hold': "按住蓄力",
    'game.golfTip': "按住按鈕或空白鍵蓄力，在金色區段放開。",
    'game.power': "力道",
    'game.sunk': "進洞了！",
    'game.short': "差一點，加大力道再試。",
    'game.long': "超過球洞了，減輕力道再試。",
    'game.roll': "球在滾動…",
    'game.ready': "準備推桿",
    'game.charging': "放開推桿",
    'game.left': "向左瞄準",
    'game.right': "向右瞄準",
    'game.up': "向上瞄準",
    'game.down': "向下瞄準",

    'hero.browse': "瀏覽作品",
    'cd.built': "機器人實機",
    'cd.model': "SolidWorks 組立模型",
    'cd.compare': "比較底盤視圖",
    'cd.rear': "後面板內側",
    'cd.rearText': "RoboRIO、配電模組與兩顆 12 V 電池配置在車架後方。",
    'egg.label': "關西大學 · 2025 年 7 月",
    'egg.title': "在蛋殼上寫一個 K",
    'egg.text': "我用李群逆運動學控制三軸 Dynamixel XL-430 機械臂，讓筆尖沿著蛋殼移動。轉動視角，從側面看筆尖如何順著弧面寫字。",
    'egg.model': "筆跡路徑示意",
    'egg.play': "開始寫 K",
    'egg.pause': "暫停",
    'egg.stroke': "筆畫進度",
    'egg.view': "觀察角度",
    'golf.try': "試推一桿",
    'golf.result': "還在挑戰破 90。",
    // nav
    'nav.menu': '導覽',
    'nav.close': '關閉',
    'nav.intro': '00 · 首頁',
    'nav.explode': '01 · RK-60 爆炸視圖',
    'nav.rk60': '01 · 上海港爬壁',
    'nav.tel': '02 · 飛盤砲台',
    'nav.frc': '03 · 高中 FRC',
    'nav.research': '04 · 研究與側專案',
    'nav.beyond': '05 · 技術與生活',
    'nav.contact': '06 · 聯絡',
    'nav.previewHint': '懸停章節預覽',

    // sec
    'sec.s00': '/00 首頁',
    'sec.s01e': '/01 整機爆炸視圖',
    'sec.s01': '/01 上海港 RK-60',
    'sec.s02': '/02 威力盃飛盤機',
    'sec.s03': '/03 高中 FRC 6998',
    'sec.s04': '/04 研究與設計',
    'sec.s05': '/05 聯絡',

    // hero
    'hero.eyebrow': '復旦大學 · 上海 · 中央大學機械',
    'hero.sub': '機器人控制、VLA 靈巧操作與實體機電系統——從 CAD 到閉環實機驗證。',
    'hero.cta': '觀看 RK-60 展演 →',
    'hero.contact': '聯絡',
    'hero.scroll': '向下探索',
    'hero.m1v': '12-DOF',
    'hero.m1l': 'RK-60 磁吸爬壁四足',
    'hero.m2v': '54.5 kg',
    'hero.m2l': '威力盃視覺飛盤砲台',
    'hero.m3v': 'FRC 6998',
    'hero.m3l': '區賽冠軍 · 休士頓隨團教練',
    'hero.m4v': '4 LANG',
    'hero.m4l': '繁中 · 雅思 7.5 · 日檢 N2 · 越語',

    // rk60
    'rk60.kicker': '/01 · 上海港專案 & 復旦實驗室 · 2026',
    'rk60.sub': '12 自由度磁吸爬壁四足機器人 · Jetson AGX Orin · 雙路 CAN-FD · 3-of-4 電磁安全互鎖。',
    'rk60.gaitLabel': '步態方向 (W/S/A/D/Q/E)',
    'rk60.playLabel': '時間軸',
    'rk60.surfaceLabel': '爬壁傾角',
    'rk60.magLabel': '磁吸互鎖狀態',
    'rk60.jointChartLabel': '關節角軌跡 · 12 自由度',
    'rk60.jointChartNote': '已驗證步態軌跡 · 游標與 3D 姿態同步',
    'rk60.telemLabel': '12 軸即時關節角 (°)',
    'rk60.keyHint': '拖曳旋轉 · 支援鍵盤 W/A/S/D/Q/E',
    'rk60.dragHint': '拖曳視角',
    'rk60.play': '播放',
    'rk60.pause': '暫停',
    'rk60.wall0': '0° 平面 → 90° 鋼板爬壁',
    'rk60.wall90': '90° 鋼板爬壁 → 0° 平面',
    'rk60.lockSafe': '3/4 磁吸互鎖：安全',
    'rk60.lockAll': '4/4 全足磁吸鎖定',
    'rk60.lockWarn': '磁吸互鎖警告',
    'rk60.phasePrefix': '階段：',
    'rk60.benchBtn': '展開實驗與基準數據 ↓',
    'rk60.benchHide': '收合基準數據 ↑',
    'rk60.m1v': '12× WHJ60',
    'rk60.m1l': '23V 諧波關節',
    'rk60.m2v': '0.0565°',
    'rk60.m2l': '四足同步誤差',
    'rk60.m3v': '40 ms',
    'rk60.m3l': '故障急停延遲',
    'rk60.m4v': '100% / 0%',
    'rk60.m4l': 'ACT-Lite 成功 / 零碰撞',
    'rk60.t0': '實機硬體',
    'rk60.t1': '實機協同影片',
    'rk60.t2': '模仿學習部署',
    'rk60.t3': '實機關鍵幀',
    'rk60.t4': '抗擾動評測',
    'rk60.t5': '系統安全架構',
    'rk60.t6': '整機爆炸圖',
    'rk60.c0': '實驗台上的 RK-60 十二自由度實機原型。',
    'rk60.c1': '50 Hz SocketCAN FD 實機 12 軸同步 90° 擺動驗證（14.5 秒）。',
    'rk60.c2': 'PyTorch 避障落足策略實時對比：BC-MLP vs DAgger vs ACT-Lite。',
    'rk60.c3': '實機軌跡關鍵幀（0.0 s → 13.8 s，12 顆電機零故障）。',
    'rk60.c4': '15 mm OOD 擾動測試：ACT-Lite 維持 0% 碰撞與 1.64 mm 精度。',
    'rk60.c5': '雙路 CAN-FD + Modbus 繼電器架構：急停僅鎖電機，絕不斷磁。',
    'rk60.c6': '69 種零件 × 588 個裝機實例，源自 SolidWorks STEP 整機裝配爆炸視圖。',
    'rk60.expKicker': '/01 · 上海港爬壁專案 · 滾動觸發 3D 爆炸視圖',
    'rk60.expTitle': '爆炸視圖',
    'rk60.expBlast': '⚡ 觸發爆破',
    'rk60.expStop': 'Ⅱ 暫停爆破',
    'rk60.expPhase0': '已裝配 · 69 種零件 · 588 個實例',
    'rk60.expPhaseDecouple': '逐級拆解中',
    'rk60.expPhaseDone': '拆解完成 · 588 / 588 就緒',
    'rk60.expPhaseBlast': '衝擊波爆破飛散 · 588 / 588',
    'rk60.expPhaseGone': '全機爆破完成 · 588 / 588',
    'rk60.expM0': '01 整機裝配',
    'rk60.expM1': '02 逐級拆解 (588)',
    'rk60.expM2': '03 爆破飛散',
    'rk60.expHint': '向下滾動引爆拆解 · 拖曳自由旋轉 3D',
    'rk60.hs1t': '12× 睿爾曼 WHJ60 諧波關節',
    'rk60.hs1d': '單腿 3 自由度 · 23.0 V 供電 · 30/60/60 N·m · 12 軸全在線零報錯。',
    'rk60.hs2t': '3K 碳纖維腿桿 (L2=281 mm)',
    'rk60.hs2d': '對應 623 實體 STEP CAD 核對 · 修正 ±90° 機械硬限位至 ready_2.2.2 構型。',
    'rk60.hs3t': 'LS-P80/38 藍簧磁吸足端',
    'rk60.hs3d': 'Ø80 mm 電磁鐵（實測吸力 236.3 N、μ=0.468）搭配 45° 被動球鉸踝關節。',
    'rk60.hs4t': '雙路 CAN-FD 與配電匯流排',
    'rk60.hs4d': 'Jetson AGX Orin 雙路 1M/5M CAN-FD · 急停硬體邏輯永不釋放磁鐵。',
    'rk60.hsHint': '點擊標記 1–4',
    'rk60.specLabel': '硬體規格 · 4 項子系統',
    'rk60.hsZoom': '放大原圖 ↗',
    'rk60.bHw2': '模仿學習抗擾動',
    'rk60.bVepm': 'VEPM 爬壁規劃',
    'rk60.bHw1': '12 軸控制與安全',
    'rk60.oodLabel': 'OOD 擾動',
    'rk60.vepmStatus': '求解器與仿真已驗證 · 整機上牆實驗推進中',
    // rk60 dynamic telemetry & benchmark labels
    'rk60.thLeg': '足端',
    'rk60.thYaw': '偏航',
    'rk60.vepmE4Title': 'E4 · 鎖臂步態恢復（餘量 λ*）',
    'rk60.vepmE4Sub': '直接法 vs VEPM 偏移',
    'rk60.vepmE3Title': 'E3 · 牆面工具定位誤差 (T1–T4)',
    'rk60.vepmDirect': '直接法',
    'rk60.vepmInfeasible': '0.00 無解',
    'rk60.vepmNominal': '標稱',
    'rk60.vepmShift': '偏移',
    'rk60.vepmNullspace': '零空間 QP 案例',
    'rk60.vepmDuality': '對偶誤差',
    'rk60.vepmStiffness': '剛度殘差',
    'rk60.lowerBetter': '越低越佳',
    'rk60.hw1Rms': 'RMS 追蹤誤差',
    'rk60.hw1Torque': '峰值關節力矩',
    'rk60.hw1Viol': '安全護欄違規',
    'rk60.hw1Events': '次',
    'rk60.hw1Sync': '四足最大同步誤差',
    'rk60.hw1Halt': 'CAN 故障急停延遲',
    'rk60.hw1Clamp': '硬限位角度鉗制',
    'rk60.hw1Bus': 'WHJ60 匯流排在線',
    'rk60.hw1Errors': '報錯',
    'rk60.hw2Succ': '成功率',
    'rk60.hw2MeanErr': '平均落足誤差',
    'rk60.hw2P95Err': 'p95 落足誤差',
    'rk60.hw2Coll': '碰撞率',
    'rk60.hw2ZeroColl': '0.0% 碰撞',
    'rk60.hw2CpuInf': 'CPU 推論耗時',
    'rk60.hw2Dataset': '資料集',
    'rk60.hw2Demos': '示範',
    'rk60.hw2TestEps': '測試回合',
    'rk60.hw2Perturb': '擾動幅度',
    'rk60.hw2BadgeColl': '0.0% 碰撞',

    // tel
    'tel.kicker': '/02 · 2024 東京威力科創機器人大賽 & 畢業專題 · 2024–2026',
    'tel.sub': '全國大賽入圍獎 · 54.5 公斤全向飛盤砲台，畢業專題升級樹莓派 5 YOLOv11n 與 PID 自動追蹤。',
    'tel.tabCad': '01 · 3D CAD 零件',
    'tel.tabPid': '02 · YOLO + PID 模擬',
    'tel.partsLabel': '實測匯出 STL / 3MF 模型',
    'tel.modeLabel': '顯示模式',
    'tel.modeSolid': '實體',
    'tel.modeWire': '線框',
    'tel.modeXray': '透視',
    'tel.resetView': '重置視角',
    'tel.cadHint': '拖曳旋轉 · 雙擊重置',
    'tel.trisUnit': '三角面',
    'tel.pFeeder': '飛盤推桿機構',
    'tel.pAim': '砲台瞄準支架',
    'tel.pPitch': '俯仰連桿座',
    'tel.pHolder': 'MG995 舵機座',
    'tel.pFoot': 'RK-60 磁吸足墊',
    'tel.pFeederRole': '雙 MG995 舵機推桿，將雙螺桿彈倉頂層飛盤推入果凍輪弧形發射軌道。',
    'tel.pAimRole': '3D 列印砲台瞄準支架，固定於 360° 1:5 壓克力大齒盤上方。',
    'tel.pPitchRole': '30° 仰角連桿機構，串接伺服馬達與發射砲台。',
    'tel.pHolderRole': '高剛性舵機固定座，鎖固於 25×50 mm 鋁擠型框架。',
    'tel.pFootRole': 'RK-60 平面步態標定用 Ø80×37.5 mm M8 列印測試足端。',
    'tel.pidPresets': '參數預設',
    'tel.pidReal': '實機參數 Kp=0.006',
    'tel.pidOsc': '過調震盪',
    'tel.pidAuto': '自動跑動',
    'tel.pidGains': 'PID 增益',
    'tel.pidBallistics': '飛輪與仰角',
    'tel.pidPitch': '仰角',
    'tel.pidFlywheel': '飛輪轉速',
    'tel.pidFire': '發射飛盤 ↗',
    'tel.pidHint': '自動跑動',
    'tel.pidLocked': '鎖定目標',
    'tel.pidTracking': '追蹤修正中',
    'tel.pidOscState': '震盪過調',
    'tel.t0': '砲台實測',
    'tel.t1': 'PID 人體追蹤',
    'tel.t2': 'YOLO 雙視角',
    'tel.t3': '整機實拍',
    'tel.t4': '整機 CAD',
    'tel.t5': '頂部砲盤',
    'tel.t6': '配電背板',
    'tel.t7': '單目標鎖定',
    'tel.t8': '全國入圍獎',
    'tel.c0': '360° 旋轉砲台、推桿與果凍輪發射實測。',
    'tel.c1': '54.5 公斤麥克納姆輪底盤閉環 PID 人體追蹤。',
    'tel.c2': '機器人實機運動與樹莓派 5 YOLOv11n 同步追蹤畫面（22+ FPS）。',
    'tel.c3': 'Central D 飛盤機器人整機實拍（60×61×86 cm，54.5 kg）。',
    'tel.c4': 'SolidWorks 整機 CAD：360° 砲台、雙 SFU1605 滾珠螺桿彈倉與麥克納姆底盤。',
    'tel.c5': '雷切 CENTRAL D 六邊形砲盤、1:5 齒輪環與發射軌道。',
    'tel.c6': '壓克力背板配電：NI RoboRIO、PDH、Wi-Fi 基地台與雙 12V 電池。',
    'tel.c7': 'YOLOv11n 最大面積單目標鎖定，經 NetworkTables 回傳 RoboRIO。',
    'tel.c8': '2024 東京威力科創機器人大賽全國大賽入圍獎（Central D）。',
    'tel.m1v': '54.5 kg',
    'tel.m1l': '全向麥克納姆底盤',
    'tel.m2v': '360° / 30°',
    'tel.m2l': '旋轉 / 仰角砲台',
    'tel.m3v': '10 枚飛盤',
    'tel.m3l': '雙螺桿自動舉升',
    'tel.m4v': '20+ FPS',
    'tel.m4l': '樹莓派 5 視覺 · Kp 0.006',

    // frc
    'frc.kicker': '/03 · 高中 FRC 國際機器人競賽 · 2020–2023',
    'frc.sub': '南科實中 FRC 6998 · 底盤程式與視覺組長（LabVIEW + OpenCV）→ 2023 休士頓世錦賽隨團教練。',
    'frc.dragHint': '01 — 05 · 拖曳 / 箭頭瀏覽',
    'frc.e1d': '2020.02',
    'frc.e1t': '南科區域賽',
    'frc.e1s': '冠軍聯盟 + 最佳設計獎 · navX PID 自動校正與底盤曲線。',
    'frc.e2d': '2020.11',
    'frc.e2t': '台中 5G 區域賽',
    'frc.e2s': '區域賽冠軍 + 評審獎 · 第四代低重心「星豹號」(<71 cm)。',
    'frc.e3d': '2021.04',
    'frc.e3t': '教練與公益推廣',
    'frc.e3s': '聯盟季軍賽場教練 · 募資 10 萬 · 自動感應防疫噴酒機器人。',
    'frc.e4d': '2023.04',
    'frc.e4t': '休士頓世界賽',
    'frc.e4s': '大一受邀隨團教練赴美出戰 2023 FIRST 休士頓世界錦標賽。',
    'frc.c0': 'FRC 6998 賽場實拍與綠色 Limelight 視覺鎖定燈。',
    'frc.c1': '在南科實中工廠，我負責調試 6998 的 LabVIEW 底盤程式。身後就是我們的機器人。',
    'frc.c2': '2020 台中 5G 區域賽冠軍聯盟與評審獎木質獎盃。',
    'frc.c3': '第四代「星豹號」——低於 71 cm 低重心底盤與 6 吋發射飛輪。',
    'frc.c4': '第四代可調仰角飛輪發射砲台 SolidWorks 工程圖。',

    // res
    'res.kicker': '/04 · 研究方向與硬體概念',
    'res.title': '靈巧操作與機構設計',
    'res.lidarCap': '實測 Livox 3D 光達實驗室點雲俯視掃描。',
    'res.r1t': 'VLA / VLM 視覺語言動作策略',
    'res.r1s': '將視覺感知與語言指令端對端映射至連續控制。',
    'res.r2t': '柔性可變形物體操作',
    'res.r2s': '無固定剛體幾何下的接觸與形變控制。',
    'res.r3t': '薄片摺紙精準操作',
    'res.r3s': '高接觸敏感度的規劃、壓摺與閉環誤差控制。',
    'res.r4t': '日本關西大學研修 (2025.07)',
    'res.r4s': '3 自由度 XL-430 機械臂李群軌跡優化，於蛋殼曲面連續書寫字母 K。',
    'res.nsBadge': 'CAD 機構概念 · 32 實體零件',
    'res.nsTitle': '閉環神經調控頭戴裝置 v2',
    'res.nsSub': 'SolidWorks 2024 · 雙 500 kHz LIFU 超聲 + O1/O2 腦電 · 機構與系統架構概念（未實作）。',
    'res.nsT0': '外觀渲染',
    'res.nsT1': '爆炸圖',
    'res.nsT2': '超聲剖面',
    'res.nsC0': 'Neurostim v2 霧黑鋁合金外觀渲染圖（CAD 概念）。',
    'res.nsC1': '32 零件零干涉爆炸分解圖。',
    'res.nsC2': '針對前額葉 AF3/AF4 的 500 kHz 聚焦超聲剖面。',

    // life
    'life.kicker': '/05 · 技術棧與課外',
    'life.title': '工具與斜槓實驗',
    'life.aboutLine': '23 歲 · 復旦資工碩士（中央機械畢業）· 偏好快速迭代、直球討論，拒絕空話。',
    'life.golfCap': '高爾夫短桿練習中——目標破 90、衝刺破 80。',
    'life.q1': '華潤三九盃黑客松三等獎 · 樹莓派 5 適老照護 Agent',
    'life.q2': '模擬賽車 · 純手排 H 檔（DR2.0 / AC / GT7）',
    'life.q3': '高爾夫 · 短桿與控球',
    'life.q4': '競技羽球',
    'life.q5': 'KDP 兒童繪本 & Unity 獨立遊戲開發',
    'life.q6': '西洋棋 · 麻將 · 阿瓦隆',
    'life.q7': '加密貨幣與股市觀察',
    'life.stackTitle': '技術棧',
    'life.fAll': '全部',
    'life.fRob': '機器人控制',
    'life.fAi': '視覺與 AI',
    'life.fHw': '機構與硬體',
    'life.langTitle': '語言能力',
    'life.lZh': '母語',
    'life.lEn': '流利 · 雅思 7.5 / 多益 955',
    'life.lJa': 'JLPT N2',
    'life.lVi': '日常會話',

    // contact
    'contact.kicker': '/06 · 聯絡',
    'contact.title': '一起打造原型。',
    'contact.sub': '歡迎機器人研究、硬體專案合作或有趣斜槓點子——直接開門見山聊。',
    'contact.note': 'GitHub 與 Email 皆已連結 · 歡迎研究合作與硬體專案洽詢。',
    'contact.top': '回到頂端 ↑',
    'contact.footerNote': '所有機器人照片、影片與數據皆來自實機與實驗 · Neurostim v2 為 CAD 概念 · VEPM 上牆實驗推進中。',
  },
};

let currentLang = 'en';

function normalizeLang(lang) {
  return lang === 'zh' || lang === 'zh-Hant' || lang === 'zh-TW' ? 'zh' : 'en';
}

function readStoredLang() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return normalizeLang(saved);
  } catch (_) {
    // Ignore storage errors in restricted environments
  }
  return 'en';
}

function saveStoredLang(lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch (_) {
    // Ignore storage errors in restricted environments
  }
}

export function getLang() {
  return currentLang;
}

export function t(key, fallback = '') {
  if (!key) return fallback;
  const activeDict = DICT[currentLang] || DICT.en;
  if (Object.prototype.hasOwnProperty.call(activeDict, key)) {
    return activeDict[key];
  }
  if (Object.prototype.hasOwnProperty.call(DICT.en, key)) {
    return DICT.en[key];
  }
  return fallback !== undefined && fallback !== null ? fallback : key;
}

function applyLanguage(lang) {
  currentLang = normalizeLang(lang);

  if (typeof document !== 'undefined') {
    document.documentElement.lang = currentLang === 'zh' ? 'zh-Hant' : 'en';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key) el.textContent = t(key, el.textContent);
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.dataset.i18nHtml;
      if (key) el.innerHTML = t(key, el.innerHTML);
    });

    document.querySelectorAll('[data-i18n-caption]').forEach((el) => {
      const key = el.dataset.i18nCaption;
      if (key) el.dataset.caption = t(key, el.dataset.caption || '');
    });

    document.querySelectorAll('[data-lang-opt="en"], [data-lang-opt="zh"]').forEach((el) => {
      const isActive = el.dataset.langOpt === currentLang;
      el.classList.toggle('active', isActive);
      if (el.tagName === 'BUTTON') {
        el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }
    });
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('portfolio:langchange', {
        detail: { lang: currentLang },
      })
    );
  }
}

export function setLang(lang) {
  const next = normalizeLang(lang);
  saveStoredLang(next);
  applyLanguage(next);
  return currentLang;
}

let i18nBound = false;

export function initI18n() {
  currentLang = readStoredLang();

  if (typeof document !== 'undefined' && !i18nBound) {
    i18nBound = true;
    // Bind direct <button data-lang-opt="..."> elements if used as standalone buttons
    document.querySelectorAll('button[data-lang-opt="en"], button[data-lang-opt="zh"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setLang(btn.dataset.langOpt);
      });
    });
  }

  applyLanguage(currentLang);
  return currentLang;
}
