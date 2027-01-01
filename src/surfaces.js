import * as T from 'three';

import {bakePixels,canopyPixels} from './terrain-data.js';
export {perlin,poissonFilter} from './terrain-data.js';

function texture(bytes,n) {
  const t=new T.DataTexture(bytes,n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.anisotropy=4;
  t.needsUpdate=true;
  return t;
}
function maps(pixels){
  return pixels.map(bytes=>texture(bytes,Math.sqrt(bytes.length/4)));
}
function bake(stone,slabs){
  return maps(bakePixels(stone,slabs));
}

// Install transferred pixels before the first material is constructed.
export function installSurfaces(data){
  if(!data)return; // Missing workers use the same lazy CPU generators.
  soil=maps(data.soil);
  stone=maps(data.stone);
  flagstone=maps(data.flagstone);
  canopy=canopyMap(data.canopy);
}

export const weatherLight={
  sunVector:{value:new T.Vector3(-26,14,-12).normalize()},
  sunPower:{value:1}, wetness:{value:0},
};
let soil,stone,flagstone;
export function landscape(surface,road=false) {
  const slabs=road==='flagstone';
  const [roughnessMap,normalMap]=slabs ? (flagstone??=bake(true,true))
    : road ? (stone??=bake(true)) : (soil??=bake(false));
  roughnessMap.channel=normalMap.channel=1;
  const p=surface.geometry.attributes.position, uv=new Float32Array(p.count*2);
  const side=new Float32Array(p.count);
  const span=road?6:13;
  for(let i=0;i<p.count;i++){
    uv[i*2]=p.getX(i)/(slabs?8:span);
    uv[i*2+1]=-p.getZ(i)/span;
    // Both ribbons use two triangles per quad, with the same corner order.
    if(road)side[i]=[-1,1,1,-1,1,-1][i%6];
  }
  surface.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2));
  surface.geometry.setAttribute('bank',new T.BufferAttribute(side,1));
  const mat=surface.material=new T.MeshStandardMaterial({
    color:surface.material.color,side:T.DoubleSide,roughnessMap,normalMap,
    normalScale:new T.Vector2().setScalar(road ? .55 : .38),
  });
  if(slabs)mat.defines.FLAGSTONE=1;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wetness=weatherLight.wetness;
    shader.vertexShader='attribute float bank; varying float edgeDistance;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n edgeDistance=bank;');
    shader.fragmentShader='uniform float wetness; varying float edgeDistance;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float edge=abs(edgeDistance)+texelRoughness.b*.19;
        if(edge>1.045)discard;
        float worn=1.-smoothstep(.57,.92,texelRoughness.g);
        float wet=wetness*(.23+.77*worn);
        roughnessFactor=mix(roughnessFactor,.21,wet);
        diffuseColor.rgb*=(.31+.94*texelRoughness.r)*(1.-wet*.29);
        diffuseColor.rgb*=1.-.23*smoothstep(.85,1.045,edge);
        #ifdef FLAGSTONE
          float shoulder=smoothstep(.56,1.04,edge);
          float joint=1.-smoothstep(.02,.61,texelRoughness.a);
          float moss=clamp(joint+.85*shoulder*texelRoughness.b,0.,1.);
          // Keep the baked contact shade already in the diffuse map.
          vec3 slate=mix(vec3(.43,.49,.51),vec3(.77,.68,.54),texelRoughness.a);
          slate*=.52+.64*texelRoughness.r;
          vec3 lichen=mix(vec3(.095,.076,.05),vec3(.22,.31,.085),texelRoughness.b);
          vec3 finish=mix(slate,lichen,moss)*.54/max(diffuse,vec3(.05));
          diffuseColor.rgb*=mix(vec3(1.),finish,groveMask*(1.-snowCover));
          roughnessFactor=mix(roughnessFactor,.98,moss*groveMask);
        #endif`);
  };
  if(slabs)dapple(mat);
  surface.receiveShadow=true;
  return mat;
}

