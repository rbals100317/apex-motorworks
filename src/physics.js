import {getBodyProfile} from './platforms.js';
import {DEFAULT} from './config.js';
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
 const mass=420+240*density*frame*bodyScale+190*({steel:1,aluminum:.67,carbon:.4,fiberglass:.62,kevlar:.44,magnesium:.53}[c.panelMaterial])*bodyScale+engineMass+batteryMass+c.radiator*7+(c.drive==='AWD'?65:0)+(c.wing==='none'?0:9)+c.rimSize*2+(c.suspension==='active'?35:0)+({single:0,dual:5,triple:12}[c.radiatorCore])+(combustion&&c.oilCooler?7:0)+4*({alloy:3,forged:0,magnesium:-1.8,carbon:-3.5}[c.wheelMaterial])+(getBodyProfile(c.body).mass||0);
 const frontWeight=combustion?({front:.57,mid:.43,rear:.36}[c.enginePosition]):.49;
 const area=c.width*(.76+c.roofHeight)*.83;
 const wingFactor={none:0,street:.35,gt:.8,formula:1.2,swan:1,longtail:.95}[c.wing];
 const cl=.03+wingFactor*(.35+c.wingAngle*.024)*(c.wingWidth/150)+c.splitter*.009+c.canards*.045+c.diffuser*.09+(c.flatFloor?.15:0)+(c.spoiler==='none'?0:.08)+(c.sideSkirt==='venturi'?.16:c.sideSkirt==='blade'?.04:0)+(c.body==='formula'?.3:c.body==='prototype'?.25:0);
 const cd=getBodyProfile(c.body).cd+wingFactor*(.02+c.wingAngle*.0018)+c.canards*.005+c.duct*.00045+(c.flatFloor?-.018:0)+(c.rideHeight-12)*.0015+(c.hood==='scoop'?.014:0);
 const tireGrip={comfort:.88,sport:1.04,semi:1.18,slick:1.32,wet:1.02,offroad:.9,intermediate:1.1}[c.tire];
 const balance=1-Math.abs(c.spring-75)*.0012-Math.abs(c.camber+1.8)*.022+({double:.03,macpherson:-.03,multilink:.02,active:.065,pushrod:.05}[c.suspension]);
 const grip=tireGrip*(.85+c.tireWidth/1900)*balance*(1-Math.abs(c.tirePressure-2.3)*.13);
 const torque=engineHp*7127/(c.redline*.7)+(electric?c.motorPower*2.6:0);
 const cooling=c.radiator*(.65+c.duct/100)*(c.fan?1.12:1)*(c.intercooler&&combustion&&c.aspiration!=='na'?1.08:1)*({single:.82,dual:1,triple:1.28}[c.radiatorCore])+(combustion&&c.oilCooler?.65:0);
 const heatLoad=combustion?engineHp/220:hp/420;
 const brake=({steel:1,ceramic:1.13,carbon:1.2}[c.brakeMaterial])*(c.disc/350)*(.88+c.caliperPistons*.02)*(1-Math.abs(c.brakeBias-62)*.006);
 const radius=c.rimSize*.0254/2+(c.tireWidth/1000)*(c.sidewall/100);
 const aeroTop=Math.cbrt(hp*745.7*.84/(.5*1.225*cd*area))*3.6;
 const revTop=c.powertrain==='ev'?340:c.redline/60*2*Math.PI*radius/(c.finalDrive*.79)*3.6;
 const top=Math.min(aeroTop,revTop);
 const accel=Math.max(2,2.1+mass/(hp*1.08)+(c.drive==='AWD'?-.5:.3)+(1.2-grip)*1.8);
 const stopping=10000/(2*3.6*3.6*9.81*Math.min(grip,brake))+(c.abs?0:3);
 const cost=9000+mass*({steel:4,aluminum:12,carbon:40,titanium:65,magnesium:30,chromoly:10,kevlar:38}[c.material])+engineHp*80+electricHp*({pmsm:30,induction:24,axial:47}[c.motorType])+c.battery*(electric?({nmc:160,lfp:115,solid:310}[c.batteryChemistry]):0)+wingFactor*4200+(c.brakeMaterial==='steel'?600:8000);
 const warnings=[];
 if(cooling<heatLoad*.75)warnings.push('냉각 용량 부족 · 연속 주행 시 출력 제한');
 if(c.tire==='slick'&&c.weather==='wet')warnings.push('빗길 슬릭 타이어 · 접지력 크게 감소');
 if(c.rideHeight<9)warnings.push('낮은 지상고 · 노면 이탈 시 불안정');
 if(!c.tcs&&hp/mass>.45)warnings.push('TCS OFF · 가속 페달을 부드럽게 조작');
 if(c.wheelbase>c.length-1)warnings.push('긴 휠베이스 · 오버행 여유가 적음');
 return {hp,engineHp,electricHp,mass,frontWeight,area,cl,cd,grip,torque,cooling,heatLoad,brake,radius,top,accel,stopping,cost,downforce:.5*1.225*(200/3.6)**2*area*cl/9.81,warnings};
}
export function enginePowerAtRpm(c,p,rpm){
 const n=clamp(rpm/c.redline,0,1.4),peak=.8;
 // A finite low-speed torque plateau; power tends to zero with RPM.
 const rise=n/peak*(.84+.16*Math.sin(Math.min(1,n/peak)*Math.PI/2));
 return p.engineHp*(n<=peak?rise:clamp(1-((n-peak)*1.9)**2,.35,1));
}
export function tireCondition(c,temp,wear=0){const optimum={comfort:45,sport:65,semi:85,slick:95,wet:55,offroad:50,intermediate:65}[c.tire]||65;const cold=Math.max(0,optimum-temp)/optimum,hot=Math.max(0,temp-optimum-25)/85;return clamp(1-cold*.16-hot*.24-clamp(wear,0,1)*.3,.46,1);}
export function brakeEfficiency(c,temp){const fadeAt={steel:600,ceramic:800,carbon:900}[c.brakeMaterial]||600;return clamp(1-Math.max(0,temp-fadeAt)*.0008,.42,1);}
export function createState(){return {x:0,z:0,yaw:0,vx:0,vz:0,speed:0,yawRate:0,steer:0,rpm:900,gear:1,temp:78,battery:100,damage:0,slip:0,distance:0,throttle:0,braking:0,tcsActive:false,absActive:false,escActive:false,elapsed:0,zeroStart:null,zeroTime:null,topSpeed:0,brakeStart:null,brakeDistance:null,shiftTimer:0,tireTemp:32,tireWear:0,gripFactor:1,brakeFade:1,brakeTemp:35,thermalStage:'normal',thermalStress:0,fireTimer:0,exploded:false,explosionAge:0,gLong:0,gLat:0,driftScore:0};}
export function stepVehicle(s,input,c,p,dt,surface='road'){
 dt=clamp(dt,0,.0334);s.elapsed+=dt;const wet=c.weather==='wet',offroad=surface!=='road';
 const forward={x:Math.sin(s.yaw),z:Math.cos(s.yaw)},right={x:Math.cos(s.yaw),z:-Math.sin(s.yaw)};
 let v=s.vx*forward.x+s.vz*forward.z,lateral=s.vx*right.x+s.vz*right.z;
 const absV=Math.abs(v),kmh=absV*3.6;
 const gas=s.exploded?0:clamp(Number(input.gas)||0,0,1),brake=clamp(Number(input.brake)||0,0,1);
 s.throttle+=(gas-s.throttle)*Math.min(1,dt*5);s.braking+=(brake-s.braking)*Math.min(1,dt*10);
 const reverse=brake&&v<.8&&!gas&&!input.noReverse,braking=reverse?0:brake;
 const targetSteer=(input.steer||0)*.52/(1+absV*.037);s.steer+=(targetSteer-s.steer)*Math.min(1,dt*(4+c.damper*.28));
 s.gripFactor=tireCondition(c,s.tireTemp,s.tireWear);s.brakeFade=brakeEfficiency(c,s.brakeTemp);
 let mu=p.grip*s.gripFactor*(wet?({slick:.39,semi:.65,wet:.95,offroad:.77,sport:.75,comfort:.78,intermediate:.88}[c.tire]):1)*(offroad?(c.tire==='offroad'?.81:.42):1);
 const downforce=.5*1.225*v*v*p.area*p.cl,maxGrip=mu*(p.mass*9.81+downforce);
 const ratios=Array.from({length:c.gears},(_,i)=>3.25*Math.pow(.79/3.25,i/(c.gears-1)));
 s.gear=clamp(s.gear,1,c.gears);s.shiftTimer=Math.max(0,s.shiftTimer-dt);
 const wheelRpm=absV/(2*Math.PI*p.radius)*60;
 if(c.powertrain!=='ev'){
 s.rpm=Math.max(900,wheelRpm*ratios[s.gear-1]*c.finalDrive);
 if(c.gearbox==='auto'&&s.shiftTimer===0){if(s.rpm>c.redline*.91&&s.gear<c.gears){s.gear++;s.shiftTimer=.16;}else if(s.rpm<c.redline*.34&&s.gear>1){s.gear--;s.shiftTimer=.1;}}
 }else s.rpm=900+absV*125;
 const electricFraction=c.powertrain==='ice'?0:s.battery>0?1:0;
 const availableHp=s.exploded?0:enginePowerAtRpm(c,p,s.rpm)+p.electricHp*electricFraction;
 const derate=clamp(1-Math.max(0,s.temp-113)*.025-Math.max(0,s.damage-60)*.008,.3,1);
 let driveForce=availableHp*745.7*.84/Math.max(9,absV)*s.throttle*derate*(s.shiftTimer>0?.18:1);
 if(c.powertrain!=='ev'&&s.rpm>c.redline)driveForce*=.12;
 if(kmh>p.top)driveForce*=.15;
 const drivenWeight=c.drive==='AWD'?(.97-Math.abs(c.torqueSplit-45)*.0015):c.drive==='RWD'?1-p.frontWeight+.09:p.frontWeight-.05;
 const traction=maxGrip*drivenWeight*(c.differential==='lsd'?1.06:c.differential==='open'?.88:1);
 const wheelspin=Math.max(0,driveForce/Math.max(1,traction)-1);
 s.tcsActive=c.tcs&&wheelspin>.1&&gas>0;
 if(driveForce>traction)driveForce=c.tcs?traction*.98:traction*clamp(1-wheelspin*.19,.55,1);
 if(reverse)driveForce=availableHp>0?-Math.min(3800,traction*.55)*(absV>7?0:1):0;
 let brakeForce=braking*Math.min(p.brake*p.mass*10.8,maxGrip*(c.abs?.98:.73));
 s.absActive=!!(c.abs&&braking&&kmh>15&&p.brake*p.mass*10.8>maxGrip);
 if(input.handbrake){brakeForce+=p.mass*4;lateral*=1+dt*.8;}
 brakeForce*=s.brakeFade;
 const rolling=(offroad?.044:.014)*p.mass*9.81,drag=.5*1.225*p.cd*p.area*v*v*(c.activeAero&&!braking&&Math.abs(s.steer)<.015?.86:1);
 const regen=!gas&&!reverse&&c.powertrain!=='ice'?c.regen/100*p.mass*1.7:0;
 const resist=drag+rolling+brakeForce+regen,oldV=v;v+=(driveForce-Math.sign(v)*resist)/p.mass*dt;
 if(Math.sign(oldV)!==Math.sign(v)&&!gas&&!reverse)v=0;
 if(!gas&&!brake&&absV<.03)v=0;
 const idealYaw=v/Math.max(2,c.wheelbase)*Math.tan(s.steer),limitYaw=(maxGrip/p.mass)/Math.max(3,absV);
 let targetYaw=clamp(idealYaw,-limitYaw,limitYaw);
 const oversteer=!c.tcs&&gas&&c.drive!=='FWD'?Math.min(1.1,wheelspin*.32)*s.steer:0;
 if(input.handbrake&&absV>5)targetYaw*=1.8;
 targetYaw+=oversteer;
 s.escActive=!!(c.esc&&(Math.abs(lateral)>1.3||Math.abs(oversteer)>.04));
 const response=c.suspension==='active'?6.5:4.2+c.antiRoll*.06;
 s.yawRate+=(targetYaw-s.yawRate)*Math.min(1,dt*response);s.yaw+=s.yawRate*dt;
 const lateralDecay=(c.esc?4.6:3)*mu*(input.handbrake?.23:1)*(1-clamp(wheelspin*.08,0,.3));
 lateral*=Math.exp(-dt*lateralDecay);lateral-=s.yawRate*absV*dt*(input.handbrake?1.3:.3);
 if(c.esc)lateral*=Math.exp(-dt*2);
 s.slip=clamp(Math.abs(lateral)/4+wheelspin*(c.tcs?.02:.23)+(Math.abs(idealYaw)>limitYaw?.3:0),0,1);
 s.vx=Math.sin(s.yaw)*v+Math.cos(s.yaw)*lateral;s.vz=Math.cos(s.yaw)*v-Math.sin(s.yaw)*lateral;
 s.x+=s.vx*dt;s.z+=s.vz*dt;s.speed=v;s.distance+=absV*dt;s.topSpeed=Math.max(s.topSpeed,kmh);
 s.gLong=(v-oldV)/Math.max(.001,dt)/9.81;s.gLat=s.yawRate*v/9.81;
 s.tireTemp=clamp(s.tireTemp+(s.slip*absV*.14+absV*.009-(s.tireTemp-28)*.025)*dt,25,220);
 s.tireWear=clamp((s.tireWear||0)+absV*dt*(1+s.slip*12+Math.max(0,s.tireTemp-110)*.04)/(c.tire==='slick'?70000:c.tire==='semi'?100000:180000),0,1);
 s.brakeTemp=clamp(s.brakeTemp+(braking*absV*4-(s.brakeTemp-30)*(.025+absV*.001))*dt,28,1100);
 if(s.slip>.28&&absV>6)s.driftScore+=s.slip*absV*dt;
 const heat=p.heatLoad*s.throttle*(.6+kmh/300)*.48,cooling=p.cooling*(s.temp-35)*(.0025+kmh*.000018);
 s.temp=clamp(s.temp+(heat-cooling+(s.thermalStage==='fire'?1.1:0))*dt,35,170);
 updateThermalFailure(s,dt);
 if(c.powertrain!=='ice'){const use=p.electricHp*.7457/({pmsm:.95,induction:.9,axial:.97}[c.motorType]||.95)*s.throttle*electricFraction/3600/c.battery*100,recovery=(braking||!gas)&&absV>2?c.regen/100*.06:0;s.battery=clamp(s.battery+(recovery-use)*dt,0,100);}
 if(s.zeroStart===null&&gas&&kmh<1)s.zeroStart=s.elapsed;
 if(s.zeroStart!==null&&s.zeroTime===null&&kmh>=100)s.zeroTime=s.elapsed-s.zeroStart;
 if(braking&&kmh>=99&&s.brakeStart===null)s.brakeStart=s.distance;
 if(s.brakeStart!==null&&kmh<1&&s.brakeDistance===null)s.brakeDistance=s.distance-s.brakeStart;
 if(absV<.5&&!gas)s.zeroStart=null;
 return s;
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
