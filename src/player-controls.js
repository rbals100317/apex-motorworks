import {surfaceGrip} from './driving-forces.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wetGrip={slick:.39,semi:.65,wet:.95,offroad:.77,sport:.75,comfort:.78,intermediate:.88,drag:.42,endurance:.44};

// Keyboard assistance changes the driver's inputs, never the vehicle's forces,
// installed electronics, grip, or power. AI and laboratory runs keep raw inputs.
export class PlayerControls{
 constructor(){this.output={gas:0,brake:0,steer:0,handbrake:false,noReverse:true};this.reset();}
 reset(){this.steer=0;this.brakeHeld=false;this.reverse=false;Object.assign(this.output,{gas:0,brake:0,steer:0,handbrake:false,noReverse:true});}
 update(keys,s,c,p,dt,surface='road'){
  const gas=!!(keys.KeyW||keys.ArrowUp),brake=!!(keys.KeyS||keys.ArrowDown),handbrake=!!keys.Space;
  const raw=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);
  const speed=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw),absV=Math.abs(speed),out=this.output;
  // A held brake stops and holds. Only a fresh press at rest (or while already
  // reversing) selects reverse, so braking into a corner cannot back the car up.
  if(!brake||gas)this.reverse=false;
  else if(!this.brakeHeld&&speed<.25&&Math.abs(s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw))<.5)this.reverse=true;
  this.brakeHeld=brake;
  out.gas=gas?1:0;out.brake=brake?1:0;out.handbrake=handbrake;out.noReverse=!this.reverse;
  if(gas&&speed<-.25){out.gas=0;out.brake=1;out.noReverse=true;}
  if(c.drivingAssist==='direct'){out.steer=raw;this.steer=raw;return out;}
  const rate=raw===0||raw*this.steer<0?11:6;
  this.steer+=(raw-this.steer)*(1-Math.exp(-Math.max(0,dt)*rate));
  const baseAngle=.52/(1+absV*.055);
  const wet=c.weather==='wet',mu=p.grip*(s.gripFactor||1)*surfaceGrip(surface,wet)*(surface==='grass'&&c.tire==='offroad'?1.75:1)*(wet?(wetGrip[c.tire]||.7):1);
  // Reserve tyre capacity for acceleration/braking; aero still increases the
  // usable steering range, and worn tyres / wet grass reduce it.
  // Anticipate the brake press before load shifts off the rear axle. Let the
  // steering range return gradually with brake release instead of snapping.
  const brakeReserve=handbrake?1:1-.28*Math.max(brake&&!this.reverse?1:0,s.braking||0);
  const lateralBudget=mu*9.81*(1+(s.downforce||0)/p.mass)*(c.tire==='drag'?.72:1)*.78*brakeReserve;
  // Tyre compliance needs slightly more lock than the no-slip bicycle angle.
  const angleLimit=Math.min(baseAngle,Math.atan(lateralBudget*c.wheelbase/Math.max(1,absV*absV))*1.3);
  let angle=this.steer*(handbrake||speed<0?baseAngle:angleLimit);
  if(speed>4&&!handbrake){
   const lateral=s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw),beta=Math.atan2(lateral,Math.max(4,speed));
   const excess=Math.sign(beta)*Math.max(0,Math.abs(beta)-.025);
   const desiredYaw=speed/c.wheelbase*Math.tan(angle);
   angle+=clamp(excess*.65-(s.yawRate-desiredYaw)*.035,-.12,.12);
   if(gas&&!brake){
    const corner=clamp(Math.abs(this.steer)*absV/18,0,1);
    out.gas=clamp(1-corner*.32-Math.max(0,Math.abs(beta)-.06)*2.5,.18,1);
   }
  }
  out.steer=clamp(angle/baseAngle,-1,1);
  return out;
 }
}
