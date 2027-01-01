// Module workers have no document import map. Use the same core as three.module.js.
import * as T from '../node_modules/three/build/three.core.js';

import {poissonFilter} from './terrain-data.js';
import * as valley from './ground.js';

export function grassData(id,extra,{path,ground,rim}=valley,isClear=()=>true){
  const transform=new T.Object3D();
  const garden=id===5;
  let seed=14207+id*809+(extra?23:0);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const count=(garden?480:592)*(extra?4:1);
  const matrices=new Float32Array(count*16), colors=new Float32Array(count*3);
  const tint=new T.Color();
  const spaced=poissonFilter(extra ? .095 : .2);
  let n=0;
  for(let i=0;i<count;i++){
    const z=garden?-4+random()*20:-3-(id+random())*8.2;
    const distance=1.7+random()**1.7*5;
    const x=garden?4.6+random()*5.3:path(z)+(i%2?1:-1)*distance;
    if(x<rim(z)+.4||(garden&&!isClear(x,z))||!spaced(x,z))continue;
    const h=(.21+random()*.4)*Math.min(1,distance-1.55);
    transform.position.set(x,ground(x,z)+.025,z);
    transform.rotation.set(0,i,0);
    const w=extra?1:1.4;
    transform.scale.set(w,h,w);
    transform.updateMatrix();
    transform.matrix.toArray(matrices,n*16);
    tint.setScalar(.52+random()*.6).toArray(colors,n++*3);
  }
  return {matrices:matrices.slice(0,n*16),colors:colors.slice(0,n*3)};
}

export function leafData({path,ground,rim}=valley){
  const matrices=new Float32Array(2800*16),colors=new Float32Array(2800*3);
  const stamp=new T.Object3D(), tint=new T.Color();
  const palette=[0xb76626,0x814821,0xd49c43,0xa53e18,0xeec363,0x77502c];
  let seed=76209,n=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let cluster=0;cluster<350;cluster++){
    const center=-5-random()*36;
    // Collect drifts around the verges, with occasional leaves on the stones.
    const offset=(random()<.5?-1:1)*(cluster%8 ? 1.7+random()*2.7 : random()*1.7);
    for(let i=0;i<8;i++){
      const z=center+(random()-.5)*1.22;
      const x=path(z)+offset+(random()-.5)*.88;
      if(x<rim(z)+.75)continue;
      const distance=Math.abs(x-path(z));
      const size=.07+random()*.12;
      const slope=(ground(x,z+.1)-ground(x,z-.1))*5;
      // The paving follows one-metre sections. Interpolate the same heights
      // to keep leaves on the stones along the steepest part of the descent.
      const base=Math.floor(z);
      const roadY=T.MathUtils.lerp(ground(x,base),ground(x,base+1),z-base)+.035;
      const onPath=distance<2.33;
      const row=Math.floor(z/2)*2;
      const turfY=T.MathUtils.lerp(ground(x,row),ground(x,row+2),(z-row)/2);
      const y=onPath?roadY:turfY;
      if(distance>=2.33&&distance<2.56)continue;
      stamp.position.set(x,y+.008+random()*.005,z);
      stamp.rotation.set(-Math.atan(slope),random()*Math.PI*2,0,'XYZ');
      stamp.scale.set(size*(.74+.48*random()),size,size);
      stamp.updateMatrix();
      stamp.matrix.toArray(matrices,n*16);
      tint.set(palette[Math.floor(random()*palette.length)]).toArray(colors,n++*3);
    }
  }
  return {matrices:matrices.slice(0,n*16),colors:colors.slice(0,n*3)};
}

export function randomSequence(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}

export const windowPots=[[-4.22,1.01,3.12,.53],[-4.22,1.01,8.85,.54],[-3.44,.076,.46,.89],[3.44,.076,.46,.89]];

