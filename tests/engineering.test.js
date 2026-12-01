import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {runBench,BENCH_METRICS,metricDelta,benchCSV} from '../src/engineering.js';
import {calculate,enginePowerAtRpm,createState,stepVehicle,tireCondition,brakeEfficiency} from '../src/physics.js';
const config=patch=>sanitizeConfig({...DEFAULT,...patch});

test('bench is deterministic, preserves the input and uses comparable automatic shifts',()=>{
 const c=config({gearbox:'manual'}),before=JSON.stringify(c),a=runBench(c),b=runBench(c);
 assert.equal(JSON.stringify(c),before);assert.deepEqual(a,b);assert.equal(a.config.gearbox,'auto');
 assert(a.zero100>1&&a.zero100<10);assert(a.zero200>a.zero100);assert(a.quarterTime>a.zero100);assert(a.brakeDistance>20&&a.brakeDistance<60);assert.equal(a.trace.length,360);
 for(const metric of BENCH_METRICS)assert(Number.isFinite(a[metric.key]));
});
test('bench exposes slower wet-slick braking and never fabricates an unreachable speed',()=>{
 const wet=runBench(config({weather:'wet',tire:'slick'})),rain=runBench(config({weather:'wet',tire:'wet'}));assert(wet.brakeDistance>rain.brakeDistance*1.4);
 const slow=runBench(config({powertrain:'ev',motorPower:40,battery:100,body:'suv',material:'steel',panelMaterial:'steel'}));assert.equal(slow.zero200,null);assert(slow.topSpeed<200);
 assert(!benchCSV(slow).includes('NaN'));assert(!benchCSV(slow).includes('null'));
});
test('electric benchmark ignores combustion settings and shows gradual thermal stress',()=>{
 const a=runBench(config({powertrain:'ev',engine:'I3',displacement:1,aspiration:'na'})),b=runBench(config({powertrain:'ev',engine:'W16',displacement:8,aspiration:'quad',boost:2}));
 for(const key of ['zero100','zero200','brakeDistance','topSpeed','temp'])assert.equal(a[key],b[key]);assert(a.batteryUsed>0);assert(a.power.every(p=>p.hp===0));
 const hot=runBench(config({powertrain:'ice',engine:'W16',displacement:8,aspiration:'quad',boost:2,radiator:1,radiatorCore:'single',duct:10,fan:false,oilCooler:false}));assert(!hot.failed);assert(hot.temp>105&&hot.temp<125);
});
test('engine curve has finite torque near idle and reaches rated power at its peak',()=>{
 const c=config({powertrain:'ice',engine:'I4',displacement:2,aspiration:'na'}),p=calculate(c);
 assert.equal(enginePowerAtRpm(c,p,0),0);assert.equal(enginePowerAtRpm(c,p,c.redline*.8),p.engineHp);
 const torque=rpm=>enginePowerAtRpm(c,p,rpm)*7127/rpm;
 assert(torque(900)<torque(c.redline*.8)*1.1);assert(enginePowerAtRpm(c,p,c.redline)<p.engineHp);
});
test('tyre temperature, wear and brake heat change actual stopping performance',()=>{
 const c=config({powertrain:'ice',tire:'slick',brakeMaterial:'steel'}),p=calculate(c);
 assert(tireCondition(c,95)>tireCondition(c,32));assert(tireCondition(c,95)>tireCondition(c,190));assert(tireCondition(c,95,0)>tireCondition(c,95,1));assert(brakeEfficiency(c,1000)<brakeEfficiency(config({brakeMaterial:'carbon'}),1000));
 function stop(wear,heat){const s=createState();s.vz=s.speed=100/3.6;s.tireTemp=95;s.tireWear=wear;s.brakeTemp=heat;for(let i=0;i<2400&&s.speed>.01;i++)stepVehicle(s,{brake:1,noReverse:true},c,p,1/120);assert(s.speed>=0&&s.speed<.01);return s.distance;}
 assert(stop(1,35)>stop(0,35));assert(stop(0,1050)>stop(0,35));
});
test('comparison delta respects metric direction and missing measurements',()=>{
 assert(metricDelta({zero100:3},{zero100:4},BENCH_METRICS[0]).improved);assert(metricDelta({topSpeed:300},{topSpeed:250},BENCH_METRICS[4]).improved);assert.equal(metricDelta({zero100:null},{zero100:4},BENCH_METRICS[0]),null);
});
