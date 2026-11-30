import {windResult} from './aerodynamics.js';
import {sanitizeConfig} from './config.js';
import {WindStage} from './wind-stage.js';
const $=s=>document.querySelector(s),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=0)=>Number.isFinite(x)?x.toFixed(d):'—';

export function openWindTunnel({getConfig,getScene,apply,modal,exitDrive}){
 exitDrive();const config={...getConfig()};let speed=200,yaw=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,baseline=null,stage=null,stopped=false;
 try{const saved=JSON.parse(localStorage.getItem('apex-aero-baseline-v8')||'null');if(saved)baseline=sanitizeConfig(saved);}catch{}
 modal(`<div class="eyebrow">AERODYNAMICS LAB / SMOKE STUDY</div><div class="wind-heading"><div><h2 class="modal-title">3D 연기 풍동</h2><p class="modal-subtitle">${escape(config.name)} · 차체를 감싸는 흐름과 후류 관찰</p></div><button id="wind-play" class="button small" aria-pressed="${playing}">${playing?'일시정지':'연기 재생'}</button></div>
 <div class="wind-toolbar"><label>카메라<select id="wind-view"><option value="three">입체 보기</option><option value="side">측면</option><option value="top">위에서</option><option value="rear">뒤에서</option></select></label><label>연기<select id="wind-layer"><option value="smoke">흰 연기</option><option value="speed">유속 색상</option><option value="pressure">상대 압력 색상</option></select></label><label>분사 위치<select id="wind-emitter"><option value="all">차량 전체</option><option value="center">중앙 · 루프</option><option value="underbody">차량 하부</option></select></label><span id="wind-condition">200 km/h · 0°</span></div>
 <div class="wind-viewport"><div id="wind-stage"></div><span class="wind-drag-hint">드래그 회전 · 휠 확대</span><span class="wind-legend" id="wind-legend" hidden><i></i><span id="wind-legend-text">느림 · 빠름</span></span></div>
 <div class="wind-controls"><label for="wind-speed">풍속 <output id="wind-speed-out">200 km/h</output><input id="wind-speed" type="range" min="20" max="320" step="5" value="200"></label><label for="wind-yaw">요각 <output id="wind-yaw-out">0°</output><input id="wind-yaw" type="range" min="-20" max="20" step="1" value="0"></label><label for="wind-wing">윙 받음각 <output id="wind-wing-out">${config.wing==='none'?'윙 없음':config.wingAngle+'°'}</output><input id="wind-wing" type="range" min="0" max="30" step="1" value="${config.wingAngle}" ${config.wing==='none'?'disabled':''}></label><label for="wind-splitter">스플리터 <output id="wind-splitter-out">${config.splitter} cm</output><input id="wind-splitter" type="range" min="0" max="30" step="1" value="${config.splitter}"></label><label for="wind-density">연기 농도 <output id="wind-density-out">72%</output><input id="wind-density" type="range" min="15" max="100" step="1" value="72"></label><label for="wind-turbulence">후류 흔들림 <output id="wind-turbulence-out">50%</output><input id="wind-turbulence" type="range" min="0" max="100" step="1" value="50"></label></div>
 <div class="wind-metrics" id="wind-metrics" aria-live="polite"></div><div class="wind-actions"><button class="button" id="wind-pin">현재 세팅을 비교 기준으로</button><span id="wind-baseline"></span><button class="primary" id="wind-apply">공력 세팅 적용</button></div><p class="wind-note">설계 비교용 공력 추정 · 연기는 관찰하기 쉽도록 느리게 재생돼. 차체 형상에 따른 단순화된 흐름이며 실제 CFD 해석 결과가 아니야. 비교 기준에도 같은 풍속과 요각을 적용해.</p>`,'wind-modal');
 const dialog=$('#modal');
 const metrics=()=>{
  const r=windResult(config,speed,yaw),b=baseline?windResult(baseline,speed,yaw):null;
  const cards=[['항력',r.drag,'N',0,b?.drag],['다운포스',r.downforce,'kgf',1,b?.downforce],['유효 항력 계수',r.cd,'Cd',3,b?.cd],['공기저항 손실',r.power,'kW',1,b?.power]];
  $('#wind-metrics').innerHTML=cards.map(([label,value,unit,d,base])=>`<article><span>${label}</span><strong>${fmt(value,d)} <small>${unit}</small></strong><p>${base===undefined?'현재 조건':`${value-base>0?'+':''}${fmt(value-base,d)} ${unit} · 기준 대비`}</p></article>`).join('')+`<article><span>다운포스 배분</span><strong>${Math.round(r.front*100)} <small>:</small> ${100-Math.round(r.front*100)}</strong><p>앞 ${fmt(r.frontLoad)} / 뒤 ${fmt(r.rearLoad)} kgf</p></article>`;
  $('#wind-condition').textContent=`${speed} km/h · ${yaw>0?'+':''}${yaw}°`;$('#wind-baseline').textContent=baseline?`비교 기준 · ${baseline.name}`:'비교 기준 없음';
  for(const id of ['speed','yaw','wing','splitter','density','turbulence']){const e=$('#wind-'+id);e.style.setProperty('--progress',(Number(e.value)-Number(e.min))/(Number(e.max)-Number(e.min))*100+'%');}
 };
 function cleanup(){if(stopped)return;stopped=true;stage?.dispose();dialog.removeEventListener('close',cleanup);}
 dialog.addEventListener('close',cleanup,{once:true});
 // Let the modal paint before creating its detailed vehicle model.
 requestAnimationFrame(()=>{if(stopped||!dialog.open)return;try{stage=new WindStage($('#wind-stage'),config,{software:!!getScene?.()?.renderer.isSoftware,playing});stage.setView($('#wind-view').value);stage.setFlow({speed,yaw,emitter:$('#wind-emitter').value,layer:$('#wind-layer').value,density:Number($('#wind-density').value)/100,turbulence:Number($('#wind-turbulence').value)/100});}catch(error){console.error(error);$('#wind-stage').innerHTML='<p class="wind-error">풍동 화면을 열지 못했어. 창을 닫고 다시 열어줘.</p>';}});
 $('#wind-play').onclick=()=>{playing=!playing;$('#wind-play').textContent=playing?'일시정지':'연기 재생';$('#wind-play').setAttribute('aria-pressed',playing);stage?.setPlaying(playing);};
 $('#wind-speed').oninput=e=>{speed=Number(e.target.value);$('#wind-speed-out').textContent=speed+' km/h';metrics();stage?.setFlow({speed});};
 $('#wind-yaw').oninput=e=>{yaw=Number(e.target.value);$('#wind-yaw-out').textContent=yaw+'°';metrics();stage?.setFlow({yaw});};
 $('#wind-wing').oninput=e=>{config.wingAngle=Number(e.target.value);$('#wind-wing-out').textContent=config.wingAngle+'°';metrics();stage?.setConfig(config);};
 $('#wind-splitter').oninput=e=>{config.splitter=Number(e.target.value);$('#wind-splitter-out').textContent=config.splitter+' cm';metrics();};
 $('#wind-splitter').onchange=()=>stage?.setConfig(config);
 for(const key of ['density','turbulence'])$('#wind-'+key).oninput=e=>{$('#wind-'+key+'-out').textContent=e.target.value+'%';stage?.setFlow({[key]:Number(e.target.value)/100});metrics();};
 $('#wind-view').onchange=e=>stage?.setView(e.target.value);
 $('#wind-emitter').onchange=e=>stage?.setFlow({emitter:e.target.value});
 $('#wind-layer').onchange=e=>{const layer=e.target.value;$('#wind-legend').hidden=layer==='smoke';$('#wind-legend-text').textContent=layer==='pressure'?'저압 · 고압':'느림 · 빠름';stage?.setFlow({layer});};
 $('#wind-pin').onclick=()=>{baseline={...config};try{localStorage.setItem('apex-aero-baseline-v8',JSON.stringify(baseline));}catch{}metrics();};
 $('#wind-apply').onclick=()=>{const next={...getConfig(),wingAngle:config.wingAngle,splitter:config.splitter};cleanup();dialog.close();apply(next);};metrics();
}
