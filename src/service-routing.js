// Long service lines use a dedicated low sill channel between the wheel bays.
// Short engine-bay connections remain local, with straight terminal stubs.
export function serviceRoute(l,start,end,side=1,lane=0){
 const gap=Math.abs(end[2]-start[2]);
 if(gap<.75)return[start,[start[0]+side*.055,start[1],start[2]],[end[0]+side*.055,end[1],end[2]],end];
 const direction=Math.sign(end[2]-start[2]),y=l.floor+.038+lane*.018,x=side*(l.W*.8+lane*.018),edge=Math.max(.25,l.wb*.5-l.arch-.13);
 const z0=Math.max(-edge,Math.min(edge,start[2]+direction*.15)),z1=Math.max(-edge,Math.min(edge,end[2]-direction*.15));
 return[start,[start[0]+side*.045,start[1],start[2]], [side*Math.min(.49,l.W*.52),y,start[2]+direction*.08],[x,y,z0],[x,y,z1],[side*Math.min(.49,l.W*.52),y,end[2]-direction*.08],[end[0]+side*.045,end[1],end[2]],end];
}
export function recordRoute(group,kind,points,radius){(group.userData.routes??=[]).push({kind,points,radius});}
