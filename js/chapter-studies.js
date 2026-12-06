import { initArcade } from './portfolio-arcade.js';
import { t } from './i18n.js';

// Parameterize the strokes on a surface of revolution. The pen lifts between
// strokes, so the return to the upper right never leaves a diagonal ink mark.
const strokes = [
  { from: [-.39, -.40], to: [-.39, .42], weight: .34, ink: true },
  { from: [-.39, .42], to: [.39, -.4], weight: .16, ink: false },
  { from: [.39, -.4], to: [-.39, .06], weight: .25, ink: true },
  { from: [-.39, .06], to: [.43, .42], weight: .25, ink: true },
];

function breadth(y) {
  return Math.sqrt(Math.max(0, 1 - y*y)) * (.71 + .12*y);
}

function shellImage(size) {
  const shell = document.createElement('canvas');
  shell.width = shell.height = size;
  const ctx = shell.getContext('2d');
  const img = ctx.createImageData(size, size);
  const half = size / 2;
  for (let row = 0; row < size; row++) {
    const y = (row + .5 - half) / half;
    const width = breadth(y);
    const slope = (breadth(Math.min(.99999,y+.001))-breadth(Math.max(-.99999,y-.001)))/.002;
    const scale = Math.hypot(1, slope);
    for (let col = Math.max(0,Math.floor(half*(1-width))); col < Math.ceil(half*(1+width)); col++) {
      const x = (col+.5-half)/half;
      const nx = Math.max(-1, Math.min(1,x/width));
      const nz = Math.sqrt(1-nx*nx);
      const light = Math.max(0,(-.58*nx+.52*slope+.62*nz)/scale);
      const rim = Math.pow(1-nz,2.2);
      const speck = Math.sin(col*127.1+row*311.7)*43758.5453;
      const grain = (speck-Math.floor(speck)-.5)*6;
      const i=(row*size+col)*4;
      img.data[i]   = 59 + 189*light + 38*rim + grain;
      img.data[i+1] = 57 + 174*light + 28*rim + grain;
      img.data[i+2] = 61 + 149*light + 20*rim + grain;
      img.data[i+3] = 255*Math.max(0,Math.min(1,(width-Math.abs(x))*half+.5));
    }
  }
  ctx.putImageData(img,0,0);
  return shell;
}

function initEgg() {
  const canvas = document.querySelector('#shellCanvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const stroke = document.querySelector('#eggStroke');
  const view = document.querySelector('#eggView');
  const play = document.querySelector('#eggPlay');
  let shell, frame = 0, origin;
  function draw() {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const ratio=Math.min(devicePixelRatio || 1,2);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    const radius=Math.min(h*.418,w*.48),cx=w*.46,cy=h*.51;
    const size=Math.max(64,Math.ceil(radius*2*ratio));
    if(!shell || shell.width!==size) shell=shellImage(size);
    const shadow=ctx.createRadialGradient(cx,cy+radius,0,cx,cy+radius,radius*.7);
    shadow.addColorStop(0,'rgba(0,0,0,.8)');shadow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.save();ctx.translate(0,(cy+radius)*.87);ctx.scale(1,.13);ctx.fillStyle=shadow;
    ctx.fillRect(cx-radius,cy,2*radius,2*radius);ctx.restore();
    ctx.drawImage(shell,cx-radius,cy-radius,radius*2,radius*2);
    const yaw=Number(view.value)*Math.PI/180;
    const progress=Number(stroke.value)/100;
    function point(segment,t) {
      const y=segment.from[1]+(segment.to[1]-segment.from[1])*t;
      const angle=yaw+segment.from[0]+(segment.to[0]-segment.from[0])*t;
      return [cx+radius*breadth(y)*Math.sin(angle),cy+radius*y];
    }
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#284754';ctx.lineWidth=radius*.021;
    let elapsed=0,tip=point(strokes[0],0),lift=0;
    for(const segment of strokes){
      const f=Math.max(0,Math.min(1,(progress-elapsed)/segment.weight));
      if(segment.ink && f>0){
        ctx.beginPath();
        for(let j=0;j<=36;j++){const [x,y]=point(segment,f*j/36);if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
        ctx.stroke();
      }
      if(progress>=elapsed){
        tip=point(segment,f);
        lift=segment.ink?0:Math.sin(f*Math.PI)*radius*.12;
      }
      elapsed+=segment.weight;
    }
    // Draw the nib from its contact point outward, aligned with the visible barrel.
    ctx.save();ctx.translate(tip[0]+lift,tip[1]-lift*.45);ctx.rotate(-.58+yaw*.18);
    const penWidth=radius*.077;
    const metal=ctx.createLinearGradient(0,-penWidth,0,penWidth);
    metal.addColorStop(0,'#33434a');metal.addColorStop(.29,'#c4b9a5');metal.addColorStop(.41,'#f8e2c1');metal.addColorStop(.61,'#847a70');metal.addColorStop(1,'#292c35');
    ctx.fillStyle=metal;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(radius*.26,-penWidth);ctx.lineTo(w,-penWidth);ctx.lineTo(w,penWidth);ctx.lineTo(radius*.26,penWidth);ctx.closePath();ctx.fill();
    ctx.fillStyle='#2f3037';ctx.fillRect(radius*.35,-penWidth,radius*.20,penWidth*2);
    ctx.fillStyle='#d6a877';ctx.fillRect(radius*.55,-penWidth,radius*.025,penWidth*2);ctx.restore();
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;origin=undefined;
    play.dataset.i18n='egg.play';play.textContent=t('egg.play');
  }
  function advance(time){
    if(origin===undefined)origin=time-Number(stroke.value)*65;
    stroke.value=Math.min(100,(time-origin)/65);draw();
    if(Number(stroke.value)>=100)stop();else frame=requestAnimationFrame(advance);
  }
  play.addEventListener('click',()=>{
    if(frame){stop();return;}
    if(Number(stroke.value)>=100)stroke.value=0;
    play.dataset.i18n='egg.pause';play.textContent=t('egg.pause');frame=requestAnimationFrame(advance);
  });
  stroke.addEventListener('input',()=>{stop();draw();});
  view.addEventListener('input',draw);
  new ResizeObserver(draw).observe(canvas);
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting && frame)stop();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden && frame)stop();});
}

export function initChapterStudies() {
  initEgg();
  const wipe=document.querySelector('#chassisWipe');
  wipe.addEventListener('input',()=>wipe.parentElement.style.setProperty('--wipe',wipe.value+'%'));
  initArcade();
}
