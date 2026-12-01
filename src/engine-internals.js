import * as THREE from 'three';
import {pistonDetail} from './reciprocating-detail.js';
// Bored cylinder decks and connected rotating internals are separate inspection
// assemblies. They are static at a representative crank angle in the workshop.
export function sculptCrankcase(core,k,p,m,low,{ew,h,bottom,ez,len,count}){
 const casting=p.assembly(core,'crankcase','크랭크 케이스 · 중공 주조체'),profile=[],r=.13;
 for(let i=0;i<=count*4;i++){const u=i/(count*4),rib=.008*Math.cos(u*count*Math.PI*2)**8;profile.push([r+rib,(u-.5)*len]);}
 for(let i=count*4;i>=0;i--){const u=i/(count*4);profile.push([r-.019,(u-.5)*len]);}profile.push(profile[0]);
 const shell=p.lathe(casting,profile,m.cast,[0,bottom+h*.22,ez],'z',low?28:56);shell.scale.x=ew*.48/r;shell.scale.z=Math.max(.075,h*.36)/r;
 for(const side of [-1,1]){k.box(casting,.025,.022,len+.02,m.cast,side*ew*.42,bottom+.006,ez,.005);for(let i=0;i<6;i++)p.fastener(casting,[side*ew*.42,bottom+.018,ez-len*.43+i*len*.86/5],'y',.006);}
 return casting;
}
export function boredBank(core,k,p,m,low,{bank,b,width,len,count,h,bottom,ez}){
 const depth=Math.max(.075,h*.48),bore=Math.min(.037,len*.32/count,width*.32),holes=[];
 for(let i=0;i<count;i++){const z=-len*.39+(count>1?i/(count-1):.5)*len*.78;holes.push([0,-z,bore]);}
 const block=p.assembly(core,'cylinder-block-'+b,`실린더 블록 ${b+1} · 보어 · 라이너`);block.position.copy(bank.position);block.quaternion.copy(bank.quaternion);
 const outline=[];for(const side of [-1,1])for(let i=0;i<=count*8;i++){const u=side<0?i/(count*8):1-i/(count*8),z=(u-.5)*len*1.06,w=width*.49-.009*Math.sin(u*count*Math.PI)**4;outline.push([side*w,z]);}
 const passages=width*.35>bore+.006?holes.flatMap(([x,z])=>[-1,1].map(s=>[s*width*.35,z,.0035])):holes.slice(1).map(([x,z],i)=>[0,(z+holes[i][1])/2,.004]);
 p.plate(block,outline,[...holes,...passages],depth,m.cast,[0,-.078-depth/2,0],'y',.004);
 p.plate(block,outline,[...holes,...passages],.004,m.chrome,[0,-.075,0],'y',0);
 const pistons=p.assembly(core,'pistons-'+b,`피스톤 · 커넥팅 로드 ${b+1}`);pistons.position.copy(bank.position);pistons.quaternion.copy(bank.quaternion);bank.updateMatrix();const inv=bank.matrix.clone().invert();
 for(let i=0;i<count;i++){
  const z=-holes[i][1],angle=i*Math.PI,py=-.105+Math.cos(angle)*.014,crank=new THREE.Vector3(Math.sin(angle)*.024,bottom-.015+Math.cos(angle)*.024,ez+z).applyMatrix4(inv);
  p.sleeve(block,[0,-.08,z],[0,-.078-depth,z],bore+.001,m.darkMetal,bore-.002);
  if(pistonDetail(pistons,k,p,m,low,{b,i,bore,py,z,crank})){for(const s of [-1,1])p.fastener(block,[s*width*.4,-.072,z],'y',.0045);continue;}
  // Compact driving representation; precision geometry is loaded for inspection.
  p.lathe(pistons,[[0,.012],[bore*.87,.012],[bore*.92,.007],[bore*.92,0],[bore*.84,-.002],[bore*.84,-.006],[bore*.92,-.008],[bore*.92,-.014],[bore*.84,-.016],[bore*.84,-.02],[bore*.92,-.022],[bore*.91,-.043],[bore*.7,-.05],[bore*.67,-.048],[bore*.67,-.006],[0,-.006]],m.chrome,[0,py,z]);
  for(const y of [-.004,-.018])p.annulus(pistons,bore*.89,bore*.79,.0025,m.darkMetal,[0,py+y,z],'y');
  k.cyl(pistons,bore*.17,bore*1.9,m.darkMetal,0,py-.031,z,'z',low?14:28);
  const pin=[0,py-.031,z],end=crank.toArray();k.rod(pistons,pin,end,.009,m.cast);for(const s of [-1,1])k.rod(pistons,[s*.008,py-.031,z],new THREE.Vector3(...end).add(new THREE.Vector3(s*.008,0,0)).toArray(),.0035,m.chrome);
  p.annulus(pistons,.021,.012,.016,m.cast,end);p.annulus(pistons,.013,.009,.018,m.damper,end);
  for(const s of [-1,1]){p.fastener(pistons,[crank.x+s*.019,crank.y-.004,crank.z+.01],'z',.004);p.fastener(block,[s*width*.4,-.072,z],'y',.0045);}
 }
 const cams=p.assembly(core,'camshafts-'+b,`캠축 · 캠 로브 ${b+1}`);cams.position.copy(bank.position);cams.quaternion.copy(bank.quaternion);
 for(const side of [-1,1]){
  k.rod(cams,[side*width*.24,.025,-len*.45],[side*width*.24,.025,len*.45],.006,m.chrome);
  for(let i=0;i<count;i++){const z=-holes[i][1];for(const dz of [-.012,.012]){
   const lobe=[];for(let j=0;j<20;j++){const a=j/20*Math.PI*2,r=.01+.007*Math.max(0,Math.cos(a-i*.75))**4;lobe.push([Math.cos(a)*r,Math.sin(a)*r]);}
   p.extrusion(cams,lobe,.008,m.darkMetal,[side*width*.24,.025,z+dz],.001);
  }}
 }
}
export function crankAssembly(core,k,p,m,low,{bottom,ez,len,count,dir=-1}){
 const crank=p.assembly(core,'crankshaft','크랭크축 · 저널 · 카운터웨이트');crank.position.set(0,bottom-.015,ez);k.rod(crank,[0,0,-len*.56],[0,0,len*.56],.014,m.chrome);
 for(let i=0;i<count;i++){
  const z=-len*.39+(count>1?i/(count-1):.5)*len*.78,a=i*Math.PI,pin=[Math.sin(a)*.024,Math.cos(a)*.024,z];
  k.cyl(crank,.016,.043,m.chrome,...pin,'z',low?18:36);
  for(const dz of [-.027,.027]){const shape=[];for(let j=0;j<=14;j++){const theta=-.3+j/14*Math.PI*1.2;shape.push([Math.cos(theta)*.047,Math.sin(theta)*.047]);}const weight=p.extrusion(crank,shape,.011,m.darkMetal,[0,0,z+dz],.002);weight.rotation.z=a;}
  p.annulus(crank,.025,.014,.018,m.cast,[0,0,z+.043]);
 }
 p.annulus(crank,.074,.017,.012,m.darkMetal,[0,0,dir*len*.52]);for(let i=0;i<8;i++){const a=i*Math.PI/4;p.fastener(crank,[Math.cos(a)*.054,Math.sin(a)*.054,dir*len*.54],dir>0?'z':'-z',.0045);}
 return crank;
}
