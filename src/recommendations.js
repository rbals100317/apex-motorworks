import {calculate} from './physics.js';
import {sanitizeConfig} from './config.js';
export function getRecommendations(c){
 const p=calculate(c),list=[];
 const add=(id,severity,title,reason,category,label,patch)=>list.push({id,severity,title,reason,category,label,patch});
 if(p.cooling<p.heatLoad*.95){
  let patch={radiatorCore:'triple',fan:true,duct:Math.max(c.duct,75),oilCooler:c.powertrain!=='ev'};
  let radiator=c.radiator;while(radiator<4&&calculate(sanitizeConfig({...c,...patch,radiator})).cooling<p.heatLoad*1.05)radiator+=.1;
  patch.radiator=Math.min(4,Math.ceil(radiator*10)/10);
  const enough=calculate(sanitizeConfig({...c,...patch})).cooling>=p.heatLoad*.95;
  add('cooling','danger','냉각 용량 부족',`열 부하 ${p.heatLoad.toFixed(1)} / 냉각 ${p.cooling.toFixed(1)}. 연속 가속 시 과열·화재 위험.${enough?'':' 냉각을 늘린 뒤 출력도 낮춰 주세요.'}`,'cooling','냉각 보강',patch);
 }
 if(c.weather==='wet'&&!['wet','intermediate'].includes(c.tire))add('wet','danger','젖은 노면에 맞는 타이어',`${c.tire==='slick'?'슬릭은 빗길 접지가 크게 줄어듭니다.':'현재 타이어는 젖은 노면에서 접지를 잃기 쉽습니다.'} 레인 타이어를 권장합니다.`,'wheels','레인 장착',{tire:'wet'});
 if(!c.abs&&p.hp>250)add('abs','warning','급제동 휠 잠김 주의','ABS를 켜면 강한 제동 중 접지 손실을 줄일 수 있습니다.','brakes','ABS 켜기',{abs:true});
 if(!c.tcs&&p.hp/p.mass>.45)add('traction','warning','출력 대비 휠 스핀 위험',`${Math.round(p.hp/p.mass*1000)} hp/t. 가속 중 미끄러짐을 줄이려면 TCS를 켜세요. 드리프트 목적이라면 꺼 두어도 됩니다.`,'brakes','TCS 켜기',{tcs:true});
 if(p.brake<p.grip*.82)add('brakes','warning','타이어 대비 제동력 부족','접지력을 활용하려면 디스크를 키우거나 캘리퍼를 보강하세요.','brakes','제동 보강',{disc:Math.min(420,c.disc+40),caliperPistons:8});
 if(c.track==='nordschleife'&&c.rideHeight<10)add('ride','info','낮은 지상고 확인','노르트슐라이페용 설계라면 지상고에 여유를 두는 세팅을 권장합니다.','suspension','지상고 11 cm',{rideHeight:11});
 if(c.powertrain!=='ice'&&c.battery<20&&c.motorPower>250)add('battery','warning','출력 대비 배터리 용량 작음',`${c.motorPower} kW 모터에 ${c.battery} kWh. 전력을 빠르게 소모하므로 용량을 늘리면 연속 주행에 유리합니다.`,'electric','배터리 40 kWh',{battery:40});
 if(c.track==='monza'&&c.wing!=='none'&&c.wingAngle>16)add('drag','info','몬자 직선 속도 세팅','큰 윙 받음각은 긴 직선에서 저항을 늘립니다. 코너 접지와 최고속도를 비교해 보세요.','aero','받음각 10°',{wingAngle:10});
 if(c.tirePressure<1.9||c.tirePressure>2.7)add('pressure','info','타이어 공기압 확인','게임의 기준 공기압에서 크게 벗어나 접지 손실이 있습니다.','wheels','2.3 bar 적용',{tirePressure:2.3});
 if(c.camber< -3.5)add('camber','info','과도한 음의 캠버','큰 캠버는 이 게임의 직선 접지 효율을 줄입니다.','suspension','캠버 −1.8°',{camber:-1.8});
 return list;
}
