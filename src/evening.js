import * as T from 'three';
import {norenPrint} from './teahouse.js';

const tileGeometry=new T.BoxGeometry();
const tileMaterial=new T.MeshStandardMaterial({roughness:.42,metalness:.08});

// Lay overlapping courses along each pitch, in the roof's own coordinate space.
export function tileRoof(scene, roof, clay) {
  const {x:width, y:depth, z:length}=roof.scale;
  const columns=Math.ceil(length/.34), courses=Math.ceil(width/.32);
  const count=columns*courses;
  const tiles=new T.InstancedMesh(tileGeometry,tileMaterial,count);
  tiles.receiveShadow=true;
  const stamp=new T.Object3D();
  const palette=clay?[0xaa5742,0x873929,0x984936,0xb9674e]:[0x375062,0x43576a,0x536673,0x344459];
  const direction=-Math.sign(roof.rotation.z);
  tiles.position.copy(roof.position);
  tiles.rotation.copy(roof.rotation);
  for(let i=0;i<count;i++){
    const row=Math.floor(i/columns),col=i%columns;
    stamp.position.set(((row+.5)/courses-.5)*width*direction,depth/2+.021,((col+.5)/columns-.5)*length);
    stamp.rotation.z=direction*.104;
    stamp.scale.set(width/courses+.045,.055,length/columns-.009);
    stamp.updateMatrix();
    tiles.setMatrixAt(i,stamp.matrix);
    const shade=Math.abs(Math.sin(i*51.48+roof.position.x)*1548);
    tiles.setColorAt(i,new T.Color(palette[Math.floor(shade)%4]));
  }
  tiles.computeBoundingSphere();
  tiles.frustumCulled=true;
  scene.add(tiles);
}

// Each strip hangs from a fixed rail. Gravity and drag pull it back after a gust.
export function noren(scene){
  const panels=[];
  for(let panel=-2;panel<=2;panel++){
    const geometry=new T.PlaneGeometry(1.03,.88,12,10);
    const map=norenPrint(panel);
    const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.35});
    // The text faces guests entering from the terrace. Mirror the UVs on the inside.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        'vec2 clothUV=gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y); diffuseColor*=texture2D(map,clothUV);')
        .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=texture2D(emissiveMap,clothUV).rgb;');
    };
    const cloth=new T.Mesh(geometry,material);
    cloth.position.set(panel*1.07,3.09,1.55);
    scene.add(cloth);
    const positions=geometry.attributes.position;
    panels.push({panel,geometry,positions,velocity:new Float32Array(positions.count)});
  }

  let skipFrame=0;
  return (time,dt,active=true,lite=false,strength=.5)=>{
    if(!active)return;
    // Halve cloth physics + normal recomputation cost in MacBook Air Mode (~12.5 Hz).
    if(lite&&((skipFrame^=1)===1))return;
    const stepDt=lite?dt*2:dt;
    for(const {panel,geometry,positions,velocity} of panels){
      const gust=(.5+.5*Math.sin(time*1.6+panel*.42))*(.5+strength);
      for(let i=13;i<positions.count;i++){
        const drop=Math.floor(i/13)/10;
        const z=positions.getZ(i);
        const pull=positions.getZ(i-13)-z;
        const wind=gust*3.5+Math.sin(i%13*1.35+time*2+panel)*1.25;
        velocity[i]+=(wind*drop+pull*35-z*14-velocity[i]*5)*stepDt;
        const offset=z+velocity[i]*stepDt;
        positions.setZ(i,offset);
        positions.setY(i,.44-drop*.88+offset*offset*.6);
      }
      positions.needsUpdate=true;
      geometry.computeVertexNormals();
    }
  };
}

// GPU vertex-shader rain/snow (zero per-frame CPU loop or buffer uploads!).
export function weather(scene,camera){
  const count=2100;
  const seeds=new Float32Array(count*6);
  const ends=new Float32Array(count*2);
  for(let i=0;i<count;i++){
    const a=Math.random(),b=Math.random(),c=Math.random();
    seeds[i*6]=a;seeds[i*6+1]=b;seeds[i*6+2]=c;
    seeds[i*6+3]=a;seeds[i*6+4]=b;seeds[i*6+5]=c;
    ends[i*2]=0;ends[i*2+1]=1;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*6),3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,3));
  geometry.setAttribute('endFlag',new T.BufferAttribute(ends,1));
  const uniforms={
    uTime:{value:0},
    uWinter:{value:0},
    uAmount:{value:0},
    uCam:{value:camera.position},
  };
  const material=new T.ShaderMaterial({
    uniforms,
    transparent:true,
    depthWrite:false,
    vertexShader:`
      attribute vec3 seed;
      attribute float endFlag;
      uniform float uTime,uWinter;
      uniform vec3 uCam;
      void main(){
        float speed=mix(10.0,1.3,uWinter);
        float len=mix(0.23,0.035,uWinter);
        float x=uCam.x+mod(seed.x*24.0-uCam.x+1200.0+uTime*0.63,24.0)-12.0;
        float z=uCam.z+mod(seed.y*24.0-uCam.z+1200.0,24.0)-12.0;
        float y=uCam.y+6.0-mod(uTime*speed+seed.z*11.0,11.0);
        float covered=step(abs(x),5.1)*step(0.38,z)*step(z,11.7);
        vec3 wp=vec3(x-endFlag*0.019,y+endFlag*len,z);
        if(covered>0.5) wp.y=-200.0;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.0);
      }`,
    fragmentShader:`
      uniform float uAmount;
      void main(){ gl_FragColor=vec4(0.745,0.875,1.0,0.38*uAmount); }`,
  });
  const rain=new T.LineSegments(geometry,material);
  rain.frustumCulled=false;
  scene.add(rain);
  return (time,winter,amount,lite=false)=>{
    rain.visible=amount>.001;
    if(!rain.visible)return;
    uniforms.uAmount.value=Math.sqrt(amount);
    geometry.setDrawRange(0,2*Math.floor((lite?900:2100)*uniforms.uAmount.value));
    uniforms.uTime.value=time;
    uniforms.uWinter.value=winter?1:0;
  };
}

