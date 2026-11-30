import {clamp} from './physics.js';
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function advanceProgress(progress,s,length,maxStep,onRoad=true){
 const previous=progress.lastS;let delta=s-previous;if(delta>length/2)delta-=length;if(delta< -length/2)delta+=length;
 progress.lastS=s;
 progress.laps??=0;progress.nextGate??=1;
 if(onRoad&&Math.abs(delta)<=maxStep){
  progress.distance=Math.max(0,progress.distance+delta);
  // Sixteen ordered timing gates. A lap is awarded at the finish line,
  // never merely after accumulating distance or teleporting to another sector.
  if(delta>0){const step=length/16;for(let gate=Math.floor(previous/step)+1;gate<=Math.floor((previous+delta)/step);gate++){
   const id=gate%16;if(id===progress.nextGate){if(id===0){progress.laps++;progress.nextGate=1;progress.distance=Math.max(progress.distance,progress.laps*length);}else progress.nextGate=(id+1)%16;}
  }}
 }
 return progress.distance;
}
export class RaceSession{
 constructor(track,c,p){this.track=track;this.config=c;this.stats=p;this.active=c.raceMode==='race'&&track.closed;this.countdown=this.active?3:0;this.time=0;this.finish=null;this.player={lastS:0,distance:0};this.bots=this.active?Array.from({length:c.opponents},(_,i)=>({name:['NOVA','KAI','VERA','REX','LUNA','SORA','IVY'][i],color:['#9dc9d6','#ddd39a','#a7c766','#b2a9d3','#e9956d','#69b99c','#c56a75'][i],distance:9+i*7,speed:0,lane:(i%2?1:-1)*1.4,skill:.88+i*.017,finished:null})):[];}
 update(dt,s,nearest){
 if(this.countdown>0){this.countdown=Math.max(0,this.countdown-dt);return;}
 if(this.finish)return;this.time+=dt;
 if(this.track.closed)advanceProgress(this.player,nearest.s,this.track.length,Math.max(12,Math.abs(s.speed)*dt*2+4),nearest.road);
 if(this.active){for(const b of this.bots){if(b.finished!==null)continue;const current=this.track.at(b.distance);let target=Math.min(this.stats.top/3.6*.9,85)*b.skill;
 for(const d of [15,30,60,110,180]){const q=this.track.at(b.distance+d),prev=this.track.at(b.distance+d-12);const curvature=Math.abs(angle(q.yaw-prev.yaw))/12;const corner=clamp(Math.sqrt(this.stats.grip*9.81*.65/Math.max(.0003,curvature)),9,95)*b.skill;const safe=Math.sqrt(corner*corner+2*this.stats.grip*8*Math.max(0,d-15));target=Math.min(target,safe);}
 // Drivers react to slower traffic ahead and change lane to overtake.
 const leader=[...this.bots.filter(o=>o!==b),{distance:this.player.distance,speed:Math.abs(s.speed),lane:nearest.signed||0}].filter(o=>o.distance>b.distance&&o.distance-b.distance<22&&Math.abs((o.lane||0)-b.lane)<2.1).sort((a,c)=>a.distance-c.distance)[0];
 if(leader){target=Math.min(target,Math.max(3,leader.speed+(leader.distance-b.distance-10)*.8));b.lane+=(-Math.sign(b.lane||1)*1.7-b.lane)*dt;}
 b.speed+=clamp(target-b.speed,-this.stats.grip*8*dt,Math.min(6,this.stats.hp/this.stats.mass*12)*dt);b.distance+=b.speed*dt;
 if(b.distance>=this.track.length*this.config.raceLaps){b.finished=this.time;b.distance=this.track.length*this.config.raceLaps;}}
 if(this.player.laps>=this.config.raceLaps)this.finish={time:this.time,position:1+this.bots.filter(b=>b.finished!==null).length};
 }
 }
 standings(){return [...this.bots.map(b=>({...b,player:false})),{name:'YOU',distance:this.player.distance,finished:this.finish?.time??null,player:true,color:'#ff7845'}].sort((a,b)=>(a.finished!==null&&b.finished!==null?a.finished-b.finished:a.finished!==null?-1:b.finished!==null?1:b.distance-a.distance));}
}
