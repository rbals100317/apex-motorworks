import {windResult,windStreamlines,bodySection} from './aerodynamics.js';
import {sanitizeConfig} from './config.js';

const $=s=>document.querySelector(s),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=0)=>Number.isFinite(x)?x.toFixed(d):'—';
const flowColor=(v,pressure)=>{const t=pressure?Math.max(0,Math.min(1,(v+1.8)/2.8)):Math.max(0,Math.min(1,(v-.5)/1.25));return`hsl(${205-t*175} 76% ${52+t*8}%)`;};

export function openWindTunnel({getConfig,apply,modal,exitDrive}){
 exitDrive();const source={...getConfig()},config={...source};let speed=200,yaw=0,view='side',pressure=false,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,baseline=null,frame=0,last=0,phase=0,paths=[],background=null,foreground=null,stopped=false;
 try{const saved=JSON.parse(localStorage.getItem('apex-aero-baseline-v8')||'null');if(saved)baseline=sanitizeConfig(saved);}catch{}
 modal(`<div class="eyebrow">AERODYNAMICS LAB</div><div class="wind-heading"><div><h2 class="modal-title">풍동 테스트</h2><p class="modal-subtitle">${escape(config.name)} · 게임용 공력 추정 · 속도와 요각 비교</p></div><button id="wind-play" class="button small" aria-pressed="${playing}">${playing?'일시정지':'흐름 재생'}</button></div><div class="wind-toolbar"><label>단면<select id="wind-view"><option value="side">측면 흐름</option><option value="top">상부 흐름</option></select></label><label>표시<select id="wind-layer"><option value="speed">유속</option><option value="pressure">상대 압력</option></select></label><span id="wind-condition">200 km/h · 0°</span><span class="wind-legend"><i></i><span id="wind-legend-text">느림 · 빠름</span></span></div><div class="wind-viewport"><canvas id="wind-canvas" width="1000" height="330" role="img" aria-label="차량 단면 주위의 추정 공기 흐름"></canvas><span class="wind-direction">유입</span><span class="wind-wake">후류</span></div><div class="wind-controls"><label for="wind-speed">풍속 <output id="wind-speed-out">200 km/h</output><input id="wind-speed" type="range" min="20" max="320" step="5" value="200"></label><label for="wind-yaw">요각 <output id="wind-yaw-out">0°</output><input id="wind-yaw" type="range" min="-20" max="20" step="1" value="0"></label><label for="wind-wing">윙 받음각 <output id="wind-wing-out">${config.wing==='none'?'윙 없음':config.wingAngle+'°'}</output><input id="wind-wing" type="range" min="0" max="30" step="1" value="${config.wingAngle}" ${config.wing==='none'?'disabled':''}></label><label for="wind-splitter">스플리터 <output id="wind-splitter-out">${config.splitter} cm</output><input id="wind-splitter" type="range" min="0" max="30" step="1" value="${config.splitter}"></label></div><div class="wind-metrics" id="wind-metrics" aria-live="polite"></div><div class="wind-actions"><button class="button" id="wind-pin">현재 세팅을 비교 기준으로</button><span id="wind-baseline"></span><button class="primary" id="wind-apply">공력 세팅 적용</button></div><p class="wind-note">설계 비교용 공력 추정 · 유선과 상대 압력은 단순화한 시각화이며 실제 CFD 해석 결과가 아니야. 비교 기준에도 현재 풍속과 요각을 동일하게 적용해.</p>`,'wind-modal');
 const canvas=$('#wind-canvas'),ctx=canvas.getContext('2d'),dialog=$('#modal');
 const metrics=()=>{
  const r=windResult(config,speed,yaw),b=baseline?windResult(baseline,speed,yaw):null;
  const cards=[['항력',r.drag,'N',0,b?.drag],['다운포스',r.downforce,'kgf',1,b?.downforce],['유효 항력 계수',r.cd,'Cd',3,b?.cd],['공기저항 손실',r.power,'kW',1,b?.power]];
  $('#wind-metrics').innerHTML=cards.map(([label,value,unit,d,base])=>`<article><span>${label}</span><strong>${fmt(value,d)} <small>${unit}</small></strong><p>${base===undefined?'현재 조건':`${value-base>0?'+':''}${fmt(value-base,d)} ${unit} · 기준 대비`}</p></article>`).join('')+`<article><span>다운포스 배분</span><strong>${Math.round(r.front*100)} <small>:</small> ${Math.round((1-r.front)*100)}</strong><p>앞 ${fmt(r.frontLoad)} / 뒤 ${fmt(r.rearLoad)} kgf</p></article>`;
  $('#wind-condition').textContent=`${speed} km/h · ${yaw>0?'+':''}${yaw}°`;$('#wind-baseline').textContent=baseline?`비교 기준 · ${baseline.name}`:'비교 기준 없음';
  for(const id of ['speed','yaw','wing','splitter']){const e=$('#wind-'+id);e.style.setProperty('--progress',(Number(e.value)-Number(e.min))/(Number(e.max)-Number(e.min))*100+'%');}
 };
 function rebuild(){
  if(stopped)return;const field=windStreamlines(config,{view,yaw}),l=field.layout,W=1000,H=330,minY=view==='top'?-2.05:-.18,maxY=view==='top'?2.05:Math.max(2.55,l.roof+.95),scale=Math.min(900/(field.start-field.end),(H-56)/(maxY-minY)),left=(W-(field.start-field.end)*scale)/2,sx=z=>left+(field.start-z)*scale,sy=y=>H-28-(y-minY)*scale;
  const bg=document.createElement('canvas');bg.width=W;bg.height=H;let b=bg.getContext('2d');b.fillStyle='#111c25';b.fillRect(0,0,W,H);b.strokeStyle='#263746';b.lineWidth=.5;
  for(let x=50;x<W;x+=50){b.beginPath();b.moveTo(x,25);b.lineTo(x,H-25);b.stroke();}for(let y=28;y<H;y+=40){b.beginPath();b.moveTo(30,y);b.lineTo(W-30,y);b.stroke();}
  paths=field.paths.map(data=>{const out=new Float32Array(data.length/4*3);for(let i=0;i<data.length;i+=4)out.set([sx(data[i]),sy(data[i+1]),data[i+2]],i/4*3);for(let i=4;i<data.length;i+=4){b.strokeStyle=flowColor(data[i+(pressure?3:2)],pressure);b.globalAlpha=.56;b.lineWidth=1.15;b.beginPath();b.moveTo(out[(i/4-1)*3],out[(i/4-1)*3+1]);b.lineTo(out[i/4*3],out[i/4*3+1]);b.stroke();}return out;});b.globalAlpha=1;
  const overlay=document.createElement('canvas');overlay.width=W;overlay.height=H;b=overlay.getContext('2d');
  if(view==='side'){
   b.fillStyle='#17242b';b.fillRect(0,sy(0),W,H-sy(0));b.strokeStyle='#52616a';b.beginPath();b.moveTo(20,sy(0));b.lineTo(W-20,sy(0));b.stroke();
   for(const z of [-l.wb/2,l.wb/2]){b.fillStyle='#080e13';b.beginPath();b.ellipse(sx(z),sy(l.R),l.R*scale,l.R*scale,0,0,Math.PI*2);b.fill();}
  }
  const section=bodySection(config,view).points;b.beginPath();section.forEach(([z,y],i)=>i?b.lineTo(sx(z),sy(y)):b.moveTo(sx(z),sy(y)));
  if(view==='top')for(const [z,y]of [...section].reverse())b.lineTo(sx(z),sy(-y));else{b.lineTo(sx(-l.L),sy(l.floor+.06));b.lineTo(sx(l.L),sy(l.floor+.06));}b.closePath();
  b.fillStyle=config.color;b.fill();b.strokeStyle='#b4c8d0';b.lineWidth=1.3;b.stroke();
  if(view==='side'){
   if(!l.shape.open){b.beginPath();b.moveTo(sx(l.frontBase-.07),sy(l.belt+.065));b.lineTo(sx(l.roofFront-.025),sy(l.roof-.035));b.lineTo(sx(l.roofRear+.025),sy(l.roof-.035));b.lineTo(sx(l.rearBase+.08),sy(l.belt+.065));b.closePath();b.fillStyle='#243c4b';b.fill();}
   for(const z of [-l.wb/2,l.wb/2]){b.fillStyle='#0a1218';b.strokeStyle='#80909a';b.lineWidth=1.4;b.beginPath();b.ellipse(sx(z),sy(l.R),l.R*scale*.97,l.R*scale*.97,0,0,Math.PI*2);b.fill();b.stroke();b.strokeStyle='#647986';b.beginPath();b.ellipse(sx(z),sy(l.R),l.R*scale*.68,l.R*scale*.68,0,0,Math.PI*2);b.stroke();}
   b.fillStyle='#243441';b.fillRect(sx(l.L+config.splitter/100),sy(l.floor+.035),Math.max(4,config.splitter/100*scale+10),4);
   if(config.wing!=='none'){const z=-l.L+.19,y=l.deckY(0,z)+config.wingHeight/100;b.save();b.translate(sx(z),sy(y));b.rotate(config.wingAngle*Math.PI/180);b.fillStyle='#a6bac4';b.beginPath();b.ellipse(0,0,22,3,0,0,Math.PI*2);b.fill();b.restore();}
  }else{
   b.fillStyle='#243c4b';const x=sx(l.frontBase),y=sy(l.baseW*.85),width=sx(l.rearBase)-x,height=sy(-l.baseW*.85)-y;b.beginPath();b.roundRect(x,y,width,height,20);b.fill();b.strokeStyle='#7d939f';b.beginPath();b.moveTo(sx(l.roofFront),sy(l.roofW));b.lineTo(sx(l.roofFront),sy(-l.roofW));b.moveTo(sx(l.roofRear),sy(l.roofW));b.lineTo(sx(l.roofRear),sy(-l.roofW));b.stroke();
  }
  background=bg;foreground=overlay;draw();
 }
 function draw(){if(!background||stopped)return;ctx.drawImage(background,0,0);ctx.fillStyle='#d9f6ff';ctx.globalAlpha=.92;for(let i=0;i<paths.length;i++){const p=paths[i],n=p.length/3-1,t=(phase+i*.173)%1,at=t*n,j=Math.floor(at),f=at-j,x=p[j*3]+(p[(j+1)*3]-p[j*3])*f,y=p[j*3+1]+(p[(j+1)*3+1]-p[j*3+1])*f;ctx.beginPath();ctx.ellipse(x,y,2.5,1.2,Math.atan2(p[(j+1)*3+1]-p[j*3+1],p[(j+1)*3]-p[j*3]),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.drawImage(foreground,0,0);}
 function tick(now){frame=0;if(stopped||!canvas.isConnected||!dialog.open)return cleanup();if(!playing||document.hidden){last=0;return;}if(!last||now-last>=1000/30){const dt=last?Math.min(.1,(now-last)/1000):0;phase=(phase+dt*(.045+speed/1100))%1;last=now;draw();}frame=requestAnimationFrame(tick);}
 function schedule(){if(playing&&!document.hidden&&!frame&&!stopped)frame=requestAnimationFrame(tick);}
 function cleanup(){stopped=true;cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);dialog.removeEventListener('close',cleanup);background=foreground=null;paths=[];}
 function visibility(){if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0;}else schedule();}
 $('#wind-play').onclick=()=>{playing=!playing;$('#wind-play').textContent=playing?'일시정지':'흐름 재생';$('#wind-play').setAttribute('aria-pressed',playing);if(!playing){cancelAnimationFrame(frame);frame=0;last=0;}else schedule();};
 $('#wind-speed').oninput=e=>{speed=Number(e.target.value);$('#wind-speed-out').textContent=speed+' km/h';metrics();draw();};
 $('#wind-yaw').oninput=e=>{yaw=Number(e.target.value);$('#wind-yaw-out').textContent=yaw+'°';metrics();rebuild();};
 $('#wind-wing').oninput=e=>{config.wingAngle=Number(e.target.value);$('#wind-wing-out').textContent=config.wingAngle+'°';metrics();rebuild();};
 $('#wind-splitter').oninput=e=>{config.splitter=Number(e.target.value);$('#wind-splitter-out').textContent=config.splitter+' cm';metrics();rebuild();};
 $('#wind-view').onchange=e=>{view=e.target.value;rebuild();};$('#wind-layer').onchange=e=>{pressure=e.target.value==='pressure';$('#wind-legend-text').textContent=pressure?'저압 · 고압':'느림 · 빠름';rebuild();};
 $('#wind-pin').onclick=()=>{baseline={...config};try{localStorage.setItem('apex-aero-baseline-v8',JSON.stringify(baseline));}catch{}metrics();};
 $('#wind-apply').onclick=()=>{apply({...getConfig(),wingAngle:config.wingAngle,splitter:config.splitter});dialog.close();};
 dialog.addEventListener('close',cleanup,{once:true});document.addEventListener('visibilitychange',visibility);metrics();rebuild();schedule();
}