export function steam(scene,x,y,z,scale=1){
  const count=56;
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(count*3),3);
  const age=new T.BufferAttribute(new Float32Array(count),1);
  geometry.setAttribute('position',position);
  geometry.setAttribute('age',age);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute float age;
      varying float fade;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((12.+age*56.)/-v.z,1.,85.);
        fade=sin(age*3.14159)*(1.-age);
      }`,
    fragmentShader:`varying float fade;
      void main(){
        float edge=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.87,.69,edge*fade*.13);
      }`
  });
  const mist=new T.Points(geometry,material);
  mist.position.set(x,y,z);
  mist.scale.setScalar(scale);
  mist.frustumCulled=false;
  scene.add(mist);
  return (time,cup,active=true)=>{
    mist.visible=active;
    if(!active)return;
    if(cup){
      mist.position.copy(cup);
      mist.position.y+=.095;
    }
    for(let i=0;i<count;i++){
      const t=(time*.42+i/count+12)%1;
      const phase=t*8-time*1.7+i%2*2;
      position.setXYZ(i,t*.08*Math.sin(phase),t*.69,t*.12*Math.cos(phase)+t*t*.12);
      age.setX(i,t);
    }
    age.needsUpdate=position.needsUpdate=true;
  };
}

// Animate the silhouette itself so wisps stay between distant ridge layers.
// One material program, no extra mountain meshes or fullscreen fog pass.
export function valleyAir(scene,ridges,ground,houses){
  const clock={value:0}, fog={value:0}, tint={value:new T.Color()}, rain={value:0};
  for(const {material} of ridges){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{airTime:clock,valleyFog:fog,airTint:tint});
      shader.vertexShader='varying vec3 ridgePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nridgePos=position;');
      shader.fragmentShader='varying vec3 ridgePos;uniform float airTime,valleyFog;uniform vec3 airTint;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',`
          float u=ridgePos.z*.059+airTime*.047+ridgePos.x*.1;
          float v=ridgePos.y*.14;
          float bank=sin(u+v*.4)+.38*sin(u*2.73-v+airTime*.017);
          float shadow=smoothstep(-.42,.67,bank);
          float ribbon=1.-smoothstep(0.,10.,abs(ridgePos.y+6.+bank*3.));
          outgoingLight*=.84+.16*shadow;
          outgoingLight=mix(outgoingLight,airTint,clamp(valleyFog*(.18+.63*ribbon+.14*shadow),0.,.87));
          #include <opaque_fragment>`);
    };
  }

  // The centre bay is open. Only the two narrow fixed side panes collect water.
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{airTime:clock,rain},
    vertexShader:`varying vec2 pane;
      void main(){pane=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 pane; uniform float airTime,rain;
      void main(){
        vec2 grid=pane*vec2(17.,13.);
        float k=fract(sin(dot(floor(grid),vec2(12.36,73.41)))*4653.8);
        float t=fract(airTime*(.07+.13*k)+k*23.);
        vec2 p=fract(grid)-vec2(.22+.52*k,.81-.65*t*t);
        p.y*=2.1;
        float drop=1.-smoothstep(.025,.081,length(p));
        float trail=(1.-smoothstep(.0,.025,abs(p.x)))*smoothstep(0.,.05,p.y)*(1.-smoothstep(.06,.45,p.y));
        float alpha=(drop*.55+trail*.24)*sin(3.14159*t)*rain;
        gl_FragColor=vec4(mix(vec3(.12,.23,.31),vec3(.9,.96,1.),smoothstep(-.04,.0,p.y)),alpha);
      }`
  });
  const panes=[2.06,9.9].map(z=>{
    const m=new T.Mesh(new T.PlaneGeometry(1.04,2.13),glass);
    m.position.set(-4.41,2.08,z);
    m.rotation.y=Math.PI/2;
    scene.add(m);
    return m;
  });
  const chimneys=houses.slice(0,3).map(([x,z,w])=>{
    const y=ground(x,z)+4.29;
    const pipe=new T.Mesh(new T.CylinderGeometry(.14,.17,1.2,8),new T.MeshLambertMaterial({color:0x473c3a}));
    pipe.position.set(x+w*.14,y,z);
    scene.add(pipe);
    return {x,z,plume:steam(scene,pipe.position.x,y+.58,z,3.4)};
  });
  return (time,camera,weather)=>{
    clock.value=time;
    fog.value=.15+.68*weather.mist+.34*weather.rain+.37*weather.snow;
    tint.value.copy(scene.fog.color);
    rain.value=weather.rain;
    for(const m of panes)m.visible=rain.value>.01&&camera.position.distanceToSquared(m.position)<130;
    for(const {x,z,plume} of chimneys)plume(time+x,null,Math.hypot(camera.position.x-x,camera.position.z-z)<41);
  };
}
