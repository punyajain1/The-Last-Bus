import * as T from 'three';

function randomSequence(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}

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
  }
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
  function batch(parent,geo,mat,rows) {
    if(!rows.length)return;
    const mesh=new T.InstancedMesh(geo,mat,rows.length);
    rows.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix);
      if (mat!==wood)mesh.setColorAt(i,new T.Color(tint));
    });
    parent.add(mesh);
    return mesh;
  }
  const petals=new T.MeshBasicMaterial({color:0xffc2d4,side:T.DoubleSide,toneMapped:false});
  const petal=new T.CircleGeometry(1,6);
  const pot=new T.CylinderGeometry(1,.7,1,12);
  const glaze=new T.MeshLambertMaterial({color:0x597278});
  const V=T.Vector3;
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

  function grove(trees,index) {
    const group=new T.Group(), random=randomSequence(index+9032);
    const branches=[], sprays=[], undergrowth=[], buds=[], fallen=[];
    function shrub(x,y,z,s) {
      for(let n=0;n<6;n++) {
        const a=n*2.4, dx=Math.cos(a)*s*.3,dz=Math.sin(a)*s*.3;
        stamp(undergrowth,x+dx,y+s*(.24+random()*.15),z+dz,s*.8,s*.59,s,[0x95bd66,0x568959,0x436e52][n%3]);
        if(n%2===0)stamp(buds,x+dx,y+s*(.45+random()*.15),z+dz,s*.3,s*.27,s*.3,[0xbed7ff,0xadaaff,0xe8d5ff][n/2]);
      }
    }
    if(!index) {
      for(const [x,y,z,s] of [[-4.22,1.01,3.12,.53],[-4.22,1.01,8.85,.54],[-3.44,.076,.46,.89],[3.44,.076,.46,.89]]) {
        const m=new T.Mesh(pot,glaze);
        m.scale.set(s*.28,s*.41,s*.28);
        m.position.set(x,y+s*.205,z);
        group.add(m);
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
    batch(group,twig,wood,branches);
    batch(group,paper,leaves,sprays);
    batch(group,paper,shrubs,undergrowth);
    batch(group,paper,flowers,buds);
    const tilt=new T.Matrix4().makeRotationX(-1.35);
    for(const [matrix] of fallen)matrix.multiply(tilt);
    batch(group,petal,petals,fallen);
    return group;
  }
  stands.forEach((trees,i)=>{
    for(const [x,z] of trees)if(z<0) blocks.push([x,z,.48,.48]);
    if(!i)scene.add(grove(trees,i));
    else queue.add(trees[1][0],trees[1][1],44,()=>grove(trees,i));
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
      stamp(floating,u,ground(x,z)+.12,v,1,1,h);
    }
  }
  batch(scene,petal,drift,floating);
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
