import {calculate,createState,stepVehicle} from './physics.js';

export const DRAG_DISTANCES={201.168:'1/8 마일 · 201 m',402.336:'1/4 마일 · 402 m',1000:'1,000 m'};
export const DRAG_SPLITS=[[18.288,'60 ft'],[100.584,'330 ft'],[201.168,'1/8 mi'],[402.336,'1/4 mi'],[1000,'1 km']];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Timing is derived from swept front-bumper crossings, not travelled distance.
// ET excludes reaction time. Crossing before green is retained as a red light.
export class DragRun{
 constructor(length=402.336){this.length=length;this.start=null;this.reaction=null;this.finish=null;this.splits=[];this.invalid=null;}
 advance(from,to,t0,dt,greenAt=3){
  if(this.finish)return;
  if(Math.abs(to.x+4)>2.65)this.invalid??='레인 이탈';
  if(to.z<from.z-.02&&this.start!==null)this.invalid??='역주행';
  const cross=d=>from.z<=d&&to.z>d&&to.z>from.z?t0+dt*clamp((d-from.z)/(to.z-from.z),0,1):null;
  if(this.start===null){const at=cross(0);if(at!==null){this.start=at;this.reaction=at-greenAt;if(at<greenAt)this.invalid='부정 출발';}}
  if(this.start===null)return;
  for(const [distance,label]of DRAG_SPLITS){if(distance>this.length||this.splits.some(s=>s.distance===distance))continue;const at=cross(distance);if(at!==null)this.splits.push({distance,label,time:at-this.start});}
  const at=cross(this.length);
  if(at!==null){const f=clamp((this.length-from.z)/(to.z-from.z),0,1);this.finish={time:at-this.start,reaction:this.reaction,total:at-greenAt,speed:(from.speed+(to.speed-from.speed)*f)*3.6,valid:!this.invalid};}
 }
}

export class DragSession{
 constructor(config){
  this.config=config;this.length=Number(config.dragDistance)||402.336;this.time=0;this.greenAt=3;this.player=new DragRun(this.length);this.opponent=new DragRun(this.length);
  this.aiConfig={...config,gearbox:'auto'};this.aiStats=calculate(this.aiConfig);this.ai=createState();this.ai.x=4;this.ai.z=-config.length/2-.25;
  this.aiDelay={rookie:.55,club:.30,expert:.16}[config.aiDifficulty]??.30;this.newFinish=false;
 }
 get phase(){return this.player.invalid==='부정 출발'?'red':this.time>=3?'green':this.time>=2.5?'amber3':this.time>=2?'amber2':this.time>=1.5?'amber1':'stage';}
 get elapsed(){return this.player.finish?.time??(this.player.start===null?0:Math.max(0,this.time-this.player.start));}
 update(dt,state,previous){
  const t0=this.time;this.time+=dt;this.newFinish=false;
  const nose=s=>({x:s.x,z:s.z+Math.cos(s.yaw)*this.config.length/2,speed:Math.hypot(s.vx,s.vz)}),finished=this.player.finish;
  this.player.advance(nose(previous),nose(state),t0,dt,this.greenAt);this.newFinish=!finished&&!!this.player.finish;
  const before={...this.ai},gas=this.time>=this.greenAt+this.aiDelay&&!this.opponent.finish;
  stepVehicle(this.ai,{gas,brake:!!this.opponent.finish,noReverse:true},this.aiConfig,this.aiStats,dt,'road');
  const a=nose(before),b=nose(this.ai);a.x-=8;b.x-=8;this.opponent.advance(a,b,t0,dt,this.greenAt);
 }
}
