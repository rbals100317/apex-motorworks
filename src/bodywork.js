import * as THREE from 'three';
import {V} from './model-kit.js';
export function buildBody(ctx){
 const {c,l,k,m,part,low,doors,hoods,brakeLights}=ctx;
 const {L,W,wb,R,floor,belt,roof,frontBase,rearBase,roofFront,roofRear,roofW,baseW,shape,width,height,deckY,sidePoint,arch}=l;
 const {box,grid,rod,pipe,cyl,ring,sphere,quad,bolts}=k;
 const body=part('body','Sculpted outer shell'),cabin=part('body','Roof and glazing');
 function seam(g,points,r=.0035){return pipe(g,points,r,m.seal,points.length*3);}
 function sideSkin(g,z0,z1,side){grid(g,Math.max(8,Math.ceil((z1-z0)*(low?14:40))),5,(u,v)=>sidePoint(z0+(z1-z0)*u,v,side),m.paint,side<0);
  const a=Math.max(z0,rearBase),b=Math.min(z1,frontBase);if(b>a)grid(g,low?8:20,2,(u,v)=>{const z=a+(b-a)*u,out=sidePoint(z,1,side);return[side*baseW*(1-v)+out[0]*v,(belt+.045)*(1-v)+out[1]*v,z];},m.paint,side<0);
 }
 const roundGlass=!shape.angular&&!shape.boxy,windowBack=shape.fourDoor||c.body==='hatch'?rearBase+.06:Math.max(rearBase+.09,roofRear-.18);
 const ease=t=>roundGlass?Math.sin(Math.max(0,Math.min(1,t))*Math.PI/2):t;
 const roofLine=z=>roof+(shape.boxy?0:.036)*Math.sin(Math.max(0,Math.min(1,(z-roofRear)/(roofFront-roofRear)))*Math.PI);
 const doorFront=Math.min(frontBase-.06,wb/2-arch*.65),doorBack=Math.max(rearBase+.12,-wb/2+arch*.65),doorMid=doorFront+(doorBack-doorFront)*.53;
 // Window coordinates live on one continuous greenhouse, so trims and movable
 // glass meet the roof and belt line with the same endpoints.
 function sideWindow(g,side,z0,z1){z0=Math.max(z0,windowBack);if(z1<=z0)return;const topAt=z=>{if(z>roofFront){const t=(frontBase-z)/(frontBase-roofFront);return[side*(baseW+(roofW-baseW)*t),belt+.045+(roof-belt-.045)*ease(t),z];}if(z<roofRear){const t=(z-rearBase)/(roofRear-rearBase);return[side*(baseW+(roofW*.96-baseW)*t),belt+.045+(roof-belt-.045)*ease(t),z];}return[side*roofW,roofLine(z),z];};
 const zs=[z0,...[roofRear,roofFront].filter(z=>z>z0&&z<z1),z1].sort((a,b)=>a-b);
 for(let i=0;i<zs.length-1;i++){const a=zs[i],b=zs[i+1];grid(g,low?2:5,3,(u,v)=>{const z=a+(b-a)*u,top=topAt(z);return[side*baseW*(1-v)+top[0]*v+.006*side*Math.sin(v*Math.PI),belt+.045+(top[1]-belt-.045)*v,z];},m.glass,side>0);}
 seam(g,zs.map(z=>topAt(z)),.008);seam(g,[[side*baseW,belt+.046,z0],[side*baseW,belt+.046,z1]],.007);
 }
 for(const side of [-1,1]){
  sideSkin(body,-L,doorBack-.004,side);sideSkin(body,doorFront+.004,L,side);
  const spans=shape.fourDoor?[[doorMid+.004,doorFront],[doorBack,doorMid-.004]]:[[doorBack,doorFront]];
  for(const [z0,z1]of spans){const g=part('body','Hinged door');sideSkin(g,z0,z1,side);
   for(const z of [z0,z1])seam(g,[sidePoint(z,.05,side),sidePoint(z,.5,side),sidePoint(z,1,side)]);
   seam(g,[sidePoint(z0,0,side),sidePoint((z0+z1)/2,0,side),sidePoint(z1,0,side)]);
   if(!shape.open)sideWindow(g,side,Math.max(z0,rearBase+.02),Math.min(z1,frontBase-.02));
   // Inner door card, recessed handle and weather seal.
   const mid=(z0+z1)/2;
   box(g,.035,Math.max(.12,belt-floor-.18),Math.max(.15,z1-z0-.08),m.leather,side*(width(mid)*.94),floor+(belt-floor)*.5,mid,.025);
   box(g,.025,.035,.14,m.darkMetal,side*(width(z0+.16)+.005),belt-.11,z0+.16,.012);
   box(g,.028,.012,.105,m.chrome,side*(width(z0+.16)+.02),belt-.107,z0+.16,.005);
   if(shape.spare){
    for(const y of [belt-.2,floor+.2]){const x=side*(width(z1-.04)+.022);box(g,.045,.055,.10,m.paint,x,y,z1-.04,.01);cyl(g,.021,.065,m.darkMetal,x+side*.015,y,z1-.04,'y');bolts(g,[[x+side*.026,y,z1-.069],[x+side*.026,y,z1-.012]],m.chrome,'x',.006);}
    box(g,.018,.035,z1-z0-.06,m.trim,side*(width(mid)+.018),belt-.26,mid,.006);
   }
   const rear=shape.fourDoor&&z1<doorFront-.01;const pivot=c.doors==='gullwing'&&!rear?[side*roofW,roof,(z0+z1)/2]:[side*width(z1)*.98,belt-.1,z1];g.position.copy(V(pivot));
   for(const o of g.children)o.position.sub(g.position);
   doors.push({group:g,side,hinge:V(pivot),rear:shape.fourDoor&&z1<doorFront-.01});
  }
  if(!shape.open){sideWindow(cabin,side,rearBase+.012,doorBack-.01);sideWindow(cabin,side,doorFront+.01,frontBase-.012);}
  if(windowBack>rearBase+.07){grid(cabin,low?8:18,5,(u,v)=>{const z=rearBase+(windowBack-rearBase)*u,t=Math.min(1,(z-rearBase)/(roofRear-rearBase)),y=belt+.045+(roof-belt-.045)*ease(t),x=side*(baseW+(roofW*.96-baseW)*t),out=sidePoint(z,1,side);return[out[0]*(1-v)+x*v,out[1]*(1-v)+y*v,z];},m.paint,side<0);}
  if(shape.fourDoor)rod(cabin,[side*baseW,belt+.04,doorMid],[side*roofW,roof-.005,doorMid],.025,m.seal);
  // Mirror stalk and a separate reflective insert are attached to the front door.
  const frontDoor=doors.find(d=>d.side===side&&!d.rear).group,mirror=new THREE.Group();body.add(mirror);
  const mz=doorFront-.1,my=belt+.09,mx=side*(width(mz)+.12);
  rod(mirror,[side*baseW,belt+.09,mz+.04],[mx,my,mz],.018,m.dark);
  box(mirror,.18,.085,.2,m.paint,mx,my+.025,mz,.035);box(mirror,.144,.052,.008,m.mirror,mx,my+.025,mz-.102,.015);
  rod(mirror,[mx-side*.07,my+.018,mz+.084],[mx+side*.06,my+.018,mz+.084],.005,m.lamp);
  body.remove(mirror);mirror.position.sub(frontDoor.position);frontDoor.add(mirror);
  // Wheel openings have thickness, a recessed liner and a swept shoulder.
  for(const z of [-wb/2,wb/2]){const lip=[],inner=[];for(let i=0;i<=32;i++){const a=Math.PI*i/32,zz=z+Math.cos(a)*arch;lip.push([side*(width(zz)+.003),R+Math.sin(a)*arch,zz]);inner.push([side*(width(zz)-.06),R+Math.sin(a)*(arch+.007),zz]);}pipe(body,lip,c.fenderWidth>4?.018:.008,c.fenderWidth>4?m.trim:m.paint,low?24:64);grid(body,32,1,(u,v)=>{const a=Math.PI*u,zz=z+Math.cos(a)*arch;return[side*(width(zz)-.065*v),R+Math.sin(a)*arch,zz];},m.dark,side<0);}
  box(body,.09,.075,Math.max(.35,wb-arch*2),m.paint,side*(W*.97),floor+.048,0,.025);
  if(shape.spare){box(body,.18,.055,Math.max(.35,wb-arch*1.8),m.darkMetal,side*(W+.025),floor+.012,0,.016);for(let i=0;i<3;i++)box(body,.009,.008,Math.max(.3,wb-arch*1.9),m.chrome,side*(W-.025+i*.045),floor+.044,0,.003);}
  if(c.enginePosition!=='front'&&c.powertrain!=='ev'&&!shape.boxy){const z=doorBack-.16,y=belt-.14;box(body,.02,.16,.28,m.dark,side*(width(z)+.005),y,z,.035);for(let i=0;i<3;i++)box(body,.028,.008,.23,m.trim,side*(width(z)+.016),y-.048+i*.047,z,.004);}
  const fuelZ=-wb/2+.05;ring(body,.054,.003,m.seal,side*(width(fuelZ)+.007),height(fuelZ)-.05,fuelZ,'x');
 }
 function deck(z0,z1,label,hingeZ){const g=part('body',label);grid(g,low?16:40,low?8:18,(u,v)=>{const z=z0+(z1-z0)*u,x=(v*2-1)*width(z)*.86;return[x,deckY(x,z),l.surfaceZ(x,z)];},m.paint,true);
  for(const z of [z0,z1])seam(g,Array.from({length:9},(_,i)=>{const x=(i/4-1)*width(z)*.855;return[x,deckY(x,z)+.002,l.surfaceZ(x,z)];}));
  hoodExtras(g,z0,z1);g.userData.hinge=V([0,height(hingeZ),hingeZ]);g.userData.hoodDirection=hingeZ===z0?-1:1;hoods.push(g);return g;}
 function hoodExtras(g,z0,z1){const z=(z0+z1)*.5,len=z1-z0;if(len<.22)return;
  if(c.hood==='vented'||c.hood==='louver'){for(const side of [-1,1]){const x=side*W*.38,sz=Math.min(.52,len*.65),sy=deckY(x,z);box(g,.25,.014,sz,m.dark,x,sy+.006,z,.025);const n=c.hood==='louver'?8:5;for(let i=0;i<n;i++){const zz=z-sz*.43+i/(n-1)*sz*.86;const o=box(g,.23,.012,.028,m.paint,x,deckY(x,zz)+.022,zz,.005);o.rotation.x=-.18;}}}
  if(c.hood==='scoop'&&z>0){box(g,.42,.07,.35,m.paint,0,deckY(0,z)+.035,z,.035);box(g,.34,.045,.015,m.dark,0,deckY(0,z)+.03,z+.17,.012);}
  if(c.enginePosition==='rear'&&z<0)for(let i=0;i<8;i++){const zz=z-.22+i*.062;box(g,W*.85,.012,.022,m.dark,0,deckY(0,zz)+.009,zz,.004);}
  if(['center','dual'].includes(c.stripe)){for(const x of c.stripe==='dual'?[-.15,.15]:[0])grid(g,18,1,(u,v)=>{const zz=z0+(z1-z0)*u,xx=x+(v-.5)*(c.stripe==='dual'?.11:.23);return[xx,deckY(xx,zz)+.004,l.surfaceZ(xx,zz)];},m.stripe,true);}
 }
 const bonnet=deck(frontBase+.008,L-.018,'Bonnet',frontBase+.008);
 let rearDeck=null;if(!shape.bed)rearDeck=deck(-L+.018,rearBase-.008,'Rear engine cover',rearBase-.008);
 // Curved front/rear glass; the edge coordinates are also used by the pillars.
 function windscreen(front){const z0=front?frontBase:rearBase,z1=front?roofFront:roofRear,rw=front?roofW:roofW*.96;
  grid(cabin,low?8:16,low?4:10,(u,v)=>{const x=(u*2-1)*(baseW*(1-v)+rw*v),y=belt+.045+(roof-belt-.045)*ease(v)+.014*Math.sin(u*Math.PI)*Math.sin(v*Math.PI);return[x,y,z0+(z1-z0)*v+(front?.025:-.025)*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)];},m.glass,front);
  for(const side of [-1,1]){const edge=Array.from({length:9},(_,i)=>{const t=i/8;return[side*(baseW*(1-t)+rw*t),belt+.045+(roof-belt-.045)*ease(t),z0+(z1-z0)*t];});pipe(cabin,edge,.024,m.paint);pipe(cabin,edge.map(([x,y,z])=>[x-side*.012,y+.003,z]),.007,m.seal);}
  seam(cabin,[[-baseW,belt+.045,z0],[0,belt+.047,z0],[baseW,belt+.045,z0]],.008);
 }
 windscreen(true);if(!shape.open)windscreen(false);
 const roofSurface=(z0,z1,material)=>grid(cabin,low?8:18,low?5:12,(u,v)=>{const z=z0+(z1-z0)*u,w=roofW*(1-.04*((roofFront-z)/(roofFront-roofRear))),x=(v*2-1)*w;const crown=(shape.boxy?.016:.048)*Math.sin(v*Math.PI)+(shape.doubleBubble?.022*Math.sin(v*2*Math.PI)**2:0);return[x,roofLine(z)+crown,z];},material,true);
 if(!shape.open){if(shape.targa){roofSurface(roofRear,roofRear+.16,m.chrome);for(const s of [-1,1])rod(cabin,[s*roofW,roof,roofFront],[s*roofW*.96,roof,roofRear],.02,m.paint);}else roofSurface(roofRear,roofFront,m.paint);}
 else{for(const s of [-1,1]){ring(cabin,.15,.025,m.chrome,s*.35,belt+.13,rearBase+.12,'z',Math.PI);box(cabin,.3,.05,.24,m.leather,s*.35,belt-.02,rearBase+.15,.05);}rod(cabin,[-roofW,roof,roofFront],[roofW,roof,roofFront],.023,m.paint);}
 if(shape.rails)for(const side of [-1,1]){const x=side*roofW*.87;pipe(cabin,[[x,roof+.015,roofFront-.12],[x,roof+.07,roofFront-.25],[x,roof+.07,roofRear+.15],[x,roof+.02,roofRear+.06]],.015,m.chrome);}
 // Wipers follow the windscreen instead of hovering above the bonnet.
 for(const side of [-1,1]){rod(cabin,[side*baseW*.5,belt+.061,frontBase-.015],[side*baseW*.23,belt+.085,frontBase-.05],.006,m.dark);rod(cabin,[side*baseW*.23,belt+.085,frontBase-.05],[side*baseW*.72,belt+.11,frontBase-.075],.009,m.dark);}
 if(shape.bed){const bedY=belt-.23,bedLength=Math.max(.3,L+rearBase);box(body,W*1.7,.055,bedLength,m.dark,0,bedY,(-L+rearBase)/2,.02);for(let i=-5;i<=5;i++)box(body,.025,.018,bedLength-.1,m.darkMetal,i*W*.13,bedY+.037,(-L+rearBase)/2,.006);box(body,W*1.7,.28,.06,m.paint,0,bedY+.13,-L+.03,.02);}
 buildFaces(ctx,body);
 if(shape.spare){const o=ring(body,R*.77,R*.21,m.rubber,0,belt+.05,-L-.18);cyl(body,R*.64,.08,m.wheel,0,belt+.05,-L-.29,'z');cyl(body,.06,.1,m.chrome,0,belt+.05,-L-.34,'z');}
 if(c.body==='prototype'){for(const side of [-1,1])for(let i=0;i<6;i++)box(body,.28,.018,.035,m.dark,side*W*.76,deckY(side*W*.76,-wb/2)+.018,-wb/2-.2+i*.07,.004);quad(cabin,[[0,roof,roofRear],[0,roof+.11,-L+.3],[0,belt+.05,-L+.13],[0,belt+.06,roofRear]],m.paint);}
 if(c.stripe==='side')for(const side of [-1,1])box(body,.008,.035,wb-arch*2,m.stripe,side*(W+.008),floor+.12,0,.003);
 // Hood geometry is converted to true hinge-local coordinates once complete.
 for(const g of hoods){const pivot=g.userData.hinge;g.position.copy(pivot);for(const o of g.children)o.position.sub(pivot);}
 return{body,cabin,bonnet,rearDeck};
}
function buildFaces({c,l,k,m,low,brakeLights},body){
 const {L,W,floor,belt,shape,width,deckY}=l,{box,cyl,ring,rod,grid}=k;
 for(const front of [true,false]){
  const z=front?L:-L,sign=front?1:-1,w=width(z),top=deckY(0,z),bottom=floor+.06;
  // Rounded wraparound fascia closes the shell; dark recesses are fitted into it.
  grid(body,low?12:28,6,(u,v)=>{const x=(u*2-1)*w,curve=.065*(Math.abs(x/w)**5);return[x,bottom+(deckY(x,z)-bottom)*v,(front?l.surfaceZ(x,z):z-sign*curve)-sign*.012*Math.sin(v*Math.PI)];},m.paint,!front);
  const gy=bottom+(top-bottom)*.31,gw=w*(shape.boxy?1.25:1.12),gh=Math.min(.17,(top-bottom)*.34);
  grid(body,14,2,(u,v)=>{const x=(u-.5)*gw;return[x,gy+(v-.5)*gh,(front?l.surfaceZ(x,z):z)+sign*.014];},m.dark,!front);
  for(let i=0;i<(low?14:30);i++){const x=-gw*.47+gw*.94*i/((low?14:30)-1);box(body,.008,gh*.85,.008,m.darkMetal,x,gy,(front?l.surfaceZ(x,z):z)+sign*.024,.003);}
  if(!low)for(let i=0;i<3;i++)box(body,gw*.96,.005,.009,m.darkMetal,0,gy-gh*.32+i*gh*.32,z+sign*.034,.002);
  box(body,w*.48,.07,.04,m.darkMetal,0,bottom+.055,z+sign*.024,.012);
  for(const s of [-1,1]){box(body,.22,gh,.03,m.dark,s*w*.79,gy,z-sign*.005,.02);rod(body,[s*w*.58,gy-gh/2,z+sign*.02],[s*w*.93,gy-gh/2,z-sign*.03],.012,m.trim);}
  const ly=top-.105;
  if(front&&['offroader','wagon','sedan','jdm','muscle','suv','pickup'].includes(c.body)){
   const grilleW=w*(shape.spare?.94:c.body==='muscle'?1.07:.86),grilleH=shape.spare?.23:c.body==='muscle'?.19:.13,cy=ly-(shape.spare?.035:.025),gz=z+.028;
   box(body,grilleW+.034,grilleH+.026,.025,m.trim,0,cy,gz,.018);
   box(body,grilleW,grilleH,.028,m.dark,0,cy,gz+.016,.018);
   if(shape.spare){for(let i=0;i<7;i++)box(body,.025,grilleH*.86,.014,m.chrome,(i-3)*grilleW*.125,cy,gz+.035,.007);}
   else for(let i=0;i<4;i++)box(body,grilleW*.94,.008,.012,m.darkMetal,0,cy+(i-1.5)*grilleH*.21,gz+.035,.003);
  }
  if(shape.spare){
   box(body,w*1.95,.14,.17,m.dark,0,bottom+.045,z+sign*.055,.025);
   for(const side of [-1,1]){box(body,.31,.105,.21,m.trim,side*w*.75,bottom+.06,z+sign*.04,.02);if(front)ring(body,.038,.009,m.chrome,side*w*.5,bottom+.04,z+.15);}
   if(!front){for(const side of [-1,1])rod(body,[side*w*.86,bottom+.17,z-.023],[side*w*.86,top-.03,z-.023],.004,m.seal);box(body,.16,.025,.035,m.chrome,w*.56,top-.05,z-.034,.007);}
  }
  for(const s of [-1,1]){
   if(front){const x=s*w*.69;
    if(c.headlights==='round'&&shape.roundNose){
     const lampGroup=new THREE.Group();body.add(lampGroup);const zz=L-.16;lampGroup.position.set(x,deckY(x,zz)+.015,l.surfaceZ(x,zz)+.025);lampGroup.rotation.x=-.4;
     cyl(lampGroup,.119,.045,m.paint,0,0,0,'z');ring(lampGroup,.101,.009,m.chrome,0,0,.027);cyl(lampGroup,.092,.008,m.lens,0,0,.03,'z');ring(lampGroup,.082,.007,m.lamp,0,0,.038);cyl(lampGroup,.042,.012,m.lamp,0,0,.041,'z');
    }else if(c.headlights==='round'){
     const r=shape.spare?.11:shape.roundNose?.105:.083;
     for(let i=0;i<(shape.roundNose||shape.spare?1:2);i++){const xx=x+s*(i-.3)*.17;cyl(body,r+.016,.035,m.dark,xx,ly,z-.006,'z');ring(body,r,.009,m.chrome,xx,ly,z+.02);cyl(body,r*.86,.014,m.lens,xx,ly,z+.023,'z');ring(body,r*.73,.009,m.lamp,xx,ly,z+.036);cyl(body,r*.42,.016,m.lamp,xx,ly,z+.04,'z');}
    }else if(c.headlights==='hidden'){
     const zz=L-.27,yy=deckY(x,zz);const lid=box(body,.31,.065,.28,m.paint,x,yy+.02,zz,.014);lid.rotation.x=-.16;box(body,.27,.042,.035,m.dark,x,yy+.019,zz+.14,.01);for(const dx of [-.069,.069])cyl(body,.036,.022,m.lamp,x+dx,yy+.019,zz+.161,'z');
    }else{
     const ww=shape.boxy?.34:.37;box(body,ww,.085,.042,m.dark,x,ly,z-.006,.025);box(body,ww-.017,.064,.012,m.lens,x,ly,z+.019,.018);
     if(c.headlights==='matrix')for(let i=0;i<4;i++)box(body,.045,.035,.014,m.lamp,x+(i-1.5)*.073,ly+.005,z+.029,.009);
     else{rod(body,[x-ww*.41,ly+.023,z+.03],[x+ww*.41,ly+.023,z+.03],.007,m.lamp);for(const dx of [-.07,.07])cyl(body,.024,.016,m.lamp,x+dx,ly-.006,z+.032,'z');}
     if(c.headlights==='laser')rod(body,[x+s*.13,ly+.022,z+.025],[x+s*.18,ly-.075,z+.018],.008,m.lamp);
    }
    box(body,.068,.017,.016,m.amber,s*w*.92,ly-.025,z-.04,.005);
   }else{
    const light=(o)=>{o.userData.keep=true;brakeLights.push(o);};
    if(c.taillights==='round')for(let i=0;i<2;i++){const x=s*(w*.47+i*.2);cyl(body,.081,.035,m.dark,x,ly,z+.006,'z');light(ring(body,.059,.012,m.rearLamp,x,ly,z-.018));cyl(body,.033,.02,m.lens,x,ly,z-.017,'z');}
    else if(c.taillights==='segmented'){box(body,w*.63,.095,.025,m.dark,s*w*.57,ly,z-.005,.018);for(let i=0;i<(c.body==='muscle'?3:5);i++)light(box(body,c.body==='muscle'?.026:.064,c.body==='muscle'?.07:.032,.014,m.rearLamp,s*(w*.33+i*(c.body==='muscle'?.12:.1)),ly,z-.026,.006));}
    else{box(body,w*.78,.062,.032,m.dark,s*w*.47,ly,z-.005,.016);light(box(body,w*.71,.018,.018,m.rearLamp,s*w*.47,ly+.006,z-.028,.008));}
    box(body,.07,.022,.02,m.rearLamp,s*w*.78,bottom+.1,z-.015,.006);
   }
  }
 }
 if(c.bumper==='rally')for(const x of [-.25,0,.25]){cyl(body,.095,.07,m.dark,x,floor+.27,L+.06,'z');ring(body,.078,.008,m.chrome,x,floor+.27,L+.101);cyl(body,.07,.02,m.lamp,x,floor+.27,L+.103,'z');}
}
