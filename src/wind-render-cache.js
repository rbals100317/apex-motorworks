import * as THREE from 'three';

// Cache the stationary, full-detail car in HDR plus its resolved depth. Smoke
// keeps the same camera and tests this depth in its shader, so a cached frame
// never makes particles show through an opaque panel.
export class WindRenderCache{
 constructor(renderer){
  this.target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true,samples:Math.min(4,renderer.capabilities.maxSamples)});
  this.target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:this.target.texture,depthTest:false,depthWrite:false}));
  this.quad.frustumCulled=false;this.scene.add(this.quad);this.size=new THREE.Vector2();this.valid=false;
 }
 resize(renderer){
  renderer.getDrawingBufferSize(this.size);const {x,y}=this.size;
  if(this.target.width===x&&this.target.height===y)return;
  this.target.setSize(x,y);this.valid=false;
 }
 render(renderer,scene,camera,smokeScene,dirty){
  const previous=renderer.getRenderTarget(),autoClear=renderer.autoClear,refresh=dirty||!this.valid;
  try{
   renderer.autoClear=true;
   if(refresh){renderer.setRenderTarget(this.target);renderer.render(scene,camera);this.valid=true;}
   renderer.setRenderTarget(previous);renderer.render(this.scene,this.camera);
   renderer.autoClear=false;renderer.render(smokeScene,camera);
  }finally{renderer.autoClear=autoClear;renderer.setRenderTarget(previous);}
  return refresh;
 }
 dispose(){this.target.dispose();this.quad.geometry.dispose();this.quad.material.dispose();this.scene.clear();}
}
