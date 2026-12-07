import { t } from './i18n.js';

const W = 800, H = 360;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Dimple layout for the white golf ball, relative to its centre (radius 9).
const GOLF_DIMPLES = [
  [-5, -3], [-1, -6], [3, -5], [6, -2],
  [-6, 1], [-2, 0], [2, 1], [6, 2],
  [-4, 5], [0, 4], [4, 5],
];

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function polygon(ctx, vertices, color) {
  ctx.beginPath();
  vertices.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function gradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

// Redraw on interaction and resize; an idle game has no running frame loop.
function surface(canvas, paint) {
  const ctx = canvas.getContext('2d');
  let frame = 0;
  function draw(now) {
    frame = 0;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    if (paint(ctx, now)) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  new ResizeObserver(request).observe(canvas);
  return request;
}

function ring(ctx, x, y, radius, tilt, color, width) {
  ctx.beginPath();
  ctx.ellipse(x,y,radius,radius*tilt,0,0,Math.PI*2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function initCourt() {
  const canvas = document.querySelector('#ringCanvas');
  const fire = document.querySelector('#fireFrisbeeBtn');
  const focal = 525, horizon = 145, wall = 14;
  const hoops = [];
  for (const y of [-1.55, 0, 1.55]) {
    for (const x of [-3.3, 0, 3.3]) hoops.push({x, y, lit: false});
  }

  let yaw = .065, pitch = 0, stock = 9, score = 0;
  let shots = [];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mix = (a, b, u) => a + (b - a) * u;

  // All scenery, the lower case and airborne rings share one world-to-camera transform.
  function project([x, y, z]) {
    const side = x * Math.cos(yaw) - z * Math.sin(yaw);
    const forward = x * Math.sin(yaw) + z * Math.cos(yaw);
    const depth = forward * Math.cos(pitch) + y * Math.sin(pitch);
    return [W / 2 + focal * side / depth,
      horizon + focal * (y * Math.cos(pitch) - forward * Math.sin(pitch)) / depth];
  }

  function deckPoint(x, y, z) {
    // The mount turns with the viewer; its lower housing lags in the foreground.
    const a = yaw * .66;
    return [x * Math.cos(a) + z * Math.sin(a), y + z * Math.sin(pitch) * .58,
      z * Math.cos(a) - x * Math.sin(a)];
  }

  function position(shot, u) {
    const hook = Math.max(0, (u - .60) / .40);
    return [mix(shot.from[0], shot.to[0], u) - .91 * hook * hook,
      mix(shot.from[1], shot.to[1], u) - 1.35 * Math.sin(Math.PI * u),
      mix(shot.from[2], wall, u)];
  }

  function hud() {
    document.querySelector('#ringStock').textContent = stock;
    document.querySelector('#ringScore').textContent = score;
    fire.disabled = stock === 0;
  }

  function environment(ctx) {
    const face = (points, color) => polygon(ctx, points.map(project), color);
    const edge = (points, color, width) => line(ctx, points.map(project), color, width);
    gradient(ctx, [[0,'#100f21'],[.44,'#442a39'],[1,'#101724']]);
    face([[-15,-5,15],[15,-5,15],[15,2.5,15],[-15,2.5,15]], '#312434');
    for (let i = -7; i <= 7; i++) {
      const x = i * 1.75;
      face([[x,-2.9,15],[x+1.4,-2.9,15],[x+1.4,1.8,15],[x,1.8,15]], i%3 ? '#233d48' : '#3b4147');
      edge([[x,-2.95,15],[x+1.4,-2.95,15]], '#db9570', 2);
      edge([[x,-.65,15],[x+1.4,-.65,15]], '#162732', 4);
    }
    for (const z of [5,8,12,15]) {
      edge([[-10,-3.6,z],[10,-3.6,z]], '#5b4350', 3);
      for (const x of [-4,0,4]) edge([[x-.53,-3.54,z],[x+.53,-3.54,z]], '#ffb375', 4);
    }
    face([[-15,2.5,15],[15,2.5,15],[6,2.5,3.7],[-6,2.5,3.7]], '#27303b');
    for(let i=-5;i<=5;i++) edge([[i,2.49,3],[i*1.6,2.49,15]], '#43505a', 1);
    for(const z of [5,8,12,15]) edge([[-7,2.49,z],[7,2.49,z]], '#40636a', 1);
    edge([[-4.4,2.4,wall],[-4.4,-2.35,wall],[4.4,-2.35,wall],[4.4,2.4,wall]], '#6e9ca4', 3);
    for (const hoop of hoops) {
      const vertices = [];
      for(let j=0;j<=40;j++){
        const a = j * Math.PI / 20;
        vertices.push(project([hoop.x+.62*Math.cos(a),hoop.y+.48*Math.sin(a),wall]));
      }
      line(ctx,vertices,'#0f1b25',8);
      line(ctx,vertices,hoop.lit?'#92efdc':'#ffad63',3);
    }
  }

  const deckPhoto = new Image();
  deckPhoto.src = new URL('../assets/media/central-d-deck.webp', import.meta.url).href;
  deckPhoto.addEventListener('load', () => draw());

  function housing(ctx, kick) {
    const point = (x,y,z) => project(deckPoint(x,y+kick,z));
    const [cx,cy]=point(0,.93,2.45);
    for(let i=0;i<stock;i++){
      ring(ctx,cx,cy-i*2.8,56,.24,'#2e4941',8);
      ring(ctx,cx,cy-i*2.8-1,56,.24,'#b4da66',4);
    }
    // Pin the photographic deck to the mount. It moves in parallax against the court.
    const [mountX, mountY] = point(0,.73,2.7);
    if (deckPhoto.naturalWidth) {
      ctx.save();
      ctx.translate(mountX, mountY);
      ctx.rotate(-yaw*.045);
      ctx.drawImage(deckPhoto,-445,-83,890,196);
      ctx.restore();
    } else {
      line(ctx,[point(-1.35,.83,2.25),point(-.8,.67,2.9),point(.8,.67,2.9),point(1.35,.83,2.25)],'#79ccd1',5);
    }

  }

  const draw = surface(canvas, (ctx, now) => {
    environment(ctx);
    const newest = shots.at(-1);
    const kick = newest && !reduceMotion.matches ? .06 * Math.max(0,1-(now-newest.start)/120) : 0;
    housing(ctx,kick);
    for (const shot of shots) {
      const u = clamp((now-shot.start)/1060,0,1);
      const world = position(shot,u);
      if(u===1){
        const hit = hoops.find(h=>Math.hypot((world[0]-h.x)/.62,(world[1]-h.y)/.48)<1);
        if(hit){hit.lit=true;score++;hud();}
        shot.finished=true;
        continue;
      }
      const trail=[];
      for(let j=0;j<8;j++)trail.push(project(position(shot,Math.max(0,u-j*.012))));
      line(ctx,trail,'rgba(139,239,214,.48)',3);
      const [x,y] = project(world);
      const radius = focal*.26/world[2];
      ring(ctx,x,y,radius,.26+.06*Math.sin(u*18),'#dcff8a',Math.max(2,radius*.16));
    }
    shots=shots.filter(s=>!s.finished);
    for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
      line(ctx,[[400+dx*5,horizon+dy*12],[400+dx*12,horizon+dy*12],[400+dx*12,horizon+dy*5]],'#9bf5e1',2);
    }
    ellipse(ctx,400,horizon,2,2,'#fff5da');
    return shots.length>0;
  });

  function launch() {
    if (!stock) return;
    const dest = [wall*Math.tan(yaw),wall*Math.tan(pitch)/Math.cos(yaw)];
    shots.push({from:deckPoint(0,.93-(stock-1)*.013,2.45),to:dest,start:performance.now()});
    stock--;hud();draw();
  }
  function aim(dx,dy) {
    yaw=clamp(yaw+dx,-.39,.39);
    pitch=clamp(pitch+dy,-.21,.21);
    draw();
  }
  const directions={left:[-.020,0],right:[.020,0],up:[0,-.016],down:[0,.016]};
  document.querySelectorAll('[data-dir]').forEach(btn=>{
    btn.addEventListener('click',()=>aim(...directions[btn.dataset.dir]));
  });
  let drag;
  canvas.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if (!drag || e.pointerId!==drag.id) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<3)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:true};
    aim(dx/canvas.clientWidth*1.1,dy/canvas.clientHeight*.57);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag || e.pointerId!==drag.id)return;
    if(!drag.moved){
      const rect=canvas.getBoundingClientRect();
      aim(Math.atan(((e.clientX-rect.left)/rect.width*W-400)/focal),
          Math.atan(((e.clientY-rect.top)/rect.height*H-horizon)/focal));
    }
    drag=null;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  document.querySelector('#ring-court').addEventListener('keydown',event=>{
    const v=directions[event.key.replace('Arrow','').toLowerCase()];
    if (v) {event.preventDefault();aim(...v);}
    else if (event.target===canvas && [' ','Enter'].includes(event.key)) {
      event.preventDefault();if (!event.repeat) launch();
    }
  });
  fire.addEventListener('click',launch);
  document.querySelector('#ringReset').addEventListener('click',()=>{
    stock=9;score=0;shots=[];yaw=.065;pitch=0;hoops.forEach(h=>h.lit=false);
    hud();draw();
  });
  hud();
}

