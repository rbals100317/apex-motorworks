import * as THREE from 'three';
const SRGB=new Float32Array(4097);
for(let i=0;i<SRGB.length;i++){const v=i/4096;SRGB[i]=(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255;}
const displayColor=v=>{const x=Math.max(0,Math.min(1,v))*4096,i=Math.floor(x);return i>=4096?255:SRGB[i]+(SRGB[i+1]-SRGB[i])*(x-i);};
// CPU fallback with a depth buffer and interpolated vertex lighting. It uses
// the same meshes as WebGL and correctly occludes internal parts behind panels.
export class SoftwareRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});this.shadowMap={enabled:false,mapSize:{set(){}}};this.isSoftware=true;this.ratio=1;this.toneMappingExposure=1;this.geometryCache=new WeakMap();this.occlusionCulling=true;this.info={render:{calls:0,triangles:0,occluded:0}};this.setSize(800,600);}
 setPixelRatio(){}
 setSize(w,h){const factor=Math.min(1,760/w),width=Math.max(1,Math.round(w*factor)),height=Math.max(1,Math.round(h*factor));if(width===this.width&&height===this.height)return;this.width=width;this.height=height;this.domElement.width=width;this.domElement.height=height;this.frame=this.ctx.createImageData(width,height);this.depth=new Float32Array(width*height);}
 render(scene,camera){
  const w=this.width,h=this.height,data=this.frame.data,depth=this.depth,cache=this.geometryCache,info=this.info.render;info.calls=info.triangles=info.occluded=0;depth.fill(Infinity);
  const tileSize=12,tilesX=Math.ceil(w/tileSize),tilesY=Math.ceil(h/tileSize);if(this.tileDepth?.length!==tilesX*tilesY)this.tileDepth=new Float32Array(tilesX*tilesY);const tileDepth=this.tileDepth;let occlusionReady=false;
  const bg=scene.background?.clone()||new THREE.Color('#202a30');bg.convertLinearToSRGB();const br=bg.r*255,bgG=bg.g*255,bb=bg.b*255;
  for(let i=0;i<w*h;i++){data[i*4]=br;data[i*4+1]=bgG;data[i*4+2]=bb;data[i*4+3]=255;}
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  const view=camera.matrixWorldInverse,proj=camera.projectionMatrix.elements,sx=proj[0]*w/2,sy=proj[5]*h/2,far=scene.fog?.far||2000,near=camera.near||.1;
  const sun=new THREE.Vector3(.45,.8,.55).normalize().transformDirection(view),rim=new THREE.Vector3(-.6,.4,-.7).normalize().transformDirection(view),mv=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),world=new THREE.Matrix4(),instance=new THREE.Matrix4(),transparent=[],particles=[];
  const colors=new Map(),normal=new THREE.Vector3(),vdir=new THREE.Vector3(),half=new THREE.Vector3();
  function materialData(mat){if(colors.has(mat.uuid))return colors.get(mat.uuid);const color=mat.color?.clone()||new THREE.Color('#888888');if(mat.map&&!mat.map.userData.effectTexture)color.multiplyScalar(.34);const e=mat.emissive?.clone().multiplyScalar(Math.min(1.5,mat.emissiveIntensity||0))||new THREE.Color(0);const out={color,e,rough:mat.roughness??.7,metal:mat.metalness||0,basic:mat.isMeshBasicMaterial};colors.set(mat.uuid,out);return out;}
  const transform=(x,y,z,a)=>[a[0]*x+a[4]*y+a[8]*z+a[12],a[1]*x+a[5]*y+a[9]*z+a[13],a[2]*x+a[6]*y+a[10]*z+a[14]];
  // A tile is an occluder only when EVERY pixel has an opaque depth. Testing
  // the nearest corner of the whole bounding box makes rejection conservative.
  function occluded(geo,a){
   if(!occlusionReady)return false;if(!geo.boundingBox)geo.computeBoundingBox();const box=geo.boundingBox;
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,nearest=Infinity;
   for(let i=0;i<8;i++){const x=i&1?box.max.x:box.min.x,y=i&2?box.max.y:box.min.y,z=i&4?box.max.z:box.min.z,px=a[0]*x+a[4]*y+a[8]*z+a[12],py=a[1]*x+a[5]*y+a[9]*z+a[13],d=-(a[2]*x+a[6]*y+a[10]*z+a[14]);if(d<=near)return false;nearest=Math.min(nearest,d);const sxp=w/2+px/d*sx,syp=h/2-py/d*sy;x0=Math.min(x0,sxp);x1=Math.max(x1,sxp);y0=Math.min(y0,syp);y1=Math.max(y1,syp);}
   const left=Math.max(0,Math.floor(x0/tileSize)),right=Math.min(tilesX-1,Math.floor(x1/tileSize)),top=Math.max(0,Math.floor(y0/tileSize)),bottom=Math.min(tilesY-1,Math.floor(y1/tileSize));if(left>right||top>bottom)return false;
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(tileDepth[y*tilesX+x]+.0001>=nearest)return false;return true;
  }
  function lit(out,offset,x,y,z,nx,ny,nz,mat,q,cr=1,cg=1,cb=1){normal.set(nx,ny,nz).normalize();vdir.set(-x,-y,-z).normalize();if(normal.dot(vdir)<0)normal.negate();const nd=Math.max(0,normal.dot(sun)),nr=Math.max(0,normal.dot(rim)),up=normal.y*.5+.5;
   half.copy(sun).add(vdir).normalize();const spec=q.basic?0:Math.pow(Math.max(0,normal.dot(half)),8+85*(1-q.rough))*(.12+q.metal*.58+(mat.clearcoat||0)*.25),ambient=q.basic?1:(.31+up*.17+nd*.55+nr*.15)*(scene.userData.softwareLight||1);
   const fresnel=Math.pow(1-Math.max(0,normal.dot(vdir)),3)*q.metal*.1;
   let r=q.color.r*cr*ambient+spec+fresnel+q.e.r,g=q.color.g*cg*ambient+spec+fresnel+q.e.g,b=q.color.b*cb*ambient+spec+fresnel+q.e.b;
   if(scene.fog){const f=Math.min(1,Math.max(0,(-z-scene.fog.near)/(far-scene.fog.near)));r=r*(1-f)+scene.fog.color.r*f;g=g*(1-f)+scene.fog.color.g*f;b=b*(1-f)+scene.fog.color.b*f;}
   out[offset]=x;out[offset+1]=y;out[offset+2]=z;out[offset+3]=displayColor(r);out[offset+4]=displayColor(g);out[offset+5]=displayColor(b);
  }
  function project(v,out=new Float64Array(6),offset=0){const iz=1/-v[offset+2];out[offset]=w/2+v[offset]*iz*sx;out[offset+1]=h/2-v[offset+1]*iz*sy;out[offset+2]=iz;out[offset+3]=v[offset+3];out[offset+4]=v[offset+4];out[offset+5]=v[offset+5];return out;}
  function clipped(a,b,c){const p=[a,b,c],out=[];for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3],ai=a[2]<-near,bi=b[2]<-near;if(ai)out.push(a);if(ai!==bi){const t=(-near-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
  function raster(a,b,c,alpha=1,wire=false,ai=0,bi=0,ci=0){
   const ax=a[ai],ay=a[ai+1],az=a[ai+2],ar=a[ai+3],ag=a[ai+4],ab=a[ai+5],bx=b[bi],by=b[bi+1],bz=b[bi+2],br=b[bi+3],bg=b[bi+4],bb=b[bi+5],cx=c[ci],cy=c[ci+1],cz=c[ci+2],cr=c[ci+3],cg=c[ci+4],cb=c[ci+5];
   const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(area)<.05)return;
   const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));if(x1<x0||y1<y0)return;
   const inv=1/area,dx0=(by-cy)*inv,dy0=(cx-bx)*inv,dx1=(cy-ay)*inv,dy1=(ax-cx)*inv;
   const first0=((bx-(x0+.5))*(cy-(y0+.5))-(by-(y0+.5))*(cx-(x0+.5)))*inv;
   const first1=((cx-(x0+.5))*(ay-(y0+.5))-(cy-(y0+.5))*(ax-(x0+.5)))*inv;
   for(let y=y0,row0=first0,row1=first1;y<=y1;y++,row0+=dy0,row1+=dy1){let t0=row0,t1=row1,index=y*w+x0;for(let x=x0;x<=x1;x++,t0+=dx0,t1+=dx1,index++){
    const t2=1-t0-t1;if(t0<-.00001||t1<-.00001||t2<-.00001)continue;if(wire&&Math.min(t0,t1,t2)>.035)continue;
    const z=1/(t0*az+t1*bz+t2*cz);if(z>depth[index]+.00005)continue;
    const j=index*4,r=t0*ar+t1*br+t2*cr,g=t0*ag+t1*bg+t2*cg,bcol=t0*ab+t1*bb+t2*cb;
    if(alpha>=.999){depth[index]=z;data[j]=r;data[j+1]=g;data[j+2]=bcol;}else{data[j]=data[j]*(1-alpha)+r*alpha;data[j+1]=data[j+1]*(1-alpha)+g*alpha;data[j+2]=data[j+2]*(1-alpha)+bcol*alpha;}
   }}
  }
  function addMesh(o,wm){if(o.userData.skipSoftware)return;const geo=o.geometry,pos=geo.attributes.position;if(!pos)return;mv.multiplyMatrices(view,wm);normalMatrix.getNormalMatrix(mv);const a=mv.elements,nm=normalMatrix.elements;
   if(!geo.boundingSphere)geo.computeBoundingSphere();const bs=geo.boundingSphere,center=transform(bs.center.x,bs.center.y,bs.center.z,a),radius=bs.radius*wm.getMaxScaleOnAxis();
   if(center[2]-radius>-near||center[2]+radius<-far||Math.abs(center[0])*proj[0]>-center[2]+radius*Math.sqrt(1+proj[0]*proj[0])||Math.abs(center[1])*proj[5]>-center[2]+radius*Math.sqrt(1+proj[5]*proj[5])||radius/Math.max(1,-center[2])*sy<1)return;
   if(occluded(geo,a)){info.occluded++;return;}
   if(o.userData.effectParticle){if(center[2]>=-near)return;particles.push({x:w/2+center[0]/-center[2]*sx,y:h/2-center[1]/-center[2]*sy,z:-center[2],rx:Math.hypot(a[0],a[1],a[2])*sx/-center[2],ry:Math.hypot(a[4],a[5],a[6])*sy/-center[2],mat:o.material});return;}
   const mats=Array.isArray(o.material)?o.material:[o.material],normalAttr=geo.attributes.normal,colorAttr=geo.attributes.color,ix=geo.index?.array,count=ix?ix.length:pos.count,isSingle=mats.length===1;let gi=0;const singleData=isSingle?materialData(mats[0]):null;
   let buffers=cache.get(geo);if(!buffers||buffers.count!==pos.count){buffers={count:pos.count,verts:new Float32Array(pos.count*6),projected:new Float32Array(pos.count*6),stamps:new Uint32Array(pos.count),generation:0};cache.set(geo,buffers);}
   const {verts,projected,stamps}=buffers;let generation=++buffers.generation;if(generation>=0xffffffff){stamps.fill(0);generation=buffers.generation=1;}info.calls++;info.triangles+=count/3;
   function vertex(i,mat){if(isSingle&&stamps[i]===generation)return;const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),px=a[0]*x+a[4]*y+a[8]*z+a[12],py=a[1]*x+a[5]*y+a[9]*z+a[13],pz=a[2]*x+a[6]*y+a[10]*z+a[14],nx=normalAttr?.getX(i)||0,ny=normalAttr?.getY(i)||0,nz=normalAttr?.getZ(i)||0,vc=mat.vertexColors&&colorAttr;
    lit(verts,i*6,px,py,pz,nm[0]*nx+nm[3]*ny+nm[6]*nz,nm[1]*nx+nm[4]*ny+nm[7]*nz,nm[2]*nx+nm[5]*ny+nm[8]*nz,mat,singleData||materialData(mat),vc?colorAttr.getX(i):1,vc?colorAttr.getY(i):1,vc?colorAttr.getZ(i):1);project(verts,projected,i*6);stamps[i]=generation;
   }
   for(let j=0;j<count;j+=3){while(geo.groups[gi]&&j>=geo.groups[gi].start+geo.groups[gi].count)gi++;const mat=mats[geo.groups[gi]?.materialIndex||0]||mats[0];if(!mat||mat.visible===false)continue;
    const ia=ix?ix[j]:j,ib=ix?ix[j+1]:j+1,ic=ix?ix[j+2]:j+2;vertex(ia,mat);vertex(ib,mat);vertex(ic,mat);const ai=ia*6,bi=ib*6,ci=ic*6,za=verts[ai+2],zb=verts[bi+2],zc=verts[ci+2],z=-(za+zb+zc)/3;if(z>far)continue;
    if(za<-near&&zb<-near&&zc<-near){if(mat.transparent){transparent.push({a:projected.slice(ai,ai+6),b:projected.slice(bi,bi+6),c:projected.slice(ci,ci+6),alpha:mat.opacity,z,wire:mat.wireframe});}else raster(projected,projected,projected,1,mat.wireframe,ai,bi,ci);continue;}
    const polygon=clipped(verts.slice(ai,ai+6),verts.slice(bi,bi+6),verts.slice(ci,ci+6));if(polygon.length<3)continue;
    const first=project(polygon[0]);for(let i=1;i<polygon.length-1;i++){const b=project(polygon[i]),c=project(polygon[i+1]);if(mat.transparent){transparent.push({a:first,b,c,alpha:mat.opacity,z,wire:mat.wireframe});}else raster(first,b,c,1,mat.wireframe);}
   }
  }
  const solid=[],rest=[];scene.traverseVisible(o=>{if(o.isMesh)(o.userData.occluder&&!Array.isArray(o.material)&&!o.material.transparent&&!o.material.wireframe?solid:rest).push(o);});
  const draw=o=>{if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);world.multiplyMatrices(o.matrixWorld,instance);addMesh(o,world);}}else addMesh(o,o.matrixWorld);};
  solid.forEach(draw);
  if(this.occlusionCulling&&solid.length){for(let ty=0;ty<tilesY;ty++)for(let tx=0;tx<tilesX;tx++){let max=0;for(let y=ty*tileSize;y<Math.min(h,(ty+1)*tileSize)&&max!==Infinity;y++)for(let x=tx*tileSize;x<Math.min(w,(tx+1)*tileSize);x++){max=Math.max(max,depth[y*w+x]);if(max===Infinity)break;}tileDepth[ty*tilesX+tx]=max;}occlusionReady=true;}
  rest.forEach(draw);
  transparent.sort((a,b)=>b.z-a.z);for(const f of transparent)raster(f.a,f.b,f.c,f.alpha,f.wire);
  this.ctx.putImageData(this.frame,0,0);
  particles.sort((a,b)=>b.z-a.z);for(const p of particles){if(p.x<0||p.x>=w||p.y<0||p.y>=h||depth[Math.floor(p.y)*w+Math.floor(p.x)]<p.z)continue;const ctx=this.ctx;ctx.save();ctx.globalAlpha=p.mat.opacity;ctx.translate(p.x,p.y);ctx.scale(p.rx,p.ry);const gradient=ctx.createRadialGradient(0,0,0,0,0,1),color=p.mat.color.getStyle();gradient.addColorStop(0,color);gradient.addColorStop(.2,color);gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();}
 }
}
