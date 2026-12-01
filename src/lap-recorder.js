import {sanitizeConfig} from './config.js';
const VERSION=5,MAX_FRAMES=3600;
const safeRead=(storage,key)=>{try{return JSON.parse(storage?.getItem(key)||'null');}catch{return null;}};
export const recordKey=c=>`apex-lap-v${VERSION}-${c.track}-${c.weather}`;
export function validRecord(r){return !!(r&&r.version===VERSION&&r.config&&typeof r.config==='object'&&!Array.isArray(r.config)&&Number.isFinite(r.time)&&r.time>5&&r.time<7200&&Array.isArray(r.sectors)&&r.sectors.length===3&&r.sectors.every(t=>Number.isFinite(t)&&t>0)&&Math.abs(r.sectors.reduce((a,b)=>a+b,0)-r.time)<.02&&Array.isArray(r.frames)&&r.frames.length>=2&&r.frames.length<=MAX_FRAMES&&r.frames[0]?.[0]===0&&Math.abs((r.frames.at(-1)?.[0]??Infinity)-r.time)<.01&&r.frames.every((f,i)=>Array.isArray(f)&&f.length===8&&f.every(Number.isFinite)&&f[0]>=0&&f[0]<=r.time+.001&&f[7]>=0&&(!i||(f[0]>r.frames[i-1][0]&&f[7]>=r.frames[i-1][7]))));}
export function readRecord(storage,c){const r=safeRead(storage,recordKey(c));return validRecord(r)?{...r,config:sanitizeConfig(r.config)}:null;}
function bracket(frames,value,col){let lo=0,hi=frames.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(frames[mid][col]<=value)lo=mid;else hi=mid;}const a=frames[lo],b=frames[hi],t=Math.max(0,Math.min(1,(value-a[col])/Math.max(.00001,b[col]-a[col])));return{a,b,t};}
export function ghostPose(record,time){if(!record||time<0||time>record.time)return null;const {a,b,t}=bracket(record.frames,time,0),mix=i=>a[i]+(b[i]-a[i])*t;const yaw=a[4]+Math.atan2(Math.sin(b[4]-a[4]),Math.cos(b[4]-a[4]))*t;return{x:mix(1),y:mix(2),z:mix(3),yaw,speed:mix(5),steer:mix(6)};}
export function ghostDelta(record,time,distance){if(!record||time<0||distance<0)return null;const {a,b,t}=bracket(record.frames,distance,7);return time-(a[0]+(b[0]-a[0])*t);}
export class LapRecorder{
 constructor(config,length,storage){this.config=sanitizeConfig(config);this.length=length;this.storage=storage;this.best=readRecord(storage,config);this.reset();}
 reset(){this.frames=[];this.interval=.1;this.lastSample=-1;this.saved=false;this.newBest=false;this.saveError=false;this.delta=null;}
 capture(time,s,y,distance){if(time<=this.lastSample||!Number.isFinite(time))return;if(this.frames.length>=MAX_FRAMES-1){this.frames=this.frames.filter((_,i)=>i%2===0);this.interval*=2;}const f=[time,s.x,y,s.z,s.yaw,s.speed,s.steer,distance].map((v,i)=>Number(v.toFixed(i===0||i===4||i===6?4:3))+0);if(!this.frames.length||f[0]>this.frames.at(-1)[0])this.frames.push(f);this.lastSample=time;}
 update(race,s,y,nearest){
  this.saved=false;this.newBest=false;if(race.countdown>0)return;
  const lapTime=race.time-race.lapStart;
  if(!this.frames.length)this.capture(0,s,y,0);
  if(race.newLap){const event=race.newLap;this.capture(event.time,s,y,this.length);
   if(event.valid&&!s.exploded&&this.frames.length>10&&(!this.best||event.time<this.best.time)){
    const record={version:VERSION,time:event.time,sectors:event.sectors,date:Date.now(),config:this.config,frames:this.frames};
    if(validRecord(record)){this.best=record;this.newBest=true;try{if(!this.storage?.setItem)throw Error('storage unavailable');this.storage.setItem(recordKey(this.config),JSON.stringify(record));this.saved=true;}catch{this.saveError=true;}}
   }
   this.frames=[];this.interval=.1;this.lastSample=-1;this.capture(0,s,y,0);
  }
  if(lapTime-this.lastSample>=this.interval)this.capture(lapTime,s,y,Math.max(this.frames.at(-1)?.[7]||0,nearest.s));
  this.delta=race.player.invalid?null:ghostDelta(this.best,lapTime,nearest.s);
 }
}
