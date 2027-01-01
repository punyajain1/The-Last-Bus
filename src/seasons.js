import {groveData,randomSequence,windowPots} from './scenery-data.js';
import {instances} from './streaming.js';
import {backlight} from './surfaces.js';
import * as T from 'three';

// Paint a spray of flowers or leaves once. A shared texture gives the small
// twigs a scalloped edge without modelling thousands of individual flowers.
function sprayTexture(blossom) {
  const random = randomSequence(729);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  function ellipse(x, y, w, h, a, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, a, 0, 2*Math.PI);
    ctx.fill();
  }
  const tufts = [];
  for (let i=0; i<57; i++) {
    const a=i*2.4, r=Math.sqrt(random())*92;
    tufts.push([128+Math.cos(a)*r,128+Math.sin(a)*r,13+random()*15]);
  }
  tufts.sort((a,b)=>b[1]-a[1]);
  for (const [x,y,r] of tufts) {
    const value=1.03-y/430+random()*.18;
    const tint=light=>{
      const v=Math.min(255,Math.floor(255*(value+light)));
      return blossom?'rgb(255,'+v+','+Math.min(255,v+14)+')':'rgb('+v+','+v+','+v+')';
    };
    ellipse(x,y,r*.88,r*.79,0,tint(-.14));
    for (let i=0;i<21;i++) {
      const a=i*2.4, d=random()*r;
      const u=x+Math.cos(a)*d, v=y+Math.sin(a)*d;
      const color=tint(random()*.32-.04-(v-y)/115);
      if (blossom) {
        for(let j=0;j<5;j++){
          const t=j*1.257+a;
          ellipse(u+Math.cos(t)*3,v+Math.sin(t)*3,3.5,2.5,t,color);
        }
        ellipse(u,v,1.45,1.45,0,'#dc7c78');
      } else ellipse(u,v,4+random()*7,3.6,a,color);
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function plantSeasons(scene, queue, ground, blocks, surfaces) {
  const petalMap=sprayTexture(true), leafMap=sprayTexture(false);
  const paper=new T.PlaneGeometry();
  const twig=new T.CylinderGeometry(.61,1,1,7);
  const wood=new T.MeshLambertMaterial({color:0x654039});
  const clock={value:0};
  const leaves=new T.MeshBasicMaterial({map:leafMap,alphaTest:.42,toneMapped:false});
  const shrubs=leaves.clone(), flowers=leaves.clone();
  for (const mat of [leaves,shrubs,flowers]) {
    mat.onBeforeCompile=shader=>{
      shader.uniforms.breezeTime=clock;
      shader.vertexShader='uniform float breezeTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 center = instanceMatrix[3];
        vec4 mvPosition = modelViewMatrix * center;
        float wind=sin(center.x*1.7+center.z+breezeTime*1.4)*.036;
        vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        mvPosition.xy += (position.xy+vec2(wind*(position.y+.5),0.))*size;
        gl_Position=projectionMatrix*mvPosition;
      `);
    };
    backlight(mat,'card');
  }
  const petals=new T.MeshBasicMaterial({color:0xffc2d4,side:T.DoubleSide,toneMapped:false});
  const petal=new T.CircleGeometry(1,6);
  const pot=new T.CylinderGeometry(1,.7,1,12);
  const glaze=new T.MeshLambertMaterial({color:0x597278});
  // West-window cherries grow from the lip of the gorge. Keep their branches
  // outside the plaster wall, with a clear view between them across the valley.
  const stands=[
    [[-5.25,2.35,3.55],[-5.23,9.72,4.3],[-3.85,-5.6,4.3],[4.82,-8.1,4.85]],
    [[-1.6,-13,5.6],[9.32,-15,5.2],[1.4,-21,4.6],[9.9,-25,5.8]],
    [[-.5,-29,4.8],[9.5,-32,5.7],[-3.9,-37,5.25],[7.4,-40,4.7]],
    [[-4.3,-45,5.2],[8.1,-46,4.6],[-3.3,-54,5],[5.32,-59.42,4.7]],
    [[-7.2,-59,5.5],[-15.8,-63.3,5.35],[-5.3,-68,4.5],[8,-68,5.1]],
    [[-3.95,-73.6,5.1],[6,-78,5],[-5,-82,5.4]],
    [[16.4,-22,5.4],[16,-30,5.2],[26,-34,4.8],[20,-6.7,5.6]]
  ];
  // One baked wash follows the terrain and paths, including uneven slopes.
  // Small canopy shadows don't require another real-time shadow pass.
  const shade=document.createElement('canvas');
  shade.width=768; shade.height=1536;
  const ctx=shade.getContext('2d');
  ctx.fillStyle='white';
  ctx.fillRect(0,0,shade.width,shade.height);
  ctx.setTransform(16,0,0,16,256,1440);
  const dice=randomSequence(521);
  const brush=document.createElement('canvas');
  brush.width=brush.height=64;
  const ink=brush.getContext('2d');
  const feather=ink.createRadialGradient(32,32,0,32,32,32);
  feather.addColorStop(0,'#10253d');
  feather.addColorStop(.61,'#10253da8');
  feather.addColorStop(1,'#10253d00');
  ink.fillStyle=feather;
  ink.fillRect(0,0,64,64);
  function shadow(x,z,r,opacity) {
    ctx.globalAlpha=opacity;
    ctx.drawImage(brush,x-r,z-r,r*2,r*2);
  }
  for(const [x,z,h] of stands.flat()){
    if(z>0)continue;
    shadow(x,z,h*.57,.62);
    for(let n=0;n<95;n++){
      const a=n*2.4,r=Math.sqrt(dice())*h*.69;
      shadow(x+2.5+r*Math.cos(a),z+1.1+r*.7*Math.sin(a),.21+dice()*.86,.15+dice()*.25);
    }
  }
  // Ground the larger fixtures in the same baked shade as the trees.
  for (const [x,z,w,d] of [
    [-8,-49.54,4.3,1.04], [-9.73,-48.91,1.2,.38], [-6.45,-48.89,1.04,.78],
    [-3.76,-50.77,1.5,1.93], [7.4,-56.8,1.58,1.12],
    [7.35,-55.62,.46,.41], [6.56,-56,.46,.41],
  ]) {
    ctx.globalAlpha=.68;
    ctx.drawImage(brush,x-w,z-d,2*w,2*d);
  }
  // Feather contact shade around trunk feet, low plants and building bases.
  for(const [x,z,w,d] of blocks){
    if(z>5||z< -89||x< -15||x>31)continue;
    ctx.globalAlpha=.31;
    ctx.drawImage(brush,x-w-.55,z-d-.55,2*w+1.1,2*d+1.1);
  }
  // Keep clamp-to-edge samples outside the planting area neutral.
  ctx.resetTransform();
  ctx.globalAlpha=1;
  ctx.strokeStyle='white';ctx.lineWidth=8;
  ctx.strokeRect(0,0,shade.width,shade.height);
  const map=new T.CanvasTexture(shade);
  for(const surface of surfaces) {
    const p=surface.geometry.attributes.position,uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      uv[2*i]=(p.getX(i)+16)/48;
      uv[2*i+1]=(6-p.getZ(i))/96;
    }
    surface.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    surface.material.map=map;
  }

  function grove(trees,index,data=groveData(trees,index,ground)){
    const group=new T.Group();
    if(!index){
      for(const [x,y,z,s] of windowPots){
        const m=new T.Mesh(pot,glaze);
        m.scale.set(s*.28,s*.41,s*.28);
        m.position.set(x,y+s*.205,z);
        group.add(m);
      }
    }
    const parts=[[twig,wood],[paper,leaves],[paper,shrubs],[paper,flowers],[petal,petals]];
    parts.forEach(([geo,mat],i)=>{
      if(data[i].matrices.length)group.add(instances(geo,mat,data[i]));
    });
    return group;
  }
  stands.forEach((trees,i)=>{
    for(const [x,z] of trees)if(z<0) blocks.push([x,z,.48,.48]);
    if(!i)scene.add(grove(trees,i));
    else queue.add(trees[1][0],trees[1][1],44,data=>grove(trees,i,data),undefined,{type:'grove',trees,index:i});
  });

  // Falling petals follow the planted trees, never the camera or the café floor.
  const drift=petals.clone();
  drift.onBeforeCompile=shader=>{
    shader.uniforms.breezeTime=clock;
    shader.vertexShader='uniform float breezeTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 p=instanceMatrix[3];
      float seed=float(gl_InstanceID)*17.73;
      float t=fract(seed+breezeTime*(.09+.04*sin(seed)));
      p.y+= (1.-t)*instanceMatrix[2].z;
      p.z+=sin(t*5.+seed)*.82;
      p.x+=sin(t*6.+seed)*.57;
      vec4 mvPosition=modelViewMatrix*p;
      mvPosition.xy+=position.xy*vec2(.032*cos(t*14.+seed),.02)*smoothstep(0.,.09,min(t,1.-t));
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
  const floating=[], rng=randomSequence(66);
  for(const [x,z,h] of stands.flat()){
    for(let n=0;n<26;n++){
      const u=x+(rng()-.5)*h,v=z+(rng()-.5)*h;
      if(z>0&&u>-5.1)continue;
      floating.push(1,0,0,0,0,1,0,0,0,0,h,0,u,ground(x,z)+.12,v,1);
    }
  }
  scene.add(instances(petal,drift,{matrices:new Float32Array(floating)}));
  return {
    animate(dt){clock.value+=dt;},
    setSeason(i,day,golden) {
      const spring=i===2;
      leaves.map=spring?petalMap:leafMap;
      leaves.color.set([0xf68c38,0xedf6fc,0xffdee7,0x69bd49][i]).multiplyScalar(.31+.69*day-.16*golden);
      shrubs.color.set([0xc4aa6d,0xcdd8df,0xe2f8ab,0x9cffab][i]);
      flowers.visible=spring||i===3;
      flowers.map=spring?petalMap:leafMap;
      flowers.color.set(spring?0xffbdca:0xa9c7ff);
      shrubs.color.multiplyScalar(.35+.65*day);
      flowers.color.multiplyScalar(.46+.54*day);
      petals.visible=drift.visible=spring;
    }
  };
}
