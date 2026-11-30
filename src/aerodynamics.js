import {calculate,clamp} from './physics.js';
import {vehicleLayout} from './vehicle-layout.js';

// Design-comparison model shared with the game's existing force coefficients.
// Yaw and streamlines are illustrative approximations, not a CFD solver.
export function windResult(c,speed=200,yaw=0){
 const p=calculate(c),v=clamp(Number(speed)||0,0,400)/3.6,a=clamp(Number(yaw)||0,-30,30)*Math.PI/180,q=.5*1.225*v*v;
 const sideArea=c.length*(.76+c.roofHeight)*.56,area=p.area*Math.cos(a)+sideArea*Math.abs(Math.sin(a))*.35;
 const cd=p.cd+.28*Math.sin(a)**2,cl=p.cl*Math.cos(a)**2,drag=q*area*cd,downforce=q*area*cl/9.81;
 const front=clamp(.40+(c.splitter-8)*.006+c.canards*.018-(c.wing==='none'?0:.065+c.wingAngle*.002),.24,.63);
 return{speed:v*3.6,yaw:a*180/Math.PI,q,area,cd,cl,drag,downforce,power:drag*v/1000,front,frontLoad:downforce*front,rearLoad:downforce*(1-front)};
}

export function bodySection(c,view='side'){
 const l=vehicleLayout(c),points=[],n=100;
 for(let i=0;i<=n;i++){
  const z=l.L-i*l.L*2/n;let y=l.deckY(l.width(z)*.55,z);
  if(z<=l.frontBase&&z>=l.rearBase){
   if(z>l.roofFront)y=l.glassPoint(true,.5,(l.frontBase-z)/(l.frontBase-l.roofFront))[1];
   else if(z<l.roofRear)y=l.glassPoint(false,.5,(z-l.rearBase)/(l.roofRear-l.rearBase))[1];
   else y=l.shape.open?l.belt+.10:l.roofPoint(z,.5)[1];
  }
  points.push([z,view==='top'?l.width(z):y]);
 }
 return{layout:l,points};
}

export function windStreamlines(c,{view='side',yaw=0}={}){
 const {layout:l,points:body}=bodySection(c,view),count=view==='top'?34:31,steps=112,start=l.L+1.9,end=-l.L-2.4,paths=[],profile=[];
 for(let j=0;j<steps;j++){
  const z=start+(end-start)*j/(steps-1);let influence=0;
  for(const [bz,height]of body)influence=Math.max(influence,height*Math.exp(-(((z-bz)/.63)**2)));
  profile.push(influence);
 }
 for(let i=0;i<count;i++){
  const under=view==='side'&&i<4,sign=i<count/2?-1:1;
  const seed=view==='top'?sign*(.06+Math.abs(i-(count-1)/2)*.14):under?(.022+i*Math.max(.016,(l.floor-.045)/4)):l.floor+.045+(i-4)*.105;
  const data=new Float32Array(steps*4);
  for(let j=0;j<steps;j++){
   const z=start+(end-start)*j/(steps-1),influence=profile[j],inside=z<l.L&&z>-l.L,behind=Math.max(0,-z-l.L),wake=Math.exp(-behind/1.3)*(behind>0?1:0),turn=clamp(yaw,-30,30)*Math.PI/180;
   let y,ratio;
   if(view==='top'){
    const shift=Math.tan(turn)*(start-z)*.22,offset=seed+shift;
    y=offset+sign*influence*Math.exp(-Math.abs(seed)/2.5);if(inside)y=sign*Math.max(Math.abs(y),l.width(z)+.045);
    ratio=1+.45*influence*Math.exp(-Math.abs(seed)*1.4)-wake*.34;
   }else if(under){
    y=seed*(1-(c.flatFloor?.17:.08)*Math.exp(-((z/.95)**4)));
    y+=behind>0?Math.min(.12,c.diffuser*.022)*wake*(1-Math.exp(-behind*5)):0;
    ratio=1+(c.flatFloor?.45:.18)*Math.exp(-((z/1.65)**4))+(c.sideSkirt==='venturi'?.12:0)-wake*.22;
   }else{
    const h=Math.max(0,influence-l.floor+.025);y=seed+h*Math.exp(-(seed-l.floor)/2.8);
    if(c.wing!=='none'){const wingZ=-l.L+.19,wingY=l.deckY(0,wingZ)+c.wingHeight/100,near=Math.exp(-(((z-wingZ)/.38)**2))*Math.exp(-(((y-wingY)/.6)**2));y+=near*c.wingAngle*.0025;}
    ratio=1+.58*h*Math.exp(-(seed-l.floor)*1.8)-wake*.32*Math.exp(-((seed-.8)**2));
   }
   y+=wake*Math.sin(behind*5+i*.65)*.025*(1+Math.abs(turn));ratio=clamp(ratio,.45,1.85);
   data.set([z,y,ratio,1-ratio*ratio],j*4);
  }
  paths.push(data);
 }
 return{paths,start,end,section:body,layout:l,view};
}
