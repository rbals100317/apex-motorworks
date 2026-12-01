import * as THREE from 'three';
import {assignPlanarUV} from './materials.js';
import {precisionKit} from './precision-kit.js';

export function roundedOutline(width,depth,corner,steps=6){
 const radius=Math.min(corner,width*.48,depth*.48),points=[];
 for(let q=0;q<4;q++)for(let j=0;j<=steps;j++){
  const a=(q+j/steps)*Math.PI/2,cx=(q===0||q===3?1:-1)*(width/2-radius),cz=(q<2?1:-1)*(depth/2-radius);
  points.push([cx+Math.cos(a)*radius,cz+Math.sin(a)*radius]);
 }
 return points;
}

// An open-mouth shell, a continuous return lip and a perforated roof. Unlike
// a solid casting, rays from inside hit the underside before the outside skin.
export function formedCover(k,parent,material,sections,{thickness=.0025,holes=[],low=false}={}){
 const steps=low?4:8,n=(steps+1)*4,vertices=[],indices=[],rows=sections.length;
 for(const inside of [false,true])for(let row=0;row<rows;row++){
  let [y,w,d,r]=sections[row];if(inside){w-=thickness*2;d-=thickness*2;r=Math.max(.001,r-thickness);if(row===rows-1)y-=thickness;}
  for(const [x,z]of roundedOutline(w,d,r,steps))vertices.push(x,y,z);
 }
 for(let layer=0;layer<2;layer++)for(let row=0;row<rows-1;row++)for(let j=0;j<n;j++){
  const a=(layer*rows+row)*n+j,b=(layer*rows+row)*n+(j+1)%n,c=a+n,d=b+n;
  indices.push(...(layer?[a,b,c,b,d,c]:[a,c,b,b,c,d]));
 }
 // Join only the mouth rim. Roof faces meet their respective wall skins.
 for(let j=0;j<n;j++){const a=j,b=(j+1)%n,c=a+rows*n,d=b+rows*n;indices.push(a,c,b,b,c,d);}
 const [top,w,d,r]=sections.at(-1),holeSteps=low?12:24;
 const holeContours=holes.map(([x,z,r])=>Array.from({length:holeSteps},(_,j)=>{const a=-j/holeSteps*Math.PI*2;return new THREE.Vector2(x+Math.cos(a)*r,z+Math.sin(a)*r);}));
 const roofStarts=[];
 for(const inside of [false,true]){
  const offset=vertices.length/3,outline=roundedOutline(w-(inside?2*thickness:0),d-(inside?2*thickness:0),Math.max(.001,r-(inside?thickness:0)),steps).map(p=>new THREE.Vector2(...p));
  const contours=[outline,...holeContours];for(const contour of contours)for(const v of contour)vertices.push(v.x,top-(inside?thickness:0),v.y);
  for(const [a,b,c]of THREE.ShapeUtils.triangulateShape(outline,holeContours))indices.push(...(inside?[offset+a,offset+b,offset+c]:[offset+a,offset+c,offset+b]));
  roofStarts.push(offset);
 }
 for(let h=0;h<holes.length;h++)for(let j=0;j<holeSteps;j++){
  const at=n+h*holeSteps,a=roofStarts[0]+at+j,b=roofStarts[0]+at+(j+1)%holeSteps,c=roofStarts[1]+at+j,d=roofStarts[1]+at+(j+1)%holeSteps;indices.push(a,b,c,b,d,c);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();assignPlanarUV(geo);
 const wall=k.mesh(parent,geo,material);return {wall,roof:wall,mouthY:sections[0][0],roofY:top,thickness};
}

export function perimeterGasket(k,parent,material,width,depth,corner,y,band=.005,thickness=.003,low=false){
 const p=precisionKit(k,{},low),outer=roundedOutline(width,depth,corner,low?4:8),inner=roundedOutline(width-band*2,depth-band*2,Math.max(.002,corner-band),low?4:8);
 return p.plate(parent,outer,[inner],thickness,material,[0,y,0],'y',0);
}
