import {BufferAttribute} from 'three';

// Remove zero-area faces only. Valid tiny faces, holes, normals and silhouettes
// remain intact. Material groups retain their original index ranges.
export function removeDegenerateFaces(geometry){
 const p=geometry.attributes.position,ix=geometry.index;if(!ix||geometry.groups.length)return 0;
 // Most meshes are already valid. Allocate an output buffer only after the
 // first degenerate face instead of growing a JS array for every index.
 let kept=null,length=0;for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),ux=p.getX(b)-p.getX(a),uy=p.getY(b)-p.getY(a),uz=p.getZ(b)-p.getZ(a),vx=p.getX(c)-p.getX(a),vy=p.getY(c)-p.getY(a),vz=p.getZ(c)-p.getZ(a),x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;if(x*x+y*y+z*z>1e-22){if(kept){kept[length]=a;kept[length+1]=b;kept[length+2]=c;}length+=3;}else if(!kept){kept=new ix.array.constructor(ix.count);kept.set(ix.array.subarray(0,i));}}
 const removed=(ix.count-length)/3;if(removed)geometry.setIndex(new BufferAttribute(kept.slice(0,length),1));return removed;
}
export function isStraightPath(points){
 if(points.length<2)return false;const a=points[0],b=points.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length2=dx*dx+dy*dy+dz*dz;if(length2<1e-14)return false;
 let previous=-1;for(const p of points){const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2],cx=y*dz-z*dy,cy=z*dx-x*dz,cz=x*dy-y*dx,t=(x*dx+y*dy+z*dz)/length2;if(cx*cx+cy*cy+cz*cz>length2*1e-14||t<previous||t>1+1e-10)return false;previous=t;}return true;
}
