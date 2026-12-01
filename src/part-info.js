import {CATEGORIES} from './config.js';
import {setRenderBatching} from './render-batches.js';
const names={chassis:'섀시 구조',engine:'엔진 · 배기',cooling:'냉각 회로',electric:'전기 구동계',transmission:'변속기 · 구동축',suspension:'서스펜션',wheels:'휠 · 브레이크',body:'차체 · 개폐 패널',interior:'실내 · 조작부',aero:'공력 장치'};
const fields=CATEGORIES.flatMap(c=>c.fields);
const label=(c,key)=>{const f=fields.find(f=>f.key===key);return f?.options?.find(([v])=>v===c[key])?.[1]??String(c[key]);};
export function describePart(category,c){
 const summaries={chassis:[label(c,'chassis'),label(c,'material'),`휠베이스 ${c.wheelbase.toFixed(2)} m`],engine:[c.powertrain==='ev'?'내연기관 없음':`${c.displacement.toFixed(1)} L ${c.engine}`,label(c,'aspiration'),'정밀 검사: 밸브·캠축·연료 레일·타이밍 체인'],cooling:[label(c,'radiatorCore'),`용량 ${c.radiator.toFixed(1)}×`,c.fan?'보조 팬 장착':'보조 팬 없음'],electric:[c.powertrain==='ice'?'전기 구동계 없음':`${c.motorCount} 모터 · ${c.motorPower} kW`,`${c.battery} kWh`,label(c,'motorType')],transmission:[c.drive,label(c,'gearbox'),`${c.gears}단 · 최종 감속비 ${c.finalDrive.toFixed(1)}`],suspension:[label(c,'suspension'),`${c.spring} N/mm · ${c.damper} kNs/m`,`캠버 ${c.camber}°`],wheels:[`${c.tireWidth}/${c.sidewall} R${c.rimSize}`,`${c.disc} mm · ${c.caliperPistons}피스톤`,label(c,'wheelStyle')],body:[label(c,'body'),c.body==='formula'?'열린 콕핏 · 헤일로':label(c,'doors'),`${c.length.toFixed(2)} × ${c.width.toFixed(2)} m`],interior:[label(c,'seat'),'회전 스티어링 · 작동 계기','운전석 시점 지원'],aero:[label(c,'wing'),`받음각 ${c.wingAngle}°`,`${c.splitter} cm 스플리터 · 디퓨저 ${c.diffuser}단계`]};
 return {name:names[category]||category,lines:summaries[category]||[]};
}
export function partInventory(car){const rows=[];for(const [id,name] of Object.entries(names)){const parts=car.userData.parts.filter(g=>g.userData.category===id);let triangles=0,details=0;parts.forEach(g=>g.traverse(o=>{if(!o.isMesh||o.userData.renderBatch)return;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;details+=o.userData.sourceMeshCount||1;}));if(triangles)rows.push({id,name,groups:parts.length,details,triangles:Math.round(triangles)});}return rows;}

// Stable semantic assembly IDs survive material batching and configuration changes.
export function componentInventory(car,category){const rows=[];car.traverse(o=>{if(!o.userData.detail)return;let parent=o,owner=null;while(parent){if(parent.userData.category)owner=parent.userData.category;parent=parent.parent;}if(owner===category)rows.push({id:o.userData.detail.id,name:o.userData.detail.label,object:o});});return rows;}
export function restoreComponentVisibility(car){const saved=car.userData.inspectionVisibility;if(saved){for(const [o,visible]of saved)o.visible=visible;delete car.userData.inspectionVisibility;}}
export function isolateComponent(car,id){setRenderBatching(car,false);restoreComponentVisibility(car);let selected=null;car.traverse(o=>{if(o.userData.detail?.id===id)selected=o;});if(!selected)return null;const ancestors=new Set();let parent=selected;while(parent){ancestors.add(parent);parent=parent.parent;}const descendants=new Set();selected.traverse(o=>descendants.add(o));const saved=new Map();car.traverse(o=>{saved.set(o,o.visible);o.visible=!o.userData.renderBatch&&(ancestors.has(o)||descendants.has(o));});car.userData.inspectionVisibility=saved;return selected;}

export function describeComponent(id,c){
 const banks=c.engine[0]==='I'?1:c.engine==='W16'?4:2,valves=Number(c.engine.slice(1))/banks*4;
 if(id.startsWith('valvetrain-'))return [`뱅크당 ${valves}개 밸브 · 실린더당 흡기 2 / 배기 2`,'밸브 스템·가이드·스프링·리테이너·태핏을 따로 모델링했습니다.'];
 if(id.startsWith('cam-cover-'))return ['곡면 커버 · 가장자리 실링 · 볼트 장착부','분해 보기에서 헤드 위로 분리됩니다.'];
 if(id.startsWith('ignition-'))return ['실린더별 점화 코일 · 커넥터 · 배선 분기'];
 if(id.startsWith('fuel-rail-'))return ['중공 연료 레일 · 인젝터 · 실링 링 · 양단 피팅'];
 if(id==='timing-drive')return ['크랭크·캠축 중심에 맞춘 스프로킷','연결 링크·롤러 체인 · 가이드 · 텐셔너'];
 if(id==='flywheel-coupling')return ['크랭크와 변속기 입력축을 잇는 플라이휠','벨하우징 접합면 · 링 기어 · 체결 볼트'];
 if(id==='radiator-fans')return ['팬 블레이드 · 허브 모터 · 링 슈라우드 · 지지 스트럿'];
 if(id==='battery-cases')return ['좌우 분리 케이스 · 중앙 구동계 통로 · 밀폐 실링'];
 if(id==='battery-modules')return ['12개 셀 모듈 · 절연 프레임 · 구리 버스바'];
 if(id.startsWith('hv-harness-'))return ['낮은 서비스 통로를 따르는 배선','방수 커넥터 · 실링 · 고정 클립'];
 if(id.startsWith('inverter-'))return ['모터 옆에 배치한 인버터 · 냉각 플레이트 · 덮개'];
 return null;
}
