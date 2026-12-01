import {mechanicalLayout} from './mechanical-layout.js';
import {getBodyProfile} from './platforms.js';
export function vehicleLayout(c){
 const shape=getBodyProfile(c.body),L=c.length/2,W=c.width/2,wb=c.wheelbase,R=c.rimSize*.0254/2+c.tireWidth/1000*c.sidewall/100;
 const floor=c.rideHeight/100+.035,ride=c.rideHeight/100-.12;
 const belt=Math.max(.77+ride+(shape.lift||0),R*1.72+.06),roof=belt+c.roofHeight,offset=c.cabinOffset;
 const frontBase=Math.min(L-.42,shape.frontBase*L+offset),rearBase=Math.max(-L+.23,shape.rearBase*L+offset);
 const roofFront=shape.roofFront*L+offset,roofRear=shape.roofRear*L+offset,roofW=W*shape.roofWidth,baseW=W*shape.baseWidth;
 const tireWidth=c.tireWidth/1000,wheelX=W-tireWidth*.46+c.fenderWidth/100*.68;
 const arch=R+.055;
 function width(z){const t=z/L,nose=Math.max(0,(t-.42)/.58),tail=Math.max(0,(-t-.68)/.32),hump=Math.max(Math.exp(-(((z-wb/2)/.54)**2)),Math.exp(-(((z+wb/2)/.6)**2))),haunch=shape.boxy?0:shape.angular?.009:.026;return W*(1-shape.taper*nose*nose-.055*tail-shape.waist*Math.exp(-t*t*7))+(c.fenderWidth/100+haunch)*hump;}
 function height(z){const t=z/L;return belt-shape.nose*Math.max(0,(t-.35)/.65)**1.6-shape.tail*Math.max(0,(-t-.6)/.4);}
 const archReach=arch+.055;
 function archBottom(z){let y=floor+.065;for(const wz of [-wb/2,wb/2]){const d=Math.abs(z-wz),join=arch*.94;if(d<=join)y=Math.max(y,R+Math.sqrt(Math.max(0,arch*arch-d*d)));else if(d<archReach){const span=archReach-join,t=(d-join)/span,a=R+Math.sqrt(arch*arch-join*join),slope=-join/Math.sqrt(arch*arch-join*join);y=Math.max(y,(2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*span*slope+(-2*t**3+3*t*t)*(floor+.065));}}return y;}
 function surfaceZ(x,z){const front=Math.max(0,(z/L-.65)/.35),rear=Math.max(0,(-z/L-.72)/.28),a=Math.abs(x)/Math.max(.1,width(z));return z-(shape.roundNose?.24:shape.boxy?.055:shape.angular?.09:.21)*a**2.6*front**2+(shape.boxy?.035:.13)*a**2.6*rear**2;}
 function deckY(x,z){const a=Math.min(1,Math.abs(x)/(width(z)*.86)),edge=Math.max(height(z)+.035,archBottom(z)+.042),crown=shape.angular?.022:shape.boxy?.027:.075;const mound=(shape.roundNose?.115:shape.open?.065:.035)*Math.exp(-(((Math.abs(x)/width(z)-.72)/.23)**2))*Math.exp(-(((z-(L-.28))/.48)**2));const swage=(shape.angular?.012:.023)*Math.exp(-(((a-.57)/.11)**2))*Math.sin(Math.max(0,Math.min(1,(z-frontBase)/(L-frontBase)))*Math.PI);return height(z)+crown*(1-a*a)+(edge-height(z))*a**3+mound+swage;}
 function sidePoint(z,t,side){
  const w=width(z),bottom=archBottom(z),top=Math.max(deckY(w*.86,z),bottom+.035),waist=shape.boxy?.003:shape.angular?.022:.052;
  const xs=shape.boxy?[.93,.963,.989,1,1,.991,.956,.899,.86]:[.91,.944,.975,.997,1,.993,.962,.903,.86],ys=[0,.065,.19,.40,.65,.82,.94,.99,1],q=Math.max(0,Math.min(1,t))*8,i=Math.min(7,Math.floor(q)),f=q-i;
  const cubic=arr=>{const a=arr[Math.max(0,i-1)],b=arr[i],c=arr[i+1],d=arr[Math.min(8,i+2)],v=(c-a)*.5,w=(d-b)*.5;return(2*f**3-3*f*f+1)*b+(f**3-2*f*f+f)*v+(-2*f**3+3*f*f)*c+(f**3-f*f)*w;};
  const wheelShoulder=Math.max(0,Math.min(1,(bottom-floor-.065)/(R+arch-floor-.065))),flare=.085*wheelShoulder*(1-t)**3;
  const hollow=waist*Math.exp(-((z/(wb*.33))**4))*Math.sin(t*Math.PI)**2,px=side*(w*(cubic(xs)+flare)-hollow),py=bottom+(top-bottom)*cubic(ys);return[px,py,surfaceZ(px,z)];
 }
 const engineZ=c.body==='formula'?-wb*.30:c.enginePosition==='front'?(frontBase+L)*.5:c.enginePosition==='rear'?(-L+rearBase)*.5:Math.max(-L+.48,rearBase-.4);
 const roofCrown=u=>(shape.boxy?.016:.048)*Math.sin(u*Math.PI)+(shape.doubleBubble?.022*Math.sin(u*2*Math.PI)**2:0);
 const glassEase=t=>t+(!shape.angular&&!shape.boxy?.035:0)*Math.sin(t*Math.PI);
 const roofLine=z=>roof+(shape.boxy?0:.045)*Math.sin(Math.max(0,Math.min(1,(z-roofRear)/(roofFront-roofRear)))*Math.PI);
 function roofPoint(z,v){const w=roofW*(1-.04*((roofFront-z)/(roofFront-roofRear)));return[(v*2-1)*w,roofLine(z)+roofCrown(v),z];}
 function glassPoint(front,u,v){const z0=front?frontBase:rearBase,z1=front?roofFront:roofRear,rw=front?roofW:roofW*.96;return[(u*2-1)*(baseW*(1-v)+rw*v),belt+.045+(roof-belt-.045)*glassEase(v)+.012*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)+roofCrown(u)*v*v,z0+(z1-z0)*v+(front?.012:-.012)*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)];}
 function windowTop(z,side){if(z>roofFront)return glassPoint(true,side>0?1:0,(frontBase-z)/(frontBase-roofFront));if(z<roofRear)return glassPoint(false,side>0?1:0,(z-rearBase)/(roofRear-rearBase));return roofPoint(z,side>0?1:0);}
 function sideGlassPoint(z,t,side,depth=0){const top=windowTop(z,side);return[side*baseW*(1-t)+top[0]*t+side*.008*Math.sin(t*Math.PI)-side*depth,belt+.045+(top[1]-belt-.045)*t,z];}
 const doorFront=Math.min(frontBase-.06,wb/2-arch*.65),doorBack=Math.max(rearBase+.12,-wb/2+arch*.65),doorMid=doorFront+(doorBack-doorFront)*.53;
 function suspensionTop(z){const ceiling=Math.min(...[-.10,0,.10].map(dx=>deckY(W*.64+dx,z)))-.065;return Math.min(Math.max(R+.23,belt-.04),ceiling);}
 const layout={config:c,shape,L,W,wb,R,floor,ride,belt,roof,frontBase,rearBase,roofFront,roofRear,roofW,baseW,tireWidth,wheelX,arch,archReach,engineZ,width,height,archBottom,deckY,sidePoint,surfaceZ,roofCrown,roofLine,roofPoint,glassEase,glassPoint,windowTop,sideGlassPoint,doorFront,doorBack,doorMid,suspensionTop,diffuser:c.diffuser,rearEngine:c.powertrain!=='ev'&&c.enginePosition==='rear'};
 layout.mechanical=mechanicalLayout(c,layout);layout.engineZ=layout.mechanical.engine.z;return layout;
}
