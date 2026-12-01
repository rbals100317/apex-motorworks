import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {surfaceKit} from './surface-kit.js';

export function detailDoor(ctx,g,z0,z1,side){
 const {l,k,m,low}=ctx,p=precisionKit(k,m,low),{belt,floor}=l,mid=(z0+z1)/2;
 const rear=l.shape.fourDoor&&z1<Math.min(l.frontBase-.06,l.wb/2-l.arch*.65)-.01,position=`${rear?'뒤':'앞'}${side<0?'좌측':'우측'}`,id=`door-${rear?'rear':'front'}-${side<0?'left':'right'}`;
 g.userData.detail={id,label:`${position} 도어 · 실링 · 내장 패널`};
 // Folded returns close all four edges of the metal door skin.
 const edge=(z,t)=>l.sidePoint(z,t,side);
 for(const z of [z0,z1])k.grid(g,low?14:28,2,(u,v)=>{const q=edge(z,u);return[q[0]-side*.045*v,q[1],q[2]];},m.paint,side<0);
 for(const t of [0,1])k.grid(g,low?16:32,2,(u,v)=>{const q=edge(z0+(z1-z0)*u,t);return[q[0]-side*.045*v,q[1]-.008*v,q[2]];},m.paint,side>0);
 const card=p.assembly(g,id+'-trim',`${position} 도어 카드 · 스피커 · 스위치`);
 const point=(z,t)=>{const q=edge(z,t);return[q[0]-side*(.049+.008*Math.sin(t*Math.PI)),q[1],q[2]];};
 k.grid(card,low?14:30,low?12:24,(u,v)=>point(z0+.004+(z1-z0-.008)*u,.015+v*.97),m.leather,side>0);
 for(const z of [z0+.004,z1-.004])k.grid(card,low?16:28,2,(u,v)=>{const a=point(z,.015+u*.97),b=edge(z,.015+u*.97);b[0]-=side*.044;return a.map((x,i)=>x+(b[i]-x)*v);},m.leather);
 for(const t of [.015,.985])k.grid(card,low?16:28,2,(u,v)=>{const z=z0+.004+(z1-z0-.008)*u,a=point(z,t),b=edge(z,t);b[0]-=side*.044;return a.map((x,i)=>x+(b[i]-x)*v);},m.leather);
 for(const t of [.39,.8])k.pipe(card,Array.from({length:12},(_,i)=>{const a=point(z0+.035+i*(z1-z0-.07)/11,t);a[0]-=side*.002;return a;}),.0016,m.stitch,28);
 const inner=side*(l.width(mid)*.96-.076),armY=belt-.24;
 k.pipe(card,[[inner,armY-.012,z0+.08],[inner-side*.035,armY+.008,mid],[inner-side*.04,armY+.035,z1-.1]],.025,m.leather,24);
 const switchZ=z1-.17;k.box(card,.042,.008,.09,m.trim,inner-side*.046,armY+.053,switchZ,.006);
 for(const z of [switchZ-.023,switchZ+.023]){k.box(card,.024,.007,.025,m.dark,inner-side*.047,armY+.061,z,.003);k.box(card,.012,.002,.003,m.chrome,inner-side*.047,armY+.065,z,.001);}
 const handleY=belt-.12,handleZ=z1-.2;k.box(card,.014,.055,.12,m.dark,inner,handleY,handleZ,.015);k.pipe(card,[[inner-side*.012,handleY+.013,handleZ-.04],[inner-side*.033,handleY+.013,handleZ],[inner-side*.026,handleY-.004,handleZ+.038]],.006,m.chrome,16);
 const speakerZ=z1-.15,base=edge(speakerZ,.2),speaker=[base[0]-side*.061,base[1]+.025,base[2]],radius=Math.min(.052,(z1-z0)*.12);
 k.cyl(card,radius,.008,m.dark,...speaker,'x',low?24:48);p.annulus(card,radius+.005,radius-.003,.006,m.darkMetal,speaker,'x');
 for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++)if(row*row+col*col<11)k.cyl(card,.0022,.001,m.chrome,speaker[0]-side*.006,speaker[1]+row*radius*.23,speaker[2]+col*radius*.23,'x',5);
 // A swept flush exterior handle follows the shoulder, with a small inset.
 const handleBase=edge(z0+Math.min(.16,(z1-z0)*.3),.84),h=p.assembly(g,id+'-handle',`${position} 외측 핸들 · 잠금장치`);
 const exteriorHandleZ= z0+Math.min(.16,(z1-z0)*.3);
 for(const [radius,material,offset,length]of [[.011,m.seal,.002,.135],[.0065,m.chrome,.012,.113]])k.pipe(h,Array.from({length:13},(_,i)=>{const q=edge(exteriorHandleZ+(i/12-.5)*length,.84);q[0]+=side*offset;return q;}),radius,material,24);
 p.fastener(h,[handleBase[0]+side*.019,handleBase[1],handleBase[2]-.047],side<0?'-x':'x',.0035);
 // Latch and two hinges are part of the movable panel, so they cannot float
 // when a gullwing, scissor or conventional door is opened.
 for(const t of [.25,.72]){const pos=edge(z1,t);pos[0]-=side*.025;p.joint(g,pos,.016,'y');}
 const latch=edge(z0,.55);latch[0]-=side*.025;k.box(g,.022,.045,.009,m.chrome,...latch,.003);
}

