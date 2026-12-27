import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

export function lighting(renderer,scene,camera,sun){
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  sun.castShadow=true;
  sun.position.set(-26,14,-12);
  sun.intensity=.86;
  Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:.1,far:85});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.018;
  sun.shadow.bias=-.00012;
  sun.shadow.radius=3;
  scene.add(sun.target);
  // The flat section below the descent collects rain between the shops.
  const puddle=new Reflector(new T.CircleGeometry(1,44),{
    textureWidth:384,textureHeight:384,color:0x889bc2,clipBias:.001
  });
  puddle.rotation.x=-Math.PI/2;
  puddle.scale.set(2.4,5,1);
  puddle.position.set(2,-8.956,-74);
  puddle.material.transparent=true;
  puddle.material.fragmentShader=puddle.material.fragmentShader.replace('color ), 1.0','color ), 0.47');
  scene.add(puddle);
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),samples:2,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const size=new T.Vector2();
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material=new T.ShaderMaterial({
    uniforms:{day:{value:0},warm:{value:0},image:{value:target.texture},depthMap:{value:target.depthTexture},resolution:{value:size},
      inverseProjection:{value:camera.projectionMatrixInverse},world:{value:camera.matrixWorld}},
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    varying vec2 coord;
    uniform vec2 resolution;
    uniform sampler2D image,depthMap;
    uniform float day,warm;
    uniform mat4 inverseProjection,world;
    float depth(vec2 p){return 17./(340.-texture2D(depthMap,p).r*339.95);}
    void main(){
      float d=depth(coord);
      vec3 base=texture2D(image,coord).rgb;
      vec3 glow=vec3(0.),filtered=base*3.;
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
        glow+=max(textureLod(image,coord+axis*t*20.,3.5).rgb-1.1,0.)*(1.-t);
      }
      vec3 color=filtered/weight*(1.-occlusion*.057)+glow*.046;
      vec4 ray=inverseProjection*vec4(coord*2.-1.,1.,1.);
      vec3 dir=mat3(world)*ray.xyz;
      float mist=0.;
      for(int i=0;i<10;i++){
        vec3 p=world[3].xyz+dir*min(d,155.)*(float(i)+.5)*.1;
        float layer=sin(p.x*.13+p.z*.11)*3.+cos(p.z*.18)*2.;
        mist+=exp(-abs(p.y-layer+6.)*.093);
      }
      vec3 haze=mix(mix(vec3(.077,.147,.29),vec3(.42,.66,.72),day),vec3(.157,.21,.143),warm);
      float shafts=pow(max(0.,dot(normalize(dir),normalize(vec3(-1.,.246,-.193)))),23.);
      color=mix(color,haze,1.-exp(-mist*min(d,155.)*.00057));
      color+=warm*vec3(.38,.149,.023)*shafts*(1.-exp(-d*.055));
      color*=1.-.36*dot(coord-.5,coord-.5);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  let anchor=Infinity;
  return (dry,day,golden)=>{
    material.uniforms.warm.value=Number(golden);
    material.uniforms.day.value=Number(day);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    if(Math.abs(anchor-camera.position.z)>9){
      anchor=camera.position.z;
      sun.target.position.z=anchor;
      sun.position.z=anchor-(golden?5:12);
      renderer.shadowMap.needsUpdate=true;
    }
    puddle.visible=!dry&&camera.position.z< -49;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,ortho);
  };
}
