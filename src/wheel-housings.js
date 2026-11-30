import {precisionKit} from './precision-kit.js';
import {wheelHousePoint} from './body-envelope.js';

export function buildWheelHousings(ctx,parent){
 const {l,k,m,low}=ctx,p=precisionKit(k,m,low),root=p.assembly(parent,'wheel-tubs','밀폐형 이너 펜더 · 휠하우스 · 쇼크 타워 커버');
 for(const side of [-1,1])for(const wz of [-l.wb/2,l.wb/2]){
  const id=(wz>0?'front':'rear')+(side<0?'-left':'-right'),g=p.assembly(root,'wheel-house-'+id,`${wz>0?'앞':'뒤'} ${side<0?'왼쪽':'오른쪽'} 휠하우스 · 안쪽 벽 · 아치 라이너`),segments=low?36:68;
  const point=(u,v)=>wheelHousePoint(l,wz,side,wz-l.archReach+u*l.archReach*2,v);
  // The outer opening remains open for the wheel. Roof, inboard wall and
  // fore/aft splash shields form one closed boundary toward the cabin.
  k.grid(g,segments,low?6:12,point,m.dark,side<0);
  k.grid(g,segments,8,(u,v)=>{const a=point(u,0);return[a[0],l.floor+.005+(a[1]-l.floor-.005)*v,a[2]];},m.dark,side>0);
  for(const end of [0,1])k.grid(g,low?8:16,6,(u,v)=>{const a=point(end,u);return[a[0],l.floor+.005+(a[1]-l.floor-.005)*v,a[2]];},m.dark,end===0);
  for(const t of [.18,.36,.64,.82]){const a=point(t,.84);p.fastener(g,[a[0],a[1]-.004,a[2]],'-y',.004);}
  g.userData.wheelHouse={side,wz,front:wz+l.archReach,rear:wz-l.archReach};
 }
 return root;
}

export function buildCabinWheelTrim(ctx,parent){
 const {l,k,m,low}=ctx,p=precisionKit(k,m,low),root=p.assembly(parent,'wheelhouse-cabin-trim','휠하우스 실내 마감 · 성형 쿼터 패널 · 타워 커버');
 for(const side of [-1,1])for(const wz of [-l.wb/2,l.wb/2]){
  const z0=Math.max(l.rearBase,wz-l.archReach),z1=Math.min(l.frontBase,wz+l.archReach);if(z1-z0<.025)continue;
  const g=p.assembly(root,`wheelhouse-trim-${wz>0?'front':'rear'}-${side}`,`${wz>0?'앞':'뒤'} ${side<0?'왼쪽':'오른쪽'} 실내 휠하우스 커버`),point=(u,v)=>{const a=wheelHousePoint(l,wz,side,z0+(z1-z0)*u,v);a[0]-=side*.008*(1-v);a[1]+=.005;return a;};
  k.grid(g,low?28:48,low?6:12,point,m.leather,side<0);
  k.grid(g,low?28:48,8,(u,v)=>{const a=point(u,0);return[a[0]-side*.006*Math.sin(v*Math.PI),l.floor+.012+(a[1]-l.floor-.012)*v,a[2]];},m.leather,side>0);
  for(const end of [0,1])k.grid(g,low?8:16,5,(u,v)=>{const a=point(end,u);return[a[0],l.floor+.012+(a[1]-l.floor-.012)*v,a[2]];},m.leather,end===0);
  k.pipe(g,Array.from({length:25},(_,i)=>{const a=point(i/24,.12);a[1]+=.0015;return a;}),.0012,m.stitch,32);
 }
 return root;
}
