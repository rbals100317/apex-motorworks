import {cabinClearanceY} from './mechanical-layout.js';
import {precisionKit} from './precision-kit.js';
import {buildCabinWheelTrim} from './wheel-housings.js';

export function cabinFloorPoint(l,q,z){const x=q*l.baseW*.96,y=Math.max(Math.max(l.floor+.11,l.belt-.41)-.03+.072*Math.exp(-((x/.115)**4))+.025*Math.abs(q)**8,cabinClearanceY(l,x,z));return[x,y,z];}

export function buildCabinShell(ctx,parent){
 const {l,k,m,low}=ctx,p=precisionKit(k,m,low),{frontBase,belt,baseW,doorBack,doorFront,roofRear,roofFront}=l,rearBase=l.mechanical.cabinRear;
 const g=p.assembly(parent,'cabin-envelope','실내 연결 패널 · 풋웰 · 벌크헤드 · 도어 실');
 buildCabinWheelTrim(ctx,g);
 const sideBottom=(z,side)=>{const a=l.sidePoint(z,.015,side);a[0]-=side*.057;return a;};
 // Each floor edge meets a contoured sill rather than ending in open air.
 for(const side of [-1,1]){
  k.grid(g,low?28:48,6,(u,v)=>{const z=rearBase+(frontBase-rearBase)*u,a=cabinFloorPoint(l,side,z),b=sideBottom(z,side);return[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,z];},m.leather,side>0);
  for(const [a,b]of [[rearBase,doorBack],[doorFront,frontBase]]){
   k.grid(g,low?12:24,12,(u,v)=>{const z=a+(b-a)*u,point=l.sidePoint(z,.015+v*.985,side);point[0]-=side*.057;return point;},m.leather,side>0);
  }
  const sill=p.assembly(g,'sill-'+side,`${side<0?'왼쪽':'오른쪽'} 도어 실 · 개구부 실링`);
  k.pipe(sill,Array.from({length:25},(_,i)=>sideBottom(doorBack+(doorFront-doorBack)*i/24,side)),.008,m.seal,low?24:48);
  for(const z of [doorBack,doorFront]){
   k.grid(sill,low?16:28,2,(u,v)=>{const a=l.sidePoint(z,u,side);return[a[0]-side*(.008+v*.049),a[1],a[2]];},m.paint,side<0);
   k.pipe(sill,Array.from({length:17},(_,i)=>{const a=l.sidePoint(z,i/16,side);a[0]-=side*.041;return a;}),.007,m.seal,24);
  }
 }
 // Continuous toe board and lower dash close the view into the engine bay.
 const firewall=p.assembly(g,'footwell-bulkhead','풋웰 · 방화벽 · 대시보드 하단');
 k.grid(firewall,low?24:40,8,(u,v)=>{const q=u*2-1,a=cabinFloorPoint(l,q,frontBase),x=q*baseW*.96;return[x,a[1]+(belt-.13-a[1])*v,frontBase-v*.26];},m.leather);
 for(const side of [-1,1])k.grid(firewall,12,6,(u,v)=>{const z=frontBase-u*.26,a=cabinFloorPoint(l,side,z);return[side*baseW*.96,a[1]+(belt-.13-a[1])*v,z];},m.leather,side<0);
 k.grid(firewall,low?20:36,3,(u,v)=>{const x=(u*2-1)*baseW*.96;return[x,belt-.135,frontBase-.26+v*.28];},m.leather,true);
 const rear=p.assembly(g,'rear-cabin-bulkhead','후면 격벽 · 리어 선반 · 실링');
 k.grid(rear,low?24:40,10,(u,v)=>{const q=u*2-1,a=cabinFloorPoint(l,q,rearBase);return[q*baseW*.96,a[1]+(belt+.045-a[1])*v,rearBase+.007];},m.leather,true);
 k.grid(rear,low?20:36,4,(u,v)=>{const q=u*2-1;return[q*baseW*(.96+.04*v),belt+.045,rearBase+.007-v*.007];},m.leather);
 k.pipe(rear,[[-baseW,belt+.047,rearBase],[0,belt+.047,rearBase],[baseW,belt+.047,rearBase]],.006,m.seal,32);
 // Inner pillar covers and roof rails follow the same exterior boundaries.
 if(!l.shape.open){
  const pillars=p.assembly(g,'pillar-trim','A·B·C 필러 내장 · 루프 레일');
  for(const side of [-1,1]){
   for(const front of [true,false])k.pipe(pillars,Array.from({length:21},(_,i)=>{const a=l.glassPoint(front,side>0?1:0,i/20);a[0]-=side*.019;a[1]-=.008;return a;}),.025,m.leather,low?24:44);
   k.pipe(pillars,Array.from({length:25},(_,i)=>{const a=l.roofPoint(roofRear+(roofFront-roofRear)*i/24,side>0?1:0);a[0]-=side*.014;a[1]-=.016;return a;}),.018,m.leather,low?24:48);
   if(l.shape.fourDoor){const a=l.sideGlassPoint(l.doorMid,0,side,.024),b=l.sideGlassPoint(l.doorMid,1,side,.024);k.rod(pillars,a,b,.027,m.leather);}
  }
 }
 return g;
}
