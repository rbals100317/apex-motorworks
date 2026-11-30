import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {assignPlanarUV} from './materials.js';

// Panels are triangulated around apertures before being mapped onto the car.
// Subdivision happens in the panel coordinates, retaining both curved skins
// and genuine openings without a stack of painted-on black rectangles.
export function surfaceKit(k,low){
 function rounded(points,tension=.12,steps=low?3:5){
  const out=[];
  for(let i=0;i<points.length;i++){
   const a=new THREE.Vector2(...points[(i+points.length-1)%points.length]),b=new THREE.Vector2(...points[i]),c=new THREE.Vector2(...points[(i+1)%points.length]);
   const start=b.clone().lerp(a,tension),end=b.clone().lerp(c,tension);
   for(let n=0;n<=steps;n++){const t=n/steps;out.push(start.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(end,t*t).toArray());}
  }
  return out;
 }
 function oval(cx,cy,rx,ry,n=low?24:48){return Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry];});}
 function skin(parent,outline,holes,map,material,subdivisions=low?2:3){
  const shape=new THREE.Shape(outline.map(p=>new THREE.Vector2(...p)));
  for(const hole of holes)shape.holes.push(new THREE.Path(hole.map(p=>new THREE.Vector2(...p))));
  const flat=new THREE.ShapeGeometry(shape),pos=flat.attributes.position,ix=flat.index,coords=[];
  function triangle(a,b,c,n){if(n){const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);triangle(a,ab,ca,n-1);triangle(ab,b,bc,n-1);triangle(ca,bc,c,n-1);triangle(ab,bc,ca,n-1);}else coords.push(...map(a.x,a.y),...map(b.x,b.y),...map(c.x,c.y));}
  for(let i=0;i<ix.count;i+=3)triangle(...[0,1,2].map(j=>new THREE.Vector2(pos.getX(ix.getX(i+j)),pos.getY(ix.getX(i+j)))),subdivisions);
  flat.dispose();const raw=new THREE.BufferGeometry();raw.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));const geo=mergeVertices(raw,1e-6);raw.dispose();geo.computeVertexNormals();assignPlanarUV(geo);return k.mesh(parent,geo,material);
 }
 function loop(parent,points,map,r,material){const sampled=[],steps=points.length<=8?8:1;for(let i=0;i<points.length;i++)for(let n=0;n<steps;n++){const a=points[i],b=points[(i+1)%points.length],t=n/steps;sampled.push(map(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));}sampled.push(sampled[0]);return k.pipe(parent,sampled,r,material,Math.max(24,sampled.length*2));}
 function wall(parent,points,map,depth,material,scale=.92){
  const center=points.reduce((s,p)=>[s[0]+p[0]/points.length,s[1]+p[1]/points.length],[0,0]);
  return k.grid(parent,points.length*(points.length<=8?(low?12:20):1),3,(u,v)=>{const i=Math.min(points.length-1,Math.floor(u*points.length)),f=u===1?1:u*points.length-i,a=points[i],b=points[(i+1)%points.length],q=a[0]+(b[0]-a[0])*f,t=a[1]+(b[1]-a[1])*f;return map(center[0]+(q-center[0])*(1-v+v*scale),center[1]+(t-center[1])*(1-v+v*scale),v*depth);},material);
 }
 function inside(point,polygon){let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
 function honeycomb(parent,outline,map,{xStep=.055,yStep=.09,r=.002,material,depth=.04}={}){
  const minX=Math.min(...outline.map(p=>p[0])),maxX=Math.max(...outline.map(p=>p[0])),minY=Math.min(...outline.map(p=>p[1])),maxY=Math.max(...outline.map(p=>p[1]));
  let row=0;for(let y=minY+yStep/2;y<maxY;y+=yStep*.75,row++)for(let x=minX+xStep/2+(row%2)*xStep/2;x<maxX;x+=xStep){const hex=Array.from({length:6},(_,i)=>{const a=Math.PI/3*i+Math.PI/6;return[x+Math.cos(a)*xStep*.54,y+Math.sin(a)*yStep*.48];});if(hex.every(p=>inside(p,outline)))for(let i=0;i<6;i++)k.rod(parent,map(...hex[i],depth),map(...hex[(i+1)%6],depth),r,material);}
 }
 return{rounded,oval,skin,loop,wall,inside,honeycomb};
}
