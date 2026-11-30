import * as THREE from 'three';
// Deterministic procedural surfaces, available offline and in geometry tests.
export function carbonTexture(){const size=128,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const cell=(Math.floor(x/8)+Math.floor(y/8))%2;const weave=cell?Math.sin(x*Math.PI/4):Math.sin(y*Math.PI/4);const value=50+cell*16+weave*10,i=(y*size+x)*4;data[i]=value;data[i+1]=value+3;data[i+2]=value+5;data[i+3]=255;}const tex=new THREE.DataTexture(data,size,size);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(4,4);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;}
export function assignPlanarUV(geo){const p=geo.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i),p.getZ(i)+p.getY(i));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return geo;}
export function microTexture(){const size=64,data=new Uint8Array(size*size*4);let seed=31821;for(let i=0;i<size*size;i++){seed=(seed*1664525+1013904223)>>>0;const v=218+(seed%28);data.set([v,v,v,255],i*4);}const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(12,12);t.needsUpdate=true;return t;}

// Tangent-space surface detail stays in textures rather than extra geometry.
export function surfaceTextures(){
 const result={},size=128;
 for(const kind of ['weave','grain','brushed','flake']){
  const heights=new Float32Array(size*size),data=new Uint8Array(size*size*4);let seed=3751;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){seed=(seed*1664525+1013904223)>>>0;const noise=(seed&65535)/65535-.5,cell=(Math.floor(x/8)+Math.floor(y/8))%2;heights[y*size+x]=kind==='weave'?.5+.35*Math.cos((cell?x:y)*Math.PI/8)+noise*.018:kind==='brushed'?Math.sin(y*Math.PI*.5)*.13+noise*.035:kind==='grain'?noise*.13+Math.sin(x*.7)*Math.sin(y*.7)*.08:noise*.035;}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=heights[y*size+(x+1)%size]-heights[y*size+(x+size-1)%size],dy=heights[((y+1)%size)*size+x]-heights[((y+size-1)%size)*size+x],n=new THREE.Vector3(-dx,-dy,1).normalize(),i=(y*size+x)*4;data[i]=(n.x*.5+.5)*255;data[i+1]=(n.y*.5+.5)*255;data[i+2]=(n.z*.5+.5)*255;data[i+3]=255;}
  const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='weave'?4:kind==='brushed'?8:12,kind==='weave'?4:kind==='brushed'?8:12);t.needsUpdate=true;result[kind]=t;
 }
 return result;
}