export function groveData(trees,index,ground=valley.ground){
  const V=T.Vector3, random=randomSequence(index+9032);
  const dummy=new T.Object3D(), up=new T.Vector3(0,1,0);
  function stamp(rows, x,y,z,w,h,d,tint=0xffffff,direction=null) {
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    if(direction) dummy.quaternion.setFromUnitVectors(up,direction);
    else dummy.quaternion.identity();
    dummy.updateMatrix();
    rows.push([dummy.matrix.clone(),tint]);
  }
  function branch(rows,a,b,r) {
    const delta=b.clone().sub(a);
    stamp(rows,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,delta.length()+r*.76,r,0xffffff,delta.normalize());
  }
  const branches=[], sprays=[], undergrowth=[], buds=[], fallen=[];
  function shrub(x,y,z,s) {
    for(let n=0;n<6;n++) {
      const a=n*2.4, dx=Math.cos(a)*s*.3,dz=Math.sin(a)*s*.3;
      stamp(undergrowth,x+dx,y+s*(.24+random()*.15),z+dz,s*.8,s*.59,s,[0x95bd66,0x568959,0x436e52][n%3]);
      if(n%2===0)stamp(buds,x+dx,y+s*(.45+random()*.15),z+dz,s*.3,s*.27,s*.3,[0xbed7ff,0xadaaff,0xe8d5ff][n/2]);
    }
  }
  if(!index) {
    for(const [x,y,z,s] of windowPots) {
      shrub(x,y+s*.39,z,s*.88);
    }
  }
  for(const [x,z,h] of trees) {
    const y=ground(x,z), windowTree=z>0;
    const base=new V(x,y-.13,z);
    const knee=new V(x-.1,y+.29*h,z+.09);
    const fork=new V(x+.09,y+h*.48,z-.1);
    branch(branches,base,knee,h*.046);
    branch(branches,knee,fork,h*.037);
    for(let j=0;j<10;j++){
      const a=j*2.4+index+x*.44, r=h*(.14+random()*.34)*(1-j*.05);
      const dx=windowTree?-Math.abs(Math.cos(a)):Math.cos(a);
      const elbow=new V(x+dx*r,y+h*(.54+j*.035),z+Math.sin(a)*r);
      branch(branches,j<2?knee:fork,elbow,.016*h);
      for(let k=-1;k<=1;k++){
        const b=a+k*.81,reach=(.14+.18*random())*h;
        const tip=elbow.clone().add(new V((windowTree?-Math.abs(Math.cos(b)):Math.cos(b))*reach,h*(.085+random()*.21),Math.sin(b)*reach));
        branch(branches,elbow,tip.clone().lerp(elbow,.22),.007*h);
        const size=h*(.29+random()*.21);
        const tint=new T.Color().setScalar(.42+j*.073+random()*.28);
        stamp(sprays,tip.x,tip.y,tip.z,size,size*(.59+random()*.32),size,tint);
      }
    }
    if(windowTree)continue;

    for(let i=0;i<7;i++){
      const a=i*2.4, d=.2+random()*.96;
      const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
      shrub(u,ground(u,v),v,.53+random()*.7);
    }
    for(let i=0;i<94;i++) {
      const a=random()*6.28,r=.6+random()*3.8,u=x+r*Math.cos(a),v=z+r*Math.sin(a);
      if(v>-3)continue;
      stamp(fallen,u,ground(u,v)+.061,v,.023+random()*.037,.025,.025);
    }
  }
  const tilt=new T.Matrix4().makeRotationX(-1.35);
  for(const [matrix] of fallen)matrix.multiply(tilt);
  return [branches,sprays,undergrowth,buds,fallen].map(rows=>{
    const matrices=new Float32Array(rows.length*16);
    const colors=rows===branches?null:new Float32Array(rows.length*3);
    const color=new T.Color();
    rows.forEach(([matrix,tint],i)=>{
      matrix.toArray(matrices,i*16);
      if(colors)color.set(tint).toArray(colors,i*3);
    });
    return {matrices,colors};
  });
}