// Thin leaves scatter sunlight toward the eye. Card clusters face the camera,
// so use their painted opacity to pick out the finer tips.
export function backlight(mat,kind='leaf') {
  const before=mat.onBeforeCompile;
  const key=mat.customProgramCacheKey();
  const card=kind==='card';
  mat.customProgramCacheKey=()=>key+'-sun-'+kind;
  mat.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    Object.assign(shader.uniforms,weatherLight);
    shader.fragmentShader='uniform vec3 sunVector; uniform float sunPower;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 sunDir=mat3(viewMatrix)*sunVector;
        vec3 eyeDir=${card?'vec3(0.,0.,1.)':'normalize(vViewPosition)'};
        float facing=clamp(dot(-sunDir,eyeDir),0.,1.);
        ${kind==='rim'?`
          float rim=pow(1.-clamp(dot(normal,eyeDir),0.,1.),4.);
          outgoingLight+=vec3(1.,.58,.22)*rim*sunPower*(.08+.85*max(0.,dot(sunDir,normal)));
        `:`
          float thin=${card?'1.25-.62*diffuseColor.a':'.42+.58*abs(dot(normal,sunDir))'};
          outgoingLight+=diffuseColor.rgb*vec3(1.,.77,.31)*sunPower*thin*pow(facing,3.)*1.48;
        `}
        #include <opaque_fragment>`);
  };
  return mat;
}

// Retain authored finishes (including packed glTF maps). Give the remaining
// UV-mapped PBR props a shared, low-contrast micro-roughness texture.
let finish;
export function finishSurfaces(root) {
  root.traverse(node=>{
    if(!node.isMesh||!node.geometry.attributes.uv)return;
    const m=node.material;
    if(!m.isMeshStandardMaterial||m.roughnessMap)return;
    if(!finish){
      finish=(soil??=bake(false))[0].clone();
      finish.channel=0;
    }
    m.roughnessMap=finish;
  });
}

// Sunlight filtered through gaps in the canopy. One tile is shared by
// trunks, leaves, stones and terrain, with two scales of wind movement.
export const forestLight={
  windPhase:{value:new T.Vector2()},
  snowCover:{value:0},
};
function canopyMap(mask=canopyPixels()){
  const n=256;
  const t=new T.DataTexture(mask,n,n,T.RedFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.needsUpdate=true;
  return t;
}
let canopy;
export function dapple(material){
  const before=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-cedar-light';
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    Object.assign(shader.uniforms,forestLight,{
      canopyMap:{value:canopy??=canopyMap()},
      forestSun:weatherLight.sunVector, forestDay:weatherLight.sunPower,
    });
    shader.vertexShader='varying vec3 forestPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      forestPos=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`);
    shader.fragmentShader=`
      varying vec3 forestPos;
      uniform sampler2D canopyMap;
      uniform vec2 windPhase;
      uniform float forestDay,snowCover;
      uniform vec3 forestSun;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float across=forestPos.x-6.*pow(abs(sin(forestPos.z*.074799825)),2.);
      float groveMask=smoothstep(3.,7.,-forestPos.z)*(1.-smoothstep(39.,45.,-forestPos.z))
        *(1.-smoothstep(6.,11.,abs(across)));`)
      .replace('#include <opaque_fragment>',`
        if(groveMask*forestDay>.001){
          vec2 q=(forestPos.xz-forestPos.y*forestSun.xz/max(.24,forestSun.y))/12.;
          float gap=texture2D(canopyMap,q+windPhase).r;
          float detail=texture2D(canopyMap,q.yx*2.14-windPhase*.72).r;
          float sunspot=smoothstep(.14,.83,gap*.82+detail*.38);
          vec3 filtered=mix(vec3(.58,.68,.72),vec3(1.42,1.28,.96),sunspot);
          outgoingLight*=mix(vec3(1.),filtered,groveMask*forestDay);
        }
        #include <opaque_fragment>`);
  };
  return material;
}
