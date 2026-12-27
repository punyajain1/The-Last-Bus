import {loadModels,placeModel} from './assets.js';
import {companion} from './cast.js';
import {furnish} from './teahouse.js';
import {cafe} from './cafe.js';
import {makeTrail} from './trail.js';
import {tileRoof,noren,weather,steam} from './evening.js';
import {createGuide} from './guide.js';
import {createAudio} from './audio.js';
import * as T from 'three';
import {walker} from './walk.js';
import {lighting} from './light.js';
const scene=new T.Scene(), camera=new T.PerspectiveCamera(66,1,.05,340);
const renderer=new T.WebGLRenderer({antialias:true});document.body.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);
const loading=document.querySelector('#loading');
const models=await loadModels(renderer).catch(error=>{
  loading.textContent='Could not load the valley. Reload the page to retry.';
  throw error;
});
scene.background=new T.Color(0xffcd91);scene.fog=new T.FogExp2(0xf2b38e,.006);
const fill=new T.HemisphereLight(0xa2ccfe,0x8b7897,.91);scene.add(fill);const sun=new T.DirectionalLight(0xffce92,1.55);sun.position.set(-45,50,-20);scene.add(sun);
let seed=45;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const bark=0x644435,wood=0x845b43;
const blocks=[], cube=new T.BoxGeometry(), mats=new Map();
function mesh(geo,color,x,y,z){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true}));let m=new T.Mesh(geo,mats.get(color));m.position.set(x,y,z);scene.add(m);return m}
function box(x,y,z,w,h,d,c,solid=false){let m=mesh(cube,c,x,y,z);m.scale.set(w,h,d);if(solid)blocks.push([x,z,w/2+.3,d/2+.3]);return m}
// The village occupies a shelf on the west face of the mountain.
const villageOffset=-42;
const descent=z=>T.MathUtils.smoothstep(-z,4,42);
const rim=z=>-5.35-16*descent(z)+Math.min(1,descent(z)*5)*1.1*Math.sin(z*.19);
const shelf=z=>-9*descent(z);
function ground(x,z){
  const outward=rim(z)-x;
  if(outward<=0)return shelf(z)+Math.max(0,x-19)*.28;
  const wall=Math.min(1,outward/6);
  const talus=Math.min(1,Math.max(0,outward-6)/25);
  return shelf(z)-wall*(31+2*Math.sin(z*.31)+1.25*Math.cos(x*.27+z*.48)*Math.max(0,1-outward/30))-talus*11+Math.max(0,outward-50)*.29;
}
function surface(points,col){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();let m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));scene.add(m);return m}
for(let i=0;i<5;i++){let pts=[],z=-205+i*22,last;for(let x=-280;x<=280;x+=6){let h=29+19*Math.sin(x*.039+i)+10*Math.cos(x*.078+i*.6)+rand()*4+(4-i)*3;let p=[x,h,z];if(last)pts.push(last,p,[x,-5,z],last,[x,-5,z],[last[0],-5,z]);last=p}surface(pts,['#ebb997','#d99b89','#bd8581','#936f77','#6b626b'][i])}
// Sample the rim explicitly so its rock face stays sharp around every bend.
const turf=[];
const bands=[-145,-100,-75,-50,-35,-24,-15,-8,-6,-3,-1,0,2,6,12,24,48,80,150];
const rockColors=['#758378','#758378','#899477','#72836c','#76806b','#807966','#91806c','#8e786b','#856f66','#9e8270','#a59076'];
for(let band=0;band<bands.length-1;band++){
  const pts=[];
  for(let z=-124;z<122;z+=2){
    const quad=[[band,z],[band+1,z],[band+1,z+2],[band,z+2]].map(([i,k])=>{
      const x=rim(k)+bands[i];return [x,ground(x,k),k];
    });
    for(const i of [0,2,1,0,3,2])pts.push(quad[i]);
  }
  const terrain=surface(pts,rockColors[band]||'#aa996a');
  terrain.material=new T.MeshStandardMaterial({side:T.DoubleSide,color:terrain.material.color});
  if(band>=11) turf.push(terrain.material);
}
// The river far below makes the height legible from the railing.
const water=[];
for(let z=-118;z<115;z+=2){
  const quad=[[0,z],[1,z],[1,z+2],[0,z+2]].map(([side,k])=>{
    const x=rim(k)-41+3*Math.sin(k*.09)+side*6.4;return [x,ground(x,k)+.24,k];
  });
  for(const i of [0,1,2,0,2,3])water.push(quad[i]);
}
surface(water,'#38b4bd');
for(let z=-89;z<=21;z+=3){
  const ax=rim(z)+.65,bx=rim(z+3)+.65,ay=shelf(z),by=shelf(z+3);
  box(ax,ay+.52,z,.15,1.04,.15,bark);
  const start=new T.Vector3(ax,ay+.92,z),end=new T.Vector3(bx,by+.92,z+3);
  const beam=box((ax+bx)/2,(ay+by)/2+.92,z+1.5,.12,.13,start.distanceTo(end),wood);
  beam.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),end.sub(start).normalize());
}
const path=z=>z<-42?4*Math.sin(-(z+42)*.076):6*Math.sin(-z*Math.PI/42)**2;
let road=[];for(let z=-90;z<2;z++){let corners=[[path(z)-2.5,z],[path(z)+2.5,z],[path(z+1)+2.5,z+1],[path(z+1)-2.5,z+1]].map(([x,z])=>[x,ground(x,z)+.035,z]);for(let i of [0,1,2,0,2,3])road.push(corners[i])}const lane=surface(road,'#c6ae88');lane.material=new T.MeshStandardMaterial({color:0xc6ae88,side:T.DoubleSide});
function house(x,z,w,d,c){let y=ground(x,z);box(x,y+1.55,z,w,3.1,d,c,true);
  for(const face of [-1,1]){
    const end=z+face*d/2;
    surface([[x-w/2,y+3.09,end],[x+w/2,y+3.09,end],[x,y+3.85+w*.112,end]],c);
  }for(let side of [-1,1]){let r=box(x+side*w*.25,y+3.85,z,w*.61,.22,d+1,0x42494a);r.rotation.z=-side*.42;
    tileRoof(scene,r,false);
    for(const face of [-1,1]){
      const wx=x+side*w*.28,wz=z+face*(d/2+.08);
      const glass=box(wx,y+1.7,wz,w*.25,1,.08,0x964629);
      glass.material.emissive.setRGB(2.2,.82,.18);
      for(const column of [-1,0,1])box(wx+column*w*.125,y+1.7,wz,.06,1.14,.16,bark);
      for(const row of [-1,0,1])box(wx,y+1.7+row*.52,wz,w*.26,.06,.16,bark);
    }
    const sideWindow=box(x+side*(w/2+.02),y+1.6,z,.07,1.25,2,0x964629);
    for(let j=-2;j<=2;j++)box(sideWindow.position.x,y+1.6,z+j*.5,.16,1.4,.055,bark);
    box(sideWindow.position.x,y+1.6,z,.16,.06,2,bark);
}for(let k of [-.46,0,.46])box(x+w*k,y+1.55,z+d/2+.07,.14,3.1,.15,bark)}
const houses=[[-8,-10,6,5,0xccac83],[12,-16,7,5,0xe2c9a1],[-9,-28,6,6,0xba926c],[8,-39,5,6,0xe6c59b],[-14,-42,7,5,0xbb926e]];
for(const [x,z,w,d,c] of houses)house(x,z+villageOffset,w,d,c);
// Open-front timber café, with side counters and an indigo split curtain.
box(0,.04,6,9,.14,9,wood);box(0,2.2,10.5,9,4.4,.25,0xc1a17d,true);for(let s of [-1,1]){if(s===1)box(4.4,2.2,6,.25,4.4,9,0xd3b68e,true);box(s*3.6,2,1.6,1.6,4,.25,bark,true);box(s*2.8,2,1.6,.2,4,.3,bark,true)}box(0,4.1,6,9.5,.3,10,bark);box(0,3.6,1.6,9,.45,.35,wood);

