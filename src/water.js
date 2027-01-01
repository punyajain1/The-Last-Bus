import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { weatherLight, perlin } from './surfaces.js';

// Lay out the strip in a local XY plane. Reflector mirrors around local +Z,
// which becomes world up after rotation. Each bank has independent meanders.
export function channelGeometry(points,width) {
  const positions=[],uv=[],indices=[];
  const level=points[0].y;
  for(let i=0;i<points.length;i++){
    const p=points[i];
    const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
    for(const sign of [-1,1]){
      const half=width*(1+.12*perlin(i*.34,sign*2,64)+.07*Math.sin(i*1.76+sign));
      positions.push(p.x-sign*tangent.z*half,-p.z-sign*tangent.x*half,p.y-level);
      uv.push(sign,i);
    }
    const a=i*2;
    if(i)indices.push(a-2,a-1,a,a,a-1,a+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  return geometry;
}

const shader={
  name:'ValleyWater',
  uniforms:{...Reflector.ReflectorShader.uniforms,mirrorOn:{value:false},clock:{value:0},
    tint:{value:new T.Color()},density:{value:0},flow:{value:new T.Vector2()},...weatherLight},
  vertexShader:`
    varying vec4 projected;
    varying vec3 wp;
    varying float bank;
    uniform mat4 textureMatrix;
    void main(){
      projected=textureMatrix*vec4(position,1.);
      wp=(modelMatrix*vec4(position,1.)).xyz;
      bank=uv.x;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform bool mirrorOn;
    uniform float clock,density,wetness,sunPower;
    uniform vec2 flow;
    uniform vec3 sunVector,tint;
    varying vec4 projected;
    varying vec3 wp;
    varying float bank;
    float wave(vec2 p){
      return sin(p.x*3.7+sin(p.y*2.6))+sin(p.y*5.1+p.x*1.4)+.48*sin(p.y*12.-p.x*5.);
    }
    void main(){
      vec2 p=wp.xz;
      vec2 q=p-flow*clock*.55;
      vec2 r=vec2(wave(q),wave(q.yx*.74+clock*.21));
      r+=wetness*.43*sin(p*31.+clock*7.);
      vec3 N=normalize(vec3(.055*r.x,1.,.055*r.y));
      vec3 V=normalize(cameraPosition-wp);
      float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
      vec3 reflection=tint*1.15;
      if(mirrorOn){
        vec2 st=projected.xy/projected.w+r*vec2(.004,.009);
        reflection=texture2D(tDiffuse,clamp(st,.001,.999)).rgb;
      }
      // Refract a shallow gravel bed, with light concentrated along moving
      // wave intersections. Attenuate caustics through deeper water.
      float depth=.09+.93*(1.-bank*bank);
      vec2 bed=p+r*.022*depth;
      float gravel=wave(bed*4.)*.06+wave(bed*1.33)*.11;
      float beam=abs(wave(bed*1.7+r*.22+clock*.19)+.55*wave(bed.yx*2.3-clock*.27));
      float caustic=(1.-smoothstep(.02,.32,beam))*exp(-depth*1.96)*sunPower;
      float light=.18+.82*min(1.,sunPower+.48*dot(tint,vec3(.3,.6,.1)));
      vec3 bottom=mix(vec3(.34,.33,.235),vec3(.035,.215,.215),depth)*(1.+gravel)*light;
      bottom+=vec3(.46,.58,.43)*caustic;
      vec3 result=mix(bottom,reflection,.18+.62*fresnel);
      float foam=smoothstep(.91,1.04,abs(bank)+r.y*.025);
      float glint=pow(max(0.,dot(reflect(-sunVector,N),V)),94.);
      result+=vec3(.8,.92,.91)*(foam*.47*light+glint*sunPower*1.9);
      float haze=length(wp-cameraPosition)*density;
      gl_FragColor=vec4(mix(tint,result,exp(-haze*haze)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function addChannel(scene,points,width) {
  const surface=new Reflector(channelGeometry(points,width),{
    shader, textureWidth:1, textureHeight:1, multisample:0, clipBias:.0003,
  });
  surface.position.y=points[0].y;
  surface.rotation.x=-Math.PI/2;
  surface.material.side=T.DoubleSide;
  const u=surface.material.uniforms;
  Object.assign(u,weatherLight);
  const a=points[0],b=points.at(-1);
  u.flow.value.set(b.x-a.x,b.z-a.z).normalize();
  surface.updateMatrixWorld();
  const bounds=new T.Box3().setFromObject(surface);
  const reflect=surface.onBeforeRender;
  const size=new T.Vector2();
  surface.onBeforeRender=function(renderer,scene,camera){
    if(!u.mirrorOn.value)return;
    renderer.getDrawingBufferSize(size);
    surface.getRenderTarget().setSize(Math.ceil(size.x/2),Math.ceil(size.y/2));
    reflect.call(this,renderer,scene,camera);
  };
  surface.updateWater=(time,full,frustum)=>{
    surface.visible=frustum.intersectsBox(bounds);
    u.clock.value=time;
    u.tint.value.copy(scene.fog.color);
    u.density.value=scene.fog.density;
    u.mirrorOn.value=full;
    u.tDiffuse.value=full?surface.getRenderTarget().texture:null;
    if(!full&&surface.getRenderTarget().width>1)surface.getRenderTarget().setSize(1,1);
  };
  scene.add(surface);
  return surface;
}
