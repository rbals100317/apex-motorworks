import {getBodyProfile} from './platforms.js';
export function vehicleLayout(c){
 const shape=getBodyProfile(c.body),L=c.length/2,W=c.width/2,wb=c.wheelbase,R=c.rimSize*.0254/2+c.tireWidth/1000*c.sidewall/100;
 const floor=c.rideHeight/100+.035,ride=c.rideHeight/100-.12;
 const belt=Math.max(.77+ride+(shape.lift||0),R*1.72+.06),roof=belt+c.roofHeight,offset=c.cabinOffset;
 const frontBase=Math.min(L-.42,shape.frontBase*L+offset),rearBase=Math.max(-L+.23,shape.rearBase*L+offset);
 const roofFront=shape.roofFront*L+offset,roofRear=shape.roofRear*L+offset,roofW=W*shape.roofWidth,baseW=W*shape.baseWidth;
 const tireWidth=c.tireWidth/1000,wheelX=W-tireWidth*.46+c.fenderWidth/100*.68;
 const arch=R+.055;
 function width(z){const t=z/L,nose=Math.max(0,(t-.42)/.58),tail=Math.max(0,(-t-.68)/.32),hump=Math.max(Math.exp(-(((z-wb/2)/.54)**2)),Math.exp(-(((z+wb/2)/.6)**2)));return W*(1-shape.taper*nose*nose-.055*tail-shape.waist*Math.exp(-t*t*7))+c.fenderWidth/100*hump;}
 function height(z){const t=z/L;return belt-shape.nose*Math.max(0,(t-.35)/.65)**1.6-shape.tail*Math.max(0,(-t-.6)/.4);}
 function archBottom(z){let y=floor+.065;for(const wz of [-wb/2,wb/2]){const d=z-wz;if(Math.abs(d)<arch)y=Math.max(y,R+Math.sqrt(Math.max(0,arch*arch-d*d)));}return y;}
 function surfaceZ(x,z){const t=Math.max(0,(z/L-.72)/.28);return z-(shape.roundNose?.16:shape.boxy?.025:.075)*Math.pow(Math.abs(x)/Math.max(.1,width(z)),3)*t*t;}
 function deckY(x,z){const a=Math.min(1,Math.abs(x)/(width(z)*.86)),edge=Math.max(height(z)+.025,archBottom(z)+.032),crown=shape.angular?.014:.04;const mound=shape.roundNose?.105*Math.exp(-(((Math.abs(x)/width(z)-.75)/.23)**2))*Math.exp(-(((z-(L-.22))/.4)**2)):0;return height(z)+crown*(1-a*a)+(edge-height(z))*Math.pow(a,3)+mound;}
 function sidePoint(z,t,side){const w=width(z),bottom=archBottom(z),top=deckY(w*.86,z);const rows=[[w*.93,bottom],[w*.99,bottom+(top-bottom)*.16],[w,bottom+(top-bottom)*.56],[w*.996,top-.012],[w*.94,top+.008],[w*.86,top]];const q=t*(rows.length-1),a=Math.min(rows.length-2,Math.floor(q)),f=q-a;const px=side*(rows[a][0]*(1-f)+rows[a+1][0]*f);return[px,rows[a][1]*(1-f)+rows[a+1][1]*f,surfaceZ(px,z)];}
 const engineZ=c.enginePosition==='front'?(frontBase+L)*.5:c.enginePosition==='rear'?(-L+rearBase)*.5:Math.max(-L+.48,rearBase-.4);
 return {shape,L,W,wb,R,floor,ride,belt,roof,frontBase,rearBase,roofFront,roofRear,roofW,baseW,tireWidth,wheelX,arch,engineZ,width,height,archBottom,deckY,sidePoint,surfaceZ};
}
