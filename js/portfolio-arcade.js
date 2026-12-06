import { t } from './i18n.js';

const W = 800, H = 360;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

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

function gym(ctx) {
  gradient(ctx, [[0,'#67472d'],[.38,'#bd9863'],[.54,'#40545d'],[1,'#122432']]);
  for (let x = -200; x <= 1000; x += 105) {
    line(ctx, [[x,-3],[400+(x-400)*.4,96]], '#af8a5d', 2);
  }
  for (const x of [110,260,404,546,694]) {
    ellipse(ctx,x,26,16,3,'#ffe6ae');
    ellipse(ctx,x,26,25,6,'rgba(255,214,129,.14)');
  }
  ctx.fillStyle = '#213641';
  ctx.fillRect(0,92,W,104);
  for (let x = 0; x < W; x += 50) {
    ctx.fillStyle = x%100 ? '#426573' : '#477480';
    ctx.fillRect(x+3,103,44,30);
    ctx.fillStyle = '#314e59';
    ctx.fillRect(x+3,137,44,42);
  }
  polygon(ctx,[[0,195],[800,195],[800,360],[0,360]],'#9a7055');
  for (let k = -6; k <= 6; k++) {
    line(ctx,[[400+k*31,196],[400+k*112,360]],'#b88e6f');
  }
  for (const y of [206,226,255,303]) line(ctx,[[0,y],[800,y]],'#a87e62');
  line(ctx,[[45,360],[270,201],[530,201],[755,360]],'#ead2a3',2);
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
  const hoops = [];
  for (const y of [76,125,174]) {
    for (const x of [288,400,512]) hoops.push({x,y,lit:false});
  }
  let x = 430, y = 125, stock = 9, score = 0;
  let shots = [];
  function updateScore() {
    document.querySelector('#ringStock').textContent = stock;
    document.querySelector('#ringScore').textContent = score;
    fire.disabled = stock === 0;
  }
  function position(shot, u) {
    const late = Math.max(0, (u-.61)/.39);
    return [
      400+(shot.x-400)*u-30*late*late,
      301+(shot.y-301)*u-82*Math.sin(Math.PI*u)
    ];
  }
  const draw = surface(canvas, (ctx, now) => {
    gym(ctx);
    line(ctx,[[262,204],[262,49],[538,49],[538,204]],'#afc0b2',4);
    for (const hoop of hoops) {
      line(ctx,[[hoop.x,hoop.y-18],[hoop.x,hoop.y-27]],'#9cafa9',2);
      ring(ctx,hoop.x,hoop.y,25,.74,'#162b34',8);
      ring(ctx,hoop.x,hoop.y,25,.74,hoop.lit?'#caff76':'#ffad68',4);
    }
    // The first-person tray and green rack are visual cues from the supplied clip.
    polygon(ctx,[[0,300],[218,256],[578,256],[800,300],[800,360],[0,360]],'#4a555c');
    line(ctx,[[0,294],[216,251],[580,251],[800,294]],'#c3c9c4',4);
    for (let i=0; i<stock; i++) {
      const yy = 359-i*3.6;
      ring(ctx,400,yy,103,.24,'#344e27',12);
      ring(ctx,400,yy-3,103,.24,'#9ed73b',9);
      ring(ctx,400,yy-4,104,.24,'#daf77b',2);
    }
    for (const shot of shots) {
      const u = clamp((now-shot.start)/1050,0,1);
      const [sx,sy] = position(shot,u);
      if (u >= 1) {
        if (!shot.finished) {
          const hit=hoops.find(h=>Math.hypot((sx-h.x)/23,(sy-h.y)/16)<1);
          if (hit) { hit.lit=true; score++; updateScore(); }
          shot.finished=true;
        }
        continue;
      }
      const trail = [];
      for(let j=0;j<=8;j++) trail.push(position(shot,Math.max(0,u-j*.009)));
      line(ctx,trail,'rgba(215,250,126,.55)',3);
      const r=47*(1-u)+8;
      ring(ctx,sx,sy,r,.22+.1*Math.sin(u*16),'#d8fc77',Math.max(2,r*.16));
    }
    shots=shots.filter(s=>!s.finished);
    ctx.strokeStyle='#efffff';ctx.lineWidth=2;
    for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
      line(ctx,[[x+dx*6,y+dy*13],[x+dx*13,y+dy*13],[x+dx*13,y+dy*6]],'#f5ffff',2);
    }
    ellipse(ctx,x,y,2,2,'#fff');
    return shots.length>0;
  });
  function launch() {
    if (!stock) return;
    shots.push({x,y,start:performance.now(),finished:false});
    stock--;updateScore();draw();
  }
  function aim(dx,dy) {
    x=clamp(x+dx,60,740);y=clamp(y+dy,32,217);draw();
  }
  const directions={left:[-10,0],right:[10,0],up:[0,-8],down:[0,8]};
  document.querySelectorAll('[data-dir]').forEach(btn=>{
    btn.addEventListener('click',()=>aim(...directions[btn.dataset.dir]));
  });
  canvas.addEventListener('pointerdown',event=>{
    const rect=canvas.getBoundingClientRect();
    canvas.focus({preventScroll:true});
    aim((event.clientX-rect.left)/rect.width*W-x,(event.clientY-rect.top)/rect.height*H-y);
  });
  document.querySelector('#ring-court').addEventListener('keydown',event=>{
    const v=directions[event.key.replace('Arrow','').toLowerCase()];
    if (v) {event.preventDefault();aim(...v);}
    else if (event.target===canvas && [' ','Enter'].includes(event.key)) {
      event.preventDefault();if (!event.repeat) launch();
    }
  });
  fire.addEventListener('click',launch);
  document.querySelector('#ringReset').addEventListener('click',()=>{
    stock=9;score=0;shots=[];x=430;y=125;hoops.forEach(h=>h.lit=false);
    updateScore();draw();
  });
  updateScore();
}

function course(ctx) {
  gradient(ctx,[[0,'#9fcabb'],[.46,'#ffdc9d'],[.47,'#9db27c'],[1,'#3b825c']]);
  ellipse(ctx,622,55,24,24,'#ffe6a9');
  for(let i=0;i<35;i++){
    const x=i*25;
    const y=145+12*Math.sin(i*.53);
    ellipse(ctx,x,y,29,23+8*Math.cos(i*2),'#557b69');
  }
  polygon(ctx,[[0,178],[210,145],[432,170],[700,141],[800,156],[800,360],[0,360]],'#75a575');
  for(let i=-2;i<9;i+=2){
    polygon(ctx,[[i*88,190],[(i+1)*88,183],[(i+1)*125,360],[i*125,360]],'rgba(207,234,155,.10)');
  }
  ellipse(ctx,458,263,322,57,'#91bd78');
  ellipse(ctx,459,262,318,52,'#a4c984');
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
  line(ctx,[[0,0],[12,65]],'#51626a',3);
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
      ellipse(ctx,ballX+2,260,6,2,'rgba(35,59,40,.3)');
      ellipse(ctx,ballX,256,5,5,'#fff9de');
      ellipse(ctx,ballX-1,254,1.5,1.5,'#fff');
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

