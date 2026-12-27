import * as T from 'three';

// Curved cedar sprays. The thin lobes catch light along the edge of each tier.
function cedarSpray(){
  const points=[],colors=[],indices=[];
  function vertex(x,y,z,tone){
    points.push(x,y,z);
    colors.push(tone*.91,tone,tone*1.08);
  }
  for(let i=0;i<=14;i++){
    const f=i/14;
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

export function makeTrail(scene, path, ground, rim, rand, blocks, isClear = () => true) {
  const tips=[], rocks=[], branches=[], trunks=[], grass=[], powder=[];
  const grassChunks=[[],[],[]]; // South (café), mid trail, north (village) for frustum culling.
  const grassChunksLow=[[],[],[]];
  const transform=new T.Object3D();
  function put(rows,x,y,z,width,height,depth,color,yaw=0,tilt=0){
    transform.position.set(x,y,z);
    transform.rotation.set(0,yaw,tilt,'YXZ');
    transform.scale.set(width,height,depth);
    transform.updateMatrix();
    rows.push([transform.matrix.clone(),color]);
  }
  function group(rows,geometry){
    const material=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide});
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([matrix,tint],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(tint));
    });
    mesh.computeBoundingSphere();
    mesh.frustumCulled=true;
    scene.add(mesh);
    return mesh;
  }

  // The fingers of each bough droop independently around a tapered trunk.
  function cedar(i,x,z,height,random,edge=false){
    const y=ground(x,z);
    put(trunks,x,y+height*.46,z,.15,height,.15,0x564234);
    if(!edge)blocks.push([x,z,.45,.45]);
    const top=.55+Math.sin(i*37)*.17;
    put(tips,x,y+height*.995,z,top,height*.19,top,0x255951,i);
    for(let tier=0;tier<10;tier++){
      const spread=(1-tier*.085)*height*.156;
      for(let j=0;j<8;j++){
        const angle=j*Math.PI/4+tier*2.4+random()*.4;
        // Keep even the widest lower branches clear of the café walls.
        const reach=spread*(.52+random()*.65);
        const radius=i>=72?Math.min(reach,Math.max(.55,(x-4.56)/1.75)):reach;
        const bx=x+Math.cos(angle)*radius*.7,bz=z-Math.sin(angle)*radius*.7;
        const by=y+height*(.31+tier*.073)+random()*.34;
        const tilt=-.18-random()*.49;
        put(branches,bx,by,bz,radius,.22+radius*.15,radius*.39,[0x216561,0x277f7e,0x338781][j%3],angle,tilt);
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
    const r=.12+rand()**2*Math.min(distance-2.65,3.6);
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
  tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  tuft.computeVertexNormals();
  for(let i=0;i<14800;i++){
    const z=-3-rand()*41;
    const distance=1.7+rand()**1.7*5;
    const x=path(z)+(i%2?1:-1)*distance;
    if(x<rim(z)+.4)continue;
    const h=(.21+rand()*.4)*Math.min(1,distance-1.55);
    const col=[0xffcb67,0xdda04a,0xc89e52,0xecc666][i%4];
    const bucket=z>-16?0:z>-30?1:2;
    put(grassChunks[bucket],x,ground(x,z)+.025,z,1,h,1,col,i);
    if(i%5===0)put(grassChunksLow[bucket],x,ground(x,z)+.025,z,1.55,h*1.08,1.55,col,i);
  }
  for(let i=0;i<1100;i++){
    const z=-4-rand()*37;
    const x=path(z)+(i%2?1:-1)*(.3+rand()*2.3);
    const r=.025+rand()**3*.12;
    put(rocks,x,ground(x,z)+.033,z,r,r*.29,r*.76,i%2?0x936f50:0xb39973,i);
  }
  for(let i=0;i<2400;i++){
    const x=4.6+local()*5.3,z=-4+local()*20;
    if(!isClear(x,z))continue;
    put(grassChunks[0],x,ground(x,z)+.025,z,1,.18+local()*.45,1,0xb59849,i);
    if(i%5===0)put(grassChunksLow[0],x,ground(x,z)+.025,z,1.55,.22+local()*.48,1.55,0xb59849,i);
  }
  const leaders=group(tips,new T.ConeGeometry(1,1,7));
  group(rocks,new T.DodecahedronGeometry(1,0));
  group(trunks,new T.CylinderGeometry(.34,1,1,7));
  const sprays=group(branches,cedarSpray());
  sprays.material.vertexColors=true;
  const snow=group(powder,new T.IcosahedronGeometry(1,0));
  const meadowFull=grassChunks.filter(r=>r.length).map(r=>group(r,tuft));
  const meadowLow=grassChunksLow.filter(r=>r.length).map(r=>group(r,tuft));
  const grassMat=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide});
  for(const m of [...meadowFull,...meadowLow])m.material=grassMat;
  let isLite=false;
  return (season,lite=isLite)=>{
    isLite=Boolean(lite);
    snow.visible=season===1;
    sprays.material.color.set([0xc8dbce,0x9ab3ca,0xc5ffff,0xceffff][season]);
    leaders.material.color.setScalar(snow.visible?2:1);
    const showFull=!snow.visible&&!isLite;
    const showLow=!snow.visible&&isLite;
    for(const m of meadowFull)m.visible=showFull;
    for(const m of meadowLow)m.visible=showLow;
    if(season===0)grassMat.color.set(0xffffff);
    else grassMat.color.setRGB(.11,1.16,3.36);
  };
}
