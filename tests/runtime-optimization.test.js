import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FrameLoop} from '../src/frame-loop.js';
import {WindRenderCache} from '../src/wind-render-cache.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {VehicleScene} from '../src/scene.js';

function clock(){
 const queue=new Map();let id=0;return{queue,request:fn=>{queue.set(++id,fn);return id;},cancel:id=>queue.delete(id),flush:now=>{const entries=[...queue];queue.clear();for(const [,fn]of entries)fn(now);}};
}
test('idle scheduler coalesces edits, drains camera damping, sleeps and resumes without a physics jump',()=>{
 const c=clock(),times=[];let moving=false,damping=0;
 const loop=new FrameLoop((now,dt)=>{times.push(dt);if(damping-->0)loop.wake();return moving;},c);
 for(let i=0;i<100;i++)loop.wake();assert.equal(c.queue.size,1);c.flush(100);assert.equal(c.queue.size,0);
 // A whole minute of idle produces no callbacks; waking starts with dt zero.
 loop.wake();c.flush(60100);assert.deepEqual(times,[0,0]);assert.equal(c.queue.size,0);
 damping=3;loop.wake();for(let i=0;i<4;i++)c.flush(60200+i*16);assert.equal(c.queue.size,0);
 moving=true;loop.wake();c.flush(60300);c.flush(60316);assert.equal(c.queue.size,1);assert.equal(times.at(-1),.016);
 loop.stop();assert.equal(c.queue.size,0);loop.wake();c.flush(120000);assert.equal(times.at(-1),0);
 moving=false;c.flush(120016);assert.equal(c.queue.size,0);
});
test('browser frame callbacks keep their native receiver',()=>{
 const before={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 try{
  globalThis.requestAnimationFrame=function(){assert.equal(this,undefined);return 7;};globalThis.cancelAnimationFrame=function(id){assert.equal(this,undefined);assert.equal(id,7);};
  const loop=new FrameLoop(()=>false);loop.wake();loop.stop();
 }finally{for(const [key,value]of Object.entries(before))if(value===undefined)delete globalThis[key];else globalThis[key]=value;}
});
test('pausing a sleeping or hidden drive silences audio without waiting for another frame',()=>{
 const scene=Object.create(VehicleScene.prototype),audio=[];let wakes=0;
 Object.assign(scene,{mode:'drive',s:{rpm:6000},config:{sound:true},audio:{update:(s,c,playing)=>audio.push(playing)},loop:{wake:()=>wakes++},onEvent(){},keys:{KeyW:true}});
 scene.pauseWhenHidden();assert(scene.paused);assert.deepEqual(scene.keys,{});assert.deepEqual(audio,[false]);assert.equal(wakes,1);
 scene.paused=false;assert.equal(wakes,2);assert.equal(scene.paused,false);
});

test('GPU wind cache redraws solids only when needed, keeps depth/HDR size and restores render state',()=>{
 const solid=new THREE.Scene(),smoke=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),calls=[];
 const renderer={capabilities:{maxSamples:4},autoClear:true,target:null,size:new THREE.Vector2(800,400),getDrawingBufferSize(out){return out.copy(this.size);},getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},render(scene,view){calls.push({scene,view,target:this.target,clear:this.autoClear});}};
 const cache=new WindRenderCache(renderer);cache.resize(renderer);assert.equal(cache.target.width,800);assert.equal(cache.target.texture.type,THREE.HalfFloatType);assert.equal(cache.target.samples,4);assert(cache.target.depthTexture);
 assert(cache.render(renderer,solid,camera,smoke,false));
 for(let i=0;i<30;i++)assert.equal(cache.render(renderer,solid,camera,smoke,false),false);
 assert.equal(calls.filter(x=>x.scene===solid).length,1);assert.equal(calls.filter(x=>x.scene===smoke).length,31);
 assert(calls.filter(x=>x.scene===smoke).every(x=>!x.clear&&x.view===camera));assert(calls.filter(x=>x.scene===solid).every(x=>x.target===cache.target&&x.clear));
 assert(cache.render(renderer,solid,camera,smoke,true));renderer.size.set(1200,600);cache.resize(renderer);assert.equal(cache.target.height,600);assert(cache.render(renderer,solid,camera,smoke,false));
 assert.equal(renderer.target,null);assert(renderer.autoClear);
 renderer.render=()=>{throw new Error('lost context');};assert.throws(()=>cache.render(renderer,solid,camera,smoke,true));assert.equal(renderer.target,null);assert(renderer.autoClear);
 let disposed=0;for(const obj of [cache.target,cache.quad.geometry,cache.quad.material])obj.addEventListener('dispose',()=>disposed++);cache.dispose();assert.equal(disposed,3);
});

test('transparent face storage is reused without leaking old instances, colors or depth order',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
 try{
  const r=new SoftwareRenderer();r.setSize(96,96);const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,50);camera.position.z=5;camera.lookAt(0,0,0);scene.background=new THREE.Color('black');
  const geometry=new THREE.PlaneGeometry(2,2),red=new THREE.MeshBasicMaterial({color:'red',transparent:true,opacity:.5}),blue=red.clone();blue.color.set('blue');
  const a=new THREE.Mesh(geometry,red),b=new THREE.Mesh(geometry,blue);a.position.z=1;scene.add(a,b);r.render(scene,camera);
  const at=(48*96+48)*4,pool=r.transparentPool.slice(),storage=pool.map(x=>x.vertices);assert(r.frame.data[at]>r.frame.data[at+2]);
  b.position.z=2;r.render(scene,camera);assert(r.frame.data[at+2]>r.frame.data[at]);assert.deepEqual(r.transparentPool,pool);assert(r.transparentPool.every((x,i)=>x.vertices===storage[i]));
  scene.clear();r.render(scene,camera);assert.equal(r.frame.data[at],0);assert.equal(r.frame.data[at+2],0);assert.equal(r.transparent.length,0);
  geometry.dispose();red.dispose();blue.dispose();
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
