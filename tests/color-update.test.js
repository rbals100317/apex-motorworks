import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';import {isColorOnlyChange} from '../src/car-update.js';
import {makeCar,disposeCar,setCarView} from '../src/car.js';import {VehicleScene} from '../src/scene.js';import {calculate} from '../src/physics.js';
test('the color fast path excludes geometry, optics, physics and unknown settings',()=>{
 for(const field of ['color','wheelColor','caliperColor','stripeColor','interiorColor','stitchColor','beltColor'])assert(isColorOnlyChange(DEFAULT,{...DEFAULT,[field]:'#123456'}));
 for(const patch of [{},{color:'#123456',finish:'matte'},{windowTint:90},{wingAngle:30},{body:'formula'},{unknown:1}])assert(!isColorOnlyChange(DEFAULT,{...DEFAULT,...patch}));
});
test('color edits preserve geometry, exploded transforms, visibility, camera, physics and shadow cache',()=>{
 const c=sanitizeConfig({...DEFAULT,quality:'low'}),car=makeCar(c,true),inspection=makeCar(c,true),scene=Object.create(VehicleScene.prototype),p=calculate(c),view={exploded:2,open:true,isolate:'wheels'};
 setCarView(car,view);const before=[];car.traverse(o=>before.push([o,o.geometry,o.material,o.visible,o.position.clone(),o.rotation.clone()]));
 Object.assign(scene,{config:c,car,inspectionCar:inspection,p,view,renderer:{shadowMap:{needsUpdate:false}}});
 const traverse=car.traverse;let visits=0;car.traverse=function(fn){return traverse.call(this,o=>{visits++;fn(o);});};
 const next={...c,color:'#123456',wheelColor:'#abcdef',interiorColor:'#4488cc'};assert(scene.rebuild(next));assert.equal(visits,0);assert.equal(scene.p,p);assert(!scene.renderer.shadowMap.needsUpdate);
 assert.equal(car.userData.materials.paint.color.getHexString(),'123456');assert.equal(inspection.userData.materials.wheel.color.getHexString(),'abcdef');
 for(const [o,geometry,material,visible,position,rotation]of before){assert.equal(o.geometry,geometry);assert.equal(o.material,material);assert.equal(o.visible,visible);assert(o.position.equals(position));assert(o.rotation.equals(rotation));}
 car.traverse=traverse;disposeCar(car);disposeCar(inspection);
});
