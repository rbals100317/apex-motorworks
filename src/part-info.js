import {componentFamily} from './component-catalog.js';
import {CATEGORIES} from './config.js';
import {setRenderBatching} from './render-batches.js';
const names={chassis:'섀시 구조',engine:'엔진 · 배기',cooling:'냉각 회로',electric:'전기 구동계',transmission:'변속기 · 구동축',suspension:'서스펜션',wheels:'휠 · 브레이크',body:'차체 · 개폐 패널',interior:'실내 · 조작부',aero:'공력 장치'};
const fields=CATEGORIES.flatMap(c=>c.fields);
const label=(c,key)=>{const f=fields.find(f=>f.key===key);return f?.options?.find(([v])=>v===c[key])?.[1]??String(c[key]);};
export function describePart(category,c){
 const summaries={chassis:[label(c,'chassis'),label(c,'material'),`휠베이스 ${c.wheelbase.toFixed(2)} m`],engine:[c.powertrain==='ev'?'내연기관 없음':`${c.displacement.toFixed(1)} L ${c.engine}`,label(c,'aspiration'),'정밀 검사: 밸브·캠축·연료 레일·타이밍 체인'],cooling:[label(c,'radiatorCore'),`용량 ${c.radiator.toFixed(1)}×`,c.fan?'보조 팬 장착':'보조 팬 없음'],electric:[c.powertrain==='ice'?'전기 구동계 없음':`${c.motorCount} 모터 · ${c.motorPower} kW`,`${c.battery} kWh`,label(c,'motorType')],transmission:[c.drive,label(c,'gearbox'),`${c.gears}단 · 최종 감속비 ${c.finalDrive.toFixed(1)}`],suspension:[label(c,'suspension'),`${c.spring} N/mm · ${c.damper} kNs/m`,`캠버 ${c.camber}°`],wheels:[`${c.tireWidth}/${c.sidewall} R${c.rimSize}`,`${c.disc} mm · ${c.caliperPistons}피스톤`,label(c,'wheelStyle')],body:[label(c,'body'),c.body==='formula'?'열린 콕핏 · 헤일로':label(c,'doors'),`${c.length.toFixed(2)} × ${c.width.toFixed(2)} m`],interior:[label(c,'seat'),'회전 스티어링 · 작동 계기','운전석 시점 지원'],aero:[label(c,'wing'),`받음각 ${c.wingAngle}°`,`${c.splitter} cm 스플리터 · 디퓨저 ${c.diffuser}단계`]};
 return {name:names[category]||category,lines:summaries[category]||[]};
}
const inventories=new WeakMap();
export function partInventory(car){if(inventories.has(car))return inventories.get(car);const rows=[];for(const [id,name] of Object.entries(names)){const parts=car.userData.parts.filter(g=>g.userData.category===id);let triangles=0,details=0;parts.forEach(g=>g.traverse(o=>{if(!o.isMesh||o.userData.renderBatch)return;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;details+=o.userData.sourceMeshCount||1;}));if(triangles)rows.push({id,name,groups:parts.length,details,triangles:Math.round(triangles)});}inventories.set(car,rows);return rows;}

// One index per model. Recolouring and inspection do not change its topology.
const indexes=new WeakMap();
function componentIndex(car){
 if(indexes.has(car))return indexes.get(car);
 const categories=new Map(),byId=new Map();
 function visit(o,category=null,parent=null){
  if(o.userData.renderBatch)return;
  category=o.userData.category||category;
  if(o.userData.detail){
   const {id,label}=o.userData.detail,path=parent?[...parent.path,parent.id]:[],family=componentFamily(id,category,parent?.family);
   const row={id,name:label,object:o,parentId:parent?.id||null,path,depth:path.length,family,children:[],category};
   row.searchText=[id,label,family,...path.map(id=>byId.get(id)?.name||'')].join(' ').normalize('NFKC').toLocaleLowerCase().replace(/[-·]/g,' ');
   byId.set(id,row);if(!categories.has(category))categories.set(category,[]);categories.get(category).push(row);if(parent)parent.children.push(id);parent=row;
  }
  for(const child of o.children)visit(child,category,parent);
 }
 visit(car);const result={categories,byId};indexes.set(car,result);return result;
}
export function componentInventory(car,category){return componentIndex(car).categories.get(category)||[];}
export function restoreComponentVisibility(car){const saved=car.userData.inspectionVisibility;if(saved){for(const [o,visible]of saved)o.visible=visible;delete car.userData.inspectionVisibility;}}
export function isolateComponent(car,id){
 setRenderBatching(car,false);restoreComponentVisibility(car);
 const selected=componentIndex(car).byId.get(id)?.object;if(!selected)return null;
 const ancestors=new Set();for(let p=selected.parent;p;p=p.parent)ancestors.add(p);
 const saved=new Map(),show=(o,value)=>{if(o.visible!==value){saved.set(o,o.visible);o.visible=value;}};
 function visit(o){
  if(o===selected){o.traverse(child=>show(child,!child.userData.renderBatch));return;}
  if(ancestors.has(o)){show(o,true);for(const child of o.children)visit(child);}
  else show(o,false); // Prune entire sibling branches without visiting their meshes.
 }
 visit(car);car.userData.inspectionVisibility=saved;return selected;
}