// Window bar with a working aisle for Fumi.
box(-2.1,.51,4.41,.83,.86,3.45,bark,true);
box(-2.1,.955,4.41,1.05,.1,3.57,wood);
blocks.push([-3.19,4.53,.64,.63]);
const tea=(key,x,y,z,size,axis='y',angle=0)=>{
  const pieces=new T.Group();
  for(const part of models.tea.scene.children)if(part.name.includes(key))pieces.add(part.clone());
  return placeModel(scene,pieces,x,y,z,size,axis,angle);
};
tea('teapot',-2.12,1.005,5.38,.34,'y',-.4);
for(const z of [3.97,4.42,4.87]){
  tea('saucer_circular_03',-1.94,1.005,z,.31,'x');
  tea('cup_small_01',-1.94,1.025,z,.132);
}
placeModel(scene,models.lantern.scene,-2.28,1.005,3.05,.62);
placeModel(scene,models['rice-ball'].scene,-1.94,1.04,5.88,.16);
tea('plate_large_circular_03',-1.94,1.005,5.88,.38,'x');
// Lobed, drooping branch tips break up the outline of each cedar tier.
const cone=new T.ConeGeometry(1,1,28,2,false);
const branch=cone.attributes.position;
for(let i=0;i<branch.count;i++){
  const angle=Math.atan2(branch.getZ(i),branch.getX(i));
  const t=.5-branch.getY(i);
  const tip=.5+.5*Math.cos(angle*13);
  const spread=(1.3-.42*t)*(.86+.23*tip+.08*Math.sin(angle*5));
  branch.setXYZ(i,branch.getX(i)*spread,branch.getY(i)-.19*tip*t*t,branch.getZ(i)*spread);
}
cone.computeVertexNormals();
let foliage=[],trunks=[];for(let i=0;i<950;i++){let x=(rand()-.5)*170,z=22-rand()*137;if((x<rim(z)&&x>rim(z)-35)||Math.abs(x)<19&&z>-58||Math.abs(x-path(z))<4||blocks.some(([bx,bz,w,d])=>Math.abs(x-bx)<w+1&&Math.abs(z-bz)<d+1)||Math.abs(x-rim(z)+39)<6)continue;let y=ground(x,z),h=3+rand()*7;trunks.push([x,y+h*.25,z,.24,h*.5,.24]);for(let j=0;j<3;j++)foliage.push([x,y+h*(.42+j*.19),z,h*(.22-j*.042),h*.52,h*(.22-j*.042),[0x293f42,0x38524b,0x59694d][j]])}
function batch(g,rows,c){let m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:c,flatShading:true}),rows.length),o=new T.Object3D();rows.forEach(([x,y,z,w,h,d,color],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(color)m.setColorAt(i,new T.Color(color))});scene.add(m);return m}batch(new T.ConeGeometry(1,1,8),foliage,0xffffff);batch(cube,trunks,bark);
for(let i=0;i<8;i++){let z=-45-i*6,x=path(z)-4.1,y=ground(x,z);box(x,y+3,z,.19,6,.19,bark);box(x,y+5.7,z,1.6,.18,.17,bark);if(i<7){let nz=z-6,nx=path(nz)-4.1;let line=new T.CatmullRomCurve3([new T.Vector3(x,y+5.8,z),new T.Vector3((x+nx)/2,y+5.35,z-3),new T.Vector3(nx,ground(nx,nz)+5.8,nz)]);mesh(new T.TubeGeometry(line,8,.027,3,false),0x493f39,0,0,0)}}
// Shop lettering is painted onto physical signs and cloth.
function lettering(label,x,y,z,w,h,bg,ink){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,256);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 112px serif';ctx.fillText(label,384,134,715);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));sign.position.set(x,y,z);scene.add(sign);return sign;
}
const sway=noren(scene);
// The shop fronts and stop share the same local coordinates as the houses.
const villageStart=scene.children.length;
const firstVillageBlock=blocks.length;
lettering('春ノ木商店',-8,2.68,-7.42,4.5,.68,'#533f34','#f0d7a5');
lettering('手打ちそば',12,2.65,-13.42,4.3,.72,'#564637','#f0d7a5');
// Slatted shopfronts, indigo curtains and lanterns along the lane.
for(const [hx,hz,w] of [[-8,-7.4,6],[12,-13.4,7],[-9,-24.9,6]]){
  for(let i=0;i<16;i++)box(hx-w*.43+i*w*.036,1.65,hz,.065,1.7,.14,bark);
  for(let i=0;i<4;i++)box(hx+w*.2+i*.29,2.04,hz+.15,.27,.62,.06,0x314857);
  let lamp=mesh(new T.SphereGeometry(.31,12,9),0xd86b41,hx+w*.43,1.92,hz+.38);lamp.scale.y=1.48;lamp.material.emissive.setRGB(2.6,.34,.06);
  for(let j=-2;j<=2;j++)box(hx+w*.43,1.92+j*.14,hz+.38,.5,.025,.36,0x75432e);
}
// A roadside bus stop and bench, at the entrance to the village.
box(3.1,.98,-5,.09,1.96,.1,0x56574d);box(3.1,.96,-4.92,.78,.81,.09,0xe2ce9e);
lettering('時刻表',3.1,1.15,-4.86,.67,.22,'#e6d7ac','#384d51');
let disc=mesh(new T.CylinderGeometry(.48,.48,.09,32),0xb14e34,3.1,2.04,-5);disc.rotation.x=Math.PI/2;
lettering('バス',3.1,2.05,-4.93,.72,.32,'#b14e34','#fff0cc');
box(4.7,.51,-5.5,2.2,.14,.65,wood,true);for(let sx of [3.9,5.5])box(sx,.25,-5.5,.14,.5,.43,bark);
// Terraced vegetable beds, with timber retaining walls and planted rows.
for(let j=0;j<4;j++){let bx=11+j*1.8,bz=-6;box(bx,.12+j*.09,bz,1.65,.24+j*.18,6.2,0x806044);box(bx-.82,.14+j*.18,bz,.12,.25,6.3,wood);
 for(let i=0;i<10;i++){let leaf=mesh(new T.IcosahedronGeometry(.3,0),i%2?0x657a48:0x839057,bx,.42+j*.18,bz-2.6+i*.57);leaf.scale.set(1.5,.7,1)}}
