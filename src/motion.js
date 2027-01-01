import * as T from 'three';

// Fixed-step longitudinal motion, in metres and seconds. Rolling resistance
// stops a coasting scooter without changing the sign of its momentum.
export function drive(speed,throttle,dt,rain){
  const motor=throttle>0?7.5:throttle<0?-9:0;
  const v=speed+(motor-.022*speed*Math.abs(speed))*dt;
  const friction=(throttle ? .38 : 1.25+.84*Math.abs(v))*(1+.22*rain);
  return T.MathUtils.clamp(Math.sign(v)*Math.max(0,Math.abs(v)-friction*dt),-3.5,11);
}

export function fishingFloat(creek,tip,aim){
  const down=new T.Raycaster(aim,new T.Vector3(0,-1,0));
  const landing=aim.clone().setY(creek.position.y+.058);
  const velocity=new T.Vector3();
  const duration=.69,gravity=9.81;
  let flight=0,bouncing=false;
  function cast(position){
    down.layers.mask=creek.layers.mask;
    creek.updateWorldMatrix(true,false);
    const hit=down.intersectObject(creek,false)[0];
    if(!hit)return false;
    landing.copy(hit.point);
    landing.y+=.058;
    position.copy(tip);
    velocity.subVectors(landing,tip).divideScalar(duration);
    velocity.y+=gravity*duration*.5;
    flight=duration;
    bouncing=false;
    return true;
  }
  function update(position,dt,time,bite){
    if(flight>0){
      const step=Math.min(dt,flight);
      position.addScaledVector(velocity,step);
      position.y-=gravity*step*step*.5;
      velocity.y-=gravity*step;
      flight-=step;
      if(flight>0)return;
      position.copy(landing);
      velocity.y*=-.22;
      bouncing=true;
      dt-=step;
    }
    if(bouncing){
      position.y+=velocity.y*dt-gravity*dt*dt*.5;
      velocity.y-=gravity*dt;
      if(position.y<=landing.y && velocity.y<0){
        position.y=landing.y;
        velocity.y*=-.22;
        bouncing=velocity.y>.18;
      }
      return;
    }
    // Buoyancy is a damped spring tracking the current and a tugging fish.
    const target=landing.y+(bite ? .063 : .025)*Math.sin(time*(bite?14:3));
    velocity.y+=((target-position.y)*185-velocity.y*12)*dt;
    position.y+=velocity.y*dt;
  }
  return {cast,update};
}
