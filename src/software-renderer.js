import * as THREE from 'three';
// A small painter's-algorithm 3D renderer for browsers without a WebGL context.
// It projects the same geometry and camera used by the GPU renderer.
export class SoftwareRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});this.shadowMap={enabled:false,mapSize:{set(){}}};this.isSoftware=true;this.width=800;this.height=600;this.ratio=1;this.toneMappingExposure=1;}
 setPixelRatio(){this.ratio=1;}
 setSize(w,h){const factor=Math.min(1,850/w);this.width=Math.round(w*factor);this.height=Math.round(h*factor);this.domElement.width=this.width;this.domElement.height=this.height;}
 render(scene,camera){
 const ctx=this.ctx,w=this.width,h=this.height;
 const bg=scene.background?.isColor?scene.background.getStyle():'#202a30';ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);if(scene.fog?.near>100){const dir=new THREE.Vector3();camera.getWorldDirection(dir);const horizon=h/2+dir.y/Math.max(.1,Math.hypot(dir.x,dir.z))*camera.projectionMatrix.elements[5]*h/2;ctx.fillStyle='#68765c';ctx.fillRect(0,Math.max(0,horizon),w,h);}
 scene.updateMatrixWorld();camera.updateMatrixWorld();const view=camera.matrixWorldInverse,proj=camera.projectionMatrix.elements,draw=[],styles=new Map(),mv=new THREE.Matrix4(),world=new THREE.Matrix4(),instance=new THREE.Matrix4(),normal=new THREE.Vector3(),light=new THREE.Vector3(.35,.8,.5).normalize().transformDirection(view),fogColor=scene.fog?.color;
 const scaleX=proj[0]*w/2,scaleY=proj[5]*h/2,far=scene.fog?.far||1000;
 function transform(x,y,z,m){return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}
 function clip(points){const out=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],ai=a[2]<-.12,bi=b[2]<-.12;if(ai)out.push(a);if(ai!==bi){const t=(-.12-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),-.12]);}}return out;}
 function styleFor(mat,shade,depth,vertexColor){const fog=scene.fog?Math.max(0,Math.min(1,(depth-scene.fog.near)/(far-scene.fog.near))):0;const sb=Math.round(shade*14),fb=Math.round(fog*14),key=mat.uuid+':'+sb+':'+fb+(vertexColor?':'+vertexColor.join(','):'');if(styles.has(key))return styles.get(key);const color=mat.map&&!mat.map.userData.effectTexture?new THREE.Color('#24323a'):mat.color?.clone()||new THREE.Color('#999');if(vertexColor)color.multiply(new THREE.Color(...vertexColor));if(!mat.isMeshBasicMaterial&&!mat.isLineBasicMaterial)color.multiplyScalar(sb/14);if(mat.emissive)color.add(mat.emissive.clone().multiplyScalar(Math.min(1,mat.emissiveIntensity||0)));if(fogColor)color.lerp(fogColor,fb/14);const out=color.getStyle();styles.set(key,out);return out;}
 function addMesh(o,worldMatrix){const geo=o.geometry,pos=geo.attributes.position;if(!pos)return;mv.multiplyMatrices(view,worldMatrix);const m=mv.elements;
 // Cull the distant and off-camera small objects before transforming vertices.
 if(!geo.boundingSphere)geo.computeBoundingSphere();const bs=geo.boundingSphere,center=transform(bs.center.x,bs.center.y,bs.center.z,m),radius=bs.radius*Math.max(o.scale.x,o.scale.y,o.scale.z);
 if(center[2]-radius>-.12||center[2]+radius < -far||Math.abs(center[0])>Math.max(10,-center[2])*camera.aspect+radius*2||Math.abs(center[1])>Math.max(10,-center[2])+radius*2)return;
 if(radius/Math.max(1,-center[2])*scaleY<2)return;
 if(o.userData.effectParticle){if(center[2]>=-.12)return;const depth=-center[2],rx=Math.hypot(m[0],m[1],m[2])*scaleX/depth,ry=Math.hypot(m[4],m[5],m[6])*scaleY/depth;draw.push({z:depth,order:0,color:styleFor(o.material,1,depth),alpha:o.material.opacity,puff:{x:w/2+center[0]/depth*scaleX,y:h/2-center[1]/depth*scaleY,rx,ry}});return;}
 const verts=[];for(let j=0;j<pos.count;j++)verts.push(transform(pos.getX(j),pos.getY(j),pos.getZ(j),m));const ix=geo.index?.array,count=ix?ix.length:pos.count;
 const mats=Array.isArray(o.material)?o.material:[o.material];let groupIndex=0;
 for(let j=0;j<count;j+=3){const a=verts[ix?ix[j]:j],b=verts[ix?ix[j+1]:j+1],c=verts[ix?ix[j+2]:j+2];if(!a||!b||!c)continue;const z=-(a[2]+b[2]+c[2])/3;if(z>far||z<-.3)continue;
 const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];normal.set(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);const facing=normal.x*a[0]+normal.y*a[1]+normal.z*a[2];
 while(geo.groups[groupIndex]&&j>=geo.groups[groupIndex].start+geo.groups[groupIndex].count)groupIndex++;const mat=mats[geo.groups[groupIndex]?.materialIndex||0]||mats[0];if(!mat||mat.visible===false)continue;if(mat.side!==THREE.DoubleSide&&facing>=0)continue;
 normal.normalize();const shade=.5+Math.max(0,normal.dot(light)*(facing>0?-1:1))*.85;const poly=clip([a,b,c]);if(poly.length<3)continue;const screen=poly.map(v=>[w/2+v[0]/-v[2]*scaleX,h/2-v[1]/-v[2]*scaleY]);if(screen.every(v=>v[0]<0)||screen.every(v=>v[0]>w)||screen.every(v=>v[1]<0)||screen.every(v=>v[1]>h))continue;
 draw.push({z,order:o.renderOrder||0,points:screen,color:styleFor(mat,shade,z,mat.vertexColors&&geo.attributes.color?[geo.attributes.color.getX(ix?ix[j]:j),geo.attributes.color.getY(ix?ix[j]:j),geo.attributes.color.getZ(ix?ix[j]:j)]:null),alpha:mat.transparent?mat.opacity:1,wire:mat.wireframe});
 }
 }
 scene.traverseVisible(o=>{if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);world.multiplyMatrices(o.matrixWorld,instance);addMesh(o,world);}}else if(o.isMesh)addMesh(o,o.matrixWorld);});
 draw.sort((a,b)=>a.order-b.order||b.z-a.z);ctx.lineWidth=.7;for(const f of draw){ctx.globalAlpha=f.alpha;if(f.puff){const p=f.puff;ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.rx,p.ry);const gradient=ctx.createRadialGradient(0,0,0,0,0,1);gradient.addColorStop(0,f.color);gradient.addColorStop(.12,f.color);gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();continue;}ctx.beginPath();f.points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();if(f.wire){ctx.strokeStyle=f.color;ctx.stroke();}else{ctx.fillStyle=f.color;ctx.strokeStyle=f.color;ctx.fill();ctx.stroke();}}ctx.globalAlpha=1;
 }
}
