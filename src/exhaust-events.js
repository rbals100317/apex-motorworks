const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function updateExhaust(s,c,dt){
 s.exhaustFlash=Math.max(0,(s.exhaustFlash||0)-dt*7);s.popCooldown=Math.max(0,(s.popCooldown||0)-dt);
 s.popSerial??=0;s.overrunTime=Math.max(0,(s.overrunTime||0)-dt);
 const enabled=c.powertrain!=='ev'&&c.exhaustTune!=='stock'&&!s.exploded&&s.temp>55;
 const hot=s.rpm>c.redline*.40;
 if(enabled&&hot&&s.lastThrottle>=.42&&s.throttle<.42)s.overrunTime=c.exhaustTune==='race'?1.0:.45;
 const shift=enabled&&hot&&s.lastGear!==undefined&&s.gear!==s.lastGear&&s.throttle>.5;
 if(enabled&&s.popCooldown===0&&(shift||s.overrunTime>0&&s.throttle<.42&&hot)){
  s.popSerial++;s.popStrength=clamp(.28+s.rpm/c.redline*.48+(shift?.12:0),.2,1);
  s.exhaustFlash=c.exhaustTune==='race'?s.popStrength:.16*s.popStrength;
  s.popCooldown=(c.exhaustTune==='race'?.14:.25)+(s.popSerial%3)*.035;
 }
 if(!enabled){s.overrunTime=0;s.exhaustFlash=0;}
 s.lastThrottle=s.throttle;s.lastGear=s.gear;
}