export function detailMirror(ctx,g,side,z){
 const {c,l,k,m,low}=ctx,p=precisionKit(k,m,low),style=c.mirrorStyle||'aero',classic=style==='classic',race=style==='stalk',x=side*(l.width(z)+(race?.16:.11)),y=l.belt+(race?.16:.11);
 const mirror=p.assembly(g,'mirror-'+side,`${side<0?'좌측':'우측'} ${classic?'라운드':race?'GT':'에어로'} 미러 · 개방형 하우징 · 유리 · 조절 조인트`);
 const mountZ=z+.035,mountTop=l.windowTop(mountZ,side)[1],mountT=Math.max(.02,Math.min(.65,(y-.025-l.belt-.045)/(mountTop-l.belt-.045))),base=l.sideGlassPoint(mountZ,mountT,side,-.004),neck=[x,y-.027,z+.026];
 k.pipe(mirror,[base,[side*(l.width(z)+.045),y-(race?.075:.035),z+.025],neck],classic?.009:race?.009:.013,classic?m.chrome:m.darkMetal,24);
 p.joint(mirror,neck,classic?.017:.014,'x');p.fastener(mirror,[neck[0]+side*.014,neck[1],neck[2]],side>0?'x':'-x',.004);
 const mountSurface=surfaceKit(k,low),foot=mountSurface.rounded([[-.032,-.018],[.027,-.018],[.034,.016],[-.025,.023]],.3);
 mountSurface.skin(mirror,foot,[],(u,v)=>l.sideGlassPoint(mountZ+u,Math.max(.005,mountT+v/Math.max(.1,mountTop-l.belt-.045)),side,-.004),m.seal,1);
 const rx=classic?.075:race?.092:.106,ry=classic?.075:race?.031:.045,rz=classic?.039:race?.075:.105,back=-.65,edge=Math.sqrt(1-back*back),material=classic?m.chrome:race?m.trim:m.paint;
 // The shell ends at the rear rim. Reflective glass is not buried inside a
 // closed ellipsoid, and its sealing lip shares the exact aperture boundary.
 k.grid(mirror,low?28:48,low?12:20,(u,v)=>{const a=u*Math.PI*2,b=v*Math.acos(back);return[x+Math.cos(a)*Math.sin(b)*rx,y+Math.sin(a)*Math.sin(b)*ry,z+Math.cos(b)*rz];},material);
 const oval=Array.from({length:low?32:56},(_,i)=>{const a=i/(low?32:56)*Math.PI*2;return[x+Math.cos(a)*rx*edge,y+Math.sin(a)*ry*edge,z+back*rz-.001];});
 k.pipe(mirror,[...oval,oval[0]],.0035,m.seal,low?40:64);
 const surface=surfaceKit(k,low);surface.skin(mirror,surface.oval(0,0,1,1),[],(u,v)=>[x+u*rx*edge*.96,y+v*ry*edge*.94,z+back*rz-.002-.0015*(1-u*u-v*v)],m.mirror,1);
 if(!classic){const curve=Array.from({length:13},(_,i)=>{const a=-.85+i*1.7/12;return[x+Math.sin(a)*rx*.94,y-.012,z+Math.cos(a)*rz*.94];});k.pipe(mirror,curve,.004,m.dark,24);k.pipe(mirror,curve.map(([a,b,d])=>[a,b,d+.002]),.0022,m.amber,24);}
 for(const dx of [-.035,.035])p.fastener(mirror,[x+dx,y-ry*.68,z+.01],'-y',.003);
 mirror.userData.mirrorStyle=style;
}

