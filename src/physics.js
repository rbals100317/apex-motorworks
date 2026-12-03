import {updateExhaust} from './exhaust-events.js';
import {getBodyProfile} from './platforms.js';
import {DEFAULT} from './config.js';
import {aeroBalance,axleLoads,tireForce,surfaceGrip,driveDemand,updatePowertrainTemperature,cornerTraction,DRIVELINE_EFFICIENCY} from './driving-forces.js';
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function calculate(input){
 const c={...DEFAULT,...input};
 const electric=c.powertrain!=='ice', combustion=c.powertrain!=='ev';
 const density={steel:1,aluminum:.7,carbon:.45,titanium:.6,magnesium:.55,chromoly:.83,kevlar:.48}[c.material];
 const frame={monocoque:1,spaceframe:1.08,ladder:1.5,backbone:1.17,honeycomb:.8,carbonTub:.73,extruded:.88,skateboard:1.13,perimeter:1.35,raceTub:.69}[c.chassis];
 const bodyScale=(c.length*c.width)/(4.5*1.95);
 const cylinders={I3:3,I6:6,F4:4,W16:16,I4:4,F6:6,V6:6,V8:8,V10:10,V12:12,V16:16}[c.engine];
 const boost=c.aspiration==='na'?1:1+c.boost*({turbo:.72,twin:.83,super:.63,quad:.94}[c.aspiration]);
 const engineHp=combustion?c.displacement*(68+c.redline/330)*boost*(c.intercooler&&c.aspiration!=='na'?1.06:1):0;
 const electricHp=electric?c.motorPower*1.341:0;
 const hp=engineHp+electricHp;
 const engineMass=combustion?65+cylinders*10+c.displacement*13+(c.aspiration==='na'?0:34):0;
 const batteryMass=electric?c.battery*({nmc:5.4,lfp:6.6,solid:3.8}[c.batteryChemistry])+c.motorCount*({pmsm:18,induction:24,axial:13}[c.motorType]):0;
 const mass=420+240*density*frame*bodyScale+190*({steel:1,aluminum:.67,carbon:.4,fiberglass:.62,kevlar:.44,magnesium:.53}[c.panelMaterial])*bodyScale+engineMass+batteryMass+c.radiator*7+(c.drive==='AWD'?65:0)+(c.wing==='none'?0:9)+c.rimSize*2+(c.suspension==='active'?35:0)+({single:0,dual:5,triple:12}[c.radiatorCore])+(combustion&&c.oilCooler?7:0)+4*({alloy:3,forged:0,magnesium:-1.8,carbon:-3.5}[c.wheelMaterial])+(getBodyProfile(c.body).mass||0)+(combustion?((c.catchCan?1.2:0)+(c.fuelSystem==='regulated'?.8:0)+(c.aspiration==='super'?0:c.intakePlenum==='carbon'?-.7:c.intakePlenum==='billet'?.6:0)+(c.transCooler?3.1:0)):0)+(c.brakeDucts?.9:0)+(c.strutBrace==='none'||c.body==='formula'?0:c.strutBrace==='triangulated'?3.2:1.8)+(c.coolantTank==='alloy'&&c.body!=='formula'?.5:0);
 const frontWeight=combustion?({front:.57,mid:.43,rear:.36}[c.enginePosition]):.49;
 const area=c.width*(.76+c.roofHeight)*.83;
 const wingFactor={none:0,street:.35,gt:.8,formula:1.2,swan:1,longtail:.95}[c.wing];
 const cl=.03+wingFactor*(.35+c.wingAngle*.024)*(c.wingWidth/150)+c.splitter*.009+c.canards*.045+c.diffuser*.09+(c.flatFloor?.15:0)+(c.spoiler==='none'?0:.08)+(c.sideSkirt==='venturi'?.16:c.sideSkirt==='blade'?.04:0)+(c.body==='formula'?.3:c.body==='prototype'?.25:0);
 const cd=getBodyProfile(c.body).cd+wingFactor*(.02+c.wingAngle*.0018)+c.canards*.005+c.duct*.00045+(c.flatFloor?-.018:0)+(c.rideHeight-12)*.0015+(c.hood==='scoop'?.014:0);
 const tireGrip={comfort:.88,sport:1.04,semi:1.18,slick:1.32,wet:1.02,offroad:.9,intermediate:1.1,drag:1.38,endurance:1.24}[c.tire];
 const balance=1-Math.abs(c.spring-75)*.0012-Math.abs(c.camber+1.8)*.022+({double:.03,macpherson:-.03,multilink:.02,active:.065,pushrod:.05}[c.suspension]);
 const grip=tireGrip*(.85+c.tireWidth/1900)*balance*(1-Math.abs(c.tirePressure-2.3)*.13)*1.08;
 const torque=engineHp*7127/(c.redline*.7)+(electric?c.motorPower*2.6:0);
 const cooling=c.radiator*(.65+c.duct/100)*(c.fan?1.12:1)*(c.intercooler&&combustion&&c.aspiration!=='na'?1.08:1)*({single:.82,dual:1,triple:1.28}[c.radiatorCore])+(combustion&&c.oilCooler?.65:0);
 const heatLoad=combustion?engineHp/220:hp/420;
 const brake=({steel:1,ceramic:1.13,carbon:1.2}[c.brakeMaterial])*(c.disc/350)*(.88+c.caliperPistons*.02)*(1-Math.abs(c.brakeBias-62)*.006);
 const radius=c.rimSize*.0254/2+(c.tireWidth/1000)*(c.sidewall/100);
 const aeroTop=Math.cbrt(hp*745.7*(DRIVELINE_EFFICIENCY-.02)/(.5*1.225*cd*area))*3.6;
 const revTop=c.powertrain==='ev'?340:c.redline/60*2*Math.PI*radius/(c.finalDrive*.79)*3.6;
 const top=Math.min(aeroTop,revTop);
 const accel=Math.max(2,(2.1+mass/(hp*1.08)+(c.drive==='AWD'?-.5:.3)+(1.2-grip)*1.8)*.92);
 const stopping=10000/(2*3.6*3.6*9.81*Math.min(grip,brake))+(c.abs?0:3);
 const cost=9000+mass*({steel:4,aluminum:12,carbon:40,titanium:65,magnesium:30,chromoly:10,kevlar:38}[c.material])+engineHp*80+electricHp*({pmsm:30,induction:24,axial:47}[c.motorType])+c.battery*(electric?({nmc:160,lfp:115,solid:310}[c.batteryChemistry]):0)+wingFactor*4200+(c.brakeMaterial==='steel'?600:8000);
 const warnings=[];
 if(cooling<heatLoad*.75)warnings.push('냉각 용량 부족 · 연속 주행 시 출력 제한');
 if(['slick','endurance','drag'].includes(c.tire)&&c.weather==='wet')warnings.push('빗길 슬릭 타이어 · 접지력 크게 감소');
 if(c.rideHeight<9)warnings.push('낮은 지상고 · 노면 이탈 시 불안정');
 if(!c.tcs&&hp/mass>.45)warnings.push('TCS OFF · 가속 페달을 부드럽게 조작');
 if(c.wheelbase>c.length-1)warnings.push('긴 휠베이스 · 오버행 여유가 적음');
 return {ratios:Array.from({length:c.gears},(_,i)=>3.25*Math.pow(.79/3.25,i/(c.gears-1))),aeroFront:aeroBalance(c),hp,engineHp,electricHp,mass,frontWeight,area,cl,cd,grip,torque,cooling,heatLoad,brake,radius,top,accel,stopping,cost,downforce:.5*1.225*(200/3.6)**2*area*cl/9.81,warnings};
}
export function enginePowerAtRpm(c,p,rpm){
 const n=clamp(rpm/c.redline,0,1.4),peak=.8;
 // A finite low-speed torque plateau; power tends to zero with RPM.
 const rise=n/peak*(.98+.02*Math.sin(Math.min(1,n/peak)*Math.PI/2));
 return p.engineHp*(n<=peak?rise:clamp(1-((n-peak)*1.9)**2,.35,1));
}
export function tireCondition(c,temp,wear=0){const optimum={comfort:45,sport:65,semi:85,slick:95,wet:55,offroad:50,intermediate:65,drag:65,endurance:90}[c.tire]||65;const cold=Math.max(0,optimum-temp)/optimum,hot=Math.max(0,temp-optimum-25)/85;return clamp(1-cold*.16-hot*.24-clamp(wear,0,1)*.3,.46,1);}
export function brakeEfficiency(c,temp){const fadeAt={steel:600,ceramic:800,carbon:900}[c.brakeMaterial]||600;return clamp(1-Math.max(0,temp-fadeAt)*.0008,.42,1);}
export function createState(){return {x:0,z:0,yaw:0,vx:0,vz:0,speed:0,yawRate:0,steer:0,rpm:900,gear:1,temp:78,battery:100,damage:0,slip:0,distance:0,throttle:0,braking:0,tcsActive:false,absActive:false,escActive:false,elapsed:0,zeroStart:null,zeroTime:null,topSpeed:0,brakeStart:null,brakeDistance:null,shiftTimer:0,tireTemp:32,tireWear:0,gripFactor:1,brakeFade:1,brakeTemp:35,thermalStage:'normal',thermalStress:0,fireTimer:0,exploded:false,explosionAge:0,gLong:0,gLat:0,driftScore:0,downforce:0,frontLoad:0,rearLoad:0,frontGripUse:0,rearGripUse:0,heatRate:0,impactCount:0,impactSeverity:0,detachedParts:0,aeroDamage:{front:0,rear:0,drag:0},damageZones:{front:0,rear:0,left:0,right:0}};}
export function stepVehicle(s,input,c,p,dt,surface='road'){
 let remain=clamp(dt,0,.0334);while(remain>1e-8){const step=Math.min(remain,1/120);integrateVehicle(s,input,c,p,step,surface);remain-=step;}return s;
}
function integrateVehicle(s,input,c,p,dt,surface){
 s.elapsed+=dt;const wet=c.weather==='wet',forward={x:Math.sin(s.yaw),z:Math.cos(s.yaw)},right={x:Math.cos(s.yaw),z:-Math.sin(s.yaw)};
 const v=s.vx*forward.x+s.vz*forward.z,lateral=s.vx*right.x+s.vz*right.z,absV=Math.abs(v),kmh=absV*3.6;
 const gas=s.exploded?0:clamp(Number(input.gas)||0,0,1),brake=clamp(Number(input.brake)||0,0,1);
 s.throttle+=(gas-s.throttle)*(1-Math.exp(-dt*(gas>s.throttle?9:14)));s.braking+=(brake-s.braking)*(1-Math.exp(-dt*12));
 const reverse=!s.exploded&&brake&&v<.6&&!gas&&!input.noReverse,braking=reverse?0:s.braking;
 const targetSteer=clamp(Number(input.steer)||0,-1,1)*.52/(1+absV*.055);
 s.steer+=(targetSteer-s.steer)*(1-Math.exp(-dt*(5+c.damper*.25)));
 s.gripFactor=tireCondition(c,s.tireTemp,s.tireWear);s.brakeFade=brakeEfficiency(c,s.brakeTemp);
 const roadFactor=surfaceGrip(surface,wet)*(surface==='grass'&&c.tire==='offroad'?1.75:1);
 const mu=p.grip*s.gripFactor*roadFactor*(wet?({slick:.39,semi:.65,wet:.95,offroad:.77,sport:.75,comfort:.78,intermediate:.88,drag:.42,endurance:.44}[c.tire]):1);
 const loads=axleLoads(c,p,absV,s.gLong,s.steer,braking,s.aeroDamage),frontLimit=mu*loads.frontGrip,rearLimit=mu*loads.rearGrip;
 s.downforce=loads.downforce/9.81;s.frontLoad=loads.front/9.81;s.rearLoad=loads.rear/9.81;s.aeroOpen=loads.open;
 s.gear=clamp(s.gear,1,c.gears);s.shiftTimer=Math.max(0,s.shiftTimer-dt);
 const wheelRpm=absV/(2*Math.PI*p.radius)*60;
 if(c.powertrain!=='ev'){
  let coupled=wheelRpm*p.ratios[s.gear-1]*c.finalDrive;
  if(c.gearbox==='auto'&&s.shiftTimer===0){if(coupled>c.redline*.94&&s.gear<c.gears){s.gear++;s.shiftTimer=.11;}else if(coupled<c.redline*.34&&s.gear>1){s.gear--;s.shiftTimer=.09;}}
  coupled=wheelRpm*p.ratios[s.gear-1]*c.finalDrive;
  s.rpm=Math.max(900,coupled,s.gear===1?s.throttle*Math.min(3300,c.redline*.38):0);
 }else s.rpm=900+absV*125;
 const engineHp=enginePowerAtRpm(c,p,s.rpm),demand=driveDemand(c,p,s,v,engineHp);
 const split=c.drive==='FWD'?1:c.drive==='RWD'?0:c.torqueSplit/100;
 const traction=Math.min(split?frontLimit/split:Infinity,split<1?rearLimit/(1-split):Infinity)*(c.differential==='open'?.92:1);
 const a=c.wheelbase*(1-p.frontWeight),b=c.wheelbase*p.frontWeight;
 const alphaFront=s.steer-Math.atan2(lateral+a*s.yawRate,Math.max(2,absV)),alphaRear=-Math.atan2(lateral-b*s.yawRate,Math.max(2,absV));
 const lateralGrip=c.tire==='drag'?.72:1;
 const frontLat=frontLimit*lateralGrip*Math.tanh(alphaFront*loads.front*10/Math.max(1,frontLimit));
 const rearBaseLat=rearLimit*lateralGrip*Math.tanh(alphaRear*loads.rear*11/Math.max(1,rearLimit));
 const cornerDrive=c.tcs?Math.min(split?cornerTraction(frontLimit,frontLat)/split:Infinity,split<1?cornerTraction(rearLimit,rearBaseLat)/(1-split):Infinity)*(c.differential==='open'?.92:1):traction;
 const wheelspin=Math.max(0,demand/Math.max(1,traction)-1);
 s.tcsActive=!!(c.tcs&&demand>cornerDrive*.98&&gas>0);
 const drive=reverse?(p.hp>0&&(c.powertrain!=='ev'||s.battery>0)?-Math.min(3500,traction*.6)*clamp((9-absV)/2,0,1):0):Math.min(demand,c.tcs?cornerDrive*.98:traction*clamp(1-wheelspin*.12,.72,1));
 const brakingTotal=braking*p.brake*p.mass*10.8*s.brakeFade,brakeSign=Math.sign(v||1);
 const rawFront=brakingTotal*c.brakeBias/100,rawRear=brakingTotal*(1-c.brakeBias/100)+(input.handbrake?p.mass*5:0);
 const frontBrakeGrip=c.abs?cornerTraction(frontLimit,frontLat)*.98:frontLimit*.73;
 const rearBrakeGrip=c.abs&&!input.handbrake?cornerTraction(rearLimit,rearBaseLat)*.98:rearLimit*.70;
 const brakeFront=Math.min(rawFront,frontBrakeGrip),brakeRear=Math.min(rawRear,rearBrakeGrip);
 s.absActive=!!(c.abs&&braking>.1&&absV>4&&(rawFront>frontBrakeGrip||rawRear>rearBrakeGrip));
 const regen=!gas&&!reverse&&c.powertrain!=='ice'&&s.battery<100?Math.min(c.regen/100*p.mass*1.3,traction*.25):0;
 const fxFront=drive*split-brakeSign*(brakeFront+regen*split),fxRear=drive*(1-split)-brakeSign*(brakeRear+regen*(1-split));
 const rearScale=input.handbrake?.30:!c.tcs?clamp(1-wheelspin*.08,.65,1):1;
 const rearLat=rearBaseLat*rearScale;
 const front=tireForce(fxFront,frontLat,frontLimit),rear=tireForce(fxRear,rearLat,rearLimit*(input.handbrake?.72:1));
 s.frontGripUse=front.use;s.rearGripUse=rear.use;
 const cosine=Math.cos(s.steer),sine=Math.sin(s.steer);
 const fx=front.x*cosine-front.y*sine+rear.x,fy=front.y*cosine+front.x*sine+rear.y;
 const rolling=(surface==='gravel'?.085:surface==='grass'?.045:.014)*p.mass*9.81;
 const ax=(fx-Math.sign(v)*(loads.drag+rolling))/(p.mass*1.035),ay=fy/p.mass;
 const oldV=v,oldSpeed=Math.hypot(s.vx,s.vz);
 s.vx+=(forward.x*ax+right.x*ay)*dt;s.vz+=(forward.z*ax+right.z*ay)*dt;
 // A force-based bicycle model above walking speed; blend to no-slip
 // kinematics near rest to avoid division by tiny longitudinal velocities.
 const dynamic=clamp((absV-2)/3,0,1),idealYaw=v/c.wheelbase*Math.tan(s.steer);
 const inertia=p.mass*c.wheelbase*c.wheelbase*.25;
 let yawAcceleration=(a*(front.y*cosine+front.x*sine)-b*rear.y)/inertia;
 const beta=Math.atan2(lateral,Math.max(4,absV));
 s.escActive=!!(c.esc&&!input.handbrake&&v>5&&(Math.abs(alphaRear)>.07||Math.abs(beta)>.05));
 if(s.escActive){const yawLimit=mu*9.81*(1+loads.downforce/(p.mass*9.81))/absV,targetYaw=clamp(idealYaw,-yawLimit,yawLimit);yawAcceleration+=clamp((targetYaw-s.yawRate)*2.8+beta*3,-mu,mu);}
 s.yawRate=(s.yawRate+yawAcceleration*dt)*dynamic+(s.yawRate+(idealYaw-s.yawRate)*(1-Math.exp(-dt*12)))*(1-dynamic);
 s.yaw+=s.yawRate*dt;
 if(dynamic<1){const newV=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw),newLat=(s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw))*dynamic;s.vx=Math.sin(s.yaw)*newV+Math.cos(s.yaw)*newLat;s.vz=Math.cos(s.yaw)*newV-Math.sin(s.yaw)*newLat;}
 let newV=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw);
 if(!gas&&!reverse&&(oldV*newV<0||oldSpeed<.05)){s.vx=0;s.vz=0;newV=0;s.yawRate*=Math.exp(-dt*10);}
 s.speed=newV;s.x+=s.vx*dt;s.z+=s.vz*dt;s.distance+=(oldSpeed+Math.hypot(s.vx,s.vz))*.5*dt;
 s.gLong=ax/9.81;s.gLat=ay/9.81;
 const bodySlip=Math.abs(Math.atan2(lateral,Math.max(4,absV)));
 s.slip=clamp(Math.max(0,bodySlip-.035)*3+Math.max(0,Math.abs(alphaRear)-.10)*2+wheelspin*(c.tcs?.015:.20)+(input.handbrake&&absV>5?.35:0),0,1);
 s.tireTemp=clamp(s.tireTemp+(s.slip*absV*.10+absV*.013+Math.abs(ay)*.12-(s.tireTemp-28)*.018)*dt,25,220);
 s.tireWear=clamp(s.tireWear+absV*dt*(1+s.slip*12+Math.max(0,s.tireTemp-110)*.04)/(c.tire==='slick'?70000:c.tire==='semi'?100000:c.tire==='drag'?60000:c.tire==='endurance'?155000:180000),0,1);
 s.brakeTemp=clamp(s.brakeTemp+(braking*absV*3.2-(s.brakeTemp-30)*(.025+absV*.001*(c.brakeDucts?1.7:1)))*dt,28,1100);
 if(s.slip>.28&&absV>6)s.driftScore+=s.slip*absV*dt;
 const deliveredPower=Math.max(0,drive*v),load=p.hp>0?clamp(deliveredPower/(p.hp*745.7*DRIVELINE_EFFICIENCY),0,1):0;
 updatePowertrainTemperature(s,c,p,dt,absV,load);updateThermalFailure(s,dt);updateExhaust(s,c,dt);
 if(c.powertrain!=='ice'){
  const electricShare=p.electricHp/Math.max(1,p.hp),use=deliveredPower/1000*electricShare/.91/3600/c.battery*100;
  const recovery=regen*absV*.72/1000/3600/c.battery*100;s.battery=clamp(s.battery+(recovery-use)*dt,0,100);
 }
 const newKmh=Math.abs(newV)*3.6;s.topSpeed=Math.max(s.topSpeed,newKmh);
 if(s.zeroStart===null&&gas&&kmh<1)s.zeroStart=s.elapsed-dt;
 if(s.zeroStart!==null&&s.zeroTime===null&&newKmh>=100)s.zeroTime=s.elapsed-s.zeroStart;
 if(braking&&kmh>=99&&s.brakeStart===null)s.brakeStart=s.distance;
 if(s.brakeStart!==null&&newKmh<1&&s.brakeDistance===null)s.brakeDistance=s.distance-s.brakeStart;
 if(absV<.5&&!gas)s.zeroStart=null;
}

// Deliberately exaggerated game thresholds, not real vehicle safety limits.
export function updateThermalFailure(s,dt){
 if(s.exploded){s.thermalStage='exploded';s.explosionAge+=dt;return;}
 if(s.temp>128)s.thermalStress+=dt;else s.thermalStress=Math.max(0,s.thermalStress-dt*2);
 if(s.thermalStage==='fire')s.fireTimer+=dt;
 else if(s.temp>137&&s.thermalStress>5){s.thermalStage='fire';s.fireTimer=0;}
 else s.thermalStage=s.temp>118?'smoke':s.temp>108?'warning':'normal';
 if(s.thermalStage==='fire'){
  s.damage=clamp(s.damage+dt*3,0,100);
  if(s.temp<120){s.thermalStage='smoke';s.fireTimer=0;}
  else if(s.temp>148&&s.fireTimer>6){s.exploded=true;s.explosionAge=0;s.thermalStage='exploded';s.damage=100;}
 }
}
