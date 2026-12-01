const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function engineSoundMix(s,c){
 const rpm=clamp(s.rpm/Math.max(1,c.redline),0,1.2),load=clamp(s.throttle,0,1),flat=c.engine.startsWith('F'),cylinders=Number(c.engine.slice(1))||8;
 const family=flat?'boxer':cylinders>=8?'sport':'touring';
 const idle=Math.max(0,1-rpm*2.6),high=clamp((rpm-.38)/.5,0,1),low=Math.sqrt(Math.max(0,1-idle*idle-high*high));
 return {family,idle,low,high,pitch:clamp((.70+rpm*1.45)*(flat?1:cylinders>=10?1.18:cylinders<=4?1.05:.91),.6,2.5),level:.09+load*.13,filter:750+load*2500+rpm*1700};
}
export class EngineAudio{
 constructor(){this.ctx=null;this.enabled=true;this.buffers=new Map();this.voices=[];this.oneshots=new Set();this.lastPop=0;this.lastImpact=0;}
 async start(){
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=0;
    this.limiter=this.ctx.createDynamicsCompressor();this.limiter.threshold.value=-10;this.limiter.knee.value=4;this.limiter.ratio.value=12;this.limiter.attack.value=.003;this.limiter.release.value=.15;
    this.filter=this.ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=1600;this.filter.connect(this.master);this.master.connect(this.limiter);this.limiter.connect(this.ctx.destination);
    this.ev=this.ctx.createOscillator();this.ev.type='sine';this.evGain=this.ctx.createGain();this.evGain.gain.value=0;this.ev.connect(this.evGain);this.evGain.connect(this.master);this.ev.start();
    this.loadPromise=Promise.allSettled(['touring-idle','touring-load','boxer-idle','boxer-load','sport-load','backfire'].map(async name=>{
     const response=await fetch(`${import.meta.env?.BASE_URL??'./'}audio/${name}.wav`);
     if(!response.ok)throw Error('Audio sample '+name);this.buffers.set(name,await this.ctx.decodeAudioData(await response.arrayBuffer()));
    })).then(()=>{this.loaded=true;});
   }
   await this.ctx.resume();
  }catch{this.enabled=false;}
 }
 setFamily(family){
  if(this.family===family||!this.loaded)return;
  this.voices.forEach(v=>{v.source.stop();v.source.disconnect();v.gain.disconnect();});this.voices=[];this.family=family;
  const names=family==='boxer'?['boxer-idle','boxer-load','sport-load']:['touring-idle','touring-load','sport-load'];
  for(const [layer,name] of names.entries()){const buffer=this.buffers.get(name);if(!buffer)continue;const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(this.filter);source.start();this.voices.push({source,gain,name,layer});}
 }
 shot(strength=1,impact=false){
  const buffer=this.buffers.get('backfire');if(!buffer||this.oneshots.size>=6)return;
  const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();source.buffer=buffer;source.playbackRate.value=impact?.55:.92+(this.lastPop%4)*.07;gain.gain.value=impact?strength*.25:strength*.45;
  source.connect(gain);gain.connect(this.master);this.oneshots.add(source);source.onended=()=>{source.disconnect();gain.disconnect();this.oneshots.delete(source);};source.start();
 }
 update(s,c,driving){
  if(!this.ctx)return;const t=this.ctx.currentTime,on=driving&&this.enabled&&c.sound&&!s.exploded;
  this.master.gain.setTargetAtTime(on?.65:0,t,.04);
  if(!on){this.lastPop=s.popSerial||0;this.lastImpact=s.impactCount||0;if(!this.pauseTimer&&this.ctx.state==='running')this.pauseTimer=setTimeout(()=>{this.pauseTimer=null;this.ctx.suspend().catch(()=>{});},160);return;}
  if(this.pauseTimer){clearTimeout(this.pauseTimer);this.pauseTimer=null;}if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  const mix=engineSoundMix(s,c),electric=c.powertrain==='ev';this.setFamily(mix.family);
  const weights=[mix.idle,mix.low,mix.high];this.voices.forEach(voice=>{voice.source.playbackRate.setTargetAtTime(voice.layer===0?clamp(.72+s.rpm/2200,.65,1.8):mix.pitch,t,.045);voice.gain.gain.setTargetAtTime(electric?0:weights[voice.layer]*mix.level,t,.07);});
  this.filter.frequency.setTargetAtTime(mix.filter,t,.08);this.ev.frequency.setTargetAtTime(100+Math.abs(s.speed)*7,t,.08);this.evGain.gain.setTargetAtTime(electric?.035+s.throttle*.025:0,t,.08);
  if((s.popSerial||0)>this.lastPop){this.lastPop=s.popSerial;this.shot(s.popStrength);}else this.lastPop=s.popSerial||0;
  if((s.impactCount||0)>this.lastImpact){this.lastImpact=s.impactCount;this.shot(s.impactSeverity,true);}else this.lastImpact=s.impactCount||0;
 }
}
