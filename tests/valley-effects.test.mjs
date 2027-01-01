import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {drive, fishingFloat} from '../src/motion.js';
import {finishSurfaces, landscape, perlin, poissonFilter} from '../src/surfaces.js';
import {addChannel} from '../src/water.js';
import {lighting} from '../src/light.js';

function valley(){
  const scene=new T.Scene(),sun=new T.DirectionalLight();
  scene.fog=new T.FogExp2();
  scene.add(sun);
  const camera=new T.PerspectiveCamera(66,1.6,.05,340);
  camera.position.set(-6.2,-7,-67);
  camera.lookAt(-6.2,-9,-65);
  const creek=addChannel(scene,[new T.Vector3(6,-8.94,-65),new T.Vector3(-22,-8.94,-65)],1.35);
  return {scene,sun,camera,creek};
}

function mockRenderer(){
  return {
    shadowMap:{},state:{buffers:{depth:{setMask(){}}}},xr:{enabled:false},
    calls:[],autoClear:true,
    setRenderTarget(t){this.target=t;},
    getRenderTarget(){return this.target;},
    getDrawingBufferSize(size){return size.set(1153,721);},
    render(s,c){this.calls.push({s,c,target:this.target});},
  };
}

test('moving water receives the cast after the mirror layer is installed',()=>{
  const {scene,sun,camera,creek}=valley();
  const aim=new T.Vector3(-6.2,-6,-64.9),tip=new T.Vector3(-6.2,-7.25,-65.7);
  const float=fishingFloat(creek,tip,aim);
  lighting(mockRenderer(),scene,camera,sun,true,[creek]);
  const p=new T.Vector3();
  assert.ok(float.cast(p));
  assert.deepEqual(p,tip);
  const y=[];
  for(let i=1;i<=200;i++){
    float.update(p,.02,i*.02,i>175);
    y.push(p.y);
  }
  assert.ok(Math.max(...y)>tip.y);
  assert.ok(y[38]>y[34]); // first bounce
  assert.ok(y.slice(60).every(h=>Math.abs(h+8.882)<.1));
  assert.equal(p.z,aim.z);
  assert.ok(!fishingFloat(creek,tip,new T.Vector3(99,1,99)).cast(p));
});

test('throttle, braking, speed limits and coasting at 50 Hz',()=>{
  let v=0;
  for(let i=0;i<200;i++)v=drive(v,1,.02,0);
  assert.equal(v,11);
  assert.ok(drive(v,-1,.02,0)<v);
  assert.ok(drive(v,0,.02,1)<drive(v,0,.02,0));
  for(let i=0;i<220;i++){
    v=drive(v,0,.02,0);
    assert.ok(v>=0);
  }
  assert.equal(v,0);
  for(let i=0;i<200;i++)v=drive(v,-1,.02,0);
  assert.equal(v,-3.5);
});

test('repeatable noise and minimum-distance scattering across cell boundaries',()=>{
  const accept=poissonFilter(.6), points=[];
  for(let i=0;i<400;i++){
    const x=3*Math.sin(i*4),z=5*Math.cos(i);
    assert.ok(Math.abs(perlin(x,z,4)-perlin(x+4,z-4,4))<1e-12);
    if(!accept(x,z))continue;
    for(const [u,v] of points)assert.ok(Math.hypot(x-u,z-v)>=.6);
    points.push([x,z]);
  }
  assert.ok(points.length>55);
});

test('paving uses independent detail coordinates and keeps authored maps',()=>{
  const plane=new T.Mesh(new T.PlaneGeometry(6,3).toNonIndexed().rotateX(-Math.PI/2));
  const original=plane.geometry.attributes.uv;
  const m=landscape(plane,true);
  assert.equal(plane.geometry.attributes.uv,original);
  assert.equal(m.roughnessMap.channel,1);
  assert.equal(m.normalMap.channel,1);
  assert.deepEqual([...plane.geometry.attributes.bank.array],[-1,1,1,-1,1,-1]);
  const finish=m.roughnessMap;
  finishSurfaces(plane);
  assert.equal(m.roughnessMap,finish);
  const rough=new Set(finish.image.data.filter((_,i)=>i%4===1));
  assert.ok(Math.max(...rough)-Math.min(...rough)>90);
});

