import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
// Seat shells and trim are kept as real surfaces, including upholstery seams.
export function buildSeat(g,k,m,low,c,position,index){
 const p=precisionKit(k,m,low),seat=p.assembly(g,'seat-'+index,index===0?'운전석 · 시트 레일 · 스티치':'동승석 · 시트 레일 · 스티치');seat.position.set(...position);
 const shell=c.seat==='bucket'?m.carbon:m.dark,backHeight=.42;
 for(const s of [-1,1]){k.box(seat,.027,.024,.42,m.darkMetal,s*.125,-.066,0,.006);for(const z of [-.17,.17])p.fastener(seat,[s*.125,-.05,z],'y',.006);}
 p.extrusion(seat,[[-.195,-.035],[-.185,.012],[-.15,.035],[.15,.035],[.185,.012],[.195,-.035]],.42,shell,[0,-.035,0],.01);
 // The cushion has a shallow centre and raised edges, with a rounded front lip.
 const cushion=(u,v,sign)=>{const x=(u-.5)*.37,z=(v-.5)*.42,y=.036+Math.abs(2*u-1)**5*.04+Math.sin(v*Math.PI)*.025-(v>.88?(v-.88)*.08:0);return[x,y+(sign<0?-.038:0),z];};
 for(const sign of [-1,1])k.grid(seat,low?12:22,low?10:18,(u,v)=>cushion(u,v,sign),sign>0?m.upholstery:shell,sign<0);
 for(let side=0;side<4;side++)k.grid(seat,low?12:22,2,(u,v)=>{const uv=side===0?[0,u]:side===1?[1,u]:side===2?[u,0]:[u,1];return new THREE.Vector3(...cushion(...uv,1)).lerp(new THREE.Vector3(...cushion(...uv,-1)),v).toArray();},m.leather,side%2===0);
 for(const side of [-1,1]){
  k.pipe(seat,[[side*.18,.066,.19],[side*.176,.085,.11],[side*.17,.084,-.12]],.013,m.leather,22);
  k.pipe(seat,[[side*.135,.05,.18],[side*.14,.067,.02],[side*.14,.053,-.14]],.0017,m.stitch,18);
 }
 const back=p.assembly(seat,'seat-back-'+index,index===0?'운전석 등받이 · 헤드레스트':'동승석 등받이 · 헤드레스트');
 for(const sign of [-1,1])k.grid(back,low?14:24,low?14:24,(u,v)=>{const width=.16+.035*Math.sin(v*Math.PI)-.02*v,x=(u*2-1)*width,y=.04+v*backHeight,z=-.165-v*.065+Math.abs(u*2-1)**3*.065+(sign<0?-.046:0);return[x,y,z];},sign>0?m.upholstery:shell,sign<0);
 for(const side of [-1,1]){
  k.pipe(back,[[side*.16,.07,-.11],[side*.187,.21,-.1],[side*.17,.38,-.15],[side*.14,.475,-.18]],.016,shell,28);
  k.pipe(back,[[side*.12,.09,-.16],[side*.135,.25,-.172],[side*.12,.44,-.205]],.0017,m.stitch,28);
  k.rod(back,[side*.065,.445,-.23],[side*.065,.49,-.23],.008,m.chrome);
 }
 p.extrusion(back,[[-.105,-.042],[-.098,.045],[-.076,.064],[.076,.064],[.098,.045],[.105,-.042]],.071,m.leather,[0,.503,-.232],.015);
 for(let i=0;i<5;i++){const y=.125+i*.055;k.pipe(back,[[-.11,y,-.165-(y-.055)/backHeight*.065],[0,y+.004,-.165-(y-.055)/backHeight*.065],[.11,y,-.165-(y-.055)/backHeight*.065]],.0012,m.stitch,12);}
 const hinge=p.annulus(seat,.033,.014,.018,m.darkMetal,[.198,.018,-.145],'x');p.fastener(seat,[.211,.018,-.145],'x',.011);
 k.rod(seat,[-.14,-.056,.17],[.14,-.056,.17],.006,m.chrome);
 if(c.seat==='bucket')for(const side of [-1,1]){
  k.grid(seat,2,14,(u,v)=>[side*.075+(u-.5)*.031,.06+v*.43,-.148-v*.061],m.caliper);
  k.box(seat,.038,.02,.008,m.dark,side*.075,.43,-.2,.005);k.box(seat,.036,.027,.008,m.chrome,side*.042,.071,-.075,.005);
 }
 return seat;
}
export function detailDashboard(g,k,m,low,{sx,sy,sz,dashZ,belt,floorY,frontBase,seatZ}){
 const p=precisionKit(k,m,low);
 const centre=p.assembly(g,'console','센터 콘솔 · 공조 스위치 · 변속 레버');
 for(const side of [-1,1]){k.pipe(centre,[[side*.085,floorY+.126,seatZ-.13],[side*.085,floorY+.126,seatZ+.23],[side*.09,belt-.08,dashZ-.13]],.002,m.stitch,20);}
 for(let i=0;i<3;i++){const x=(i-1)*.043;p.annulus(centre,.015,.009,.008,m.chrome,[x,belt-.062,dashZ-.15]);k.cyl(centre,.01,.013,m.dark,x,belt-.062,dashZ-.153,'z',12);k.box(centre,.002,.007,.002,m.lamp,x,belt-.057,dashZ-.162,.001);}
 p.lathe(centre,[[.04,0],[.034,.012],[.028,.029],[.021,.047],[.014,.065]],m.leather,[0,floorY+.122,seatZ+.26]);
 for(let i=0;i<4;i++)k.ring(centre,.035-i*.006,.002,m.dark,0,floorY+.128+i*.014,seatZ+.26,'y');
 for(const side of [-1,1])p.annulus(centre,.03,.025,.015,m.darkMetal,[side*.043,floorY+.126,seatZ-.055],'y');
 const binnacle=p.assembly(g,'instruments','계기판 · 차광 후드 · 조작 스위치');
 k.pipe(binnacle,[[sx-.16,belt+.012,dashZ-.13],[sx-.14,belt+.105,dashZ-.13],[sx,belt+.12,dashZ-.13],[sx+.14,belt+.105,dashZ-.13],[sx+.16,belt+.012,dashZ-.13]],.013,m.leather,40);
 for(const side of [-1,1]){k.rod(binnacle,[sx+side*.025,sy-.025,sz+.025],[sx+side*.14,sy-.025,sz+.012],.006,m.darkMetal);k.box(binnacle,.035,.018,.026,m.dark,sx+side*.14,sy-.025,sz+.012,.007);}
 for(const x of [sx-.06,sx+.045])for(let i=0;i<3;i++)k.box(g,.037,.004,.003,m.rubber,x,floorY+.058+i*.019,frontBase-.034,.001);
}