for(const detail of scene.children.slice(villageStart)){
  detail.position.z+=villageOffset;
  detail.position.y+=shelf(detail.position.z);
}
for(const bounds of blocks.slice(firstVillageBlock))bounds[1]+=villageOffset;
// A vermilion torii marks a small cedar path off the upper road.
const gx=-12,gz=-62,gy=ground(gx,gz);
for(let side of [-1,1]){box(gx+side*1.6,gy+2,gz,.34,4,.34,0xa84930,true);box(gx+side*1.6,gy+.32,gz,.44,.64,.44,0x4d4b45)}
box(gx,gy+3.3,gz,4.45,.23,.28,0xac5237);box(gx,gy+4,gz,5.1,.36,.42,0xa84930);box(gx,gy+4.24,gz,5.55,.19,.58,0x393e3d);
// Overlapping ridges on the opposite bank, with a saddle facing the tea window.
const ridges=[];
for(let layer=0;layer<4;layer++){
  const x=-196+layer*31;
  const points=[];
  let previous;
  for(let k=-215;k<=215;k+=2){
    const height=31-layer*10+9*Math.sin(k*.044+layer*2)+5*Math.sin(k*.092+layer)+rand()*2;
    const top=[x,height,k];
    if(previous)points.push(previous,top,[x,-60,k],previous,[x,-60,k],[x,-60,k-2]);
    // Backlit cedar silhouettes break up the nearest ridge lines.
    if(previous && layer>=2){
      for(let j=0;j<3;j++){
        const t=(j+.5)/3, z=k-2+2*t;
        const y=T.MathUtils.lerp(previous[1],height,t)-.35;
        const h=(.45+Math.abs(Math.sin(73*z+layer))*1.26)*(layer===3?1.75:1);
        for(let n=0;n<3;n++){
          const r=h*(.2-n*.037),base=y+n*.24*h;
          points.push([x,base,z-r],[x,base+.54*h,z],[x,base,z+r]);
        }
      }
    }
    previous=top;
  }
  const ridge=surface(points,['#6879ae','#435f93','#314d77','#1c3858'][layer]);
  ridge.material.fog=false;
  ridges.push({material:ridge.material,blue:ridge.material.color.clone(),
    amber:new T.Color([0xb77a50,0x68584a,0x354b41,0x173630][layer])});
}
const boughs=[],caps=[],stems=[];
for(let i=0;i<84;i++){
  const z=-65+rand()*90;
  const x=i<2?-6.4:rim(z)-rand()*4-1;
  const k=i===0?1:i===1?11:z;
  if(i>=2&&k>-3&&k<14)continue;
  const h=9+rand()*10,base=ground(x,k);
  if(i<2)continue; // Detailed boughs at the two edges of the tea window live in trail.js.
  stems.push([x,base+h/2,k,.23,h,.23]);
  for(let j=0;j<8;j++){
    const radius=(1-j*.10)*h*.14;
    const y=base+h*(.25+j*.097);
    boughs.push([x,y,k,radius,h*.26,radius,0x245564]);
    caps.push([x,y+h*.026,k,radius*.99,h*.245,radius*.99,0xd5e9ff]);
  }
}
batch(cube,stems,bark);
batch(cone,boughs,0xffffff);
const snow=batch(cone,caps,0xffffff);

