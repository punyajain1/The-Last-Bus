import * as T from 'three';
import {norenPrint} from './teahouse.js';

// Lay overlapping courses along each pitch, in the roof's own coordinate space.
export function tileRoof(scene, roof, clay) {
  const {x:width, y:depth, z:length}=roof.scale;
  const columns=Math.ceil(length/.34), courses=Math.ceil(width/.32);
  const count=columns*courses;
  const tiles=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
    roughness:.42,metalness:.08
  }),count);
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

  return (time,dt)=>{
    for(const {panel,geometry,positions,velocity} of panels){
      const gust=.5+.5*Math.sin(time*1.6+panel*.42);
      for(let i=13;i<positions.count;i++){
        const drop=Math.floor(i/13)/10;
        const z=positions.getZ(i);
        const pull=positions.getZ(i-13)-z;
        const wind=gust*3.5+Math.sin(i%13*1.35+time*2+panel)*1.25;
        velocity[i]+=(wind*drop+pull*35-z*14-velocity[i]*5)*dt;
        const offset=z+velocity[i]*dt;
        positions.setZ(i,offset);
        positions.setY(i,.44-drop*.88+offset*offset*.6);
      }
      positions.needsUpdate=true;
      geometry.computeVertexNormals();
    }
  };
}

export function weather(scene,camera,ground){
  const count=2100;
  const particles=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random()]);
  const geometry=new T.BufferGeometry();
  const points=new T.BufferAttribute(new Float32Array(count*6),3);
  geometry.setAttribute('position',points);
  const rain=new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0xbedfff,transparent:true,opacity:.32,depthWrite:false
  }));
  rain.frustumCulled=false;
  scene.add(rain);
  return (time,winter,day)=>{
    rain.visible=!day;
    if(day)return;
    const p=camera.position;
    for(let i=0;i<count;i++){
      const [a,b,c]=particles[i];
      const x=p.x+((a*24-p.x+1200+time*.63)%24)-12;
      const z=p.z+((b*24-p.z+1200)%24)-12;
      const y=p.y+6-((time*(winter?1.3:10)+c*11)%11);
      const covered=Math.abs(x)<5.1&&z>.38&&z<11.7;
      if(covered||y<ground(x,z)){
        points.setXYZ(i*2,0,-100,0);
        points.setXYZ(i*2+1,0,-100,0);
        continue;
      }
      points.setXYZ(i*2,x,y,z);
      points.setXYZ(i*2+1,x-.019,y+(winter?.035:.23),z);
    }
    points.needsUpdate=true;
  };
}

export function steam(scene,x,y,z){
  const count=80;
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
  mist.frustumCulled=false;
  scene.add(mist);
  return (time,cup)=>{
    if(cup){
      mist.position.copy(cup);
      mist.position.y+=.095;
    }
    for(let i=0;i<count;i++){
      const t=(time*.42+i/count)%1;
      const phase=t*8-time*1.7+i%2*2;
      position.setXYZ(i,t*.08*Math.sin(phase),t*.69,t*.12*Math.cos(phase)+t*t*.12);
      age.setX(i,t);
    }
    age.needsUpdate=position.needsUpdate=true;
  };
}
