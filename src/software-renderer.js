import * as THREE from 'three';
// CPU fallback with a depth buffer and interpolated vertex lighting. It uses
// the same meshes as WebGL and correctly occludes internal parts behind panels.
export class SoftwareRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});this.shadowMap={enabled:false,mapSize:{set(){}}};this.isSoftware=true;this.ratio=1;this.toneMappingExposure=1;this.setSize(800,600);}
 setPixelRatio(){}
 setSize(w,h){const factor=Math.min(1,760/w);this.width=Math.round(w*factor);this.height=Math.round(h*factor);this.domElement.width=this.width;this.domElement.height=this.height;this.frame=this.ctx.createImageData(this.width,this.height);this.depth=new Float32Array(this.width*this.height);}
 render(scene,camera){
  const w=this.width,h=this.height,data=this.frame.data,depth=this.depth;depth.fill(Infinity);
  const bg=scene.background?.clone()||new THREE.Color('#202a30');bg.convertLinearToSRGB();const br=bg.r*255,bgG=bg.g*255,bb=bg.b*255;
  for(let i=0;i<w*h;i++){data[i*4]=br;data[i*4+1]=bgG;data[i*4+2]=bb;data[i*4+3]=255;}
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  const view=camera.matrixWorldInverse,proj=camera.projectionMatrix.elements,sx=proj[0]*w/2,sy=proj[5]*h/2,far=scene.fog?.far||2000,near=camera.near||.1;
  const sun=new THREE.Vector3(.45,.8,.55).normalize().transformDirection(view),rim=new THREE.Vector3(-.6,.4,-.7).normalize().transformDirection(view),mv=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),world=new THREE.Matrix4(),instance=new THREE.Matrix4(),transparent=[],particles=[];
  const colors=new Map(),normal=new THREE.Vector3(),vdir=new THREE.Vector3(),half=new THREE.Vector3();
  const linear=v=>v<=.0031308?v*12.92:1.055*Math.pow(Math.max(0,v),1/2.4)-.055;
  function materialData(mat){if(colors.has(mat.uuid))return colors.get(mat.uuid);const color=mat.color?.clone()||new THREE.Color('#888888');if(mat.map&&!mat.map.userData.effectTexture)color.multiplyScalar(.34);const e=mat.emissive?.clone().multiplyScalar(Math.min(1.5,mat.emissiveIntensity||0))||new THREE.Color(0);const out={color,e,rough:mat.roughness??.7,metal:mat.metalness||0,basic:mat.isMeshBasicMaterial};colors.set(mat.uuid,out);return out;}
  const transform=(x,y,z,a)=>[a[0]*x+a[4]*y+a[8]*z+a[12],a[1]*x+a[5]*y+a[9]*z+a[13],a[2]*x+a[6]*y+a[10]*z+a[14]];
  function lit(x,y,z,nx,ny,nz,mat,vc){const q=materialData(mat);normal.set(nx,ny,nz).normalize();vdir.set(-x,-y,-z).normalize();if(normal.dot(vdir)<0)normal.negate();const nd=Math.max(0,normal.dot(sun)),nr=Math.max(0,normal.dot(rim)),up=normal.y*.5+.5;
   half.copy(sun).add(vdir).normalize();const spec=q.basic?0:Math.pow(Math.max(0,normal.dot(half)),8+85*(1-q.rough))*(.12+q.metal*.58+(mat.clearcoat||0)*.25),ambient=q.basic?1:(.31+up*.17+nd*.55+nr*.15)*(scene.userData.softwareLight||1);
   const fresnel=Math.pow(1-Math.max(0,normal.dot(vdir)),3)*q.metal*.1;
   let r=q.color.r*(vc?.[0]??1)*ambient+spec+fresnel+q.e.r,g=q.color.g*(vc?.[1]??1)*ambient+spec+fresnel+q.e.g,b=q.color.b*(vc?.[2]??1)*ambient+spec+fresnel+q.e.b;
   if(scene.fog){const f=Math.min(1,Math.max(0,(-z-scene.fog.near)/(far-scene.fog.near)));r=r*(1-f)+scene.fog.color.r*f;g=g*(1-f)+scene.fog.color.g*f;b=b*(1-f)+scene.fog.color.b*f;}
   return[Math.min(255,linear(r)*255),Math.min(255,linear(g)*255),Math.min(255,linear(b)*255)];
  }
  function project(v){const iz=1/-v[2];return[w/2+v[0]*iz*sx,h/2-v[1]*iz*sy,iz,v[3],v[4],v[5]];}
  function clipped(a,b,c){const p=[a,b,c],out=[];for(let i=0;i<3;i++){const a=p[i],b=p[(i+1)%3],ai=a[2]<-near,bi=b[2]<-near;if(ai)out.push(a);if(ai!==bi){const t=(-near-a[2])/(b[2]-a[2]);out.push(a.map((v,j)=>v+(b[j]-v)*t));}}return out;}
  function raster(a,b,c,alpha=1,wire=false){
   const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.05)return;
   const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));if(x1<x0||y1<y0)return;
   const inv=1/area,dx0=(b[1]-c[1])*inv,dy0=(c[0]-b[0])*inv,dx1=(c[1]-a[1])*inv,dy1=(a[0]-c[0])*inv;
   const first0=((b[0]-(x0+.5))*(c[1]-(y0+.5))-(b[1]-(y0+.5))*(c[0]-(x0+.5)))*inv;
   const first1=((c[0]-(x0+.5))*(a[1]-(y0+.5))-(c[1]-(y0+.5))*(a[0]-(x0+.5)))*inv;
   for(let y=y0,row0=first0,row1=first1;y<=y1;y++,row0+=dy0,row1+=dy1){let t0=row0,t1=row1,index=y*w+x0;for(let x=x0;x<=x1;x++,t0+=dx0,t1+=dx1,index++){
    const t2=1-t0-t1;if(t0<-.00001||t1<-.00001||t2<-.00001)continue;if(wire&&Math.min(t0,t1,t2)>.035)continue;
    const z=1/(t0*a[2]+t1*b[2]+t2*c[2]);if(z>depth[index]+.00005)continue;
    const j=index*4,r=t0*a[3]+t1*b[3]+t2*c[3],g=t0*a[4]+t1*b[4]+t2*c[4],bcol=t0*a[5]+t1*b[5]+t2*c[5];
    if(alpha>=.999){depth[index]=z;data[j]=r;data[j+1]=g;data[j+2]=bcol;}else{data[j]=data[j]*(1-alpha)+r*alpha;data[j+1]=data[j+1]*(1-alpha)+g*alpha;data[j+2]=data[j+2]*(1-alpha)+bcol*alpha;}
   }}
  }
  function addMesh(o,wm){if(o.userData.skipSoftware)return;const geo=o.geometry,pos=geo.attributes.position;if(!pos)return;mv.multiplyMatrices(view,wm);normalMatrix.getNormalMatrix(mv);const a=mv.elements,nm=normalMatrix.elements;
   if(!geo.boundingSphere)geo.computeBoundingSphere();const bs=geo.boundingSphere,center=transform(bs.center.x,bs.center.y,bs.center.z,a),radius=bs.radius*Math.max(o.scale.x,o.scale.y,o.scale.z);
   if(center[2]-radius>-near||center[2]+radius<-far||Math.abs(center[0])>Math.max(10,-center[2])*camera.aspect+radius*2||radius/Math.max(1,-center[2])*sy<1)return;
   if(o.userData.effectParticle){if(center[2]>=-near)return;particles.push({x:w/2+center[0]/-center[2]*sx,y:h/2-center[1]/-center[2]*sy,z:-center[2],rx:Math.hypot(a[0],a[1],a[2])*sx/-center[2],ry:Math.hypot(a[4],a[5],a[6])*sy/-center[2],mat:o.material});return;}
   const mats=Array.isArray(o.material)?o.material:[o.material],normalAttr=geo.attributes.normal,colorAttr=geo.attributes.color,ix=geo.index?.array,count=ix?ix.length:pos.count,verts=new Array(pos.count),isSingle=mats.length===1;let gi=0;
   function vertex(i,mat){if(isSingle&&verts[i])return verts[i];const p=transform(pos.getX(i),pos.getY(i),pos.getZ(i),a),nx=normalAttr?.getX(i)||0,ny=normalAttr?.getY(i)||0,nz=normalAttr?.getZ(i)||0;const normalX=nm[0]*nx+nm[3]*ny+nm[6]*nz,normalY=nm[1]*nx+nm[4]*ny+nm[7]*nz,normalZ=nm[2]*nx+nm[5]*ny+nm[8]*nz;const col=lit(...p,normalX,normalY,normalZ,mat,mat.vertexColors&&colorAttr?[colorAttr.getX(i),colorAttr.getY(i),colorAttr.getZ(i)]:null),v=[...p,...col];if(isSingle)verts[i]=v;return v;}
   for(let j=0;j<count;j+=3){while(geo.groups[gi]&&j>=geo.groups[gi].start+geo.groups[gi].count)gi++;const mat=mats[geo.groups[gi]?.materialIndex||0]||mats[0];if(!mat||mat.visible===false)continue;
    const aa=vertex(ix?ix[j]:j,mat),bb=vertex(ix?ix[j+1]:j+1,mat),cc=vertex(ix?ix[j+2]:j+2,mat),z=-(aa[2]+bb[2]+cc[2])/3;if(z>far)continue;
    // CPU can cull back faces of opaque solids, but custom two-sided surfaces remain valid.
    const polygon=aa[2]<-near&&bb[2]<-near&&cc[2]<-near?[aa,bb,cc]:clipped(aa,bb,cc);if(polygon.length<3)continue;
    const first=project(polygon[0]);for(let i=1;i<polygon.length-1;i++){const b=project(polygon[i]),c=project(polygon[i+1]);if(mat.transparent){transparent.push({a:first,b,c,alpha:mat.opacity,z,wire:mat.wireframe});}else raster(first,b,c,1,mat.wireframe);}
   }
  }
  scene.traverseVisible(o=>{if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);world.multiplyMatrices(o.matrixWorld,instance);addMesh(o,world);}}else if(o.isMesh)addMesh(o,o.matrixWorld);});
  transparent.sort((a,b)=>b.z-a.z);for(const f of transparent)raster(f.a,f.b,f.c,f.alpha,f.wire);
  this.ctx.putImageData(this.frame,0,0);
  particles.sort((a,b)=>b.z-a.z);for(const p of particles){if(p.x<0||p.x>=w||p.y<0||p.y>=h||depth[Math.floor(p.y)*w+Math.floor(p.x)]<p.z)continue;const ctx=this.ctx;ctx.save();ctx.globalAlpha=p.mat.opacity;ctx.translate(p.x,p.y);ctx.scale(p.rx,p.ry);const gradient=ctx.createRadialGradient(0,0,0,0,0,1),color=p.mat.color.getStyle();gradient.addColorStop(0,color);gradient.addColorStop(.2,color);gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();}
 }
}