const daylight={value:0},sunset={value:0};
const sky=new T.Mesh(new T.SphereGeometry(285,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{daylight,sunset},vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float daylight,sunset;varying vec3 dir;void main(){vec3 n=normalize(dir);float t=smoothstep(-.02,.8,n.y);vec3 c=mix(vec3(.23,.36,.63),vec3(.016,.043,.134),t);float d=distance(n,normalize(vec3(-1.,.204,-.17)));c+=vec3(.12,.09,.045)*exp(-d*7.);c=mix(c,vec3(.83,.95,1.),1.-smoothstep(.079,.082,d));vec3 day=mix(vec3(.93,1.18,1.08),vec3(.018,.75,.89),smoothstep(0.,.66,n.y));
float clouds=sin(n.x*21.)+.55*cos(n.y*36.+n.z*14.)+.33*cos(n.x*47.+n.y*26.);
day=mix(day,vec3(1.5,1.48,1.28),smoothstep(.72,1.34,clouds)*(1.-smoothstep(.26,.65,n.y)));
// Low light in the west. A narrow core gives way to a broad amber haze.
float ds=distance(n,normalize(vec3(-1.,.246,-.193)));
float streak=sin(64.*n.y+n.z*3.+.7*sin(6.*n.z))+sin(n.y*103.-n.z*9.);
vec3 amber=mix(vec3(1.11,.31,.067),vec3(.14,.21,.27),smoothstep(.11,.66,n.y));
amber+=vec3(.12,.056,.014)*streak*exp(-abs(n.y-.29)*5.);
amber+=vec3(1.51,.93,.19)*exp(-ds*4.6)+vec3(3.,1.7,.4)*exp(-ds*16.);
amber+=vec3(7.,5.3,2.2)*(1.-smoothstep(.032,.036,ds));
gl_FragColor=vec4(mix(mix(c,day,daylight),amber,sunset),1.);}`}));
scene.add(sky);
// A west-facing tea window frames the gorge from the café.
box(-4.4,.46,6,.25,.92,9,0xba8f67,true);
box(-4.4,3.73,6,.25,.68,9,0xc8a079);
for(const k of [0,1,7,8])box(-4.4,2.12,1.5+k*1.12,.13,2.65,k%4===0?.17:.065,bark);
box(-4.4,3.19,6,.13,.065,9,bark);
box(-4.32,.96,6,.48,.1,9,wood);
const rounded=new T.SphereGeometry(1,16,12);
function oval(x,y,z,w,h,d,c){
  const m=mesh(rounded,c,x,y,z);m.scale.set(w,h,d);return m;
}
const tx=-1.86,tz=7.38;
const table=placeModel(scene,models.table.scene,tx,.12,tz,.82);
table.scale.x*=1.91;
table.scale.z*=1.91;
blocks.push([tx,tz,1.01,1.01]);
mesh(new T.CylinderGeometry(.22,.17,.025,32),0xe9d6aa,tx,.967,tz);
const cup=new T.Group();
cup.position.set(tx,1.055,tz);
scene.add(cup);
const cupStart=scene.children.length;
mesh(new T.CylinderGeometry(.145,.10,.16,32),0xd9bd91,tx,1.055,tz);
mesh(new T.CylinderGeometry(.128,.128,.009,32),0x544033,tx,1.137,tz);
mesh(new T.TorusGeometry(.069,.019,8,20),0xd9bd91,tx+.15,1.07,tz);
for(const piece of scene.children.slice(cupStart))cup.attach(piece);
for(const zz of [3.12,8.85])placeModel(scene,models.plant.scene,-4.22,1.01,zz,.8);
const crowns=[],limbs=[],flowers=[];
for(let k=0;k<110;k++){
  const z=-88+rand()*103,x=path(z)+(rand()>.5?1:-1)*(5+rand()*26);
  if(x<rim(z)+1||blocks.some(([bx,bz,w,d])=>Math.abs(x-bx)<w+2&&Math.abs(z-bz)<d+2)||z>-9&&Math.abs(x)<7)continue;
  const y=ground(x,z),h=3+rand()*3,shade=[0xac744b,0xaf8654,0x989457,0x85905b][k%4];
  limbs.push([x,y+h*.45,z,.27,h*.9,.27]);
  for(let n=0;n<5;n++){let a=n*2.4;crowns.push([x+Math.cos(a),y+h+n*.14,z+Math.sin(a),1.65,1.25,1.52,shade]);}
}
for(let k=0;k<450;k++){
  let z=-88+rand()*89,x=path(z)+(rand()>.5?1:-1)*(2.7+rand()*1.6);
  if(x<rim(z)+.7||z>-3.4)continue;
  flowers.push([x,ground(x,z)+.14,z,.095,.12,.095,[0xf5d994,0xd1ad8c,0xe5cdac][k%3]]);
}
batch(cube,limbs,bark);const canopy=batch(new T.IcosahedronGeometry(1,1),crowns,0xffffff);
batch(new T.IcosahedronGeometry(1,0),flowers,0xffffff);
let x=1.05,z=6.74,yaw=1.22,pitch=-.105,last=performance.now(),drag=false;
const keys=new Set();
// Grain, micro-normal and roughness share one wood pattern.
function timberMaps(){
  const grain=[],normal=[],rough=[];
  for(let row=0;row<256;row++)for(let col=0;col<256;col++){
    const y=row+3*Math.sin(col*.025+row*.1)+Math.sin(col*.05);
    const wave=Math.sin(y*1.5)+Math.sin(y*.36)*.8+rand()*.65;
    const tone=193+wave*20;
    grain.push(tone,tone,tone,255);
    rough.push(205,213-wave*16,205,255);
    normal.push(128,128+wave*16,249,255);
  }
  return [grain,normal,rough].map(bytes=>{
    const texture=new T.DataTexture(new Uint8Array(bytes),256,256);
    texture.generateMipmaps=true;
    texture.minFilter=T.LinearMipMapLinearFilter;
    texture.needsUpdate=true;
    return texture;
  });
}
const [grain,normalMap,roughnessMap]=timberMaps();
for(const c of [wood,bark]){
  Object.assign(mats.get(c),{map:grain,normalMap,roughnessMap,roughness:.94});
}
const floor=new T.Mesh(new T.PlaneGeometry(8.75,8.86),new T.MeshLambertMaterial({
  color:0xf6be8e,map:models.color,normalMap:models.normal,normalScale:new T.Vector2(.31,.31)
}));
floor.position.set(0,.118,6);
floor.rotation.x=-Math.PI/2;
scene.add(floor);
for(let k=0;k<5;k++)box(0,3.89,1.8+k*2,8.9,.21,.21,bark);
for(const [lx,lz] of [[-2.1,3.1],[-2.43,8.65],[2.3,3.2]]){
  box(lx,3.56,lz,.023,1.1,.023,bark);
  const lantern=oval(lx,2.86,lz,.32,.4,.32,0xffc280);
  lantern.material.emissive.setRGB(3.5,1.45,.32);
  for(let j=-4;j<=4;j++){
    const radius=.32*Math.sqrt(1-(j*.21)**2);
    mesh(new T.TorusGeometry(radius,.006,5,28),0xb36732,lx,2.86+j*.084,lz).rotation.x=Math.PI/2;
  }
  const light=new T.PointLight(0xffbd78,6,4.7);
  light.position.set(lx,2.42,lz);
  scene.add(light);
}
// The café sits on a timber foundation with a small railed viewing porch.
const deck=new T.MeshLambertMaterial({map:grain,color:0x895336});
for(let i=0;i<14;i++)box(0,.027,1.42-i*.345,9,.09,.338,wood).material=deck;
for(const side of [-1,1]){
  const roof=box(side*2.35,5,6,5.7,.23,11,0x903e30);
  roof.rotation.z=-side*.37;
  tileRoof(scene,roof,true);
  box(side*4.24,2,.02,.24,4,.24,bark,true);
}
for(const end of [1.01,10.99]){
  surface([[-4.65,4,end],[4.65,4,end],[0,5.91,end]],0x70402d);
}
lettering('喫茶　春ノ木',0,3.69,.99,3.3,.6,'#573a2c','#fce3bc').rotation.y=Math.PI;
box(2.95,4.89,8,.68,2.9,.68,0x473738);
box(2.95,6.37,8,.9,.16,.9,0x35302a);
// Cast iron stove, ember bed and a pile of firewood.
box(-3.35,.68,9.62,1.22,1.28,.92,0x352d2b,true);
mesh(new T.CylinderGeometry(.16,.16,3,18),0x342e2a,-3.35,2.65,9.62);
const fire=box(-3.35,.72,9.14,.91,.55,.05,0xef7031);
fire.material.emissive.setRGB(3,.6,.065);
for(let j=-2;j<=2;j++)box(-3.35+j*.17,.72,9.09,.028,.57,.04,0x312526);
const embers=new T.PointLight(0xff7725,5,3.6);
embers.position.set(-3.35,.75,8.8);
scene.add(embers);
for(let j=0;j<8;j++){
  mesh(new T.CylinderGeometry(.115,.115,.62,10),0x99673e,-2.46+(j%3)*.24,.24+Math.floor(j/3)*.23,9.63).rotation.x=Math.PI/2;
}

// A plate of toast and a folded cloth at the window seat.
box(-1.72,.956,6.99,.64,.018,.36,0x7d3132);
for(let j=0;j<4;j++)box(-1.93+j*.14,.966,6.99,.012,.004,.35,0xd6a469);
mesh(new T.CylinderGeometry(.21,.17,.024,36),0xe9d6aa,-1.72,.98,6.99);
box(-1.72,1.016,6.99,.24,.05,.2,0xa8652b);
box(-1.72,1.046,6.99,.2,.016,.17,0xf4c784);
box(-1.7,1.062,6.99,.07,.02,.054,0xffd779);
// Carry a little window light onto the lane outside the nearest home.
const spill=new T.PointLight(0xffb365,10,5);
scene.add(spill);
function lightLane(){
  spill.visible=camera.position.z< -37;
  if(!spill.visible)return;
  let best=Infinity;
  for(const [hx,hz,w] of houses){
    const px=hx-Math.sign(hx)*(w/2+1);
    const pz=hz+villageOffset;
    const distance=Math.hypot(camera.position.x-px,camera.position.z-pz);
    if(distance<best){
      spill.position.set(px,shelf(pz)+1.1,pz);
      best=distance;
    }
  }
  spill.intensity=14*Math.max(0,1-best/15);
}
const readingLight=new T.PointLight(0xffbb74,3.8,3.3);
readingLight.position.set(-1.18,2.05,7.34);
scene.add(readingLight);
const porchLight=new T.PointLight(0xffb265,9,5.5);
porchLight.position.set(.1,2.5,.22);
scene.add(porchLight);
const drift=steam(scene,tx,1.15,tz);
const kettleSteam=steam(scene,-2.12,1.33,5.38);
const updateTrail=makeTrail(scene,path,ground,rim,rand,blocks);
const signX=path(-13)-3.2,signY=ground(signX,-13);
for(const side of [-1,1])box(signX+side*.81,signY+1,-13,.14,2.6,.15,bark,true);
box(signX,signY+1.47,-13,1.99,1.04,.15,wood);
box(signX,signY+2.1,-13,2.3,.13,.52,bark);
lettering('春ノ木村',signX,signY+1.68,-12.91,1.66,.46,'#e5cf93','#393221');
lettering('Harunoki   →',signX,signY+1.22,-12.91,1.66,.4,'#e5cf93','#393221');
furnish(scene,box);
const audio=createAudio();
let guide;
const muteBtn=document.getElementById('muteBtn');
function syncMuteLabel(){
  muteBtn.textContent=(audio.muted?'Sound off':'Sound on')+'　·　V';
  muteBtn.setAttribute('aria-pressed',String(audio.muted));
}
syncMuteLabel();
muteBtn.onclick=()=>{audio.unlock();audio.toggleMute();syncMuteLabel();};
const shop=cafe(scene,box,lettering,camera,path,ground,(event,detail)=>{
  if(event==='door'){
    audio.play('door');
    guide?.announce(detail?'Café open · Nao is walking up the trail':'Café closed');
  }else if(event==='arrived'){
    audio.play('chime');
    guide?.announce('Nao arrived · Black coffee requested');
  }else if(event==='brew'){
    audio.play('brew');
  }else if(event==='ready'){
    audio.play('chime');
    guide?.announce('Coffee is ready to serve');
  }else if(event==='served'){
    audio.play('serve');
    guide?.announce('Served Nao · ありがとう');
  }
  guide?.sync();
});
for(const c of [0x542f21,0x905336])Object.assign(mats.get(c),{map:grain,normalMap,roughnessMap,roughness:.83});
for(const side of [-1,1])placeModel(scene,models.plant.scene,side*3.44,.076,.46,1.22);
const dog=companion(scene,models,ground,rim,blocks);
document.querySelector("#callDog").onclick=()=>{
  audio.unlock();
  dog.call();
  audio.play('whistle');
  guide?.announce('You whistled · The Shiba is coming');
};
const precipitation=weather(scene,camera,ground);
for(const object of scene.children){
  if(!object.isMesh||object===sky)continue;
  object.receiveShadow=true;
  object.castShadow=!!object.material.isMeshStandardMaterial && object.geometry.type!=='BufferGeometry';
}
// Thin foliage transmits sunlight and catches a rim at glancing angles.
canopy.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float fresnel=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
    vec3 lightDir=normalize(mat3(viewMatrix)*vec3(-26.,14.,-12.));
    float throughLeaf=pow(max(dot(-lightDir,normalize(vViewPosition)),0.),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.78,.39)*(.6*fresnel+.9*throughLeaf);
    #include <opaque_fragment>`);
};
const seasons=[
  ['Autumn',0xc98843,0x97914d,0xffcf99,0xe8ac85],
  ['Winter',0xdddfea,0xe6edf3,0xffefdc,0x88acca],
  ['Spring',0xffbebe,0x93b463,0xffe0bd,0xefcbc4],
  ['Summer',0x76a44c,0x749348,0xffecc9,0x99cbda]
];
const timeButton=document.querySelector('#timeButton');
const skyModes=['golden','day','dusk'];
let lightMode=localStorage.getItem('harunokiLight');
if(!skyModes.includes(lightMode))lightMode='golden';
let day,golden;
function changeLight(){
  audio.unlock();
  lightMode=skyModes[(skyModes.indexOf(lightMode)+1)%skyModes.length];
  localStorage.setItem('harunokiLight',lightMode);
  audio.play('ui');
  paintSeason();
  guide?.announce((golden?'Golden hour':day?'Daylight':'Blue hour')+' lighting');
}
timeButton.onclick=changeLight;
// Only time spent in the valley counts. A saved season from older builds
// starts at its beginning, and the map and Fumi's letter pause the clock.
const seasonDuration=12*60;
const seasonIndex=Number(localStorage.getItem('harunokiSeason'));
let current=Number.isInteger(seasonIndex)&&seasons[seasonIndex]?seasonIndex:0;
let seasonSeconds=Number(localStorage.getItem('harunokiElapsed'))||0;
if(seasonSeconds<0||seasonSeconds>=seasonDuration)seasonSeconds=0;
let savedAt=seasonSeconds;
const seasonNames=['秋','冬','春','夏'];
function saveClock(){
  localStorage.setItem('harunokiSeason',current);
  localStorage.setItem('harunokiElapsed',seasonSeconds);
  savedAt=seasonSeconds;
}
function paintColors(){
  const mix=T.MathUtils.smoothstep(seasonSeconds,seasonDuration-45,seasonDuration);
  const next=seasons[(current+1)%4];
  const blend=i=>new T.Color(seasons[current][i]).lerp(new T.Color(next[i]),mix);
  const leaves=blend(1),grass=blend(2);
  for(const material of turf)material.color.copy(grass);
  const roadColor=i=>i===1?0xc0cad7:day?0xce995e:0xc6ae88;
  lane.material.color.set(roadColor(current)).lerp(new T.Color(roadColor((current+1)%4)),mix);
  const tint=new T.Color();
  for(let i=0;i<crowns.length;i++){
    canopy.setColorAt(i,tint.copy(leaves).multiplyScalar(.7+(i%9)*.06));
  }
  canopy.instanceColor.needsUpdate=true;
  sun.color.copy(blend(3));
  if(golden)sun.color.set(0xffac5b);
  else if(!day)sun.color.lerp(new T.Color(0x648cff),.86);
  scene.fog.color.copy(blend(4)).lerp(new T.Color(golden?0x827654:day?0x89d2d6:0x405986),day?.83:.94);
}
function paintSeason(){
  day=lightMode!=='dusk';
  golden=lightMode==='golden';
  timeButton.textContent=(golden?'Golden hour':day?'Daylight':'Blue hour')+'　·　T';
  sunset.value=Number(golden);
  for(const r of ridges)r.material.color.copy(golden?r.amber:r.blue);
  fill.color.set(golden?0xffdfbf:0xa2ccfe);
  fill.groundColor.set(golden?0x967366:0x8b7897);
  sun.position.y=golden?6.4:14;
  sun.position.z=sun.target.position.z-(golden?5:12);
  daylight.value=Number(day);
  updateTrail(current);
  shop.setSeason(current);
  snow.visible=current===1;
  scene.fog.density=day?.011:current===1?.008:.005;
  fill.intensity=golden?1.13:day?2.05:.91;
  sun.intensity=golden?4.65:day?3.3:.86;
  paintColors();
  renderer.shadowMap.needsUpdate=true;
  guide?.sync();
}
function setSeason(index,notify=true){
  current=((index%4)+4)%4;
  seasonSeconds=0;
  saveClock();
  paintSeason();
  if(notify){
    audio.play('season');
    guide?.announce(seasonNames[current]+'  ·  '+seasons[current][0]+' begins');
  }
}
function advanceSeason(){
  audio.unlock();
  setSeason(current+1,true);
}
function tickCalendar(dt){
  const previous=seasonSeconds;
  seasonSeconds+=dt;
  if(seasonSeconds>=seasonDuration){
    setSeason(current+Math.floor(seasonSeconds/seasonDuration),true);
    return;
  }
  if(seasonSeconds>seasonDuration-45&&Math.floor(previous*4)!==Math.floor(seasonSeconds*4))paintColors();
  if(seasonSeconds-savedAt>=5)saveClock();
}
window.addEventListener('pagehide',saveClock);
document.addEventListener('visibilitychange',()=>{
  last=performance.now();
  keys.clear();
  audio.setSuspended(document.hidden);
  if(document.hidden)saveClock();
});
const draw=lighting(renderer,scene,camera,sun);
const move=await walker(blocks,x,z);
let locationSince=0,zone='Last Bus Café';
guide=createGuide({
  seasons,seasonNames,seasonDuration,skyModes,path,rim,houses,villageOffset,
  getState:()=>({
    x,z,yaw,seasonIndex:current,seasonSeconds,lightMode,zone,
    cupsServed:shop.cupsServed,open:shop.open,stage:shop.stage
  }),
  onSelectSeason:i=>setSeason(i,false),
  onSelectLight:mode=>{
    lightMode=mode;
    localStorage.setItem('harunokiLight',lightMode);
    paintSeason();
  },
  onOpenChange:()=>{keys.clear();last=performance.now();},
  onPlay:name=>{audio.unlock();audio.play(name);}
});
paintSeason();
last=performance.now();

