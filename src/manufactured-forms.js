import * as THREE from 'three';
import {assignPlanarUV} from './materials.js';

// Closed lofts use manufacturing-sized corner radii, independent of thickness.
// Rings share vertices, including the angular seam; caps have their own normals.
export function castHousing(k,parent,material,sections,position=[0,0,0],low=false){
 const small=Math.max(...sections.map(s=>s[1]))<.05,steps=low?(small?3:4):9,n=(steps+1)*4,vertices=[],indices=[];
 for(const [y,width,depth,corner]of sections){
  const radius=Math.min(corner,width*.49,depth*.49);
  for(let q=0;q<4;q++)for(let j=0;j<=steps;j++){
   const a=(q+j/steps)*Math.PI/2,cx=(q===0||q===3?1:-1)*(width/2-radius),cz=(q<2?1:-1)*(depth/2-radius);
   vertices.push(cx+Math.cos(a)*radius,y,cz+Math.sin(a)*radius);
  }
 }
 for(let row=0;row<sections.length-1;row++)for(let j=0;j<n;j++){
  const a=row*n+j,b=row*n+(j+1)%n,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);
 }
 for(const row of [0,sections.length-1]){
  const start=vertices.length/3;for(let j=0;j<n;j++)vertices.push(...vertices.slice((row*n+j)*3,(row*n+j)*3+3));
  const center=vertices.length/3;vertices.push(0,sections[row][0],0);
  for(let j=0;j<n;j++)row===0?indices.push(center,start+j,start+(j+1)%n):indices.push(center,start+(j+1)%n,start+j);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();assignPlanarUV(geometry);
 return k.mesh(parent,geometry,material,...position);
}

// A rolled leading edge, cambered centre and thin trailing edge form one closed
// blade. Its ends taper; the whole section follows the same panel map as the vent.
export function louverBlade(k,parent,material,map,{q0,q1,t,chord,rise=.008,camber=.004,thickness=.0018},low=false){
 const span=low?8:24,section=low?8:20,vertices=[],indices=[];
 const sample=(u,j)=>{
  const a=j/section*Math.PI*2,v=(1-Math.cos(a))*.5,taper=.7+.3*Math.sin(Math.PI*u),q=q0+(q1-q0)*u;
  const point=map(q,t+(v-.5)*chord*taper,-.004);
  point[1]+=(1-v)*rise+camber*Math.sin(v*Math.PI)+Math.sin(a)*thickness;
  return point;
 };
 for(let i=0;i<=span;i++)for(let j=0;j<section;j++)vertices.push(...sample(i/span,j));
 for(let i=0;i<span;i++)for(let j=0;j<section;j++){
  const a=i*section+j,b=i*section+(j+1)%section;indices.push(a,a+section,b,b,a+section,b+section);
 }
 for(const i of [0,span]){const center=vertices.length/3,p=[0,0,0];for(let j=0;j<section;j++){const v=sample(i/span,j);for(let a=0;a<3;a++)p[a]+=v[a]/section;}vertices.push(...p);for(let j=0;j<section;j++)i===0?indices.push(center,i*section+j,i*section+(j+1)%section):indices.push(center,i*section+(j+1)%section,i*section+j);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();assignPlanarUV(geo);return k.mesh(parent,geo,material);
}