test('Full mirrors use half resolution without recursion. Air releases them and skips post',()=>{
  const {scene,camera,sun,creek}=valley();
  const renderer=mockRenderer();
  const draw=lighting(renderer,scene,camera,sun,true,[creek]);
  draw(true,.4,1);
  assert.ok(creek.visible);
  creek.onBeforeRender(renderer,scene,camera);
  assert.equal(renderer.calls.length,1);
  assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping);
  const anchor=sun.target.position.clone();
  camera.position.x+=.01;
  draw(true,.4,1.02);
  assert.deepEqual(sun.target.position,anchor);
  for(let i=0;i<2;i++){
    renderer.calls.length=0;
    draw.setLite(false);
    draw(false,.4,2);
    assert.equal(renderer.calls.length,3);
    assert.equal(renderer.calls[1].target.width,577);
    creek.onBeforeRender(renderer,scene,camera);
    const reflected=renderer.calls.at(-1);
    assert.equal(reflected.target.width,577);
    assert.equal(reflected.target.height,361);
    assert.ok(Math.abs(reflected.c.position.y-(2*creek.position.y-camera.position.y))<1e-6);
    assert.equal(reflected.c.layers.test(creek.layers),false);
    assert.equal(renderer.getRenderTarget(),null);
    draw.setLite(true);
    draw(true,.4,3);
    assert.equal(creek.getRenderTarget().width,1);
  }
  camera.position.set(27,4,-2);
  camera.lookAt(30,4,-2);
  draw(true,.4,5);
  assert.ok(sun.target.position.distanceTo(camera.position)<.04);
  assert.ok(!creek.visible);
});

test('flagstones have distinct joint and crown masks and a shared canopy projection',()=>{
  const surface=()=>new T.Mesh(new T.PlaneGeometry(5,1).toNonIndexed().rotateX(-Math.PI/2));
  const path=landscape(surface(),'flagstone');
  const village=landscape(surface(),true);
  assert.notEqual(path.roughnessMap,village.roughnessMap);
  const data=path.roughnessMap.image.data;
  let gaps=0,high=0;
  for(let i=3;i<data.length;i+=4){
    if(data[i]<20)gaps++;
    if(data[i]>210)high++;
  }
  assert.ok(gaps>1000&&high>1000);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  path.onBeforeCompile(shader);
  assert.equal(shader.uniforms.canopyMap.value.wrapS,T.RepeatWrapping);
  assert.ok(shader.fragmentShader.includes('sunspot'));
});

test('ancient cedar roots and trunk colliders clear the lane, leaf litter follows the seasons',async()=>{
  const {makeTrail}=await import('../src/trail.js');
  const {createSceneryQueue}=await import('../src/streaming.js');
  const path=z=>6*Math.sin(-z*Math.PI/42)**2;
  const ground=(_,z)=>-9*T.MathUtils.smoothstep(-z,4,42);
  const scene=new T.Scene(),blocks=[];
  let seed=45;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const trail=makeTrail(scene,createSceneryQueue(scene),path,ground,()=>-8,random,blocks);
  const roots=scene.getObjectByName('Old cedar roots').geometry.attributes.position;
  assert.ok(roots.count>100);
  for(let i=0;i<roots.count;i++)assert.ok(Math.abs(roots.getX(i)-path(roots.getZ(i)))>2.5);
  for(const [x,z,w] of blocks){
    if(z< -5&&w<=.85)assert.ok(Math.abs(x-path(z))-w>2.5);
  }
  const leaves=()=>scene.getObjectByName('Cedar lane leaf litter');
  function settle(z){
    for(let i=0;i<20;i++)trail.update(3,z,i*.02,{wind:0,rain:0});
  }
  trail.season(0,false);
  settle(-23);
  const autumn=leaves().count;
  const placement=leaves().instanceMatrix.array.slice();
  assert.ok(autumn>2000);
  trail.season(0,true);
  assert.ok(leaves().count<autumn);
  trail.season(1,false);
  settle(-23);
  assert.equal(leaves(),undefined);
  trail.season(3,false);
  settle(-23);
  assert.ok(leaves().count>0&&leaves().count<autumn);
  trail.season(0,false);
  assert.equal(leaves().count,autumn);
  settle(-114);
  assert.equal(leaves(),undefined);
  settle(-23);
  assert.deepEqual(leaves().instanceMatrix.array,placement);
});