const note=document.getElementById('note');
const service=document.getElementById('service');
const nearby=()=>Math.abs(x)<4.7&&z>-1.8&&z<10.5;
const atCounter=()=>x>-.2&&x<3.2&&z>3.3&&z<8.4&&Math.cos(yaw+Math.PI/2)>.2;
const atTeaBar=()=>Math.hypot(x+3.12,z-4.54)<3.36 &&
  Math.cos(yaw-Math.atan2(x+3.12,z-4.54))>.8;
const paused=()=>document.hidden||guide.isOpen||note.open;
function landmarkNear(){
  if(Math.hypot(x-3.1,z+47)<3.2)return {
    prompt:'F  ·  Read bus timetable',
    action:()=>{audio.play('paper');guide.announce('First bus 07:10 · Last bus 18:40 · Nao takes her coffee black');}
  };
  if(Math.hypot(x+12,z+62)<3.8)return {
    prompt:'F  ·  Pause beneath the torii',
    action:()=>{
      audio.play('torii');
      const lines=['The cedar needles smell sharp in the autumn air.','Only your footsteps answer under the gate.','A stray petal drifts straight through the vermilion arch.','The valley hums quietly behind the leaves.'];
      guide.announce(lines[current],4.2);
    }
  };
  if(Math.hypot(x-signX,z+13)<3.2)return {
    prompt:'F  ·  Read trailhead sign',
    action:()=>{audio.play('ui');guide.announce('Harunoki Village ↓  ·  Last Bus Café ↑');}
  };
  if(Math.hypot(x+3.9,z+2.2)<3.0)return {
    prompt:'F  ·  Take in the valley',
    action:()=>{
      audio.play('chime');
      const mood=golden?'Amber light pools across the cedar ridge.':day?'The far saddle stands clear against the sky.':'Village windows flicker gently along the lane.';
      guide.announce(mood,4.2);
    }
  };
  return null;
}
let sip=0;
function toggleNote(){
  audio.unlock();
  if(note.open){audio.play('paper');note.close();last=performance.now();return;}
  if(!nearby()||guide.isOpen)return;
  document.exitPointerLock?.();
  keys.clear();
  audio.play('paper');
  note.showModal();
}
const readNote=document.getElementById('readNote');
readNote.onclick=toggleNote;
document.getElementById('foldNote').onclick=toggleNote;
function handleAction(){
  audio.unlock();
  if(seated){
    if(!sip){sip=.001;audio.play('sip');}
  }else if(atTeaBar())shop.talk();
  else if(atCounter()&&(shop.stage==='waiting'||shop.stage==='ready'))shop.pour();
  else if(dog.distanceTo(x,z)<2.2){
    dog.pet();
    audio.play('pet');
    guide.announce('The Shiba leans warmly into your hand.');
  }else{
    const spot=landmarkNear();
    if(spot)spot.action();
    else if(atCounter())shop.pour();
  }
}
const cupHome=cup.position.clone();
const lip=new T.Vector3();
function liftCup(dt){
  if(!sip)return;
  sip=Math.min(3.2,sip+dt);
  const lift=T.MathUtils.smoothstep(sip,0,1.15)*(1-T.MathUtils.smoothstep(sip,1.95,3.2));
  lip.set(.1,-.193,-.285).applyQuaternion(camera.quaternion).add(camera.position);
  cup.position.lerpVectors(cupHome,lip,lift);
  cup.rotation.z=-.28*Math.sin(Math.PI*lift/2);
  if(sip>=3.2)sip=0;
}

