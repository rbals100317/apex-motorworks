import {precisionKit} from './precision-kit.js';
import {fasciaMap} from './exterior-fascia.js';
import {lowerSidePoint,lowerBodySpans,underbodyPoint} from './body-envelope.js';

export function lowerFasciaPoint(l,front,q,v){
 const a=fasciaMap(l,front)(q,0),b=underbodyPoint(l,q,front?l.L:-l.L),angle=v*Math.PI/2;
 return[a[0]+(b[0]-a[0])*(1-Math.cos(angle)),a[1]+(b[1]-a[1])*Math.sin(angle),a[2]+(b[2]-a[2])*(1-Math.cos(angle))];
}

export function buildLowerBody(ctx,body){
 const {l,k,m,low,c}=ctx,p=precisionKit(k,m,low),g=p.assembly(body,'lower-body-shell','범퍼 하단 · 곡면 로커 패널 · 밀폐 연결부');
 for(const side of [-1,1])for(const [a,b]of lowerBodySpans(l)){
  const steps=Math.max(8,Math.ceil((b-a)*(low?20:36)));
  k.grid(g,steps,low?5:10,(u,v)=>lowerSidePoint(l,a+(b-a)*u,v,side),m.paint,side<0);
  // Inward return remains part of the body even with the optional flat floor off.
  k.grid(g,steps,2,(u,v)=>{const z=a+(b-a)*u,p=lowerSidePoint(l,z,1,side);return[p[0]-side*.075*v,p[1],p[2]];},m.dark,side>0);
 }
 for(const front of [true,false]){
  const map=fasciaMap(l,front),z=front?l.L:-l.L,steps=low?40:72;
  const point=(q,v)=>{const a=map(q,0),b=underbodyPoint(l,q,z),t=v*Math.PI/2;return[a[0]+(b[0]-a[0])*(1-Math.cos(t)),a[1]+(b[1]-a[1])*Math.sin(t),a[2]+(b[2]-a[2])*(1-Math.cos(t))];};
  k.grid(g,steps,low?5:10,(u,v)=>point(u*2-1,v),m.paint,front);
  k.grid(g,steps,3,(u,v)=>{const a=point(u*2-1,1);return[a[0],a[1],a[2]+(front?-1:1)*.14*v];},m.dark,!front);
 }
 // Rolled wheel-arch hems continue down to the sill instead of ending halfway up.
 for(const side of [-1,1])for(const wz of [-l.wb/2,l.wb/2]){
  const count=low?57:97,points=Array.from({length:count},(_,i)=>{const z=wz+l.archReach*Math.cos(Math.PI*i/(count-1)),a=l.sidePoint(z,0,side);a[0]+=side*.002;return a;});
  k.pipe(g,points,c.fenderWidth>4?.010:.0045,c.fenderWidth>4?m.trim:m.paint,low?64:112);
 }
 return g;
}
