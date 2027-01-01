import {weatherLight} from './surfaces.js';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export function lighting(renderer, scene, camera, sun, initialLite = true, channels = []) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = initialLite ? 1.06 : 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  sun.position.set(-26, 14, -12);
  sun.intensity = 0.86;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, bottom: -18, top: 18, near: 0.1, far: 85 });
  const initialShadow = initialLite ? 1024 : 2048;
  sun.shadow.mapSize.set(initialShadow, initialShadow);
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.00014;
  sun.shadow.radius = initialLite ? 2 : 3;
  scene.add(sun.target);

  // Full-mode planar Reflector puddle (renders scene a second time when visible).
  const puddle = new Reflector(new T.CircleGeometry(1, 32), {
    textureWidth: 384,
    textureHeight: 384,
    color: 0x889bc2,
    clipBias: 0.001,
  });
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(2.4, 5, 1);
  puddle.position.set(2, -8.956, -74);
  puddle.material.transparent = true;
  puddle.material.fragmentShader = puddle.material.fragmentShader.replace('color ), 1.0', 'color ), 0.47');
  puddle.visible = false;
  scene.add(puddle);
  // Reflection cameras see only the ordinary world layer. This prevents the
  // creek, gorge and puddle from recursively rendering each other's mirrors.
  camera.layers.enable(1);
  for(const mirror of [puddle,...channels]){
    mirror.layers.set(1);
    mirror.getReflectionCamera(camera).layers.set(0);
  }

  // Lightweight MacBook Air Mode puddle (single draw call, zero second scene pass).
  const simplePuddle = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshStandardMaterial({ color: 0x4c6b86, roughness: 0.14, metalness: 0.42, transparent: true, opacity: 0.62 }),
  );
  simplePuddle.rotation.x = -Math.PI / 2;
  simplePuddle.scale.set(2.4, 5, 1);
  simplePuddle.position.set(2, -8.956, -74);
  simplePuddle.visible = false;
  scene.add(simplePuddle);

  // Offscreen post-FX pipeline (only allocated & used when MacBook Air Mode is OFF).
  let target = null;
  let bloom, brightPass;
  const plane=new T.PlaneGeometry(2,2);
  const vertexShader='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
  let screen = null;
  let ortho = null;
  let material = null;
  const size = new T.Vector2();
  let lastW = 0;
  let lastH = 0;

  function ensurePostFx() {
    if (target) return;
    target = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      samples: 0,
    });
    // Extract highlights before mip filtering. A tiny paper lantern should
    // survive the blur, and a bright, cloudy sky should never light the room.
    bloom=new T.WebGLRenderTarget(1,1,{
      type:T.HalfFloatType, depthBuffer:false,
      generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
    });
    brightPass=new T.Mesh(plane,new T.ShaderMaterial({
      uniforms:{source:{value:target.texture},resolution:{value:size}},
      vertexShader,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D source;
        uniform vec2 resolution;
        vec3 highlight(vec2 offset){
          vec3 v=texture2D(source,coord+offset*.5/resolution).rgb;
          float peak=max(v.r,max(v.g,v.b));
          return v*smoothstep(1.62,2.6,peak);
        }
        void main(){
          vec3 c=highlight(vec2(-1,-1))+highlight(vec2(1,-1))
                +highlight(vec2(-1,1))+highlight(vec2(1,1));
          gl_FragColor=vec4(c*.25,1.);
        }`,
    }));
    screen = new T.Scene();
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    material = new T.ShaderMaterial({
      uniforms: {
        glowMap:{value:bloom.texture},
        haze:{value:scene.fog.color},
        density:{value:0}, clock:{value:0},
        sunVector:weatherLight.sunVector,
        sunPower:weatherLight.sunPower,
        warm: { value: 0 },
        image: { value: target.texture },
        depthMap: { value: target.depthTexture },
        resolution: { value: size },
        inverseProjection: { value: camera.projectionMatrixInverse },
        world: { value: camera.matrixWorld },
      },
      vertexShader,
      fragmentShader: `
      varying vec2 coord;
      uniform vec2 resolution;
      uniform sampler2D image,depthMap;
      uniform sampler2D glowMap;
      uniform vec3 haze,sunVector;
      uniform float warm,density,clock,sunPower;
      uniform mat4 inverseProjection,world;
      float depth(vec2 p){return 17./(340.-texture2D(depthMap,p).r*339.95);}
      void main(){
        float d=depth(coord);
        vec3 base=texture2D(image,coord).rgb;
        vec3 filtered=base*3.;
        float weight=3.,occlusion=0.;
        for(int i=0;i<12;i++){
          float a=float(i)*2.4;
          vec2 axis=vec2(cos(a),sin(a))/resolution;
          float t=(float(i)+1.)/12.;
          float delta=d-depth(coord+axis*t*clamp(80./d,4.,22.));
          occlusion+=smoothstep(.015,.09,delta)*(1.-smoothstep(.15,.68,delta));
          vec3 sampleColor=texture2D(image,coord+axis*1.25).rgb;
          float w=exp(-length(sampleColor-base)*15.);
          filtered+=w*sampleColor;
          weight+=w;
        }
        vec3 glow=textureLod(glowMap,coord,1.6).rgb*.09
                 +textureLod(glowMap,coord,3.1).rgb*.19
                 +textureLod(glowMap,coord,4.7).rgb*.29;
        vec3 color=filtered/weight*(1.-occlusion*.024)+glow;
        vec4 ray=inverseProjection*vec4(coord*2.-1.,1.,1.);
        vec3 dir=mat3(world)*ray.xyz;
        float mist=0.;
        float valleyFloor=mix(-46.,-6.,smoothstep(-38.,-15.,world[3].y));
        for(int i=0;i<10;i++){
          vec3 p=world[3].xyz+dir*min(d,155.)*(float(i)+.5)*.1;
          float layer=sin(p.x*.13+p.z*.11+clock*.036)*3.+cos(p.z*.18-clock*.026)*2.;
          mist+=exp(-abs(p.y-layer-valleyFloor)*.093);
        }
        float shafts=pow(max(0.,dot(normalize(dir),sunVector)),23.);
        float distanceFog=max(0.,min(d,135.)-6.);
        float air=1.-exp(-mist*distanceFog*density*.116);
        color=mix(color,haze,air*(1.-smoothstep(130.,330.,d)));
        color+=warm*sunPower*vec3(.38,.149,.023)*shafts*(1.-exp(-distanceFog*.055));
        color*=1.-.36*dot(coord-.5,coord-.5);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    screen.add(new T.Mesh(plane, material));
  }

  let liteMode = Boolean(initialLite);
  const anchor=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  const frustum=new T.Frustum(),clip=new T.Matrix4();
  let lastSun=-1,lastShadow=-Infinity;
  const draw = (dry, golden, time, focus=camera.position) => {
    const dir=weatherLight.sunVector.value;
    if(lastSun!==golden || anchor.distanceToSquared(focus)>16 || lastShadow===-Infinity){
      lastSun=golden;
      dir.set(-26,14-7.6*golden,-12+7*golden).normalize();
      right.set(dir.z,0,-dir.x).normalize();
      up.crossVectors(dir,right);
      const texel=36/sun.shadow.mapSize.x;
      const snap=v=>Math.round(focus.dot(v)/texel)*texel;
      anchor.copy(focus);
      sun.target.position.copy(right).multiplyScalar(snap(right))
        .addScaledVector(up,snap(up)).addScaledVector(dir,anchor.dot(dir));
      sun.position.copy(sun.target.position).addScaledVector(dir,40);
      renderer.shadowMap.needsUpdate=true;
    }
    // Bound the cost of refreshing animated casters while standing still.
    if(time-lastShadow>(liteMode ? .22 : .08))renderer.shadowMap.needsUpdate=true;
    if(renderer.shadowMap.needsUpdate)lastShadow=time;
    // A bounding sphere around the long river intersects almost every view.
    // Cull by its actual shallow extent before scheduling any mirror passes.
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const channel of channels)channel.updateWater(time,!liteMode,frustum);
    const showPuddle = !dry && camera.position.z < -49;
    if (liteMode) {
      // MacBook Air Mode: direct-to-screen render — zero HalfFloat buffer, zero mipmaps, zero AO/mist loops, zero Reflector pass.
      puddle.visible = false;
      simplePuddle.visible = showPuddle;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }

    ensurePostFx();
    simplePuddle.visible = false;
    puddle.visible = showPuddle;
    material.uniforms.warm.value = Number(golden);
    material.uniforms.density.value=scene.fog.density;
    material.uniforms.clock.value=time;
    renderer.getDrawingBufferSize(size);
    if (size.x !== lastW || size.y !== lastH) {
      lastW = size.x;
      lastH = size.y;
      target.setSize(size.x, size.y);
      bloom.setSize(Math.ceil(size.x/2),Math.ceil(size.y/2));
    }
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(bloom);
    renderer.render(brightPass,ortho);
    renderer.setRenderTarget(null);
    renderer.render(screen, ortho);
  };

  draw.setLite = (nextLite) => {
    const flag = Boolean(nextLite);
    if (flag === liteMode) return;
    liteMode = flag;
    lastShadow=-Infinity;
    renderer.toneMappingExposure = liteMode ? 1.06 : 1.12;
    const mapSz = liteMode ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== mapSz) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(mapSz, mapSz);
      sun.shadow.radius = liteMode ? 2 : 3;
      renderer.shadowMap.needsUpdate = true;
    }
    if (liteMode && target) {
      target.dispose();
      bloom.dispose();
      brightPass.material.dispose();
      brightPass=bloom=screen=ortho=null;
      target = null;
      material?.dispose();
      material = null;
      lastW = 0;
      lastH = 0;
    }
  };

  return draw;
}
