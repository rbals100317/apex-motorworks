// Classification is independent of display order and mesh/material batching.
const rules={
 engine:[['회전체 · 피스톤',/^(pistons-|piston-|connecting-rod-|rod-|crankshaft$|flywheel)/],['실린더 · 헤드',/^(cylinder-|cam-|camshafts-|valvetrain-|valve-set-|valves-|guides-|springs-|retainers-|tappets-)/],['점화 · 연료',/^(ignition-|spark-|coil-|fuel-|injector-|injectors-)/],['타이밍 구동',/^timing-/],['흡기 · 과급',/^(intake|throttle-|turbo-|accessory-)/],['윤활 · 주조체',/^(crankcase|oil-)/],['배기 · 차열',/^exhaust/],['보조 장치 · 배선',/^(engine-accessories|engine-sensors|engine-harness|alternator|starter)/]],
 wheels:[['타이어 · 림',/^(tire-|rim-|wheel-hardware-)/],['제동 장치',/^(rotor-|caliper-|brake-duct-)/]],
 electric:[['배터리 · 고전압',/^(battery|hv-disconnect)/],['모터 · 전력 변환',/^(drive-motor-|motor-housing-|inverter-|hv-harness-)/]],
 cooling:[['열교환기',/^(radiator|intercooler|oil-cooler)/],['배관 · 순환',/^(coolant|charge)/]],
 transmission:[['변속기',/^gearbox/],['최종 구동 · 조인트',/^(differential-|prop-shaft)/]],
 suspension:[['조향 계통',/^steering/],['현가 · 댐퍼',/./]],
 chassis:[['차실 · 격벽',/^(floor|bulkhead|wheel-tub)/],['마운트 · 구조',/^(engine-mount|subframe|frame|roll|strut-brace)/],['보조 장치 · 배선',/^(service|wiring)/]],
 body:[['도어 · 개폐',/^(door-|hood|bonnet|tailgate)/],['램프 · 범퍼',/^(fascia-|headlamp|rear-lamp|registration)/],['외장 · 접합부',/./]],
 interior:[['좌석 · 안전 장치',/^(seat-|harness|belt)/],['조작 · 계기',/^(dashboard|instrument|steering|console|pedal)/],['실내 마감',/./]],
 aero:[['공력 표면 · 지지대',/./]]
};
export function componentFamily(id,category,parentFamily){return rules[category]?.find(([,pattern])=>pattern.test(id))?.[0]||parentFamily||'전체 조립체';}
const normalize=s=>String(s).normalize('NFKC').toLocaleLowerCase().replace(/[-·]/g,' ');
export function filterComponents(rows,{family='',query=''}={}){const words=normalize(query).trim().split(/\s+/).filter(Boolean);return rows.filter(r=>(!family||r.family===family)&&words.every(word=>r.searchText.includes(word)));}