const precisionDescriptions={
 'turbo-compressor':['두께가 있는 스크롤 외피·내피 · 열린 벨마우스 · 과급 출구'],
 'turbo-turbine':['내열 스크롤 · 배기 입구 · 축방향 배기 출구'],
 'turbo-center':['베어링 통과 보어 · 상부 오일 공급 · 하부 리턴 플랜지'],
 'turbo-rotor':['컴프레서 휠과 터빈 휠을 연결하는 공통 축','축·냉각측 휠·고온측 휠을 각각 검사할 수 있어.'],
 'turbo-shaft':['동축 저널 · 양끝 휠 장착부 · 육각 축 너트'],
 'turbo-compressor-wheel':['주날개 6장 · 짧은 스플리터 6장','앞·뒷면과 끝단이 있는 곡면 블레이드'],
 'turbo-turbine-wheel':['곡면 터빈 블레이드 10장 · 공통 축 장착 허브'],
 'turbo-seals':['양끝 씰 링 · 오일 디플렉터 · 축 통과 간극'],
 'turbo-heatshield':['얇은 성형 차열판 · 경사진 어깨 · 중앙 통과 구멍'],
 'turbo-wastegate':['중공 액추에이터 캔 · 장착 브래킷 · 로드 · 링크'],
 'turbo-diaphragm':['고무 다이어프램 · 내부 복귀 코일 스프링'],
 'turbo-hardware':['중앙 하우징 V 밴드 · 플랜지 볼트 · 와셔'],
 'injector-unit':['몸체 → 노즐 → 니들·스프링 → 솔레노이드 → 실링','실린더마다 별도의 조립체와 하위 부품을 선택할 수 있어.'],
 'injector-body':['연료 입구 · 중공 금속 몸체 · 커넥터 하우징'],
 'injector-nozzle':['노즐 시트 · 6개 실제 분사 구멍 · 중앙 니들 통로'],
 'injector-coil':['구리 권선 · 중공 보빈 · 단자 · 절연 엔드 플레이트'],
 'injector-needle':['원추형 니들 팁 · 가는 스템 · 솔레노이드 아마추어'],
 'injector-spring':['니들 복귀 스프링 · 상부 시트 · 중앙 연료 통로'],
 'injector-seals':['상하 O링 · 판형 고정 클립 · 몸체 접합부'],
 'throttle-body':['흡기 보어 · 버터플라이 · 구동부 · 위치 센서','주행 스로틀 입력에 따라 버터플라이가 회전해.'],
 'throttle-housing':['실제로 열린 흡기 통로 · 가공 플랜지 · 연결 립'],
 'throttle-gasket':['보어를 막지 않는 얇은 플랜지 실링'],
 'throttle-butterfly':['얇은 밸브 판 · 공통 회전축 · 체결 나사'],
 'throttle-actuator':['모터 하우징 · 축 연결부 · 방수 커넥터 · 단자'],
 'throttle-cover':['얇은 커버 · 둘레 실링 · 독립 체결 볼트'],
 'throttle-gears':['두 감속 기어 · 톱니 · 축 복귀 스프링'],
 'throttle-sensor':['위치 센서 기판 · 패키지 · 축 끝 장착부'],
 'throttle-hardware':['플랜지 장착 볼트 · 와셔 · 육각 소켓']
};
export function describeComponent(id,c){
 const detailKey=id.startsWith('injector-')?id.replace(/-\d+-\d+$/,''):id.replace(/-\d+$/,'');
 if(detailKey==='turbo-bearings')return c.turboBearing==='ball'?['두 열의 볼 · 안쪽/바깥쪽 레이스 · 케이지 · 축 간극']:['청동 저널 부싱 · 둘레 오일 홈 · 스러스트 와셔'];
 if(precisionDescriptions[detailKey])return precisionDescriptions[detailKey];
 if(id.startsWith('cam-shell-'))return ['열린 하부 · 일정한 외피 두께 · 둥근 어깨 · 관통 플러그 구멍'];
 if(id.startsWith('cam-gasket-'))return ['헤드 접합면을 따르는 둘레 실링 · 플러그 웰 씰'];
 if(id.startsWith('cam-hardware-'))return ['중공 볼트 보스 · 고무 그로밋 · 와셔·육각 체결부'];
 if(id.startsWith('cam-wells-'))return ['커버 외피를 관통하는 중공 슬리브 · 점화 플러그 통로'];
 if(id.startsWith('cam-baffle-'))return ['커버 안쪽 오일 분리실 · 엇갈린 미로 배플 · 배출구'];
 if(id.startsWith('oil-filler-'))return ['관통 주입구 · 실링 O링 · 손잡이 캡'];
 if(id==='oil-system')return ['오일 팬 → 스트레이너·픽업 → 오일 펌프 → 필터','정적 조립 구조이며 오일 유동 시뮬레이션은 아닙니다.'];
 if(id==='oil-pan'||id==='oil-pan-shell')return ['실제 내부 공간 · 성형 섬프 · 보강 리브 · 플랜지'];
 if(id==='oil-windage')return ['배출 슬롯 · 횡방향 안티 서지 배플 · 크랭크 하부 간격'];
 if(id==='oil-pickup')return ['격자 스트레이너 · 굽은 흡입관 · 펌프 연결'];
 if(id==='oil-pump'||id==='oil-pump-rotors')return ['편심 내측 로터 · 외측 링 로터 · 크랭크 구동 구멍'];
 if(id==='oil-relief')return ['압력 릴리프 플런저 · 스프링 · 엔드 플러그'];
 if(id==='oil-filter-element')return ['48개 주름 여과지 · 타공 지지 케이지 · 상하 엔드 캡'];
 if(id==='oil-filter-bypass')return ['바이패스 팝핏 · 코일 스프링 · 고무 시트'];
 if(id==='oil-filter')return [c.oilFilter==='cartridge'?'교환식 카트리지 · 육각 캡 · 리브 하우징':'스핀온 메탈 캔 · 체결 캡','하우징·실링·여과지·바이패스·입출구 어댑터를 따로 선택할 수 있어.'];
 if(id==='timing-shell')return ['열린 후면 · 얇은 둘레 벽 · 전면 보강 리브'];
 if(id==='timing-gasket')return ['체인 통로를 막지 않는 둘레 가스켓 · 크랭크 오일 씰'];
 if(id.startsWith('piston-unit-'))return ['크라운 → 링 → 핀 → 커넥팅 로드 → 분할 캡·베어링','하위 부품을 눌러 각 접합면을 살펴볼 수 있어.'];
 if(id.startsWith('piston-crown-'))return ['4개 밸브 릴리프 · 중공 스커트 · 3단 링 홈'];
 if(id.startsWith('piston-rings-'))return ['간극이 있는 압축 링 2단 · 오일 링 레일 2장','물결 형태 익스팬더와 서로 엇갈린 링 끝'];
 if(id.startsWith('piston-pin-'))return ['중공 핀 · 구리색 부싱 · 양끝 서클립'];
 if(id.startsWith('connecting-rod-'))return ['I형 단면 · 소단부 부싱 · 분리형 대단부','분할 캡과 베어링 셸은 하위 부품으로 분리했어.'];
 if(id.startsWith('rod-cap-'))return ['분할 접합면 · 두 체결 볼트 · 모서리 라운드'];
 if(id.startsWith('rod-bearing-'))return ['상하 분할 베어링 셸 · 중앙 오일 홈 · 저널 간극'];
 if(id==='timing-chain')return ['교대 내·외측 링크 플레이트 · 실제 핀 구멍 · 롤러'];
 if(id==='timing-sprockets')return ['크랭크·캠축 중심과 맞물린 스프로킷 · 체결 허브'];
 if(id==='timing-tensioner')return ['유압 플런저 · 곡면 체인 가이드'];
 if(id.startsWith('springs-'))return ['끝단 간격을 좁힌 코일 · 밸브별 독립 스프링'];
 if(id.startsWith('retainers-'))return ['리테이너 접시 · 틈이 있는 두 조각 코터'];
 if(id.startsWith('tappets-'))return ['안쪽이 빈 버킷 태핏 · 평탄한 캠 접촉면'];
 if(id.startsWith('guides-'))return ['중공 밸브 가이드 · 시트 링'];
 if(id.startsWith('spark-plugs-'))return ['리브 절연체 · 육각 체결부 · 나사산 · 접지 전극'];
 const banks=c.engine[0]==='I'?1:c.engine==='W16'?4:2,valves=Number(c.engine.slice(1))/banks*4;
 if(id.startsWith('valvetrain-'))return [`뱅크당 ${valves}개 밸브 · 실린더당 흡기 2 / 배기 2`,'밸브 스템·가이드·스프링·리테이너·태핏을 따로 모델링했습니다.'];
 if(id.startsWith('exhaust-valve-'))return ['버터플라이 플랩 · 관통 축 · 외부 구동 스토퍼'];
 if(id.startsWith('exhaust-baffles-'))return ['공명실 배플 3장 · 관통 보어 · 우회 포트','중앙 관통관과 외피를 나눠 검사합니다.'];
 if(id.startsWith('exhaust-muffler-'))return ['중공 압연 외피 · 엔드 캡 · 용접 립','하위 부품에서 공명실과 관통관을 확인합니다.'];
 if(id.startsWith('cam-cover-'))return [label(c,'engineCover')+' · 열린 안쪽 · 실제 벽 두께','가스켓·플러그 웰·오일 캡·체결부를 각각 검사합니다.'];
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
