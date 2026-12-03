import {clamp} from './physics.js';
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const lookAhead=[15,30,60,110,180];
export const AI_LEVELS={rookie:{label:'루키',pace:.78},club:{label:'클럽',pace:.93},expert:{label:'엑스퍼트',pace:1.06}};
export function advanceProgress(progress,s,length,maxStep,onRoad=true){
 const previous=progress.lastS;let delta=s-previous;if(delta>length/2)delta-=length;if(delta< -length/2)delta+=length;
 progress.lastS=s;progress.laps??=0;progress.totalLaps??=0;progress.nextGate??=1;progress.gates=[];progress.lapEvent=null;
 if(Math.abs(delta)>maxStep){progress.invalid=true;progress.reason='경로 불연속';return progress.distance;}
 if(!onRoad){progress.invalid=true;progress.reason='트랙 이탈';}
 progress.distance=Math.max(0,progress.distance+delta);
 if(delta>0){const step=length/16;
  for(let gate=Math.floor(previous/step)+1;gate<=Math.floor((previous+delta)/step);gate++){
   const id=gate%16,fraction=clamp((gate*step-previous)/delta,0,1);
   if(id===0){const valid=progress.nextGate===0&&!progress.invalid;
    progress.totalLaps++;if(valid)progress.laps++;
    progress.lapEvent={valid,fraction,index:progress.totalLaps,reason:valid?'':progress.reason||'계측 구간 누락'};
    progress.gates.push({id,fraction});progress.nextGate=1;progress.invalid=false;progress.reason='';
   }else if(id===progress.nextGate){progress.nextGate=(id+1)%16;progress.gates.push({id,fraction});}
   else {progress.invalid=true;progress.reason='계측 구간 누락';}
  }
 }
 return progress.distance;
}
export class RaceSession{
 constructor(track,c,p){
  this.track=track;this.config=c;this.stats=p;this.active=c.raceMode==='race'&&track.closed;this.countdown=this.active?3:0;this.time=0;this.finish=null;
  this.player={lastS:0,distance:0};this.lapStart=0;this.splitStart=0;this.sectors=[];this.lastLap=null;this.bestLap=null;this.newLap=null;
  const pace=(AI_LEVELS[c.aiDifficulty]||AI_LEVELS.club).pace;
  this.bots=this.active?Array.from({length:c.opponents},(_,i)=>({name:['NOVA','KAI','VERA','REX','LUNA','SORA','IVY'][i],color:['#9dc9d6','#ddd39a','#a7c766','#b2a9d3','#e9956d','#69b99c','#c56a75'][i],distance:9+i*7,speed:0,lane:(i%2?1:-1)*1.4,homeLane:(i%2?1:-1)*1.4,skill:pace*(.96+i*.012),passSide:0,finished:null})):[];
 }
 update(dt,s,nearest){
  this.newLap=null;
  if(this.countdown>0){const waiting=Math.min(dt,this.countdown);this.countdown-=waiting;dt-=waiting;if(dt<=1e-8)return;}
  if(this.finish)return;const before=this.time;this.time+=dt;
  if(this.track.closed){
   advanceProgress(this.player,nearest.s,this.track.length,Math.max(12,Math.abs(s.speed)*dt*2+4),nearest.road);
   for(const gate of this.player.gates){const stamp=before+dt*gate.fraction;if(gate.id===5||gate.id===10){this.sectors.push(stamp-this.splitStart);this.splitStart=stamp;}}
   if(this.player.lapEvent){const e=this.player.lapEvent,stamp=before+dt*e.fraction;
    this.newLap={...e,time:stamp-this.lapStart,sectors:[...this.sectors,stamp-this.splitStart]};this.lastLap=this.newLap;
    if(e.valid&&(!this.bestLap||this.newLap.time<this.bestLap.time))this.bestLap=this.newLap;
    this.lapStart=this.splitStart=stamp;this.sectors=[];
   }
  }
  if(this.active){const wet=this.config.weather==='wet'?.72:1;
   for(const b of this.bots){if(b.finished!==null)continue;let target=Math.min(this.stats.top/3.6*.9,85)*b.skill;
    for(const d of lookAhead){const heading=this.track.headingAt,q=heading?heading(b.distance+d):this.track.at(b.distance+d).yaw,prev=heading?heading(b.distance+d-12):this.track.at(b.distance+d-12).yaw,curvature=Math.abs(angle(q-prev))/12;
     const corner=clamp(Math.sqrt(this.stats.grip*wet*9.81*.65/Math.max(.0003,curvature)),9,95)*b.skill,safe=Math.sqrt(corner*corner+2*this.stats.grip*wet*8*Math.max(0,d-15));target=Math.min(target,safe);
    }
    let leader=null;const player=this.trafficPlayer??={distance:0,speed:0,lane:0};player.distance=this.player.distance;player.speed=Math.abs(s.speed);player.lane=nearest.signed||0;
    for(let i=0;i<=this.bots.length;i++){const o=this.bots[i]||player;if(o!==b&&o.distance>b.distance&&o.distance-b.distance<26&&Math.abs((o.lane||0)-b.lane)<2.1&&(!leader||o.distance<leader.distance))leader=o;}
    if(leader){if(!b.passSide)b.passSide=b.lane>=0?-1:1;const lane=b.passSide*Math.min(2.3,(this.track.halfWidth||5)*.45);
     let blocked=false;for(let i=0;i<=this.bots.length;i++){const o=this.bots[i]||player;if(o!==b&&Math.abs(o.distance-b.distance)<13&&Math.abs(o.lane-lane)<1.7){blocked=true;break;}}
     if(blocked)target=Math.min(target,Math.max(2,leader.speed+(leader.distance-b.distance-11)*.65));
     else b.lane+=(lane-b.lane)*Math.min(1,dt*.8);
    }else {b.passSide=0;b.lane+=(b.homeLane-b.lane)*Math.min(1,dt*.3);}
    b.speed+=clamp(target-b.speed,-this.stats.grip*wet*8*dt,Math.min(6,this.stats.hp/this.stats.mass*12)*dt);b.distance+=b.speed*dt;
    if(b.distance>=this.track.length*this.config.raceLaps){b.finished=this.time;b.distance=this.track.length*this.config.raceLaps;}
   }
   if(this.player.laps>=this.config.raceLaps)this.finish={time:this.time,position:1+this.bots.filter(b=>b.finished!==null).length};
  }
 }
 standings(){const distance=Math.min(this.player.distance,(this.player.laps||0)*this.track.length+this.player.lastS);return [...this.bots.map(b=>({...b,player:false})),{name:'YOU',distance,finished:this.finish?.time??null,player:true,color:'#ff7845'}].sort((a,b)=>(a.finished!==null&&b.finished!==null?a.finished-b.finished:a.finished!==null?-1:b.finished!==null?1:b.distance-a.distance));}
}
