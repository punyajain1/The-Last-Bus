import {grassData,leafData} from './scenery-data.js';
import {instances} from './streaming.js';
import {cedarTrunk,rootNetwork,fallenLeaf} from './forest.js';
import {backlight,dapple,forestLight} from './surfaces.js';
import * as T from 'three';

// Curved cedar sprays. The thin lobes catch light along the edge of each tier.
function cedarSpray(steps){
  const points=[],colors=[],indices=[];
  function vertex(x,y,z,tone){
    points.push(x,y,z);
    colors.push(tone*.91,tone,tone*1.08);
  }
  for(let i=0;i<=steps;i++){
    const f=i/steps;
    const x=2*f-1;
    const width=(.22+.84*Math.sin(Math.PI*f))*(i%2?.64:1);
    const center=.48*Math.cos(f*4.2)+1.28*f*f;
    vertex(x,center-.61,-width,.59);
    vertex(x,center+.18,0,1+.5*f);
    vertex(x,center-.61,width,.61);
    if(i>0){
      const end=i*3;
      for(let j=end;j<end+2;j++)indices.push(j-3,j-2,j,j,j-2,j+1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function makeTrail(scene, queue, path, ground, rim, rand, blocks, isClear = () => true) {
  const tips=[], rocks=[], trunks=[], powder=[], elders=[];
  const groves = new Map();
  const transform=new T.Object3D();
  function put(rows,x,y,z,width,height,depth,color,yaw=0,tilt=0){
    transform.position.set(x,y,z);
    transform.rotation.set(0,yaw,tilt,'YXZ');
    transform.scale.set(width,height,depth);
    transform.updateMatrix();
    rows.push([transform.matrix.clone(),color]);
  }
  function group(rows,geometry,material=new T.MeshLambertMaterial({side:T.DoubleSide})){
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(tint));
    });
    mesh.castShadow=mesh.receiveShadow=true;
    material.userData.forest=true;
    mesh.computeBoundingSphere();
    mesh.frustumCulled=true;
    scene.add(mesh);
    return mesh;
  }

  // The fingers of each bough droop independently around a tapered trunk.
  function cedar(i,x,z,height,random,edge=false){
    const y=ground(x,z);
    const strip=Math.floor((z+4)/10);
    const key=strip*16+Math.floor(x/8);
    if(!groves.has(key))groves.set(key,{rows:[],z:strip*10+1});
    const branches=groves.get(key).rows;
    // Keep the veranda and window trees slender. The older trees along
    // the lane have broader trunks and a more continuous crown overhead.
    const old=i<62;
    const radius=old ? .23+.32*T.MathUtils.smoothstep(height,6,16) : .15;
    if(old){
      elders.push({x,z,radius});
      height*=1.19;
    }
    put(trunks,x,y+height*.46,z,radius,height,radius,0x85674e,i*1.21);
    if(!edge)blocks.push([x,z,radius+.3,radius+.3]);
    const top=.55+Math.sin(i*37)*.17;
    put(tips,x,y+height*.995,z,top,height*.19,top,0x255951,i);
    for(let tier=0;tier<10;tier++){
      const spread=(1-tier*.085)*height*(old ? .205 : .156);
      for(let j=0;j<8;j++){
        const angle=j*Math.PI/4+tier*2.4+random()*.4;
        // Keep even the widest lower branches clear of the café walls.
        const reach=spread*(.52+random()*.65);
        const radius=i>=72?Math.min(reach,Math.max(.55,(x-4.56)/1.75)):reach;
        const bx=x+Math.cos(angle)*radius*.7,bz=z-Math.sin(angle)*radius*.7;
        const by=y+height*(.31+tier*.073)+random()*.34;
        const tilt=-.18-random()*.49;
        put(branches,bx,by,bz,radius,.22+radius*.15,radius*.39,[0x244538,0x36644b,0x477954][(j+tier)%3],angle,tilt);
        if(j%2===0)put(powder,bx,by+.17,bz,radius*.96,.17+radius*.13,radius*.37,0xe4f1fa,angle,tilt);
      }
    }
  }
  for(let i=0;i<62;i++){
    const z=-6-rand()*35;
    const x=path(z)+(i%2?1:-1)*(4.3+rand()*12);
    if(x<rim(z)+1||!isClear(x,z))continue;
    cedar(i,x,z,6+rand()*10,rand);
  }
  // The two cliff-edge trunks grow up from below the window. Use an
  // independent sequence to keep existing trees and paths in their places.
  let seed=6381;
  const local=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const verandaTrees=[[-6.36,.43,12],[-6.44,12.42,14],[14.8,1.5,10.2],
    [14.4,-2.25,12.5],[14.5,7.2,9.7],[10.5,12.8,12.2],[4.86,14.55,10],[14.8,4.2,14]];
  verandaTrees.forEach(([x,z,h],i)=>cedar(70+i,x,z,h,local,i<2));
  for(let i=0;i<265;i++){
    const z=-5-rand()*37;
    const distance=3.3+rand()*10;
    const x=path(z)+(i%2?1:-1)*distance;
    if(x<rim(z)+.4||!isClear(x,z))continue;
    let r=.12+rand()**2*Math.min(distance-2.65,3.6);
    // Leave room for the low orchard and its flower beds at the top of the lane.
    if(z>-16 && Math.abs(x-path(z))<8.5)r*=.31;
    const y=ground(x,z)-r*.24;
    const tilt=rand()*.65-.325;
    const h=r*(.7+rand()*.74);
    put(rocks,x,y,z,r,h,r*.84,[0x74665b,0x635e57,0x726e65,0x605b55][i%4],i,tilt);
    if(r>.45){
      put(powder,x,y+h*.37,z,r*.91,h*.72,r*.8,0xe4edf1,i,tilt);
      blocks.push([x,z,r*.76+.3,r*.76+.3]);
    }
  }
  // Small tufts keep a ragged edge along the footpath.
  const blades=[];
  for(let i=0;i<8;i++){
    const theta=i*2.4,x=Math.cos(theta)*.11,z=Math.sin(theta)*.11;
    blades.push(x-.02,0,z-.01,x+.02,0,z+.01,x*1.6+.07,.45+rand()*.55,z*1.42);
  }
  const tuft=new T.BufferGeometry();
  // Less skylight reaches the roots and the ground between blades.
  const rootColors=[];
  for(let i=0;i<blades.length;i+=3){
    const value=blades[i+1]>0?1.17:.37;
    rootColors.push(value,value,value);
  }
  tuft.setAttribute('color',new T.Float32BufferAttribute(rootColors,3));
  tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  tuft.computeVertexNormals();
  for(let i=0;i<1100;i++){
    const z=-4-rand()*37;
    const x=path(z)+(i%2?1:-1)*(.3+rand()*2.3);
    const r=.025+rand()**3*.12;
    put(rocks,x,ground(x,z)+.033,z,r,r*.29,r*.76,i%2?0x936f50:0xb39973,i);
  }
  const leaders=group(tips,new T.ConeGeometry(1,1,7));
  backlight(leaders.material);
  const stones=group(rocks,new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.94}));
  dapple(stones.material);
  const bark=dapple(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  group(trunks,cedarTrunk(),bark);
  const roots=new T.Mesh(rootNetwork(elders,ground,path,rim),bark);
  roots.name='Old cedar roots';
  roots.receiveShadow=roots.castShadow=true;
  scene.add(roots);
  const leaf=fallenLeaf();
  const leafMat=dapple(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
  let leafFraction=1;
  const litter=queue.add(3,-23,54,data=>{
    const mesh=instances(leaf,leafMat,data??leafData({path,ground,rim}));
    mesh.name='Cedar lane leaf litter';
    mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    mesh.count=Math.floor(mesh.instanceMatrix.count*leafFraction);
    return mesh;
  },()=>leafFraction>0,{type:'leaves'});
  const snow=group(powder,new T.IcosahedronGeometry(1,0));
  // Keep the same branch silhouettes but spend fewer vertices far down the path.
  const sprays=[], detailed=cedarSpray(14), simple=cedarSpray(6);
  const boughMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  backlight(boughMat);
  for(const {rows,z} of groves.values()){
    const mesh=group(rows,simple,boughMat);
    // Bound both LODs so the detailed tips never disappear at the edge.
    const bounds=mesh.boundingSphere.clone();
    mesh.geometry=detailed;
    mesh.computeBoundingSphere();
    mesh.boundingSphere.union(bounds);
    mesh.renderOrder=2;
    sprays.push({mesh,z});
  }
  let lite=true;
  const grassMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const extraGrass=grassMat.clone();
  const breeze={value:new T.Vector2()};
  for(const material of [grassMat,extraGrass]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.breeze=breeze;
      shader.vertexShader='uniform vec2 breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float gust=sin(breeze.x*1.8+instanceMatrix[3].x*.74+instanceMatrix[3].z);
        transformed.x+=max(0.,position.y)*(.12+.18*gust)*breeze.y;`);
    };
    dapple(backlight(material));
  }

  // Deterministic eight-metre strips. The first fifth of each patch is its
  // lightweight layer. Higher density fills in separately in full mode.
  for(let id=0;id<6;id++){
    const z=id===5?6:-7.1-id*8.2;
    const x=id===5?7:path(z);
    for(const extra of [false,true]){
      const mat=extra?extraGrass:grassMat;
      // The garden alone depends on the live road and building exclusion test.
      queue.add(x,z,extra?20:26,data=>{
        const mesh=instances(tuft,mat,data??grassData(id,extra,{path,ground,rim},isClear));
        mesh.receiveShadow=true;
        return mesh;
      },()=>mat.visible,id===5?null:{type:'grass',id,extra});
    }
  }
  function season(index,lowPower){
    lite=lowPower;
    snow.visible=index===1;
    forestLight.snowCover.value=Number(snow.visible);
    leafFraction=[1,0,.29,.39][index]*(lite ? .7 : 1);
    if(litter.group)litter.group.count=Math.floor(litter.group.instanceMatrix.count*leafFraction);
    leafMat.color.set([0xffffff,0xffffff,0xb9ac83,0xa29965][index]);
    boughMat.color.set([0xc8dbce,0x9ab3ca,0xb6dbbd,0x91e292][index]);
    leaders.material.color.setScalar(snow.visible?2:1);
    grassMat.visible=!snow.visible;
    extraGrass.visible=!snow.visible&&!lite;
    grassMat.color.set([0xe8b45a,0xedfaff,0xc4d76b,0x79c64f][index]);
    extraGrass.color.copy(grassMat.color);
  }
  function update(x,z,time,weather,vx,vz){
    breeze.value.set(time,weather.wind);
    const sway=.003+.006*weather.wind;
    forestLight.windPhase.value.set(sway*Math.sin(time*.59),sway*.64*Math.cos(time*.77));
    stones.material.color.setScalar(1-weather.rain*.36);
    stones.material.roughness=.94-.61*weather.rain;
    for(const s of sprays){
      s.mesh.geometry=Math.abs(s.z-z)<(lite?11:22)?detailed:simple;
    }
    queue.update(x,z,vx,vz);
  }
  return {season,update,stats:queue.stats};
}
