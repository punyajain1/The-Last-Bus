import {loadModels,loadDeferredModels,placeModel} from './assets.js';
import {companion} from './cast.js';
import {furnish} from './teahouse.js';
import {cafe} from './cafe.js';
import {makeTrail} from './trail.js';
import {tileRoof,noren,weather,steam} from './evening.js';
import {createGuide} from './guide.js';
import {createAudio} from './audio.js';
import {plantSeasons} from './seasons.js';
import {createSceneryQueue,batchArchitecture,createStreamer} from './streaming.js';
import {loadState,saveState,resetState,advanceDay} from './state.js';
import {buildRoadLoop,distToRoadLoop,buildWorld,PLACES} from './world.js';
import * as T from 'three';
import {walker} from './walk.js';
import {lighting} from './light.js';

const {state:gameState,hasSave}=loadState();
let gs=gameState;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(gs.settings.fov||66,1,.05,340);
const scenery=createSceneryQueue(scene);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:gs.settings.macAirMode?'low-power':'default'});document.body.prepend(renderer.domElement);
const applyDpr=()=>renderer.setPixelRatio(Math.min(devicePixelRatio,gs.settings.dprCap||1.0));
document.body.classList.toggle('macAir',Boolean(gs.settings.macAirMode));
applyDpr();renderer.setSize(innerWidth,innerHeight);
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
const turf=[], meadowSurfaces=[];
const bands=[-145,-100,-75,-50,-35,-24,-15,-8,-6,-3,-1,0,2,6,12,18,22,26,30,34,38,44,52,65,80,150];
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
  terrain.material=new T.MeshLambertMaterial({side:T.DoubleSide,color:terrain.material.color});
  if(band>=11){turf.push(terrain.material);meadowSurfaces.push(terrain);}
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
let road=[];for(let z=-90;z<2;z++){let corners=[[path(z)-2.5,z],[path(z)+2.5,z],[path(z+1)+2.5,z+1],[path(z+1)-2.5,z+1]].map(([x,z])=>[x,ground(x,z)+.035,z]);for(let i of [0,1,2,0,2,3])road.push(corners[i])}const lane=surface(road,'#c6ae88');lane.material=new T.MeshLambertMaterial({color:0xc6ae88,side:T.DoubleSide});
function house(x,z,w,d,c){let y=ground(x,z);box(x,y+1.55,z,w,3.1,d,c,true);
  const roofs=[];
  scenery.add(x,z,36,()=>{
    const detail=new T.Group();
    for(const roof of roofs)tileRoof(detail,roof,false);
    return detail;
  });
  for(const face of [-1,1]){
    const end=z+face*d/2;
    surface([[x-w/2,y+3.09,end],[x+w/2,y+3.09,end],[x,y+3.85+w*.112,end]],c);
  }for(let side of [-1,1]){let r=box(x+side*w*.25,y+3.85,z,w*.61,.22,d+1,0x42494a);r.rotation.z=-side*.42;
    roofs.push(r);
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
// Open-front timber café with rear-east garden doorway.
box(0,.04,6,9,.14,9,wood);
box(0,2.2,10.5,9,4.4,.25,0xc1a17d,true);
box(4.4,2.2,4.85,.25,4.4,6.7,0xd3b68e,true);
box(4.4,3.35,8.95,.25,2.1,1.5,0xd3b68e);
box(4.4,2.2,10.1,.25,4.4,.8,0xd3b68e,true);
for(let s of [-1,1]){box(s*3.6,2,1.6,1.6,4,.25,bark,true);box(s*2.8,2,1.6,.2,4,.3,bark,true)}
box(0,4.1,6,9.5,.3,10,bark);box(0,3.6,1.6,9,.45,.35,wood);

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
tea('plate_large_circular_03',-1.94,1.005,5.88,.38,'x');
// Lobed, drooping branch tips break up the outline of each cedar tier.
const cone=new T.ConeGeometry(1,1,16,1,false);
const branch=cone.attributes.position;
for(let i=0;i<branch.count;i++){
  const angle=Math.atan2(branch.getZ(i),branch.getX(i));
  const t=.5-branch.getY(i);
  const tip=.5+.5*Math.cos(angle*7);
  const spread=(1.3-.42*t)*(.86+.23*tip+.08*Math.sin(angle*5));
  branch.setXYZ(i,branch.getX(i)*spread,branch.getY(i)-.19*tip*t*t,branch.getZ(i)*spread);
}
cone.computeVertexNormals();
const roadCurve=buildRoadLoop(ground);
const loopPtsEarly=roadCurve.getSpacedPoints(120);
const foliage=[],trunks=[];for(let i=0;i<950;i++){let x=(rand()-.5)*170,z=22-rand()*137;if((x<rim(z)&&x>rim(z)-35)||Math.abs(x)<19&&z>-58||Math.abs(x-path(z))<4||distToRoadLoop(loopPtsEarly,x,z)<4.2||(x>4&&x<15&&z>0&&z<11)||(x>19&&x<32&&z>-33&&z<-19)||(x>23&&x<34&&z>-10&&z<2)||(x>-22&&x<-4&&z>-75&&z<-60)||blocks.some(([bx,bz,w,d])=>Math.abs(x-bx)<w+1&&Math.abs(z-bz)<d+1)||Math.abs(x-rim(z)+39)<6)continue;let y=ground(x,z),h=3+rand()*7;trunks.push([x,y+h*.25,z,.24,h*.5,.24]);for(let j=0;j<3;j++)foliage.push([x,y+h*(.42+j*.19),z,h*(.22-j*.042),h*.52,h*(.22-j*.042),[0x293f42,0x38524b,0x59694d][j]])}
function batch(g,rows,c){let m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:c,flatShading:true}),rows.length),o=new T.Object3D();rows.forEach(([x,y,z,w,h,d,color],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(color)m.setColorAt(i,new T.Color(color))});m.computeBoundingSphere();m.frustumCulled=true;scene.add(m);return m}batch(new T.ConeGeometry(1,1,6),foliage,0xffffff).renderOrder=4;batch(cube,trunks,bark);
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
const villageDetail=scene.children.slice(villageStart);
for(const detail of villageDetail){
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
  ridge.renderOrder=9-layer;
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
const cliffCedars=batch(cone,boughs,0xffffff);
cliffCedars.renderOrder=3;
const snow=batch(cone,caps,0xffffff);

const daylight={value:0},sunset={value:0},spring={value:0};
const sky=new T.Mesh(new T.SphereGeometry(285,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{daylight,sunset,spring},vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float daylight,sunset,spring;varying vec3 dir;void main(){vec3 n=normalize(dir);float t=smoothstep(-.02,.8,n.y);vec3 c=mix(vec3(.23,.36,.63),vec3(.016,.043,.134),t);float d=distance(n,normalize(vec3(-1.,.204,-.17)));c+=vec3(.12,.09,.045)*exp(-d*7.);c=mix(c,vec3(.83,.95,1.),1.-smoothstep(.079,.082,d));vec3 day=mix(vec3(.93,1.18,1.08),vec3(.018,.75,.89),smoothstep(0.,.66,n.y));
day=mix(day,mix(vec3(1.06,.82,.84),vec3(.29,.71,.99),smoothstep(0.,.6,n.y)),spring);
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
sky.renderOrder=20;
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
// Deferred decorative props (lantern, rice-ball) are lazy-loaded after first frame.
const crowns=[],limbs=[],flowers=[];
for(let k=0;k<110;k++){
  const z=-88+rand()*103,x=path(z)+(rand()>.5?1:-1)*(5+rand()*26);
  if(x<rim(z)+1||blocks.some(([bx,bz,w,d])=>Math.abs(x-bx)<w+2&&Math.abs(z-bz)<d+2)||z>-9&&Math.abs(x)<7)continue;
  const y=ground(x,z),h=3+rand()*3,shade=[0xac744b,0xaf8654,0x989457,0x85905b][k%4];
  if(Math.abs(x-path(z))<9)continue;
  limbs.push([x,y+h*.45,z,.27,h*.9,.27]);
  for(let n=0;n<5;n++){let a=n*2.4;crowns.push([x+Math.cos(a),y+h+n*.14,z+Math.sin(a),1.65,1.25,1.52,shade]);}
}
for(let k=0;k<450;k++){
  let z=-88+rand()*89,x=path(z)+(rand()>.5?1:-1)*(2.7+rand()*1.6);
  if(x<rim(z)+.7||z>-3.4)continue;
  flowers.push([x,ground(x,z)+.046,z,.061,.055,.061,[0xf5d994,0xd1ad8c,0xe5cdac][k%3]]);
}
batch(cube,limbs,bark);const canopy=batch(new T.IcosahedronGeometry(1,1),crowns,0xffffff);
batch(new T.IcosahedronGeometry(1,0),flowers,0xffffff);
let x=gs.player.x,z=gs.player.z,yaw=gs.player.yaw,pitch=gs.player.pitch,last=performance.now(),drag=false;
let playerFloor=gs.player.floor||'upstairs';
let riding=false,scooterSpeed=0,scooterSteer=0;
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
const streamer=createStreamer({houses,villageOffset});
streamer.setLite(Boolean(gs.settings.macAirMode));
const lanternLights=[];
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
  lanternLights.push(light);
  streamer.registerLight('cafe',light,true);
}
// The café sits on a timber foundation with a small railed viewing porch.
const deck=new T.MeshLambertMaterial({map:grain,color:0x895336});
for(let i=0;i<14;i++)box(0,.027,1.42-i*.345,9,.09,.338,wood).material=deck;
for(const side of [-1,1]){
  box(side*4.24,2,.02,.24,4,.24,bark,true);
}
surface([[-4.65,4,1.01],[4.65,4,1.01],[0,5.68,1.01]],0x70402d);
lettering('喫茶　春ノ木',0,3.69,.99,3.3,.6,'#573a2c','#fce3bc').rotation.y=Math.PI;
box(2.95,7.9,8.4,.68,2.2,.68,0x473738);
box(2.95,9.05,8.4,.9,.16,.9,0x35302a);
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
  const s=streamer.state.spill;
  spill.visible=s.visible;
  if(!s.visible)return;
  spill.position.set(s.x,s.y,s.z);
  spill.intensity=s.intensity;
}
const readingLight=new T.PointLight(0xffbb74,3.8,3.3);
readingLight.position.set(-1.18,2.05,7.34);
scene.add(readingLight);
streamer.registerLight('cafe',readingLight);
const porchLight=new T.PointLight(0xffb265,9,5.5);
porchLight.position.set(.1,2.5,.22);
scene.add(porchLight);
streamer.registerLight('cafe',porchLight);
streamer.registerLight('cafe',embers);
const drift=steam(scene,tx,1.15,tz);
const kettleSteam=steam(scene,-2.12,1.33,5.38);
const world=buildWorld({scene,box,lettering,ground,blocks,camera,roadCurve,state:gs,streamer});
const trail=makeTrail(scene,scenery,path,ground,rim,rand,blocks,world.isClear);
const signX=path(-13)-3.2,signY=ground(signX,-13);
for(const side of [-1,1])box(signX+side*.81,signY+1,-13,.14,2.6,.15,bark,true);
box(signX,signY+1.47,-13,1.99,1.04,.15,wood);
box(signX,signY+2.1,-13,2.3,.13,.52,bark);
lettering('春ノ木村',signX,signY+1.68,-12.91,1.66,.46,'#e5cf93','#393221');
lettering('Harunoki   →',signX,signY+1.22,-12.91,1.66,.4,'#e5cf93','#393221');
furnish(scene,box);
const audio=createAudio(gs.settings.volume,gs.settings.muted);
world.setOnBusBrake(()=>audio.play('brake'));
let guide;
const muteBtn=document.getElementById('muteBtn');
function syncMuteLabel(){
  muteBtn.textContent=(audio.muted?'Sound off':'Sound on')+'　·　V';
  muteBtn.setAttribute('aria-pressed',String(audio.muted));
}
syncMuteLabel();
muteBtn.onclick=()=>{
  audio.unlock();
  audio.toggleMute();
  gs.settings.muted=audio.muted;
  syncMuteLabel();
  persist();
};
function persist(){
  gs.player={x,y:playerFloor==='upstairs'?4.22:ground(x,z),z,yaw,pitch,floor:playerFloor,seated};
  gs.lightMode=lightMode;
  gs.seasonIndex=current;
  gs.seasonSeconds=seasonSeconds;
  gs.puppy={
    following:dog.following,
    atScooter:dog.inBasket,
    x:dog.position.x,
    z:dog.position.z,
    upstairs:dog.upstairs,
  };
  gs.cafe.open=shop.open;
  saveState(gs);
}
const shop=cafe(scene,box,lettering,camera,path,ground,(event,detail)=>{
  if(event==='door'){
    audio.play('door');
    guide?.announce(detail?'Café open · Nao is walking up the trail':'Café closed');
    persist();
  }else if(event==='arrived'){
    audio.play('chime');
    guide?.announce('Nao arrived · Black coffee requested');
  }else if(event==='cup'){
    audio.play('ui');
    guide?.announce('Clean cup set under the brass dripper');
  }else if(event==='scoop'){
    audio.play('scoop');
    guide?.announce('Roasted grounds scooped into filter');
  }else if(event==='kettle'){
    audio.play('kettle');
  }else if(event==='nobeans'){
    audio.play('ui');
    guide?.announce('Out of roasted beans — trade cherries with Emi at the greenhouse');
  }else if(event==='ready'){
    audio.play('chime');
    guide?.announce('Coffee is ready to serve');
  }else if(event==='served'){
    audio.play('serve');
    gs.inventory.beans=Math.max(0,gs.inventory.beans-1);
    gs.cafe.cupsServed+=1;
    gs.npcs.naoServed+=1;
    if(gs.cafe.cupsServed>=2)gs.rewards.personalMug=true;
    const isRainy=!day&&current!==1;
    if(isRainy&&gs.npcs.emiTrades>=1&&!gs.npcs.emiVisited){
      gs.npcs.emiVisited=true;
      guide?.announce('Emi watches quietly from the tea counter · “This tastes warm.”',4.5);
    }else{
      guide?.announce('Served Nao · ありがとう');
    }
    persist();
  }
  guide?.sync();
});
for(const c of [0x542f21,0x905336])Object.assign(mats.get(c),{map:grain,normalMap,roughnessMap,roughness:.83});
const dog=companion(scene,models,ground,rim,blocks,gs.puppy);
document.querySelector("#callDog").onclick=()=>{
  audio.unlock();
  if(playerFloor==='upstairs')dog.setFloor(true);
  dog.call();
  audio.play('whistle');
  guide?.announce('You whistled · The Shiba is coming');
  persist();
};
// The village stays visible on the horizon. Only draw the small shopfront
// fixtures and garden rows near the lower bend.
const shops=new T.Group();
for(const detail of villageDetail){
  detail.castShadow=detail.receiveShadow=detail.material.isMeshStandardMaterial===true;
  shops.add(detail);
}
batchArchitecture(shops,cube);
streamer.registerGroup('village',shops);
scene.add(shops);
batchArchitecture(scene,cube);
const garden=plantSeasons(scene,scenery,ground,blocks,[...meadowSurfaces,lane,world.loopRoadMesh]);
const precipitation=weather(scene,camera,ground);
for(const object of scene.children){
  if(!object.isMesh||object===sky)continue;
  object.receiveShadow=true;
  // Skip shadow-casting on massive instanced batches (foliage, rocks, roof tiles, snow) to prevent shadow-pass stutters.
  const hugeInstance=object.isInstancedMesh&&object.count>120;
  object.castShadow=!hugeInstance&&!!object.material.isMeshStandardMaterial&&object.geometry.type!=='BufferGeometry';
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
  ['Spring',0xffabc6,0x9dbb65,0xffdfc1,0xf5c6d3],
  ['Summer',0x488f41,0x4e9e4e,0xfff1ce,0x84cdc0]
];
const timeButton=document.querySelector('#timeButton');
const skyModes=['golden','day','dusk'];
let lightMode=skyModes.includes(gs.lightMode)?gs.lightMode:'golden';
let day,golden;
function changeLight(){
  audio.unlock();
  lightMode=skyModes[(skyModes.indexOf(lightMode)+1)%skyModes.length];
  audio.play('ui');
  paintSeason();
  persist();
  guide?.announce((golden?'Golden hour':day?'Daylight':'Blue hour')+' lighting');
}
timeButton.onclick=changeLight;
const seasonDuration=12*60;
let current=Number.isInteger(gs.seasonIndex)&&seasons[gs.seasonIndex]?gs.seasonIndex:0;
let seasonSeconds=gs.seasonSeconds||0;
if(seasonSeconds<0||seasonSeconds>=seasonDuration)seasonSeconds=0;
let savedAt=seasonSeconds;
const seasonNames=['秋','冬','春','夏'];
function saveClock(){
  persist();
  savedAt=seasonSeconds;
}
const _c1=new T.Color(),_c2=new T.Color(),_tint=new T.Color(),_roadC1=new T.Color(),_roadC2=new T.Color(),_blueSun=new T.Color(0x648cff),_fogGolden=new T.Color(0x827654),_fogDay=new T.Color(0x89d2d6),_fogDusk=new T.Color(0x405986);
function paintColors(){
  const mix=T.MathUtils.smoothstep(seasonSeconds,seasonDuration-45,seasonDuration);
  const next=seasons[(current+1)%4];
  const blend=(i,out)=>out.set(seasons[current][i]).lerp(_c2.set(next[i]),mix);
  const leaves=blend(1,_c1),grass=_tint;
  grass.set(seasons[current][2]).lerp(_c2.set(next[2]),mix);
  for(const material of turf)material.color.copy(grass);
  const roadColor=i=>i===1?0xc0cad7:i===2?0xe1af88:i===3?0xb8905c:day?0xce995e:0xc6ae88;
  _roadC1.set(roadColor(current)).lerp(_roadC2.set(roadColor((current+1)%4)),mix);
  lane.material.color.copy(_roadC1);
  world.setRoadColor(_roadC1.getHex());
  for(let i=0;i<crowns.length;i++){
    canopy.setColorAt(i,_c2.copy(leaves).multiplyScalar(.7+(i%9)*.06));
  }
  canopy.instanceColor.needsUpdate=true;
  sun.color.set(seasons[current][3]).lerp(_c2.set(next[3]),mix);
  if(golden)sun.color.set(0xffac5b);
  else if(!day)sun.color.lerp(_blueSun,.86);
  scene.fog.color.set(seasons[current][4]).lerp(_c2.set(next[4]),mix).lerp(golden?_fogGolden:day?_fogDay:_fogDusk,day?(current===2?.52:.76):.94);
}
function paintSeason(){
  day=lightMode!=='dusk';
  golden=lightMode==='golden';
  timeButton.textContent=(golden?'Golden hour':day?'Daylight':'Blue hour')+'　·　T';
  sunset.value=Number(golden);
  spring.value=Number(current===2);
  for(const [i,r] of ridges.entries()){
    if(!golden&&day&&current===2)r.material.color.set([0xa49ab8,0x7b799e,0x585e81,0x344663][i]);
    else if(!golden&&day&&current===3)r.material.color.set([0x78a8ac,0x4c8e91,0x256665,0x143f42][i]);
    else r.material.color.copy(golden?r.amber:r.blue);
  }
  fill.color.set(golden?0xffdfbf:!day?0xa2ccfe:current===2?0xffe1ed:current===3?0xb5edd6:0xa2ccfe);
  fill.groundColor.set(golden?0x967366:0x8b7897);
  sun.position.y=golden?6.4:14;
  sun.position.z=sun.target.position.z-(golden?5:12);
  daylight.value=Number(day);
  trail.season(current,Boolean(gs.settings.macAirMode));
  shop.setSeason(current);
  garden.setSeason(current,day,golden);
  cliffCedars.material.color.set([0xffffff,0xdcedff,0xcaffe8,0x97ff94][current]);
  snow.visible=current===1;
  scene.fog.density=day?.011:current===1?.008:.005;
  fill.intensity=golden?1.13:day?2.05:.91;
  sun.intensity=golden?4.65:day?3.3:.86;
  paintColors();
  renderer.shadowMap.needsUpdate=true;
  needsRedraw=true;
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
window.addEventListener('pagehide',()=>{saveClock();streamer.dispose();});
let rafId=0,lastFrameAt=0,physAccum=0,prevSimX=x,prevSimZ=z,needsRedraw=true,firstFrameDone=false;
let lastHelpTxt='',lastSpeedVal='',lastSpeedRot='',lastSpeedMeta='';
const FIXED_DT=1/50; // Smooth 50Hz decoupled physics tick.
function scheduleFrame(){
  if(document.hidden||rafId)return;
  rafId=requestAnimationFrame(render);
}
document.addEventListener('visibilitychange',()=>{
  keys.clear();
  audio.setSuspended(document.hidden);
  if(document.hidden){
    if(rafId){cancelAnimationFrame(rafId);rafId=0;}
    saveClock();
  }else{
    last=performance.now();
    lastFrameAt=0;
    physAccum=0;
    scheduleFrame();
  }
});
// The room and the village never need all their lamps at once. Keep a
// constant number of GPU light slots as we walk to avoid shader recompiles.
const lamps=scene.children.filter(o=>o.isPointLight);
scene.remove(...lamps);
const lightSlots=Array.from({length:Math.min(lamps.length,9)},()=>new T.PointLight());
scene.add(...lightSlots);
function assignLamps(lite) {
  const count=lite?3:lightSlots.length;
  const position=camera.position;
  for(const lamp of lamps){
    // Prefer lamps on this floor. A small bias keeps close competitors stable.
    const otherFloor=(lamp.position.y>4)!==(playerFloor==='upstairs');
    const cost=lamp.position.distanceToSquared(position)+(otherFloor?160:0);
    lamp.userData.distance=lamp.visible ? cost*(lamp.userData.selected ? .84 : 1) : Infinity;
  }
  lamps.sort((a,b)=>a.userData.distance-b.userData.distance);
  for(let i=0;i<lightSlots.length;i++){
    const slot=lightSlots[i],source=lamps[i];
    slot.visible=i<count;
    source.userData.selected=slot.visible;
    if(!slot.visible)continue;
    slot.position.copy(source.position);
    slot.color.copy(source.color);
    slot.distance=source.distance;
    slot.intensity=source.visible?source.intensity:0;
  }
}
const draw=lighting(renderer,scene,camera,sun,Boolean(gs.settings.macAirMode));
const move=await walker(blocks,playerFloor==='upstairs'?1.05:x,playerFloor==='upstairs'?6.74:z);
let locationSince=0,zone=playerFloor==='upstairs'?'Upstairs Loft':'Last Bus Café';
const mapHouses=houses.map(([hx,hz,w,d])=>[hx,hz+villageOffset,w,d]);

const introEl=document.getElementById('intro');
const introLead=document.getElementById('introLead');
const startBtn=document.getElementById('startBtn');
const freshBtn=document.getElementById('freshBtn');
const flashEl=document.getElementById('flash');
const speedoEl=document.getElementById('speedo');
const speedNeedleEl=document.getElementById('speedNeedle');
const speedValueEl=document.getElementById('speedValue');
const speedMetaEl=document.getElementById('speedMeta');
const photoBtn=document.getElementById('photoBtn');
let introOpen=!gs.introDone;
if(hasSave){
  startBtn.textContent=`Continue · Day ${gs.day}`;
  introLead.textContent=`Morning returns to Harunoki Valley. Your puppy is waiting and the village remembers where you left off.`;
  freshBtn.hidden=false;
  introOpen=true;
}
document.body.classList.toggle('introOpen',introOpen);

function finishIntro(){
  audio.unlock();
  gs.introDone=true;
  introOpen=false;
  document.body.classList.remove('introOpen');
  introEl.classList.add('leaving');
  setTimeout(()=>{introEl.hidden=true;introEl.classList.remove('leaving');},560);
  audio.play('chime');
  guide.announce(hasSave?`Welcome back · Day ${gs.day}`:'First morning · Walk east to the ↓ Café stairs (or click Go downstairs)');
  last=performance.now();
  persist();
}
function doReset(){
  gs=resetState();
  lightMode=gs.lightMode;
  current=gs.seasonIndex;
  seasonSeconds=0;
  x=gs.player.x;z=gs.player.z;yaw=gs.player.yaw;pitch=gs.player.pitch;
  prevSimX=x;prevSimZ=z;
  playerFloor='upstairs';
  seated=false;riding=false;scooterSpeed=0;scooterSteer=0;
  document.body.classList.remove('resting');
  move.teleport(1.05,6.74);
  shop.setOpen(false);
  dog.setInBasket(false);
  dog.setFloor(true);
  world.updateBeds(gs.beds);
  world.updateCherries(gs.greenhouseCherries);
  world.updateBoard(gs.boardIds);
  world.updatePhotos(gs.photos);
  world.updateScooter(gs.scooter,0,0);
  applyDpr();
  camera.fov=gs.settings.fov;camera.updateProjectionMatrix();
  document.body.classList.toggle('macAir',Boolean(gs.settings.macAirMode));
  draw.setLite(Boolean(gs.settings.macAirMode));
  streamer.setLite(Boolean(gs.settings.macAirMode));
  audio.setVolume(gs.settings.volume);audio.setMuted(gs.settings.muted);syncMuteLabel();
  paintSeason();
  persist();
  guide.sync();
  guide.announce('Started a fresh first morning upstairs');
}
startBtn.onclick=finishIntro;
freshBtn.onclick=()=>{doReset();finishIntro();};
introEl.hidden=!introOpen;

guide=createGuide({
  seasons,seasonNames,seasonDuration,skyModes,rim,houses:mapHouses,loopSamples:world.loopSamples,
  getState:()=>({
    x,z,yaw,zone,seasonIndex:current,seasonSeconds,lightMode,
    shopOpen:shop.open,shopStage:shop.stage,game:gs,busPos:world.getBusPosition()
  }),
  onSelectSeason:i=>setSeason(i,false),
  onSelectLight:mode=>{
    lightMode=mode;
    paintSeason();
    persist();
  },
  onOpenChange:()=>{keys.clear();last=performance.now();needsRedraw=true;},
  onPlay:name=>{audio.unlock();audio.play(name);},
  onAcceptFavor:id=>{
    if(!gs.acceptedFavors.includes(id)){
      gs.acceptedFavors.push(id);
      if(id==='jun-bowl-return'&&gs.inventory.emptyBowl>0&&!gs.scooter.crateItem)gs.scooter.crateItem='emptyBowl';
      audio.play('paper');
      guide.announce('Favor tucked into your pocket notebook');
      persist();
    }
  },
  onSaveNow:()=>{persist();},
  onSettingsChange:patch=>{
    Object.assign(gs.settings,patch);
    if(patch.macAirMode!==undefined){
      const lite=Boolean(gs.settings.macAirMode);
      document.body.classList.toggle('macAir',lite);
      draw.setLite(lite);
      streamer.setLite(lite);
      trail.season(current,lite);
      needsRedraw=true;
    }
    if(patch.fov!==undefined){camera.fov=gs.settings.fov;camera.updateProjectionMatrix();needsRedraw=true;}
    if(patch.dprCap!==undefined){applyDpr();renderer.setSize(innerWidth,innerHeight);needsRedraw=true;}
    if(patch.volume!==undefined)audio.setVolume(gs.settings.volume);
    if(patch.muted!==undefined){audio.setMuted(gs.settings.muted);syncMuteLabel();}
    persist();
  },
  onResetSave:doReset,
  onWake:()=>{
    lightMode='golden';
    paintSeason();
    guide.announce(`Day ${gs.day} · Morning over Harunoki`);
    persist();
  }
});
paintSeason();
last=performance.now();

const note=document.getElementById('note');
const service=document.getElementById('service');
const stairsBtn=document.getElementById('stairsBtn');
stairsBtn.onclick=()=>{audio.unlock();if(playerFloor==='upstairs')goFloor('downstairs');};
const nearby=()=>playerFloor==='downstairs'&&!riding&&Math.abs(x)<4.7&&z>-1.8&&z<10.5;
const atCounter=()=>playerFloor==='downstairs'&&!riding&&x>-.2&&x<3.2&&z>3.3&&z<8.4&&Math.cos(yaw+Math.PI/2)>.2;
const atTeaBar=()=>playerFloor==='downstairs'&&!riding&&Math.hypot(x+3.12,z-4.54)<3.36&&Math.cos(yaw-Math.atan2(x+3.12,z-4.54))>.8;
const paused=()=>document.hidden||introOpen||guide.isOpen||note.open;

function takePhoto(){
  if(paused())return;
  audio.unlock();
  audio.play('shutter');
  flashEl.hidden=false;
  flashEl.classList.remove('fade');
  requestAnimationFrame(()=>flashEl.classList.add('fade'));
  setTimeout(()=>{flashEl.hidden=true;flashEl.classList.remove('fade');},480);
  draw(current===1||day,day,golden);
  let dataUrl='';
  try{dataUrl=renderer.domElement.toDataURL('image/jpeg',0.68);}catch{dataUrl='';}
  if(!dataUrl)return;
  const caption=zone==='Cedar ridge'?'View from Cedar Ridge':zone;
  gs.photos.unshift({id:Date.now(),day:gs.day,caption,dataUrl});
  if(gs.photos.length>4)gs.photos.length=4;
  world.updatePhotos(gs.photos);
  guide.sync();
  persist();
  guide.announce('Photograph saved · Hanging on your upstairs wall');
}
photoBtn.onclick=takePhoto;

function toggleNote(){
  audio.unlock();
  if(note.open){audio.play('paper');note.close();last=performance.now();return;}
  if(guide.isOpen||introOpen)return;
  document.exitPointerLock?.();
  keys.clear();
  audio.play('paper');
  note.showModal();
}
document.getElementById('foldNote').onclick=toggleNote;

function syncCrateHint(){
  if(gs.inventory.daikon+gs.inventory.washedDaikon>0&&!gs.scooter.crateItem)gs.scooter.crateItem='daikon';
  else if(gs.inventory.soup>0&&!gs.scooter.crateItem)gs.scooter.crateItem='soup';
  else if(gs.inventory.flask>0&&!gs.scooter.crateItem)gs.scooter.crateItem='flask';
  else if(gs.inventory.emptyBowl>0&&!gs.scooter.crateItem)gs.scooter.crateItem='emptyBowl';
  else if(gs.inventory.cherries>0&&!gs.scooter.crateItem)gs.scooter.crateItem='cherries';
}

function goFloor(target){
  audio.play('step-wood');
  if(target==='downstairs'){
    playerFloor='downstairs';
    x=PLACES.stairsUp.x;z=PLACES.stairsUp.z;
    prevSimX=x;prevSimZ=z;
    yaw=0.82;pitch=-0.06;
    move.teleport(x,z);
    if(dog.upstairs){dog.setFloor(false,1.8,8.8);}
    if(stairsBtn)stairsBtn.hidden=true;
    guide.announce('Downstairs · Fumi’s note is tucked under the till');
  }else{
    playerFloor='upstairs';
    x=PLACES.stairsDown.x;z=PLACES.stairsDown.z;
    prevSimX=x;prevSimZ=z;
    if(dog.following)dog.setFloor(true,1.6,7.0);
    if(stairsBtn)stairsBtn.hidden=false;
    guide.announce('Upstairs loft');
  }
  persist();
}

function getInteractable(){
  if(riding){
    return {
      prompt:'E  ·  Park & dismount scooter       B  ·  Bell       WASD  ·  Ride',
      action:()=>{
        riding=false;scooterSpeed=0;scooterSteer=0;
        const offX=gs.scooter.x-Math.cos(gs.scooter.yaw)*1.15;
        const offZ=gs.scooter.z+Math.sin(gs.scooter.yaw)*1.15;
        x=T.MathUtils.clamp(offX,rim(offZ)+1.1,41);z=offZ;
        move.teleport(x,z);
        if(dog.inBasket){
          dog.setInBasket(false);
          dog.position.set(gs.scooter.x+Math.cos(gs.scooter.yaw)*1.0,ground(x,z)+0.06,gs.scooter.z);
        }
        audio.play('ui');
        guide.announce('Scooter parked · You can find it here next time');
        guide.sync();
        persist();
      }
    };
  }
  if(seated){
    if(sip)return null;
    return {
      prompt:'E  ·  Stand up       F  ·  Sip coffee',
      action:rest
    };
  }

  // Upstairs loft interactions.
  if(playerFloor==='upstairs'){
    if(Math.hypot(x-PLACES.futon.x,z-PLACES.futon.z)<2.3)return {
      prompt:'E  ·  Sleep until morning',
      action:()=>{
        audio.play('sleep');
        const notes=advanceDay(gs,()=>{
          current=(current+1)%4;seasonSeconds=0;return seasons[current][0];
        });
        shop.setOpen(false);
        world.updateBeds(gs.beds);
        world.updateCherries(gs.greenhouseCherries);
        world.updateBoard(gs.boardIds);
        paintSeason();
        persist();
        guide.showDayTransition(gs.day,notes);
      }
    };
    if(Math.hypot(x-PLACES.stairsDown.x,z-PLACES.stairsDown.z)<2.8||(x>2.1&&z<6.9))return {
      prompt:'E  ·  Go downstairs to the café',
      action:()=>goFloor('downstairs')
    };
    if(dog.distanceTo(x,z,4.22)<2.1)return {
      prompt:'E  ·  Pet the sleepy puppy',
      action:()=>{dog.pet();audio.play('pet');guide.announce('The puppy twitches its ears on your slipper.');}
    };
    return null;
  }

  // Downstairs stairs up.
  if(Math.hypot(x-PLACES.stairsUp.x,z-PLACES.stairsUp.z)<1.9)return {
    prompt:'E  ·  Go upstairs to the loft',
    action:()=>goFloor('upstairs')
  };

  // Scooter mount & puppy basket!
  const dScooter=Math.hypot(x-gs.scooter.x,z-gs.scooter.z);
  if(dScooter<2.6){
    const frontX=gs.scooter.x+Math.sin(gs.scooter.yaw)*0.75;
    const frontZ=gs.scooter.z+Math.cos(gs.scooter.yaw)*0.75;
    if(Math.hypot(x-frontX,z-frontZ)<1.25&&!dog.inBasket){
      return {
        prompt:'E  ·  Invite puppy into the front basket',
        action:()=>{
          dog.setInBasket(true,world.getBasketWorldPos(),gs.scooter.yaw);
          audio.play('pet');
          guide.announce('The puppy hops into the wicker basket.');
          persist();
        }
      };
    }
    return {
      prompt:'E  ·  Ride scooter',
      action:()=>{
        riding=true;scooterSpeed=0;scooterSteer=0;
        if(dog.following&&!dog.inBasket)dog.setInBasket(true,world.getBasketWorldPos(),gs.scooter.yaw);
        audio.play('bell');
        guide.announce('Riding · WASD to drive, B for bell, E to park');
        persist();
      }
    };
  }

  // Fumi's note tucked under the till.
  if(Math.hypot(x-PLACES.till.x,z-PLACES.till.z)<1.9&&!shop.isOrderActive)return {
    prompt:'E  ·  Read Fumi’s note under the till',
    action:toggleNote
  };

  // Coffee counter brewing ritual.
  if(atCounter()&&shop.isOrderActive){
    return {
      prompt:shop.message(true,false),
      action:()=>{
        const res=shop.pour(gs.inventory.beans>0);
        if(res==='cup')gs.cafe.brewStep=1;
        else if(res==='scooped')gs.cafe.brewStep=2;
        else if(res==='pouring')gs.cafe.brewStep=3;
        else if(res==='ready')gs.cafe.brewStep=4;
        else if(res==='served')gs.cafe.brewStep=0;
        persist();
      }
    };
  }

  // Brew a flask for Nao's ridge run when accepted & standing at counter without active customer.
  if(atCounter()&&gs.acceptedFavors.includes('nao-flask')&&gs.inventory.flask<1&&!shop.isOrderActive){
    return {
      prompt:'E  ·  Brew black coffee flask for Nao',
      action:()=>{
        if(gs.inventory.beans<1){guide.announce('Need roasted beans from Emi’s greenhouse');return;}
        gs.inventory.beans-=1;gs.inventory.flask+=1;syncCrateHint();
        audio.play('kettle');
        guide.announce('Filled a warm flask for Cedar Ridge stop');
        guide.sync();persist();
      }
    };
  }

  // Fumi tea bar.
  if(atTeaBar())return {prompt:shop.message(false,true),action:()=>shop.talk()};

  // Stove: cook daikon soup.
  if(Math.hypot(x-PLACES.stovePot.x,z-PLACES.stovePot.z)<2.3){
    if(gs.inventory.daikon+gs.inventory.washedDaikon>0)return {
      prompt:'E  ·  Simmer daikon soup',
      action:()=>{
        if(gs.inventory.washedDaikon>0)gs.inventory.washedDaikon-=1;
        else gs.inventory.daikon-=1;
        gs.inventory.soup+=1;syncCrateHint();
        audio.play('soup');
        guide.announce('Warm daikon soup added to your pantry');
        guide.sync();persist();
      }
    };
    return {
      prompt:'Daikon soup pot · Harvest a daikon in the back garden',
      action:()=>{audio.play('ui');guide.announce('Go through the east back step to the kitchen garden');}
    };
  }

  // Back step: pickles waiting next morning + sticky step in the rain!
  if(Math.hypot(x-PLACES.backStep.x,z-PLACES.backStep.z)<1.85){
    if(gs.npcs.picklesReady)return {
      prompt:'E  ·  Pick up Jun’s bowl of pickles',
      action:()=>{
        gs.npcs.picklesReady=false;
        gs.npcs.picklesCollected=true;
        gs.inventory.emptyBowl+=1;
        syncCrateHint();
        audio.play('serve');
        guide.announce('Homemade pickles! Return the empty bowl to Jun whenever you pass the bathhouse.');
        guide.sync();persist();
      }
    };
    if(!day&&current!==1)return {
      prompt:'E  ·  Lift the sticky back step',
      action:()=>{audio.play('creak');guide.announce('The back step sticks in the rain — you lift it a little.');}
    };
  }

  // Kitchen garden beds.
  for(let i=0;i<PLACES.bedCoords.length;i++){
    const [bx,bz]=PLACES.bedCoords[i];
    if(Math.hypot(x-bx,z-bz)<2.0){
      const bed=gs.beds[i];
      if(bed.stage==='ripe')return {
        prompt:'E  ·  Pick daikon',
        action:()=>{
          bed.stage='empty';bed.watered=false;gs.inventory.daikon+=1;syncCrateHint();
          world.updateBeds(gs.beds);audio.play('harvest');
          guide.announce('Picked a fresh daikon · Wash at sink or cook soup');
          guide.sync();persist();
        }
      };
      if(bed.stage==='empty')return {
        prompt:'E  ·  Plant daikon seeds',
        action:()=>{
          bed.stage='seeded';bed.watered=false;world.updateBeds(gs.beds);audio.play('harvest');
          guide.announce('Planted daikon · Water it before sleeping');
          persist();
        }
      };
      if(!bed.watered)return {
        prompt:'E  ·  Water seedlings',
        action:()=>{
          bed.watered=true;world.updateBeds(gs.beds);audio.play('water');
          guide.announce('Watered · Will advance when you sleep upstairs');
          persist();
        }
      };
      return null;
    }
  }

  // Outdoor stone sink.
  if(Math.hypot(x-PLACES.sink.x,z-PLACES.sink.z)<2.1){
    if(gs.inventory.daikon>0)return {
      prompt:'E  ·  Wash daikon at outdoor sink',
      action:()=>{
        gs.inventory.daikon-=1;gs.inventory.washedDaikon+=1;
        audio.play('water');guide.announce('Crisp & clean daikon ready for soup or delivery');
        guide.sync();persist();
      }
    };
  }

  // Bus-stop favor board.
  if(Math.hypot(x-PLACES.favorBoard.x,z-PLACES.favorBoard.z)<2.6)return {
    prompt:'E  ·  Read village favor board',
    action:()=>guide.openBoard()
  };

  // Bus stop timetable.
  if(Math.hypot(x-PLACES.busStop.x,z-PLACES.busStop.z)<2.7)return {
    prompt:'E  ·  Read bus timetable',
    action:()=>{audio.play('paper');guide.announce('First bus 07:10 · Last bus 18:40 · Nao drives the morning loop');}
  };

  // Creek bench reward.
  if(gs.rewards.creekBench&&Math.hypot(x-PLACES.creekBench.x,z-PLACES.creekBench.z)<2.3)return {
    prompt:'E  ·  Rest by the creek',
    action:()=>{
      audio.play('chime');
      dog.sitBeside(PLACES.creekBench.x+1.1,PLACES.creekBench.z,ground(PLACES.creekBench.x,PLACES.creekBench.z)+0.06);
      guide.announce('The creek murmurs beside the blue footbridge. Your puppy settles beside you.',4.2);
    }
  };

  // Jun at Harunoki Bathhouse.
  if(Math.hypot(x-PLACES.jun.x,z-PLACES.jun.z)<3.0){
    if(gs.inventory.daikon+gs.inventory.washedDaikon>0&&!gs.npcs.junDelivered)return {
      prompt:'E  ·  Deliver daikon to Jun',
      action:()=>{
        if(gs.inventory.washedDaikon>0)gs.inventory.washedDaikon-=1;else gs.inventory.daikon-=1;
        if(gs.scooter.crateItem==='daikon')gs.scooter.crateItem=null;
        gs.npcs.junDelivered=true;
        gs.acceptedFavors=gs.acceptedFavors.filter(id=>id!=='jun-daikon');
        if(!gs.completedFavors.includes('jun-daikon'))gs.completedFavors.push('jun-daikon');
        audio.play('serve');
        guide.announce('Jun smiles · “Check your café back step tomorrow morning!”',4.6);
        guide.sync();persist();
      }
    };
    if(gs.inventory.emptyBowl>0)return {
      prompt:'E  ·  Return empty pickle bowl to Jun',
      action:()=>{
        gs.inventory.emptyBowl-=1;
        if(gs.scooter.crateItem==='emptyBowl')gs.scooter.crateItem=null;
        gs.rewards.creekBench=true;
        gs.acceptedFavors=gs.acceptedFavors.filter(id=>id!=='jun-bowl-return');
        if(!gs.completedFavors.includes('jun-bowl-return'))gs.completedFavors.push('jun-bowl-return');
        audio.play('serve');
        guide.announce('Jun built a cedar bench above the creek beside the blue footbridge!',4.8);
        guide.sync();persist();
      }
    };
    return {
      prompt:'E  ·  Talk to Jun',
      action:()=>{audio.play('chime');guide.announce(gs.rewards.creekBench?'Jun · “Hope you like the view from the creek bench.”':'Jun · “Bathhouse water is warm. Bring a daikon if you grow a spare.”',4.2);}
    };
  }

  // Hillside greenhouse coffee cherries & Emi.
  const dGh=Math.hypot(x-PLACES.greenhouse.x,z-PLACES.greenhouse.z);
  if(dGh<4.2&&gs.greenhouseCherries>0)return {
    prompt:`E  ·  Pick ripe coffee cherries (${gs.greenhouseCherries} left)`,
    action:()=>{
      gs.greenhouseCherries-=1;gs.inventory.cherries+=1;syncCrateHint();
      world.updateCherries(gs.greenhouseCherries);audio.play('harvest');
      guide.announce('Picked ripe coffee cherries · Trade them with Emi for roasted beans');
      guide.sync();persist();
    }
  };
  const emiPos=world.getEmiPosition(!day&&current!==1,gs);
  if(Math.hypot(x-emiPos.x,z-emiPos.z)<2.8){
    if(gs.inventory.soup>0&&gs.acceptedFavors.includes('emi-soup'))return {
      prompt:'E  ·  Give warm daikon soup to Emi',
      action:()=>{
        gs.inventory.soup-=1;if(gs.scooter.crateItem==='soup')gs.scooter.crateItem=null;
        gs.inventory.beans+=3;
        gs.acceptedFavors=gs.acceptedFavors.filter(id=>id!=='emi-soup');
        if(!gs.completedFavors.includes('emi-soup'))gs.completedFavors.push('emi-soup');
        audio.play('serve');
        guide.announce('Emi · “Just what I needed! Here’s a tin of dark-roast beans (+3).”',4.6);
        guide.sync();persist();
      }
    };
    if(!emiPos.atCafe&&gs.inventory.cherries>0)return {
      prompt:'E  ·  Trade coffee cherries for roasted beans',
      action:()=>{
        const traded=gs.inventory.cherries;gs.inventory.cherries=0;
        if(gs.scooter.crateItem==='cherries')gs.scooter.crateItem=null;
        gs.inventory.beans+=traded*2;
        gs.npcs.emiTrades+=1;
        audio.play('serve');
        guide.announce(`Emi traded ${traded} cherry basket for ${traded*2} servings of roasted beans!`);
        guide.sync();persist();
      }
    };
    return {
      prompt:'E  ·  Talk to Emi',
      action:()=>{audio.play('chime');guide.announce(emiPos.atCafe?'Emi · “Always wondered what my beans tasted like down in this room.”':'Emi · “Pick ripe cherries inside — I’ll swap you roasted beans.”',4.2);}
    };
  }

  // Cedar ridge overlook: leave flask or take photograph.
  if(Math.hypot(x-PLACES.overlook.x,z-PLACES.overlook.z)<4.0){
    if(gs.inventory.flask>0&&!gs.npcs.naoHasFlask)return {
      prompt:'E  ·  Leave coffee flask for Nao',
      action:()=>{
        gs.inventory.flask-=1;if(gs.scooter.crateItem==='flask')gs.scooter.crateItem=null;
        gs.npcs.naoHasFlask=true;
        gs.acceptedFavors=gs.acceptedFavors.filter(id=>id!=='nao-flask');
        if(!gs.completedFavors.includes('nao-flask'))gs.completedFavors.push('nao-flask');
        audio.play('serve');
        guide.announce('Left Nao’s flask · Next time the bus climbs past, she’ll raise it from the window!',4.8);
        guide.sync();persist();
      }
    };
    return {prompt:'E  ·  Photograph the valley from Cedar Ridge',action:takePhoto};
  }

  // Window seat.
  if(Math.hypot(x-tx,z-tz)<3.2)return {prompt:'E  ·  Sit by the window',action:rest};

  // Pet Shiba.
  if(dog.distanceTo(x,z,ground(x,z))<2.1)return {
    prompt:'E  ·  Pet the Shiba',
    action:()=>{dog.pet();audio.play('pet');guide.announce('The Shiba leans warmly into your hand.');}
  };

  // Vermilion torii & trailhead sign.
  if(Math.hypot(x+12,z+62)<3.8)return {
    prompt:'E  ·  Pause beneath the torii',
    action:()=>{audio.play('torii');guide.announce(['Cedar needles smell sharp in the autumn air.','Only your footsteps answer under the gate.','A stray petal drifts through the vermilion arch.','The valley hums quietly behind the leaves.'][current],4.2);}
  };
  if(Math.hypot(x-signX,z+13)<3.2)return {
    prompt:'E  ·  Read trailhead sign',
    action:()=>{audio.play('ui');guide.announce('Harunoki Village ↓  ·  Last Bus Café ↑  ·  Greenhouse loop →');}
  };
  return null;
}

function handleAction(){
  audio.unlock();
  const inter=getInteractable();
  if(inter)inter.action();
}

const cupHome=cup.position.clone();
const lip=new T.Vector3();
let sip=0;
function liftCup(dt){
  if(!sip)return;
  sip=Math.min(3.2,sip+dt);
  const lift=T.MathUtils.smoothstep(sip,0,1.15)*(1-T.MathUtils.smoothstep(sip,1.95,3.2));
  lip.set(.1,-.193,-.285).applyQuaternion(camera.quaternion).add(camera.position);
  cup.position.lerpVectors(cupHome,lip,lift);
  cup.rotation.z=-.28*Math.sin(Math.PI*lift/2);
  if(sip>=3.2)sip=0;
}

let seated=false,standingYaw,standingPitch,bobPhase=0;
service.onclick=()=>{audio.unlock();if(nearby()&&!seated)shop.toggle();};
function rest(){
  if(paused()||sip||riding)return;
  if(!seated&&Math.hypot(x-tx,z-tz)>3.7)return;
  seated=!seated;
  audio.play('ui');
  document.body.classList.toggle("resting",seated);
  if(seated){standingYaw=yaw;standingPitch=pitch;yaw=1.52;pitch=-.09;}
  else {yaw=standingYaw;pitch=standingPitch;}
  persist();
}

onkeydown=e=>{
  if(e.repeat)return;
  audio.unlock();
  if(introOpen){
    if(e.code==='Enter'||e.code==='Space')finishIntro();
    return;
  }
  if(e.code==='Escape'){
    if(note.open){e.preventDefault();note.close();return;}
    if(guide.paperOpen){e.preventDefault();guide.close();return;}
    if(guide.boardOpen){e.preventDefault();document.getElementById('board').close();return;}
    if(guide.pauseOpen){e.preventDefault();guide.closePause();return;}
    if(!document.pointerLockElement){e.preventDefault();guide.openPause();}
    return;
  }
  if(e.code==='Tab'){e.preventDefault();if(!note.open&&!guide.pauseOpen)guide.toggle('notebook');return;}
  if(e.code==='KeyM'&&!note.open&&!guide.pauseOpen){guide.toggle('map');return;}
  if(e.code==='KeyJ'&&!note.open&&!guide.pauseOpen){guide.toggle('calendar');return;}
  if(e.key==='?'&&!note.open&&!guide.pauseOpen){guide.toggle('controls');return;}
  if(e.code==='KeyN'&&!guide.pauseOpen){toggleNote();return;}
  if(e.code==='Enter'&&guide.paperOpen&&!document.activeElement?.closest('button,[role="button"]')){guide.close();return;}
  if(e.code==='KeyV'){audio.toggleMute();gs.settings.muted=audio.muted;syncMuteLabel();guide.announce(audio.muted?'Sound muted':'Sound restored',2.2);persist();return;}
  if(paused())return;
  if(e.code==='KeyH')document.body.classList.toggle('hideHud');
  if(e.code==='KeyT')changeLight();
  if(e.code==='KeyC')advanceSeason();
  if(e.code==='KeyE')handleAction();
  if(e.code==='KeyF'){
    if(seated&&!sip){sip=.001;audio.play('sip');}
    else handleAction();
  }
  if(e.code==='KeyK')takePhoto();
  if((e.code==='KeyB'||e.code==='Space')&&riding){e.preventDefault();audio.play('bell');guide.announce('Ring-ring!',1.2);}
  if(e.code==='KeyP'){if(playerFloor==='upstairs')dog.setFloor(true);dog.call();audio.play('whistle');guide.announce('You whistled · The Shiba is coming');persist();}
  if(e.code==='KeyO'&&nearby()&&!seated)shop.toggle();
  keys.add(e.code);
  if(e.code.startsWith('Arrow'))e.preventDefault();
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>keys.clear();
renderer.domElement.onclick=()=>{audio.unlock();if(!paused())renderer.domElement.requestPointerLock?.()?.catch?.(()=>{})};
renderer.domElement.onmousedown=()=>{if(!paused())drag=true;};
onmouseup=()=>drag=false;
onmousemove=e=>{
  if(!paused()&&(document.pointerLockElement||drag)){
    const sens=gs.settings.sensitivity||1.0;
    yaw-=e.movementX*.002*sens;
    pitch=T.MathUtils.clamp(pitch-e.movementY*.002*sens,-1.25,1.25);
  }
};
function free(a,b){
  return (shop.canPass(a,b)||!shop.canPass(x,z))&&a>rim(b)+.94&&a<42&&b>-89&&b<22&&!blocks.some(([bx,bz,w,d])=>Math.abs(a-bx)<w&&Math.abs(b-bz)<d);
}
const locationTitle=document.querySelector('.location');
function locationLabel(now){
  const label=playerFloor==='upstairs'?'Upstairs Loft':
    Math.hypot(x-PLACES.gardenCenter.x,z-PLACES.gardenCenter.z)<5.5?'Kitchen garden':
    Math.hypot(x-PLACES.greenhouse.x,z-PLACES.greenhouse.z)<6.5?'Hillside greenhouse':
    Math.hypot(x-PLACES.overlook.x,z-PLACES.overlook.z)<6.0?'Cedar ridge':
    Math.hypot(x-PLACES.bathhouse.x,z-PLACES.bathhouse.z)<7.5?'Creek & bathhouse':
    z>1&&z<11&&Math.abs(x)<4.5?'Last Bus Café':
    x<rim(z)+4?'Cliffside walk':
    z<-42?'Harunoki village':
    z<-5?'Cedar trail':'Café terrace';
  if(label!==zone){
    zone=label;
    locationSince=now;
    place.textContent=zone;
    guide.sync();
  }
  locationTitle.classList.toggle('faded',now-locationSince>5400);
}
// Decoupled fixed-timestep physics & AI simulation (25Hz).
function stepSimulation(dt,time){
  prevSimX=x;prevSimZ=z;
  tickCalendar(dt);
  if(!paused()){
    const f=+keys.has('KeyW')-+keys.has('KeyS');
    const s=+keys.has('KeyD')-+keys.has('KeyA');
    if(riding){
      const accel=f>0?7.5:f<0?-9.0:0;
      scooterSpeed+=accel*dt;
      if(f===0)scooterSpeed*=Math.exp(-2.8*dt);
      scooterSpeed=T.MathUtils.clamp(scooterSpeed,-3.5,11.0);
      scooterSteer=T.MathUtils.damp(scooterSteer,-s,8,dt);
      if(Math.abs(scooterSpeed)>0.15){
        gs.scooter.yaw+=scooterSteer*dt*1.65*(scooterSpeed>=0?1:-1);
      }
      const nx=gs.scooter.x+Math.sin(gs.scooter.yaw)*scooterSpeed*dt;
      const nz=gs.scooter.z+Math.cos(gs.scooter.yaw)*scooterSpeed*dt;
      if(Math.abs(nx-PLACES.bridge.x)<2.2&&Math.abs(nz-PLACES.bridge.z)<3.0){
        scooterSpeed=0;
        guide.announce('Blue footbridge is too narrow for the scooter — park & walk',2.6);
      }else if(free(nx,nz)){
        gs.scooter.x=nx;gs.scooter.z=nz;
      }else{
        scooterSpeed*=0.1;
      }
      x=gs.scooter.x;z=gs.scooter.z;
      yaw=T.MathUtils.damp(yaw,gs.scooter.yaw+Math.PI,0.8,dt);
      world.updateScooter(gs.scooter,scooterSpeed,scooterSteer);
    }else if(!seated){
      const speed=dt*3.8/Math.max(1,Math.hypot(f,s));
      const dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*speed;
      const dz=(-s*Math.sin(yaw)-f*Math.cos(yaw))*speed;
      if(playerFloor==='upstairs'){
        x=T.MathUtils.clamp(x+dx,-3.75,3.75);
        z=T.MathUtils.clamp(z+dz,5.35,9.75);
        if(x>2.85&&z<6.25){goFloor('downstairs');prevSimX=x;prevSimZ=z;}
      }else{
        [x,z]=move(dx,dz,dt,free);
      }
    }
  }
  const lite=Boolean(gs.settings.macAirMode);
  const cafeActive=streamer.isSectorActive('cafe');
  sway(time,dt,cafeActive,lite);
  kettleSteam(time+.7,null,cafeActive);
  shop.update(time,dt);
  world.update(time,dt,gs,!day&&current!==1);
  dog.update(camera.position,time,dt,world.getBasketWorldPos(),gs.scooter.yaw);
  streamer.update(x,z,playerFloor,time);
}

function render(now){
  rafId=0;
  if(document.hidden)return;
  const lite=Boolean(gs.settings.macAirMode);
  const fpsCap=gs.settings.fpsCap||60;
  const interval=1000/fpsCap;
  // Only gate frames when explicitly running below native display refresh (e.g. 30 FPS or 120Hz->60Hz).
  if(lastFrameAt&&now-lastFrameAt<interval-2){
    scheduleFrame();
    return;
  }
  // MacBook Air Mode freezes 3D redraws while dialogs/intro sit on screen (drops GPU load to ~0%).
  if(lite&&firstFrameDone&&paused()&&!needsRedraw){
    last=now;
    lastFrameAt=now;
    scheduleFrame();
    return;
  }
  needsRedraw=false;
  firstFrameDone=true;
  const rawElapsed=paused()?0:Math.min(0.08,Math.max(0,(now-last)/1000));
  last=now;
  lastFrameAt=lastFrameAt?lastFrameAt+Math.floor((now-lastFrameAt)/interval)*interval:now;
  if(now-lastFrameAt>interval*2)lastFrameAt=now;
  const time=now*.001;

  // Smooth mouse/arrow look runs every rendered frame.
  const lookDt=Math.min(0.05,rawElapsed);
  if(!paused()){
    yaw+=((+keys.has('ArrowLeft'))-(+keys.has('ArrowRight')))*lookDt*1.7;
    pitch=T.MathUtils.clamp(pitch+(+keys.has('ArrowUp')-+keys.has('ArrowDown'))*lookDt,-1.25,1.25);
  }

  // Fixed-timestep physics accumulator (capped to prevent spiral-of-death).
  physAccum=Math.min(0.12,physAccum+rawElapsed);
  while(physAccum>=FIXED_DT){
    stepSimulation(FIXED_DT,time);
    physAccum-=FIXED_DT;
  }
  const alpha=physAccum/FIXED_DT;
  const rx=prevSimX+(x-prevSimX)*alpha;
  const rz=prevSimZ+(z-prevSimZ)*alpha;

  embers.intensity=5+.48*Math.sin(time*7)+.25*Math.sin(time*13);
  const moving=!seated&&!paused()&&Math.hypot(x-prevSimX,z-prevSimZ)>.002;
  let bobY=0;
  if(gs.settings.headBob&&moving&&!riding){bobPhase+=rawElapsed*9;bobY=Math.sin(bobPhase)*0.045;}
  if(seated)camera.position.set(-.45,1.42,7.48);
  else if(riding)camera.position.set(rx-Math.sin(gs.scooter.yaw)*0.22,ground(rx,rz)+1.58,rz-Math.cos(gs.scooter.yaw)*0.22);
  else if(playerFloor==='upstairs')camera.position.set(rx,4.22+1.67+bobY,rz);
  else camera.position.set(rx,ground(rx,rz)+1.67+bobY,rz);

  trail.update(rx,rz);
  garden.animate(rawElapsed);
  precipitation(time,current===1,day,lite);

  const inter=getInteractable();
  stairsBtn.hidden=playerFloor!=='upstairs'||seated||riding;
  service.hidden=seated||riding||!nearby();
  const status=shop.open?'O · Close café':'O · Open café';
  if(service.textContent!==status)service.textContent=status;
  const nextHelp=seated?'':inter?inter.prompt:(shop.isOrderActive&&nearby()?'Nao’s order slip is clipped by the dripper':'');
  if(nextHelp!==lastHelpTxt){lastHelpTxt=nextHelp;help.textContent=nextHelp;}

  speedoEl.hidden=!riding;
  if(riding){
    const kmh=Math.abs(scooterSpeed)*3.2;
    const sv=String(Math.round(kmh));
    if(sv!==lastSpeedVal){lastSpeedVal=sv;speedValueEl.textContent=sv;}
    const rot=`rotate(${(-115+Math.min(1,kmh/35)*230).toFixed(1)} 55 58)`;
    if(rot!==lastSpeedRot){lastSpeedRot=rot;speedNeedleEl.setAttribute('transform',rot);}
    const meta=`${dog.inBasket?'🐶 Basket · ':''}${gs.scooter.crateItem?'📦 '+gs.scooter.crateItem+' · ':''}B · Bell`;
    if(meta!==lastSpeedMeta){lastSpeedMeta=meta;speedMetaEl.textContent=meta;}
  }

  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  liftCup(rawElapsed);
  drift(time,cup.position,streamer.isSectorActive('cafe'));
  locationLabel(now);
  const indoor=playerFloor==='downstairs'&&rz>1.4&&rz<10.6&&Math.abs(rx)<4.5;
  const veranda=playerFloor==='downstairs'&&rz>-1.4&&rz<=1.4&&Math.abs(rx)<4.5;
  const nearStove=indoor&&Math.hypot(rx+3.35,rz-9.62)<3.4;
  const busPos=world.getBusPosition();
  audio.update({
    dt:rawElapsed,time,indoor,veranda,upstairs:playerFloor==='upstairs',nearStove,
    rain:!day,snow:current===1,moving,
    busDistance:Math.hypot(rx-busPos.x,rz-busPos.z),
    creekDistance:streamer.state.creekDist,
    riding,scooterSpeed,
    morning:golden
  });
  guide.update({x:rx,z:rz,yaw,seasonIndex:current,seasonSeconds,lightMode,zone,game:gs,busPos},rawElapsed);
  lightLane();
  assignLamps(lite);
  draw(current===1||day,day,golden);
  scheduleFrame();
}
onresize=()=>{
  applyDpr();
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  // Resizing clears the canvas even when a guide has paused the render loop.
  needsRedraw=true;
};
onresize();
requestAnimationFrame(now=>{
  stepSimulation(FIXED_DT,now*.001);
  render(now);
  loading.classList.add('done');
  setTimeout(()=>loading.remove(),480);
  // Lazy-load non-essential downstairs props after the first frame is painted.
  loadDeferredModels(renderer,(name,gltf)=>{
    if(name==='lantern'){
      placeModel(scene,gltf.scene,-2.28,1.005,3.05,.62);
    }else if(name==='rice-ball'){
      placeModel(scene,gltf.scene,-1.94,1.04,5.88,.16);
    }
  });
});
