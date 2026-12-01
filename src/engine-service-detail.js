import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';

export function buildValveTrain(ctx,bank,b,{count,len,width}){
 const {k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(bank,'valvetrain-'+b,`뱅크 ${b+1} · 흡배기 밸브 · 리테이너 · 스프링 · 태핏`);
 g.userData.valveCount=count*4;
 // Hidden precision internals are built for close inspection, not CPU driving.
 if(low)return g;
 for(let i=0;i<count;i++){
  const z=-len*.39+(count>1?i/(count-1):.5)*len*.78;
  for(const side of [-1,1])for(const offset of [-1,1]){
   const x=side*width*.24,zz=z+offset*.012,bore=Math.min(.037,len*.32/count,width*.32),headX=side*bore*.42,stem=new THREE.Vector3(x-headX,.074,0),valve=new THREE.Group();g.add(valve);valve.position.set(x,.001,zz);valve.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),stem.clone().normalize());valve.scale.y=stem.length()/.074;valve.scale.x=valve.scale.z=Math.min(1,bore*.27/.012);
   p.lathe(valve,[[0,-.074],[.010,-.074],[.012,-.070],[.010,-.066],[.0032,-.062],[.0032,0],[0,0]],m.chrome,[0,0,0],'y',12);
   p.sleeve(valve,[0,-.062,0],[0,-.042,0],.0058,m.cast,.0035);
   p.annulus(valve,.0108,.004,.003,m.darkMetal,[0,-.053,0],'y');
   const coil=[];for(let j=0;j<=60;j++){const t=j/60,angle=t*Math.PI*8;coil.push([Math.cos(angle)*.008,-.050+t*.041,Math.sin(angle)*.008]);}k.pipe(valve,coil,.0015,m.chrome,72);
   p.annulus(valve,.011,.0035,.003,m.darkMetal,[0,-.007,0],'y');k.cyl(valve,.012,.007,m.cast,0,0,0,'y',16);
   p.bake(valve,g);
  }
 }
 return g;
}
function hull(points){
 const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const half=items=>{const out=[];for(const p of items){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}return out;};
 return [...half(sorted).slice(0,-1),...half(sorted.reverse()).slice(0,-1)];
}
const envelope=(gears,pad)=>hull(gears.flatMap(a=>Array.from({length:20},(_,i)=>{const t=i*Math.PI/10;return[a.x+Math.cos(t)*(a.r+pad),a.y+Math.sin(t)*(a.r+pad)];})));
export function buildTimingDrive(ctx,parent,{crankY,len,ez,cams,sign}){
 const {k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'timing-drive','타이밍 체인 · 스프로킷 · 가이드 · 텐셔너'),cover=p.assembly(parent,'timing-cover','타이밍 커버 · 가스켓 · 장착 플랜지');
 const z=ez+sign*len*.52,gears=[{x:0,y:crankY,r:.045},...cams],outline=envelope(gears,.015);
 cover.userData.releaseSign=sign;g.userData.gears=gears;g.userData.chainZ=z;
 p.plate(cover,outline,[[0,crankY,.017]],.006,m.seal,[0,0,z+sign*.009],'z',0);
 p.plate(cover,outline,[[0,crankY,.017]],.012,m.cast,[0,0,z+sign*.018],'z',.003);
 for(let i=0;i<outline.length;i+=Math.max(1,Math.floor(outline.length/8))){const a=outline[i];p.fastener(cover,[a[0]*.96,crankY+(a[1]-crankY)*.96,z+sign*.029],sign>0?'z':'-z',.0045);}
 if(low)return g;
 for(const a of gears){
  p.annulus(g,a.r,.009,.009,m.cast,[a.x,a.y,z]);p.fastener(g,[a.x,a.y,z+sign*.008],sign>0?'z':'-z',.006);
  p.sleeve(g,[a.x,a.y,ez+sign*len*.45],[a.x,a.y,z],.009,m.chrome,.005);
  for(let j=0;j<16;j++){const angle=j*Math.PI/8;k.cyl(g,.0025,.012,m.darkMetal,a.x+Math.cos(angle)*a.r,a.y+Math.sin(angle)*a.r,z,'z',6);}
 }
 // A closed roller chain follows the tangent envelope of the actual cam centres.
 const points=envelope(gears,.003).map(([x,y])=>new THREE.Vector3(x,y,z)),curve=new THREE.CatmullRomCurve3(points,true),length=curve.getLength(),rollers=Math.max(24,Math.ceil(length/.013));
 for(let i=0;i<rollers;i++){
  const a=curve.getPointAt(i/rollers),b=curve.getPointAt((i+1)/rollers);
  k.cyl(g,.003,.012,m.chrome,a.x,a.y,z,'z',8);
  for(const s of [-1,1])k.rod(g,[a.x,a.y,z+s*.006],[b.x,b.y,z+s*.006],.0025,m.darkMetal,6);
 }
 const targetY=crankY+(Math.max(...cams.map(a=>a.y))-crankY)*.45,sample=Array.from({length:160},(_,i)=>({u:i/160,point:curve.getPointAt(i/160)})).filter(a=>a.point.x>0).sort((a,b)=>Math.abs(a.point.y-targetY)-Math.abs(b.point.y-targetY))[0];
 const point=sample.point,tangent=curve.getTangentAt(sample.u),shoe=point.clone().add(new THREE.Vector3(.007,0,0));
 p.sleeve(g,[shoe.x+.03,shoe.y,z],shoe.toArray(),.009,m.cast,.005);
 k.rod(g,shoe.clone().addScaledVector(tangent,-.023).toArray(),shoe.clone().addScaledVector(tangent,.023).toArray(),.004,m.rubber);
 return g;
}