let seated=false,standingYaw,standingPitch;
service.onclick=()=>{audio.unlock();if(nearby()&&!seated)shop.toggle();};
function rest(){
  if(paused()||sip)return;
  if(!seated && Math.hypot(x-tx,z-tz)>3.7)return;
  seated=!seated;
  audio.play('ui');
  document.body.classList.toggle("resting",seated);
  if(seated){standingYaw=yaw;standingPitch=pitch;yaw=1.52;pitch=-.09;}
  else {yaw=standingYaw;pitch=standingPitch;}
}
onkeydown=e=>{
  if(e.repeat)return;
  audio.unlock();
  if(e.code==='KeyN')toggleNote();
  if(e.code==='KeyM'&&!note.open)guide.toggle('map');
  if(e.code==='KeyJ'&&!note.open)guide.toggle('calendar');
  if(e.key==='?'&&!note.open)guide.toggle('controls');
  if(e.code==='Enter'&&guide.isOpen&&!document.activeElement?.closest('button,[role="button"]'))guide.close();
  if(e.code==='KeyV'){audio.toggleMute();syncMuteLabel();guide.announce(audio.muted?'Sound muted':'Sound restored',2.2);}
  if(paused())return;
  if(e.code==='KeyH')document.body.classList.toggle('hideHud');
  if(e.code==='KeyT')changeLight();
  if(e.code==='KeyC')advanceSeason();
  if(e.code==='KeyE')rest();
  if(e.code==='KeyF')handleAction();
  if(e.code==='KeyP'){dog.call();audio.play('whistle');guide.announce('You whistled · The Shiba is coming');}
  if(e.code==='KeyO'&&nearby()&&!seated)shop.toggle();
  keys.add(e.code);
  if(e.code.startsWith('Arrow'))e.preventDefault();
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>keys.clear();
renderer.domElement.onclick=()=>{audio.unlock();renderer.domElement.requestPointerLock?.()?.catch?.(()=>{})};renderer.domElement.onmousedown=()=>drag=true;onmouseup=()=>drag=false;onmousemove=e=>{if(!paused()&&(document.pointerLockElement||drag)){yaw-=e.movementX*.002;pitch=T.MathUtils.clamp(pitch-e.movementY*.002,-1.25,1.25)}};
function free(a,b){return (shop.canPass(a,b)||!shop.canPass(x,z))&&a>rim(b)+.94&&Math.abs(a)<41&&b>-89&&b<22&&!blocks.some(([bx,bz,w,d])=>Math.abs(a-bx)<w&&Math.abs(b-bz)<d)}
const locationTitle=document.querySelector('.location');
function locationLabel(now){
  const label=z>1&&z<11&&Math.abs(x)<4.5?'Last Bus Café':x<rim(z)+4?'Cliffside walk':z< -42?'Harunoki village':z< -5?'Cedar trail':'Café terrace';
  if(label!==zone){
    zone=label;
    locationSince=now;
    place.textContent=zone;
    guide.sync();
  }
  locationTitle.classList.toggle('faded',now-locationSince>5400);
}
function render(now){
  const elapsed=paused()?0:Math.max(0,(now-last)/1000);
  const dt=Math.min(.04,elapsed);
  last=now;
  const prevX=x,prevZ=z;
  tickCalendar(elapsed);
  if(!paused()){yaw+=((+keys.has('ArrowLeft'))-(+keys.has('ArrowRight')))*dt*1.7;pitch=T.MathUtils.clamp(pitch+(+keys.has('ArrowUp')-+keys.has('ArrowDown'))*dt,-1.25,1.25);let f=+keys.has('KeyW')-+keys.has('KeyS'),s=+keys.has('KeyD')-+keys.has('KeyA'),speed=dt*3.8/Math.max(1,Math.hypot(f,s)),dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*speed,dz=(-s*Math.sin(yaw)-f*Math.cos(yaw))*speed;if(!seated)[x,z]=move(dx,dz,dt,free)}
const time=now*.001;
sway(time,dt);
kettleSteam(time+.7);
embers.intensity=5+.48*Math.sin(time*7)+.25*Math.sin(time*13);
if(seated)camera.position.set(-.45,1.42,7.48);
else camera.position.set(x,ground(x,z)+1.67,z);
shop.update(time,elapsed);
precipitation(time,current===1,day);
const canSit=Math.hypot(x-tx,z-tz)<3.7;
const nearDog=!seated&&dog.distanceTo(x,z)<2.2;
const spot=!seated?landmarkNear():null;
const counterHint=shop.message(atCounter(),atTeaBar());
service.hidden=seated||!nearby();
const status=shop.open?'O　·　Close café':'O　·　Open café';
if(service.textContent!==status)service.textContent=status;
readNote.hidden=seated||!nearby();
help.textContent=seated?(sip?'':'F   ·   Sip coffee        E   ·   Stand up'):
  atTeaBar()&&counterHint?counterHint:
  atCounter()&&(shop.stage==='waiting'||shop.stage==='ready')?counterHint:
  nearDog?'F   ·   Pet the Shiba':
  spot?spot.prompt:
  nearby()&&counterHint?counterHint:
  canSit?'E   ·   Sit by the window       WASD   ·   Walk':'WASD   ·   Walk       Click to look';
dog.update(camera.position,time,elapsed);
camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);liftCup(elapsed);drift(time,cup.position);
locationLabel(now);
const indoor=z>1.4&&z<10.6&&Math.abs(x)<4.5;
const veranda=z>-1.4&&z<=1.4&&Math.abs(x)<4.5;
const nearStove=Math.hypot(x+3.35,z-9.62)<3.4;
audio.update({dt:elapsed,time,indoor,veranda,nearStove,rain:!day,snow:current===1,moving:!seated&&!paused()&&Math.hypot(x-prevX,z-prevZ)>.002});
guide.update({x,z,yaw,seasonIndex:current,seasonSeconds,lightMode,zone,cupsServed:shop.cupsServed,open:shop.open,stage:shop.stage},elapsed);
lightLane();draw(current===1||day,day,golden);requestAnimationFrame(render)}
onresize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};onresize();
// Keep the illustration over the canvas through shader compilation.
requestAnimationFrame(now=>{
  render(now);
  loading.classList.add('done');
  setTimeout(()=>loading.remove(),480);
});
