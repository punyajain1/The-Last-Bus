// Module workers have no document import map. Use the same core as three.module.js.
import * as T from '../node_modules/three/build/three.core.js';

export const descent=z=>T.MathUtils.smoothstep(-z,4,42);
export const rim=z=>-5.35-16*descent(z)+Math.min(1,descent(z)*5)*1.1*Math.sin(z*.19);
export const shelf=z=>-9*descent(z);
export function ground(x,z){
  const outward=rim(z)-x;
  if(outward<=0)return shelf(z)+Math.max(0,x-19)*.28;
  const wall=Math.min(1,outward/6);
  const talus=Math.min(1,Math.max(0,outward-6)/25);
  const gorge=shelf(z)-wall*(31+2*Math.sin(z*.31)+1.25*Math.cos(x*.27+z*.48)*Math.max(0,1-outward/30))-talus*11+Math.max(0,outward-50)*.29;
  // The gorge floor flattens out below the walkable shelf.
  return T.MathUtils.lerp(gorge,-47,T.MathUtils.smoothstep(outward,20,30)*(1-T.MathUtils.smoothstep(outward,51,75)));
}
export const path=z=>z<-42?4*Math.sin(-(z+42)*.076):6*Math.sin(-z*Math.PI/42)**2;
