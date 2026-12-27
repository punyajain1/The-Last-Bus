import init from '../node_modules/jolt-physics/dist/jolt-physics.wasm-compat.js';

// Compile physics while the first café models and textures download.
const physics=init();

// The shelf height follows the terrain. Jolt resolves horizontal movement.
export async function walker(blocks, x, z) {
  const J = await physics;
  const settings = new J.JoltSettings();
  const pairs = new J.ObjectLayerPairFilterTable(2);
  pairs.EnableCollision(0, 1);
  const broad = new J.BroadPhaseLayerInterfaceTable(2, 2);
  for (let i=0;i<2;i++) broad.MapObjectToBroadPhaseLayer(i,new J.BroadPhaseLayer(i));
  settings.mObjectLayerPairFilter = pairs;
  settings.mBroadPhaseLayerInterface = broad;
  settings.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(broad,2,pairs,2);
  const world = new J.JoltInterface(settings);
  J.destroy(settings);
  const system = world.GetPhysicsSystem();
  const bodies = system.GetBodyInterface();
  const velocity = new J.Vec3(0,0,0);
  system.SetGravity(velocity);
  function add(shape, px, pz, moving) {
    const pos = new J.RVec3(px,0,pz);
    const rot = J.Quat.prototype.sIdentity();
    const spec = new J.BodyCreationSettings(shape,pos,rot,moving?J.EMotionType_Dynamic:J.EMotionType_Static,+moving);
    spec.mFriction=0;
    const body = bodies.CreateBody(spec);
    bodies.AddBody(body.GetID(),moving?J.EActivation_Activate:J.EActivation_DontActivate);
    J.destroy(spec);
    J.destroy(pos);
    J.destroy(rot);
    return body.GetID();
  }
  for(const [bx,bz,w,d] of blocks){
    const half=new J.Vec3(Math.max(.05,w-.3),2,Math.max(.05,d-.3));
    add(new J.BoxShape(half,.01),bx,bz,false);
    J.destroy(half);
  }
  const id=add(new J.SphereShape(.3),x,z,true);
  const reset=new J.RVec3(x,0,z);
  const step=(dx,dz,dt,allowed)=>{
    if(!dt || (!dx&&!dz))return [x,z];
    velocity.Set(dx/dt,0,dz/dt);
    bodies.SetLinearVelocity(id,velocity);
    world.Step(dt,Math.ceil(dt*60));
    const pos=bodies.GetPosition(id);
    const nx=pos.GetX(),nz=pos.GetZ();
    if(allowed(nx,z))x=nx;
    if(allowed(x,nz))z=nz;
    if(x!==nx||z!==nz){
      reset.Set(x,0,z);
      bodies.SetPosition(id,reset,J.EActivation_Activate);
    }
    return [x,z];
  };
  step.teleport=(nx,nz)=>{
    x=nx;z=nz;
    reset.Set(x,0,z);
    velocity.Set(0,0,0);
    bodies.SetLinearVelocity(id,velocity);
    bodies.SetPosition(id,reset,J.EActivation_Activate);
  };
  return step;
}
