import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {surfaceKit} from './surface-kit.js';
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
 const skin=surfaceKit(k,low),backPoint=(q,v,depth=0)=>{const width=.16+.045*Math.sin(v*Math.PI)-.02*v;return[q*width,.04+v*backHeight,-.165-v*.075+.022*Math.sin(v*Math.PI)+Math.abs(q)**3*.072-depth];};
 const outer=[[-1,0],[1,0],[1,1],[-1,1]],holes=c.seat==='bucket'?[-1,1].map(side=>skin.rounded([[side*.2,.74],[side*.2,.88],[side*.65,.88],[side*.65,.74]],.2)):[];
 skin.skin(back,outer,holes,(q,v)=>backPoint(q,v),m.upholstery,low?2:4);skin.skin(back,outer,holes,(q,v)=>backPoint(q,v,.035),shell,low?2:3);skin.wall(back,outer,backPoint,.035,m.leather,1);
 for(const hole of holes){skin.wall(back,hole,backPoint,.035,m.dark,1);skin.loop(back,hole,backPoint,.0035,m.dark);}
 for(const side of [-1,1]){
  k.pipe(back,Array.from({length:18},(_,i)=>backPoint(side*.94,i/17)),.012,m.leather,low?20:40);
  k.pipe(back,Array.from({length:18},(_,i)=>backPoint(side*.72,.05+i*.87/17,-.002)),.0016,m.stitch,low?20:40);
  k.rod(back,[side*.065,.445,-.23],[side*.065,.49,-.23],.008,m.chrome);
 }
 p.extrusion(back,[[-.105,-.042],[-.098,.045],[-.076,.064],[.076,.064],[.098,.045],[.105,-.042]],.071,m.leather,[0,.503,-.232],.015);
 for(let i=0;i<5;i++)k.pipe(back,Array.from({length:10},(_,j)=>backPoint(-.65+j*1.3/9,.16+i*.115,-.0015)),.0012,m.stitch,16);
 const hinge=p.annulus(seat,.033,.014,.018,m.darkMetal,[.198,.018,-.145],'x');p.fastener(seat,[.211,.018,-.145],'x',.011);
 k.rod(seat,[-.14,-.056,.17],[.14,-.056,.17],.006,m.chrome);
 if(c.seat==='bucket')for(const side of [-1,1]){
  k.grid(seat,2,14,(u,v)=>[side*.075+(u-.5)*.031,.06+v*.43,-.148-v*.061],m.caliper);
  k.box(seat,.038,.02,.008,m.dark,side*.075,.43,-.2,.005);k.box(seat,.036,.027,.008,m.chrome,side*.042,.071,-.075,.005);
 }
 return seat;
}
