import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
import {bodySection} from '../src/aerodynamics.js';
import {smokeField,SmokePool,SmokeCompositor} from '../src/wind-smoke.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {WindStage} from '../src/wind-stage.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});

test('3D smoke stays outside the shared body envelope and central underfloor jets avoid tyres',()=>{
 for(const base of BASE_BUILDS)for(const yaw of [-20,0,20]){
  const c=config(base.config),field=smokeField(c,{yaw}),l=field.layout,section=bodySection(c).points;
  for(const {data,route}of field.paths)for(let j=0;j<field.steps;j++){
   const x=data[j*4],y=data[j*4+1],z=data[j*4+2];assert(Number.isFinite(x+y+z+data[j*4+3]));assert(y>0);
   if(Math.abs(z)>l.L)continue;
   if(route==='side')assert(Math.abs(x)>l.width(z)+.1,base.id+' flank');
   if(route==='under'){assert(y<l.floor,base.id+' tray');assert(Math.abs(x)<l.wheelX-l.tireWidth*.55,base.id+' tyre');}
   if(route==='roof'){const at=(l.L-z)/(l.L*2)*100,a=Math.floor(at),f=at-a,top=section[a][1]+((section[Math.min(100,a+1)][1])-section[a][1])*f;assert(y>top+.07,base.id+' roof');}
  }
 }
 const a=smokeField(DEFAULT,{yaw:0}),b=smokeField(DEFAULT,{yaw:20});assert.notDeepEqual(a.paths[3].data,b.paths[3].data);
 for(const mode of ['center','underbody']){const f=smokeField(DEFAULT,{emitter:mode});assert(f.paths.length<a.paths.length);assert(f.paths.every(p=>p.route===(mode==='center'?'roof':'under')));}
});

test('smoke pool is deterministic, bounded, reuses typed buffers and clamps resumed frame time',()=>{
 const field=smokeField(DEFAULT),a=new SmokePool(field,900),b=new SmokePool(field,900),buffers=[a.positions,a.colors,a.sizes,a.opacity,a.phase,a.random];
 for(let i=0;i<120;i++){a.step(1/30);b.step(1/30);}assert.deepEqual(a.positions,b.positions);
 const paused=a.positions.slice();a.step(0);assert.deepEqual(a.positions,paused);
 a.step(3);b.step(.08);assert.deepEqual(a.positions,b.positions,'resume cannot jump across the model');
 a.speed=20;b.speed=300;a.step(.03);b.step(.03);assert.notDeepEqual(a.positions,b.positions);
 for(let i=0;i<1000;i++){a.density=i%2?.15:1;a.layer=i%3?'smoke':'pressure';a.turbulence=i%2;a.step(.033);assert(a.count<=900&&a.count>0);}
 for(const [i,buffer]of [a.positions,a.colors,a.sizes,a.opacity,a.phase,a.random].entries())assert.equal(buffer,buffers[i]);
 for(const value of a.positions)assert(Number.isFinite(value));assert(a.phase.every(x=>x>=0&&x<1));assert(a.opacity.every(x=>x>=0&&x<=1));
 const ref=a.positions;a.setField(smokeField(config({body:'suv'}),{emitter:'underbody'}));assert.equal(a.positions,ref);
});

function mockDocument(){const d=new EventTarget();d.hidden=false;d.createElement=()=>{const canvas=new EventTarget();Object.assign(canvas,{style:{},clientWidth:240,clientHeight:160,setAttribute(){},getRootNode:()=>d,remove(){this.removed=true;},getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});return canvas;};return d;}
test('CPU smoke blends against cached opaque depth, leaves the solid cache intact and reuses scratch buffers',()=>{
 const previous=globalThis.document;globalThis.document=mockDocument();
 try{
  const r=new SoftwareRenderer();r.setSize(80,80);const s=new THREE.Scene();s.background=new THREE.Color('black');const wall=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({color:'#552200'}));s.add(wall);
  const c=new THREE.PerspectiveCamera(45,1,.1,20);c.position.z=5;c.lookAt(0,0,0);r.render(s,c);const background=r.frame.data.slice(),copy=background.slice(),depth=r.depth.slice();
  const pool=new SmokePool(smokeField(DEFAULT),1);pool.count=1;pool.positions.set([0,0,-1]);pool.sizes[0]=.6;pool.opacity[0]=.6;pool.colors.set([1,1,1]);const composite=new SmokeCompositor();composite.draw(r,c,pool,background);assert.deepEqual(r.frame.data,background,'smoke behind the panel is hidden');
  pool.positions[2]=1;composite.draw(r,c,pool,background);assert(r.frame.data[(40*80+40)*4]>background[(40*80+40)*4]+50,'foreground smoke must remain visible');assert.deepEqual(background,copy);assert.deepEqual(r.depth,depth);const scratch=composite.scratch;composite.draw(r,c,pool,background);assert.equal(composite.scratch,scratch);
  pool.positions[2]=8;composite.draw(r,c,pool,background);assert.deepEqual(r.frame.data,background,'behind-camera smoke is clipped');wall.geometry.dispose();wall.material.dispose();
 }finally{globalThis.document=previous;}
});

test('wind stage caches the full car, updates live wing geometry and releases animation, controls and owned render resources on close',()=>{
 const names=['document','devicePixelRatio','ResizeObserver','requestAnimationFrame','cancelAnimationFrame'],previous=Object.fromEntries(names.map(k=>[k,globalThis[k]])),queue=new Map();let id=0,observer;
 globalThis.document=mockDocument();globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;observer=this;}observe(){}disconnect(){this.disconnected=true;}};
 globalThis.requestAnimationFrame=fn=>{queue.set(++id,fn);return id;};globalThis.cancelAnimationFrame=id=>queue.delete(id);
 const container={clientWidth:240,clientHeight:160,isConnected:true,appendChild(c){this.canvas=c;}},flush=t=>{const entries=[...queue];queue.clear();for(const [,fn]of entries)fn(t);};let stage;
 try{
  stage=new WindStage(container,config(BASE_BUILDS[0].config),{software:true});flush(100);const car=stage.car,positions=stage.pool.positions;assert.equal(stage.stats.solidFrames,1);
  for(let i=1;i<=8;i++)flush(100+i*35);assert.equal(stage.stats.solidFrames,1);assert.equal(stage.stats.smokeFrames,9);assert.equal(stage.pool.positions,positions);
  stage.setPlaying(false);flush(500);assert.equal(queue.size,0);stage.setView('top');flush(550);assert.equal(stage.stats.solidFrames,2);assert.equal(queue.size,0);
  stage.setConfig({...stage.config,wingAngle:23});flush(600);assert.equal(stage.car,car);assert.equal(stage.stats.solidFrames,3);
  stage.setConfig({...stage.config,splitter:21});flush(650);assert.notEqual(stage.car,car);assert.equal(stage.stats.solidFrames,4);
  stage.setPlaying(true);flush(700);document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(queue.size,0);document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(queue.size,1);
  const geo=stage.car.children.find(g=>g.children.some(x=>x.geometry))?.children.find(x=>x.geometry)?.geometry;let disposed=0;geo?.addEventListener('dispose',()=>disposed++);
  stage.dispose();assert.equal(queue.size,0);assert(observer.disconnected);assert(container.canvas.removed);assert(stage.stopped);assert(disposed>0);stage.dispose();assert.equal(disposed,1);
 }finally{stage?.dispose();for(const k of names)if(previous[k]===undefined)delete globalThis[k];else globalThis[k]=previous[k];}
});
