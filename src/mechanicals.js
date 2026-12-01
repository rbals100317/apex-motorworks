import {buildEngine} from './engine-model.js';
import {buildAncillaries} from './powertrain-model.js';
import {buildServiceSystems} from './service-systems.js';
import {buildChassis} from './chassis-model.js';
export function buildMechanicals(ctx){buildChassis(ctx);const engine=buildEngine(ctx);ctx.engine=engine;buildAncillaries(ctx,engine);buildServiceSystems(ctx,engine);}
export {buildWheels} from './wheel-model.js';
