import {applyMaterialConfig} from './car-materials.js';
const colorFields=new Set(['color','wheelColor','caliperColor','stripeColor','interiorColor','stitchColor','beltColor']);
// Pure pigment changes do not affect geometry, lighting, physics or inspection.
export function isColorOnlyChange(previous,next){let changed=false;for(const key of new Set([...Object.keys(previous),...Object.keys(next)])){if(previous[key]===next[key])continue;if(!colorFields.has(key))return false;changed=true;}return changed;}
// Unknown fields rebuild safely; only settings with no topology change bypass it.
const liveFields=new Set(['drivingAssist','dragDistance','crashPreset','exhaustTune','name','interiorColor','stitchColor','beltColor','color','finish','wheelColor','caliperColor','stripeColor','windowTint','trimMaterial','material','brakeMaterial','panelMaterial','wheelMaterial','redline','boost','regen','spring','damper','antiRoll','brakeBias','abs','tcs','esc','activeAero','tirePressure','finalDrive','differential','torqueSplit','motorPower','gears','duct','wingAngle','weather','track','sound','studioLight','raceMode','raceLaps','opponents','aiDifficulty','ghost','driveLight']);
export function canUpdateCar(previous,next){return Object.keys(next).every(key=>previous[key]===next[key]||liveFields.has(key));}
export function updateCarConfig(car,c){
 if(!canUpdateCar(car.userData.config,c))return false;
 applyMaterialConfig(car.userData.materials,car.userData.textures,c);car.userData.config={...c};
 if(car.userData.wing)car.userData.wing.rotation.x=-c.wingAngle*Math.PI/180;return true;
}