function course(ctx) {
  gradient(ctx,[[0,'#151728'],[.46,'#985c49'],[.47,'#493a51'],[1,'#142632']]);
  ellipse(ctx,622,55,24,24,'#ffab6c');
  for(let i=0;i<35;i++){
    const x=i*25;
    const y=145+12*Math.sin(i*.53);
    ellipse(ctx,x,y,29,23+8*Math.cos(i*2),'#40394b');
  }
  polygon(ctx,[[0,178],[210,145],[432,170],[700,141],[800,156],[800,360],[0,360]],'#264049');
  for(let i=-2;i<9;i+=2){
    polygon(ctx,[[i*88,190],[(i+1)*88,183],[(i+1)*125,360],[i*125,360]],'rgba(110,208,202,.09)');
  }
  ellipse(ctx,458,263,322,57,'#395864');
  ellipse(ctx,459,262,318,52,'#476e70');
  line(ctx,[[634,260],[634,143]],'#eed9aa',3);
  polygon(ctx,[[636,144],[681,157],[636,169]],'#e98049');
  ellipse(ctx,634,260,11,3.5,'#243f38');
}

function golfer(ctx, armAngle) {
  // Dark cap, shirt and shorts echo the portfolio's on-course photo.
  ellipse(ctx,162,265,57,7,'rgba(23,52,41,.25)');
  polygon(ctx,[[134,212],[151,214],[145,258],[130,258]],'#cc9471');
  polygon(ctx,[[162,211],[180,210],[183,258],[171,258]],'#e4aa85');
  polygon(ctx,[[129,202],[171,194],[184,222],[162,227],[156,212],[150,229],[130,226]],'#253440');
  polygon(ctx,[[140,147],[165,134],[185,170],[171,201],[131,207],[128,186]],'#1e2c36');
  polygon(ctx,[[139,150],[148,145],[142,182],[134,197],[131,185]],'#384b53');
  ellipse(ctx,170,128,15,18,'#e8b48b');
  polygon(ctx,[[154,125],[154,112],[164,103],[178,106],[184,116],[195,122],[182,124]],'#1a2831');
  line(ctx,[[169,153],[181,177],[198,188]],'#dfa880',9);
  line(ctx,[[177,151],[188,169],[198,188]],'#edbd96',8);
  ctx.save();ctx.translate(198,188);ctx.rotate(armAngle);
  line(ctx,[[0,0],[12,65]],'#67c5ce',3);
  line(ctx,[[10,65],[21,65]],'#334953',5);ctx.restore();
  ellipse(ctx,137,259,14,5,'#24313a');ellipse(ctx,179,259,14,5,'#24313a');
}

