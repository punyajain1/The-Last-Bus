// Module workers have no document import map. Use the same core as three.module.js.
import * as T from '../node_modules/three/build/three.core.js';

// Periodic gradient noise. Wrapping the lattice, not the sample, keeps the
// height and its derivative continuous across the edges of the texture.
const gradients = Array.from({length:16}, (_,i) => [Math.cos(i*Math.PI/8), Math.sin(i*Math.PI/8)]);
const fade = t => t*t*t*(t*(6*t-15)+10);
const mix = (a,b,t) => a+(b-a)*t;
function hash(x,z) {
  let k=Math.imul(x,1597334677)^Math.imul(z,3812015801);
  k=Math.imul(k^(k>>>16),2246822519);
  return (k^(k>>>13))>>>0;
}
export function perlin(x,z,period) {
  const i=Math.floor(x), j=Math.floor(z), u=x-i, v=z-j;
  function dot(a,b) {
    const g=gradients[hash((i+a)&(period-1),(j+b)&(period-1))&15];
    return g[0]*(u-a)+g[1]*(v-b);
  }
  return mix(mix(dot(0,0),dot(1,0),fade(u)),mix(dot(0,1),dot(1,1),fade(u)),fade(v));
}

// Rejection sampling with a spatial hash. Call once per candidate in a seeded
// stream, independent of the order in which scenery chunks become visible.
export function poissonFilter(radius) {
  const grid=new Map();
  return (x,z)=>{
    const i=Math.floor(x/radius),j=Math.floor(z/radius);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const cell=grid.get(a*65536+b);
      if(cell?.some(([u,v])=>(u-x)**2+(v-z)**2<radius*radius))return false;
    }
    const key=i*65536+j;
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push([x,z]);
    return true;
  };
}

// Two nearest jittered cell centres define each worn stone and its mortar.
function paving(x,z,mask) {
  let first=Infinity,second=Infinity,tint=0;
  for(let j=Math.floor(z)-1;j<=Math.floor(z)+1;j++){
    for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
      const h=hash(i&mask,j&mask);
      const d=(x-i-.22-(h&255)*.0022)**2+(z-j-.22-((h>>8)&255)*.0022)**2;
      if(d<first){second=first;first=d;tint=(h>>>24)/255;}
      else second=Math.min(second,d);
    }
  }
  const crown=T.MathUtils.smoothstep(Math.sqrt(second)-Math.sqrt(first),.018,.19);
  return crown*(.72+.28*tint);
}

export function bakePixels(stone,slabs=false) {
  const n=slabs?512:256;
  const data=new Uint8ClampedArray(n*n*4), normals=new Uint8ClampedArray(n*n*4);
  const heights=new Float32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,z=j/n,k=i+j*n;
    const patch=perlin(x*4,z*4,4), bump=perlin(x*32,z*32,32), grain=perlin(x*128,z*128,128);
    // Larger, gently fractured slabs on the forest lane. A finer cell
    // pattern stays on the village road. Both tile at the same UV seam.
    const cells=slabs?8:16;
    const wear=stone?paving(x*cells+bump*.09,z*cells+grain*.04,cells-1):0;
    heights[k]=.15*bump+.08*grain+.53*wear;
    // R = albedo variation, G = roughness, B = eroded edge mask.
    data[k*4]=178+patch*96+bump*40+grain*42+(stone?wear*68-34:0);
    data[k*4+1]=239-90*wear+grain*21-patch*18;
    data[k*4+2]=123+patch*128+bump*105+grain*90;
    data[k*4+3]=slabs?wear*255:255;
  }
  const h=(x,z)=>heights[(x+n)%n+((z+n)%n)*n];
  const v=new T.Vector3();
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    v.set(h(i-1,j)-h(i+1,j),h(i,j-1)-h(i,j+1),.72).normalize();
    const k=4*(i+j*n);
    normals[k]=128+127*v.x; normals[k+1]=128+127*v.y; normals[k+2]=128+127*v.z; normals[k+3]=255;
  }
  return [new Uint8Array(data.buffer),new Uint8Array(normals.buffer)];
}

export function canopyPixels(){
  const n=256, mask=new Uint8Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,z=j/n;
    const value=perlin(x*8,z*8,8)+.63*perlin(x*32,z*32,32)+.32*perlin(x*64,z*64,64);
    mask[j*n+i]=255*T.MathUtils.smoothstep(value,-.04,.36);
  }
  return mask;
}
