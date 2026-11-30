import {buildEngine} from './engine-model.js';
import {buildAncillaries} from './powertrain-model.js';
import {buildChassis} from './chassis-model.js';
export function buildMechanicals(ctx){buildChassis(ctx);buildAncillaries(ctx,buildEngine(ctx));}
export {buildWheels} from './wheel-model.js';