function initPutting() {
  const canvas=document.querySelector('#golfCanvas'),button=document.querySelector('#puttHold');
  const result=document.querySelector('#puttResult');
  let mode='ready', began=0, strength=0, ballX=218, finishX=218, sunk=false, input=null;
  function status(key) {result.dataset.i18n=key;result.textContent=t(key);}
  function powerAt(t) {
    const cycle=(Math.max(0,t-began)/1100)%2;
    return cycle>1?2-cycle:cycle;
  }
  function power(value) {
    const label=Math.round(value*100)+'%';
    document.querySelector('#powerText').textContent=label;
    document.querySelector('#powerFill').style.width=label;
  }
  const draw=surface(canvas,(ctx,now)=>{
    let swing=0;
    if(mode==='charge'){strength=powerAt(now);power(strength);swing=strength*.62;}
    if(mode==='roll'){
      const u=clamp((now-began)/1450,0,1);
      ballX=218+(finishX-218)*(1-(1-u)**2);
      swing=-.36*Math.sin(Math.PI*Math.min(1,u*2));
      if(u===1){
        mode='done';button.setAttribute('aria-disabled','false');
        status(sunk?'game.sunk':ballX<634?'game.short':'game.long');
      }
    }
    course(ctx);golfer(ctx,swing);
    if(mode!=='done'||!sunk){
      const ballY=251, r=9;
      // Ground shadow
      ellipse(ctx,ballX+2,260,10,3,'rgba(35,59,40,.34)');
      // White ball with soft spherical shading
      const shade=ctx.createRadialGradient(ballX-3,ballY-3,1,ballX,ballY,r+1);
      shade.addColorStop(0,'#ffffff');
      shade.addColorStop(.6,'#f4f7f5');
      shade.addColorStop(1,'#bcc9c6');
      ellipse(ctx,ballX,ballY,r,r,shade);
      // Dimples turn with the roll (ball circumference ≈ 2πr)
      const spin=(ballX-218)/r, cs=Math.cos(spin), sn=Math.sin(spin);
      for(const [dx,dy] of GOLF_DIMPLES){
        ellipse(ctx,ballX+dx*cs-dy*sn,ballY+dx*sn+dy*cs,1.15,1.15,'rgba(112,130,126,.34)');
      }
      // Specular highlight
      ellipse(ctx,ballX-3,ballY-3.5,2.2,1.6,'rgba(255,255,255,.92)');
    }
    return mode==='charge'||mode==='roll';
  });
  function begin(source) {
    if(mode==='roll'||input!==null)return;
    input=source;mode='charge';ballX=218;strength=0;began=performance.now();
    power(0);status('game.charging');draw();
  }
  function release(source) {
    if(mode!=='charge'||input!==source)return;
    // Score the meter frame the player actually saw on release.
    input=null;power(strength);
    sunk=strength>=.64&&strength<=.76;
    finishX=sunk?634:Math.min(785,218+strength*594);
    mode='roll';began=performance.now();
    button.setAttribute('aria-disabled','true');
    status('game.roll');draw();
  }
  function cancel(){
    if(mode!=='charge')return;
    input=null;mode='ready';strength=0;power(0);status('game.ready');draw();
  }
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary)return;
    begin(e.pointerId);
    if(input===e.pointerId)button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointerup',e=>release(e.pointerId));
  button.addEventListener('lostpointercapture',cancel);
  button.addEventListener('pointercancel',cancel);
  button.addEventListener('keydown',e=>{
    if(![' ','Enter'].includes(e.key))return;
    e.preventDefault();if(!e.repeat)begin('key');
  });
  button.addEventListener('keyup',e=>{
    if([' ','Enter'].includes(e.key)){e.preventDefault();release('key');}
  });
  const panel = document.querySelector('#putting-green');
  const toggle = document.querySelector('#puttToggle');
  function reveal(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) draw();
    else { cancel(); toggle.focus({preventScroll:true}); }
  }
  toggle.addEventListener('click', () => reveal(panel.hidden));
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') reveal(false); });
  function openDeepLink() {
    if(location.hash === '#putting-green') {
      reveal(true);
      panel.scrollIntoView({block:'center',behavior:'instant'});
    }
  }
  window.addEventListener('hashchange', openDeepLink);
  openDeepLink();
  window.addEventListener('blur',cancel);
  button.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
}

export function initArcade() {
  initCourt();
  initPutting();
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    document.body.classList.toggle("arcade-visible", visible.size > 0);
  }, { threshold: 0.15 });
  document.querySelectorAll(".arcade-card").forEach(card => observer.observe(card));
}
