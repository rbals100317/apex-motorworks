import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';

export function buildInjectors(ctx,parent,b,{count,len,width}){
 const {k,m,low}=ctx,p=precisionKit(k,m,low);
 for(let i=0;i<count;i++){
  const z=-len*.39+(count>1?i/(count-1):.5)*len*.78,id=`${b}-${i}`,unit=p.assembly(parent,'injector-unit-'+id,`뱅크 ${b+1} · ${i+1}번 인젝터`),groups={};
  const define=(key,label,offset,internal=false)=>{const g=p.assembly(unit,`injector-${key}-${id}`,label);g.userData.explodeOffset=offset;if(internal)g.userData.inspectOnly=true;groups[key]=g;return g;};
  const body=define('body','중공 인젝터 몸체 · 연료 입구',[.018,0,0]),nozzle=define('nozzle','노즐 · 6개 분사 구멍',[0,-.022,0]),coil=define('coil','솔레노이드 권선 · 단자',[0,.020,0],true),needle=define('needle','니들 밸브 · 아마추어',[0,-.008,0],true),spring=define('spring','복귀 스프링 · 시트',[0,.040,0],true),seals=define('seals','상하 O링 · 고정 클립',[-.018,0,0]);
  unit.position.set(width*.59,-.015,z);unit.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(width*.115,.070,0).normalize());
  unit.userData.nozzleBores=6;
  if(low){
   p.sleeve(parent,[width*.59,-.015,z],[width*.49,-.075,z],.008,m.cast,.003);p.collar(parent,[width*.52,-.06,z],[-.2,-1,0],.009,.009,m.seal);k.box(parent,.015,.013,.018,m.dark,width*.63,-.039,z,.003);continue;
  }
  p.lathe(body,[[.006,0],[.0075,-.003],[.0075,-.012],[.0085,-.016],[.0085,-.043],[.0068,-.049],[.0068,-.061],[.0048,-.065],[.0036,-.065],[.0036,-.049],[.0043,-.042],[.0043,-.004],[.003,0],[.006,0]],m.cast);
  p.sleeve(body,[0,-.016,0],[0,-.041,0],.0088,m.dark,.0085);
  k.box(body,.010,.014,.014,m.dark,.010,-.023,0,.003);k.box(body,.003,.006,.009,m.coupler,.016,-.021,0,.001);
  for(const side of [-1,1])k.box(coil,.004,.0015,.0015,m.copper,.015,-.026,side*.003,.0003);
  const windings=[];for(let j=0;j<=160;j++){const t=j/160,a=t*Math.PI*24;windings.push([Math.cos(a)*.0059,-.038+t*.021,Math.sin(a)*.0059]);}k.pipe(coil,windings,.00055,m.copper,160);
  p.sleeve(coil,[0,-.040,0],[0,-.015,0],.0044,m.darkMetal,.0036);for(const y of [-.040,-.015])p.annulus(coil,.007,.0036,.001,m.coupler,[0,y,0],'y');
  p.lathe(nozzle,[[.0048,-.063],[.0048,-.067],[.0032,-.071],[.0028,-.071],[.0028,-.069],[.0030,-.066],[.0030,-.063],[.0048,-.063]],m.chrome);
  const holes=Array.from({length:6},(_,j)=>{const a=j*Math.PI/3;return[Math.cos(a)*.0019,Math.sin(a)*.0019,.0004];});
  p.annulus(nozzle,.0032,.00065,.0007,m.chrome,[0,-.07135,0],'y',holes);
  p.lathe(needle,[[0,-.0708],[.0008,-.0700],[.0012,-.065],[.0012,-.026],[.0031,-.024],[.0031,-.020],[.0014,-.019],[0,-.019]],m.chrome);
  const turns=[];for(let j=0;j<=72;j++){const t=j/72,a=t*Math.PI*14;turns.push([Math.cos(a)*.0025,-.019+t*.014,Math.sin(a)*.0025]);}k.pipe(spring,turns,.00038,m.chrome,72);p.annulus(spring,.0034,.0014,.001,m.chrome,[0,-.004,0],'y');
  for(const y of [-.004,-.060])k.ring(seals,.0071,.0011,m.seal,0,y,0,'y');
  p.plate(seals,[[-.008,-.008],[.008,-.008],[.008,.008],[-.008,.008]],[[0,0,.006]],.001,m.chrome,[0,-.010,0],'y',0);
 }
}