export function finishBody(ctx,body,cabin){
 const {l,k,m,c,low}=ctx,p=precisionKit(k,m,low),{frontBase,rearBase,belt,roof,roofFront,roofRear,roofW,baseW,shape,W}=l;
 const trim=p.assembly(cabin,'greenhouse-trim','유리 실링 · 몰딩 · 와이퍼 · 카울');
 // Windshield cowl and recessed demister slots bridge the glass and bonnet.
 k.grid(trim,low?20:40,3,(u,v)=>{const x=(u*2-1)*baseW*.96,z=frontBase+.012+v*.055;return[x,l.deckY(x,z)+.001,z];},m.dark);
 for(let i=0;i<(low?17:31);i++){const x=(i/((low?17:31)-1)*2-1)*baseW*.85;k.rod(trim,[x,l.deckY(x,frontBase+.025)+.003,frontBase+.02],[x,l.deckY(x,frontBase+.045)+.003,frontBase+.049],.0024,m.darkMetal);}
 if(!shape.open&&!shape.targa){
  for(const side of [-1,1])k.pipe(trim,Array.from({length:14},(_,i)=>{const a=l.roofPoint(roofRear+(roofFront-roofRear)*i/13,side>0?1:0);a[1]+=.001;return a;}),.005,m.seal,40);
 }
 const details=p.assembly(body,'body-hardware','곡면 주유구 · 패널 실링 · 펜더 고정부'),surface=surfaceKit(k,low);
 for(const side of [-1,1]){
  // The access flap follows the quarter panel in both directions. Its centre
  // and size are selected from the available sheet metal above the wheel arch.
  const z=Math.max(-l.L+.12,-l.wb/2-l.arch*.78),pos=l.sidePoint(z,.64,side),available=Math.min(...[-.045,0,.045].map(d=>l.sidePoint(z+d,1,side)[1]-l.sidePoint(z+d,0,side)[1])),radius=Math.min(.043,available*.23);
  const flapMap=(u,v)=>{const zz=z+u,yy=pos[1]+v;let lo=0,hi=1;for(let i=0;i<18;i++){const t=(lo+hi)/2;if(l.sidePoint(zz,t,side)[1]<yy)lo=t;else hi=t;}const point=l.sidePoint(zz,(lo+hi)/2,side);point[0]+=side*.002;return point;},outline=surface.oval(0,0,radius,radius);
  surface.skin(details,outline,[],flapMap,m.paint,1);surface.loop(details,outline,flapMap,.0015,m.seal);
  for(const wz of [-l.wb/2,l.wb/2])for(let i=0;i<5;i++){const a=.15+i*(Math.PI-.3)/4,zz=wz+Math.cos(a)*(l.arch+.013),x=side*(l.width(zz)-.028),y=l.R+Math.sin(a)*(l.arch+.013);p.fastener(details,[x,y,l.surfaceZ(x,zz)],side>0?'x':'-x',.004);}
 }
}
