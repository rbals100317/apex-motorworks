// Shared manufacturing boundaries: body returns, wheel tubs and undertrays
// use these same points so their adjoining edges cannot drift apart.
export const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function wheelHouseInner(l){return Math.max(.28,Math.min(l.wheelX-l.tireWidth*.56-.035,l.W*.64-.105));}
export function wheelHousePoint(l,wz,side,z,v){
 const edge=l.sidePoint(z,0,side),inner=wheelHouseInner(l)+.018*Math.abs((z-wz)/l.archReach)**6;
 const x=side*(inner+(Math.abs(edge[0])-inner)*v),hump=Math.exp(-(((z-wz)/.19)**4));
 const cover=Math.max(l.archBottom(z)+.018,l.floor+.08+(l.suspensionTop(wz)+.052-l.floor-.08)*hump);
 const crown=Math.min(cover,l.deckY(side*inner,z)-.013);
 const y=Math.min(crown+(edge[1]+.003-crown)*v+.009*Math.sin(v*Math.PI),l.deckY(x,z)-.008);
 return[x,y,l.surfaceZ(x,z)];
}
export function diffuserLift(l,q,z){
 if(l.diffuser<=0)return 0;
 const ramp=smooth((-z-l.L+.68)/.68)*(.025+l.diffuser*.027);
 // A rear-engine sump needs a shallow centre channel; the outer channels
 // can rise further. The bumper and tray share this packaging constraint.
 const lift=l.rearEngine?Math.min(ramp,.014+(ramp-.014)*smooth((Math.abs(q)-.58)/.18)):ramp;
 return lift*(1-smooth((Math.abs(q)-.68)/.32));
}
export function floorHalfWidth(l,z){
 const outer=Math.abs(l.sidePoint(z,0,1)[0])-.045,inner=wheelHouseInner(l)-.012;
 let blend=0;for(const wz of [-l.wb/2,l.wb/2])blend=Math.max(blend,1-smooth((Math.abs(z-wz)-l.arch*.70)/(l.archReach-l.arch*.70)));
 return outer+(inner-outer)*blend;
}
export function underbodyPoint(l,q,z){
 const x=q*floorHalfWidth(l,z),end=smooth((Math.abs(z)/l.L-.90)/.10);
 return[x,l.floor+.005+diffuserLift(l,q,z),l.surfaceZ(x,z)-Math.sign(z)*.022*(1-q*q)*end];
}
export function lowerSidePoint(l,z,v,side){
 const a=l.sidePoint(z,0,side),angle=v*Math.PI/2,x=a[0]-side*.045*(1-Math.cos(angle));
 return[x,a[1]+(l.floor+.005-a[1])*Math.sin(angle),l.surfaceZ(x,z)];
}
export function lowerBodySpans(l){return[[-l.L,-l.wb/2-l.archReach],[-l.wb/2+l.archReach,l.wb/2-l.archReach],[l.wb/2+l.archReach,l.L]].filter(([a,b])=>b-a>.005);}
