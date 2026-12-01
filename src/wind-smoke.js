import {bodySection} from './aerodynamics.js';
import {clamp} from './physics.js';
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// A bounded, illustrative 3D flow field. It follows the model's shared body
// envelope; it is not a numerical fluid solver or a source of force coefficients.
export function smokeField(c,{yaw=0,emitter='all'}={}){
 const {layout:l,points:section}=bodySection(c),start=l.L+2,end=-l.L-3,steps=160,paths=[];
 const profiles=new Float32Array(steps*2),turn=clamp(Number(yaw)||0,-20,20)*Math.PI/180;
 for(let j=0;j<steps;j++){
  const z=start+(end-start)*j/(steps-1);let height=0,width=0;
  for(const [bz,h]of section){const influence=Math.exp(-(((z-bz)/.58)**2));height=Math.max(height,h*influence);width=Math.max(width,l.width(bz)*influence);}
  if(c.wing!=='none'){const wz=-l.L+.19,wy=l.deckY(0,wz)+c.wingHeight/100; height=Math.max(height,(wy+.09)*Math.exp(-(((z-wz)/.5)**2)));}
  width+=.16*Math.exp(-(((z-l.frontBase)/.43)**2));profiles[j*2]=height;profiles[j*2+1]=width;
 }
 const seeds=[];
 const add=(x,y,route)=>seeds.push({x,y,route});
 if(emitter!=='underbody'){
  const xs=emitter==='center'?[-.24,0,.24]:[-1.05,-.66,-.30,0,.30,.66,1.05];
  for(const x of xs)for(const y of [l.floor+.16,l.belt*.80,l.roof+.18])add(x*l.W,y,Math.abs(x)>.5?'side':'roof');
 }
 if(emitter!=='center')for(const x of [-.5,-.25,0,.25,.5])for(const y of [.48])add(x*l.W,l.floor*y,'under');
 for(let i=0;i<seeds.length;i++){
  const seed=seeds[i],path=new Float32Array(steps*4),sign=Math.sign(seed.x)||1;
  for(let j=0;j<steps;j++){
   const z=start+(end-start)*j/(steps-1),h=profiles[j*2],w=profiles[j*2+1],behind=Math.max(0,-z-l.L),wake=smooth(behind/1.1),influence=Math.min(1,h/l.roof),shift=Math.tan(turn)*(start-z)*.34;
   let x=seed.x+shift,y=seed.y,ratio=1;
   if(seed.route==='roof'){
    y=Math.max(seed.y,h+.105+Math.max(0,seed.y-l.floor)*.40);ratio=1+.5*influence*Math.exp(-(seed.y-l.floor));
   }else if(seed.route==='side'){
    x=sign*Math.max(Math.abs(seed.x+shift),w+.14+Math.abs(seed.x)*.13);y+=h*.075;ratio=1+.38*influence;
   }else{
    // The central underfloor jets stay below the sealed tray and inside tyres.
    x=seed.x+shift*.16;y=seed.y*(1-.16*Math.exp(-((z/1.1)**4)));ratio=1+(c.flatFloor?.48:.2)*Math.exp(-((z/1.65)**4));
    y+=wake*(.04+c.diffuser*.016);
   }
   ratio=clamp(ratio-wake*.30,.5,1.85);
   path.set([x,y,z,ratio],j*4);
  }
  paths.push({data:path,route:seed.route});
 }
 return{paths,steps,start,end,layout:l,length:start-end};
}

// All animation storage is allocated once. Changing density only adjusts count.
export class SmokePool{
 constructor(field,capacity=2800,seed=903){
  this.capacity=capacity;this.positions=new Float32Array(capacity*3);this.colors=new Float32Array(capacity*3);this.tangents=new Float32Array(capacity*3);this.stretch=new Float32Array(capacity);this.sizes=new Float32Array(capacity);this.opacity=new Float32Array(capacity);this.phase=new Float32Array(capacity);this.random=new Float32Array(capacity*3);this.elapsed=0;
  let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<capacity;i++){this.phase[i]=(Math.floor(i/field.paths.length)*.61803398875+(i%field.paths.length)*.071+random()*.012)%1;for(let j=0;j<3;j++)this.random[i*3+j]=random();}
  this.field=field;this.density=.72;this.speed=200;this.turbulence=.5;this.layer='smoke';this.step(0);
 }
 setField(field){this.field=field;this.step(0);}
 step(delta){
  const dt=clamp(Number(delta)||0,0,.08),f=this.field,n=f.steps-1,speed=clamp(this.speed,0,400),turbulence=clamp(this.turbulence,0,1);this.elapsed+=dt;this.count=Math.max(1,Math.min(this.capacity,Math.round(this.capacity*clamp(this.density,.15,1))));
  for(let i=0;i<this.count;i++){
   const path=f.paths[i%f.paths.length],data=path.data,r0=this.random[i*3],r1=this.random[i*3+1],r2=this.random[i*3+2];
   const before=Math.min(n-1,Math.floor(this.phase[i]*n)),v=data[before*4+3];
   this.phase[i]=(this.phase[i]+dt*speed/3.6*.105*v/f.length)%1;
   const t=this.phase[i]*n,j=Math.min(n-1,Math.floor(t)),a=t-j;
   let x=data[j*4]+(data[j*4+4]-data[j*4])*a,y=data[j*4+1]+(data[j*4+5]-data[j*4+1])*a,z=data[j*4+2]+(data[j*4+6]-data[j*4+2])*a;
   const behind=Math.max(0,-z-f.layout.L),wake=smooth(behind/1.8),swirl=(.01+wake*.16)*turbulence,angle=behind*4+this.elapsed*2+r0*6.283;
   x+=(r0-.5)*.028+Math.sin(angle)*swirl;y+=(r1-.5)*.022+Math.cos(angle*.85+r2)*swirl*(path.route==='under'?.35:1);
   y=Math.max(.018,y);this.positions[i*3]=x;this.positions[i*3+1]=y;this.positions[i*3+2]=z;
   this.sizes[i]=(.045+r2*.022+wake*.14)*(path.route==='under'?.65:1);this.stretch[i]=1+1.65*(1-wake);
   this.tangents[i*3]=data[j*4+4]-data[j*4];this.tangents[i*3+1]=data[j*4+5]-data[j*4+1];this.tangents[i*3+2]=data[j*4+6]-data[j*4+2];
   this.opacity[i]=(.19+r1*.13)*smooth(this.phase[i]*16)*smooth((1-this.phase[i])*9)*(1-wake*.38);
   const ratio=data[j*4+3];
   if(this.layer==='smoke'){this.colors[i*3]=.80;this.colors[i*3+1]=.88;this.colors[i*3+2]=.94;}
   else{const value=this.layer==='pressure'?(2.8-ratio*ratio)/2.8:(ratio-.5)/1.35,q=clamp(value,0,1);this.colors[i*3]=.18+.82*q;this.colors[i*3+1]=.78-.33*q;this.colors[i*3+2]=.98-.83*q;}
  }
 }
}

