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
  const flat=new THREE.ShapeGeometry(shape),pos=flat.attributes.position,ix=flat.index,coords=[],normals=[];
  const sampleCache=new Map();
  const sample=p=>{const key=p.x+':'+p.y;let entry=sampleCache.get(key);if(!entry){entry={point:map(p.x,p.y)};sampleCache.set(key,entry);}return entry;};
  const normalAt=p=>{const entry=sample(p);if(entry.normal)return entry.normal;const e=1e-4,a=map(p.x-e,p.y),b=map(p.x+e,p.y),c=map(p.x,p.y-e),d=map(p.x,p.y+e),ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,length=Math.hypot(x,y,z)||1;return entry.normal=[x/length,y/length,z/length];};
  // Split by physical edge length. Tiny triangles around apertures no longer
  // receive the same exponential subdivision as an entire bonnet panel.
  const edgeLimit=Math.max(.045,.22/2**Math.max(0,subdivisions-1)),limit2=edgeLimit*edgeLimit;
  const distance=(a,b)=>a.reduce((sum,v,i)=>sum+(v-b[i])**2,0);
  function triangle(a,b,c,n){const aa=sample(a).point,bb=sample(b).point,cc=sample(c).point,edges=[distance(aa,bb),distance(bb,cc),distance(cc,aa)],longest=Math.max(...edges);
   if(subdivisions&&n<14&&longest>limit2){const side=edges.indexOf(longest);if(side===0){const mid=a.clone().lerp(b,.5);triangle(a,mid,c,n+1);triangle(mid,b,c,n+1);}else if(side===1){const mid=b.clone().lerp(c,.5);triangle(a,b,mid,n+1);triangle(a,mid,c,n+1);}else{const mid=c.clone().lerp(a,.5);triangle(a,b,mid,n+1);triangle(mid,b,c,n+1);}}
   else{coords.push(...aa,...bb,...cc);for(const p of [a,b,c])normals.push(...normalAt(p));}
  }
  for(let i=0;i<ix.count;i+=3)triangle(...[0,1,2].map(j=>new THREE.Vector2(pos.getX(ix.getX(i+j)),pos.getY(ix.getX(i+j)))),0);
  flat.dispose();const raw=new THREE.BufferGeometry();raw.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));raw.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));const geo=mergeVertices(raw,1e-6);raw.dispose();assignPlanarUV(geo);return k.mesh(parent,geo,material);
 }
 function loop(parent,points,map,r,material){const sampled=[],steps=points.length<=8?8:1;for(let i=0;i<points.length;i++)for(let n=0;n<steps;n++){const a=points[i],b=points[(i+1)%points.length],t=n/steps;sampled.push(map(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));}sampled.push(sampled[0]);return k.pipe(parent,sampled,r,material,Math.max(24,sampled.length*2));}
 function wall(parent,points,map,depth,material,scale=.92){
  const center=points.reduce((s,p)=>[s[0]+p[0]/points.length,s[1]+p[1]/points.length],[0,0]);
  return k.grid(parent,points.length*(points.length<=8?(low?12:20):1),3,(u,v)=>{const i=Math.min(points.length-1,Math.floor(u*points.length)),f=u===1?1:u*points.length-i,a=points[i],b=points[(i+1)%points.length],q=a[0]+(b[0]-a[0])*f,t=a[1]+(b[1]-a[1])*f;return map(center[0]+(q-center[0])*(1-v+v*scale),center[1]+(t-center[1])*(1-v+v*scale),v*depth);},material);
 }
 function inside(point,polygon){let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
 function honeycomb(parent,outline,map,{xStep=.055,yStep=.09,r=.002,material,depth=.04}={}){
  const minX=Math.min(...outline.map(p=>p[0])),maxX=Math.max(...outline.map(p=>p[0])),minY=Math.min(...outline.map(p=>p[1])),maxY=Math.max(...outline.map(p=>p[1]));
  let row=0;for(let y=minY+yStep/2;y<maxY;y+=yStep*.75,row++)for(let x=minX+xStep/2+(row%2)*xStep/2;x<maxX;x+=xStep){const hex=Array.from({length:6},(_,i)=>{const a=Math.PI/3*i+Math.PI/6;return[x+Math.cos(a)*xStep*.54,y+Math.sin(a)*yStep*.48];});if(hex.every(p=>inside(p,outline)))for(let i=0;i<6;i++)k.rod(parent,map(...hex[i],depth),map(...hex[(i+1)%6],depth),r,material,low?5:8);}
 }
 function grille(parent,outline,map,style,options={}){
  if(!style||style==='honeycomb')return honeycomb(parent,outline,map,options);
  const {depth=.04,material}=options,directions=style==='mesh'?[[1,.7],[1,-.7]]:[[1,0]];
  for(const [dx,dy]of directions){const nx=-dy,ny=dx,offsets=outline.map(([x,y])=>x*nx+y*ny),step=style==='mesh'?(low?.07:.045):.09;
   for(let off=Math.min(...offsets)+step*.5;off<Math.max(...offsets);off+=step){const intersections=[];
    for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length],va=a[0]*nx+a[1]*ny,vb=b[0]*nx+b[1]*ny;if((va>off)===(vb>off))continue;const t=(off-va)/(vb-va);intersections.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    intersections.sort((a,b)=>(a[0]-b[0])*dx+(a[1]-b[1])*dy);
    for(let i=0;i+1<intersections.length;i+=2){const a=intersections[i],b=intersections[i+1],points=Array.from({length:9},(_,j)=>map(a[0]+(b[0]-a[0])*j/8,a[1]+(b[1]-a[1])*j/8,depth));k.pipe(parent,points,style==='mesh'?.0018:.005,material,low?10:18);}
   }
  }
 }
 return{rounded,oval,skin,loop,wall,inside,honeycomb,grille};
}
