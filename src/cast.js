import * as T from 'three';

export function companion(scene,models,ground,rim,blocks=[]){
  const {scene:dog,animations}=models.shiba;
  const mixer=new T.AnimationMixer(dog);
  const actions={};
  for(const clip of animations)actions[clip.name.split('|').pop()]=mixer.clipAction(clip);
  dog.scale.setScalar(.236);
  dog.traverse(n=>{
    if(!n.isMesh)return;
    n.material.roughness=.88;
    n.material.metalness=0;
    n.material.emissive.copy(n.material.color).multiplyScalar(.17);
  });
  dog.position.set(-1.81,.338,9.05);
  dog.rotation.y=2.31;
  // Hold just the side-lying pose on the cushion and animate breathing.
  const rest=actions.Death;
  rest.play();
  rest.paused=true;
  rest.time=rest.getClip().duration;
  mixer.update(0);
  const body=dog.getObjectByName('Torso');
  const bodyScale=body.scale.clone();
  const bed=dog.position.clone();
  const offset=new T.Vector3(-.35,0,0).applyQuaternion(dog.quaternion);
  dog.position.add(offset);
  scene.add(dog);
  dog.traverse(n=>{
    if(n.isMesh)n.frustumCulled=false;
  });
  let active,playing=0,petting=0,following=false;
  const steps=[new T.Vector3(-.67,0,9.25),new T.Vector3(.65,0,8.8)];
  const destination=new T.Vector3();
  const tail=dog.getObjectByName('Tail1');
  const baseTail=tail.quaternion.clone();
  function play(name){
    if(active===actions[name])return;
    active?.fadeOut(.23);
    active=actions[name];
    active.reset().fadeIn(.23).play();
  }
  function call(){
    if(!following){
      rest.stop();
      dog.position.copy(bed);
      body.scale.copy(bodyScale);
    }
    following=true;
    playing=2.2;
  }
  function pet(){
    petting=3.2;
    if(following)playing=1.8;
  }
  function keepClear(p){
    if(rim)p.x=Math.max(p.x,rim(p.z)+1.1);
    for(const [bx,bz,w,d] of blocks){
      const dx=p.x-bx,dz=p.z-bz;
      if(Math.abs(dx)<w&&Math.abs(dz)<d){
        const ox=w-Math.abs(dx),oz=d-Math.abs(dz);
        if(ox<oz)p.x=bx+(dx>=0?w:-w);
        else p.z=bz+(dz>=0?d:-d);
      }
    }
  }
  function update(player,time,dt){
    const last=steps.at(-1);
    destination.copy(player).setY(0);
    if(!last||last.distanceTo(destination)>.35)steps.push(destination.clone());
    if(steps.length>1500)steps.splice(2,1);
    petting=Math.max(0,petting-dt);
    if(!following){
      const breathSpeed=petting>0?4.5:2;
      body.scale.x=bodyScale.x*(1+(petting>0?.05:.036)*Math.sin(time*breathSpeed));
      dog.position.y=bed.y+.024+.005*Math.sin(time*breathSpeed);
      return;
    }
    const p=dog.position;
    const distance=Math.hypot(player.x-p.x,player.z-p.z);
    let walking=false;
    let budget=Math.min(dt,.24)*4.2;
    while(steps.length&&budget>0&&distance>1.35){
      const dx=steps[0].x-p.x,dz=steps[0].z-p.z;
      const length=Math.hypot(dx,dz);
      if(length<.003){steps.shift();continue;}
      const stride=Math.min(length,budget);
      p.x+=stride*dx/length;
      p.z+=stride*dz/length;
      dog.rotation.y=Math.atan2(dx,dz);
      budget-=stride;
      walking=true;
    }
    if(distance<1.35){
      steps.length=0;
      dog.rotation.y=Math.atan2(player.x-p.x,player.z-p.z);
    }
    keepClear(p);
    const indoors=p.z>1.5&&p.z<10.6&&Math.abs(p.x)<4.5;
    const onVeranda=p.z>-1.2&&p.z<=1.5&&Math.abs(p.x)<4.5;
    p.y=ground(p.x,p.z)+(indoors?.12:onVeranda?.075:.05);
    if(playing>0&&!walking){
      playing=Math.max(0,playing-dt);
      play('Jump_ToIdle');
    }else play(walking?'Walk':'Idle');
    tail.quaternion.copy(baseTail);
    mixer.update(dt*(walking?2:1));
    tail.rotation.z+=(petting>0?.28:.16)*Math.sin(time*(petting>0?14:10));
  }
  return {
    call,
    pet,
    update,
    get following(){return following;},
    get petting(){return petting>0;},
    distanceTo(px,pz){return Math.hypot(dog.position.x-px,dog.position.z-pz);},
  };
}