// A soft, irregular cross-section shared by CPU sprites and GPU point sprites.
export function smokeKernel(size=32){
 const alpha=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1,r=u*u+v*v;
  alpha[y*size+x]=Math.max(0,1-r)**2*(.73+.17*Math.sin(u*8+v*4)+.10*Math.cos(v*11-u*3));
 }
 return alpha;
}

export class SmokeCompositor{
 constructor(){this.kernelSize=32;this.kernel=smokeKernel(32);this.scratch=null;}
 draw(renderer,camera,pool,background){
  const count=pool.count,w=renderer.width,h=renderer.height,out=renderer.frame.data,depth=renderer.depth,view=camera.matrixWorldInverse.elements,projection=camera.projectionMatrix.elements,sx=projection[0]*w/2,sy=projection[5]*h/2;
  out.set(background);
  if(!this.scratch||this.scratch.length<pool.capacity*6){this.scratch=new Float32Array(pool.capacity*6);this.order=new Uint16Array(pool.capacity);this.compare=(a,b)=>this.scratch[b*6+2]-this.scratch[a*6+2];}
  for(let i=0;i<count;i++){
   const x=pool.positions[i*3],y=pool.positions[i*3+1],z=pool.positions[i*3+2],d=-(view[2]*x+view[6]*y+view[10]*z+view[14]),vx=view[0]*x+view[4]*y+view[8]*z+view[12],vy=view[1]*x+view[5]*y+view[9]*z+view[13];
   this.scratch[i*6]=vx*sx/d+w/2;this.scratch[i*6+1]=h/2-vy*sy/d;this.scratch[i*6+2]=d;this.scratch[i*6+3]=pool.sizes[i]*sy/d;
   const tx=pool.tangents[i*3],ty=pool.tangents[i*3+1],tz=pool.tangents[i*3+2],dd=-(view[2]*tx+view[6]*ty+view[10]*tz),dx=((view[0]*tx+view[4]*ty+view[8]*tz)*d-vx*dd)*sx,dy=-((view[1]*tx+view[5]*ty+view[9]*tz)*d-vy*dd)*sy,length=Math.hypot(dx,dy);
   this.scratch[i*6+4]=length>1e-6?dx/length:1;this.scratch[i*6+5]=length>1e-6?dy/length:0;this.order[i]=i;
  }
  const order=this.order.subarray(0,count);order.sort(this.compare);
  for(const i of order){
   const cx=this.scratch[i*6],cy=this.scratch[i*6+1],d=this.scratch[i*6+2],r=Math.min(80,this.scratch[i*6+3]),cs=this.scratch[i*6+4],sn=this.scratch[i*6+5],stretch=pool.stretch[i],rx=r*Math.sqrt(stretch*stretch*cs*cs+sn*sn),ry=r*Math.sqrt(stretch*stretch*sn*sn+cs*cs);
   if(d<camera.near||d>camera.far||r<.3||cx+rx<0||cy+ry<0||cx-rx>=w||cy-ry>=h)continue;
   const opacity=Math.min(.8,pool.opacity[i]*1.8),red=pool.colors[i*3]*255,green=pool.colors[i*3+1]*255,blue=pool.colors[i*3+2]*255;
   const minX=Math.max(0,Math.floor(cx-rx)),maxX=Math.min(w-1,Math.ceil(cx+rx)),minY=Math.max(0,Math.floor(cy-ry)),maxY=Math.min(h-1,Math.ceil(cy+ry));
   const along=16/(r*stretch),across=16/r;
   for(let py=minY;py<=maxY;py++)for(let px=minX;px<=maxX;px++){
    const pixel=py*w+px;if(depth[pixel]<d)continue;const dx=px+.5-cx,dy=py+.5-cy;
    const kx=Math.floor(16+(dx*cs+dy*sn)*along),ky=Math.floor(16+(-dx*sn+dy*cs)*across);if(kx<0||kx>=32||ky<0||ky>=32)continue;
    const a=this.kernel[ky*32+kx]*opacity;if(a<.003)continue;const at=pixel*4;out[at]+=(red-out[at])*a;out[at+1]+=(green-out[at+1])*a;out[at+2]+=(blue-out[at+2])*a;
   }
  }
  renderer.ctx.putImageData(renderer.frame,0,0);
 }
}
