const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DRIVELINE_EFFICIENCY=.90;
// TCS and ABS reserve the lateral part of the friction circle. The small
// remaining longitudinal budget keeps a saturated tyre from losing all drive.
export function cornerTraction(limit,lateral){
 const used=Math.min(Math.abs(lateral),limit*.995);
 return Math.sqrt(Math.max(0,limit*limit-used*used));
}
export const aeroBalance=c=>clamp(.40+(c.splitter-8)*.006+c.canards*.018-(c.wing==='none'?0:.065+c.wingAngle*.002),.24,.63);
export function aeroForces(c,p,speed,steer=0,braking=0,damage={}){
 const q=.5*1.225*speed*speed,base=q*p.area*p.cl;
 const open=c.activeAero&&c.wing!=='none'&&!(damage.rear>0)&&speed>30&&Math.abs(steer)<.015&&braking<.1;
 const front=base*p.aeroFront*(1-clamp(damage.front||0,0,.85)),rear=base*(1-p.aeroFront)*(open?.55:1)*(1-clamp(damage.rear||0,0,.85));
 return {front,rear,downforce:front+rear,drag:q*p.area*p.cd*(open?.86:1)*(1+clamp(damage.drag||0,0,.3)),open};
}
export function axleLoads(c,p,speed,gLong=0,steer=0,braking=0,damage={}){
 const aero=aeroForces(c,p,speed,steer,braking,damage),weight=p.mass*9.81;
 const height=.28+c.rideHeight/100+c.roofHeight*.16;
 const transfer=clamp(gLong,-2,2)*weight*height/c.wheelbase;
 const front=clamp(weight*p.frontWeight-transfer,weight*.08,weight*.92)+aero.front;
 const rear=weight+ aero.downforce-front;
 // Tyres gain force with load, but less than proportionally.
 const frontGrip=front*Math.pow(Math.max(.2,front/(weight*p.frontWeight)),-.10);
 const rearGrip=rear*Math.pow(Math.max(.2,rear/(weight*(1-p.frontWeight))),-.10);
 return {...aero,front,rear,frontGrip,rearGrip};
}
export function tireForce(longitudinal,lateral,limit){
 const scale=Math.min(1,limit/Math.max(.001,Math.hypot(longitudinal,lateral)));
 return {x:longitudinal*scale,y:lateral*scale,use:Math.min(1,Math.hypot(longitudinal,lateral)/Math.max(1,limit))};
}
export const surfaceGrip=(surface,wet=false)=>surface==='road'?1:surface==='kerb'?(wet?.66:.88):surface==='runoff'?.80:surface==='gravel'?.48:surface==='concrete'?1:.38;

// Torque-limited launch followed by power-limited acceleration. Force is
// evaluated at the tyre radius; ratios cannot create extra shaft power.
export function driveDemand(c,p,s,v,enginePower){
 const speed=Math.abs(v),ratio=p.ratios[s.gear-1]*c.finalDrive;
 const iceRpm=Math.max(900,s.rpm),iceTorque=enginePower*745.7/(iceRpm*Math.PI/30);
 const ice=s.rpm>c.redline*1.015?0:Math.min(iceTorque*ratio/p.radius,enginePower*745.7/Math.max(1,speed));
 const electric=s.battery>0?p.electricHp*745.7/Math.max(25,speed):0;
 const motorLimit=c.powertrain==='ev'?clamp((355-speed*3.6)/15,0,1):1;
 const derate=clamp(1-Math.max(0,s.temp-115)*.018-Math.max(0,s.damage-60)*.008,.25,1);
 return s.exploded?0:(ice*(s.shiftTimer>0?.12:1)+electric*motorLimit)*DRIVELINE_EFFICIENCY*s.throttle*derate;
}

export function updatePowertrainTemperature(s,c,p,dt,speed,load){
 const capacity=1+(c.powertrain==='ev'?.25:c.displacement*.055);
 const heat=p.heatLoad*(.10+.70*load)*.20;
 const thermostat=clamp((s.temp-82)/16,0,1);
 const airflow=.0009+Math.abs(speed)*.000045;
 const cooling=p.cooling*(s.temp-28)*airflow*thermostat;
 s.heatRate=clamp((heat-cooling)/capacity+(s.thermalStage==='fire'?.35:0),-1.5,1.25);
 s.temp=clamp(s.temp+s.heatRate*dt,28,170);
}
