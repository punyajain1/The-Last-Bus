import * as T from 'three';
import { isYearOneComplete } from './radio.js';

export { isYearOneComplete };

export const EVENT_PLACES = {
  hanami: { x: 0.4, z: -17.5 },
  matsuri: { x: -1.9, z: -52.8 },
  mushrooms: { x: 3.8, z: -22.5 },
  sweetPotato: { x: -2.6, z: 8.95 },
  snowman: { x: -2.8, z: -4.2 },
  ramen: { x: -2.6, z: 9.65 },
  keyLetter: { x: 3.05, z: 7.08 },
  diary: { x: -2.85, z: 9.45 },
};

export function buildSeasonsEvents({ scene, box, ground, state }) {
  const mat = (color, roughness = 0.85, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness, ...extra });

  // --- Spring: Hanami picnic cloth & bamboo shoots ---
  const hanami = new T.Group();
  const hy = ground(EVENT_PLACES.hanami.x, EVENT_PLACES.hanami.z);
  const cloth = new T.Mesh(new T.BoxGeometry(2.2, 0.04, 1.8), mat(0xf4b6c4, 0.95));
  cloth.position.set(EVENT_PLACES.hanami.x, hy + 0.05, EVENT_PLACES.hanami.z);
  const bento = new T.Mesh(new T.BoxGeometry(0.32, 0.14, 0.24), mat(0x7c3426, 0.7));
  bento.position.set(EVENT_PLACES.hanami.x, hy + 0.14, EVENT_PLACES.hanami.z);
  const shoot = new T.Mesh(new T.ConeGeometry(0.11, 0.34, 8), mat(0xb6a468, 0.85));
  shoot.position.set(EVENT_PLACES.hanami.x + 0.75, hy + 0.17, EVENT_PLACES.hanami.z + 0.3);
  hanami.add(cloth, bento, shoot);
  scene.add(hanami);

  // --- Summer: Matsuri lanterns, watermelon/iced coffee stall, creek fireflies, optional fireworks ---
  const matsuri = new T.Group();
  const my = ground(EVENT_PLACES.matsuri.x, EVENT_PLACES.matsuri.z);
  for (let i = 0; i < 6; i++) {
    const lx = -1.5 + i * 1.1;
    const ly = ground(lx, -48.5) + 3.2;
    const bulb = new T.Mesh(
      new T.SphereGeometry(0.22, 10, 8),
      mat(i % 2 ? 0xff7b54 : 0xffd27a, 0.4, { emissive: i % 2 ? 0xff4518 : 0xffa833, emissiveIntensity: 1.5 }),
    );
    bulb.position.set(lx, ly, -48.5);
    matsuri.add(bulb);
  }
  // Keep the bus turnaround clear. The stall backs onto the west verge.
  const stand = new T.Group();
  const cedar = mat(0x73432d);
  const navy = mat(0x203f51);
  const trim = mat(0xeab77c);
  function board(w,h,d,x,y,z,material) {
    const piece = new T.Mesh(new T.BoxGeometry(w,h,d),material);
    piece.position.set(x,y,z);
    piece.castShadow = piece.receiveShadow = true;
    stand.add(piece);
    return piece;
  }
  for(const side of [-1,1]){
    board(.095,2.31,.095,side*.72,1.15,-.3,cedar);
    board(.095,.82,.095,side*.72,.41,.3,cedar);
    board(.09,.1,.74,side*.72,.31,0,cedar);
    board(.08,.09,1.21,side*.72,2.17,.06,cedar).rotation.x=.18;
  }
  board(1.48,.38,.055,0,.58,.31,cedar);
  board(1.91,.085,1.35,0,2.22,.06,navy).rotation.x=.18;
  board(1.94,.055,.05,0,2.11,.73,trim);
  for(let i=-2;i<=2;i++){
    board(.35,.31,.034,i*.37,1.93,.69,i%2?navy:mat(0xb7452a));
    board(.35,.018,.038,i*.37,1.805,.69,trim);
  }
  stand.position.set(EVENT_PLACES.matsuri.x,my,EVENT_PLACES.matsuri.z);
  stand.rotation.y=.64;
  const stallTop = new T.Mesh(new T.BoxGeometry(1.6, 0.1, 0.8), mat(0x8f6239));
  stallTop.position.set(0,.82,0);
  const melon = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), mat(0x2f7539));
  melon.position.set(-.31,1.025,0);
  const iced = new T.Mesh(new T.CylinderGeometry(0.06, 0.05, 0.18, 12), mat(0x6e4732, 0.3));
  iced.position.set(.36,.96,.07);
  const shade=mat(0xe58f4b,.76,{emissive:0xff9d38,emissiveIntensity:2});
  const lamp=new T.PointLight(0xffb569,3.6,3.4);
  lamp.position.set(EVENT_PLACES.matsuri.x+.31,my+1.51,EVENT_PLACES.matsuri.z+.4);
  scene.add(lamp);
  for(const side of [-1,1]){
    const paper=new T.Mesh(new T.SphereGeometry(.115,16,10),shade);
    paper.scale.y=1.37;
    paper.position.set(side*.65,1.61,.49);
    stand.add(paper);
    for(const level of [1.46,1.76])board(.115,.025,.115,side*.65,level,.49,cedar);
  }
  const rind = mat(0xb6d175);
  const wedge=new T.Mesh(new T.CylinderGeometry(.124,.124,.06,16,1,false,Math.PI/2,Math.PI),rind);
  wedge.rotation.x=-Math.PI/2;
  wedge.position.set(.015,1,.17);
  const flesh=new T.Mesh(new T.CylinderGeometry(.111,.111,.063,16,1,false,Math.PI/2,Math.PI),mat(0xe13f32));
  wedge.add(flesh);
  stand.add(wedge);
  stand.add(stallTop, melon, iced);
  matsuri.add(stand);
  const cord = new T.Mesh(new T.CylinderGeometry(.014,.014,8.5,5),cedar);
  cord.rotation.z=Math.PI/2;
  cord.position.set(1.25,my+3.4,-48.5);
  matsuri.add(cord);
  for(const x of [-3,5.5]){
    const post=new T.Mesh(new T.CylinderGeometry(.043,.06,3.5,7),cedar);
    post.position.set(x,my+1.75,-48.5);
    matsuri.add(post);
  }
  scene.add(matsuri);

  // Fireflies along the creek in summer dusk/night.
  const ffCount = 28;
  const ffPos = new Float32Array(ffCount * 3);
  const ffGeo = new T.BufferGeometry();
  ffGeo.setAttribute('position', new T.BufferAttribute(ffPos, 3));
  const ffMat = new T.PointsMaterial({ color: 0xecff99, size: 0.16, transparent: true, opacity: 0.85 });
  const fireflies = new T.Points(ffGeo, ffMat);
  scene.add(fireflies);

  // Distant summer fireworks ring (only shown when flashes setting is ON and night in summer).
  const fw = new T.Mesh(
    new T.SphereGeometry(2.8, 12, 10),
    new T.MeshBasicMaterial({ color: 0xffd088, transparent: true, opacity: 0, wireframe: true }),
  );
  fw.position.set(-120, 42, -95);
  scene.add(fw);

  // --- Autumn: Maple trail mushrooms & sweet potato basket by stove ---
  const autumnProps = new T.Group();
  const muY = ground(EVENT_PLACES.mushrooms.x, EVENT_PLACES.mushrooms.z);
  for (const [ox, oz] of [[-0.2, 0], [0.18, 0.16], [0, -0.22]]) {
    const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.035, 0.14, 8), mat(0xe6d6b8));
    stem.position.set(EVENT_PLACES.mushrooms.x + ox, muY + 0.07, EVENT_PLACES.mushrooms.z + oz);
    const cap = new T.Mesh(new T.SphereGeometry(0.085, 10, 6), mat(0x9e5734));
    cap.scale.y = 0.52;
    cap.position.set(EVENT_PLACES.mushrooms.x + ox, muY + 0.15, EVENT_PLACES.mushrooms.z + oz);
    autumnProps.add(stem, cap);
  }
  const sweetPot = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), mat(0x8e3b5c));
  sweetPot.scale.set(1.3, 0.65, 0.85);
  sweetPot.position.set(EVENT_PLACES.sweetPotato.x, 0.24, EVENT_PLACES.sweetPotato.z);
  autumnProps.add(sweetPot);
  scene.add(autumnProps);

  // --- Winter: Snowman by porch & soft tracks ---
  const winterProps = new T.Group();
  const smX = EVENT_PLACES.snowman.x, smZ = EVENT_PLACES.snowman.z, smY = ground(smX, smZ);
  const bot = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), mat(0xedf4fa, 0.95));
  bot.position.set(smX, smY + 0.36, smZ);
  const top = new T.Mesh(new T.SphereGeometry(0.28, 12, 10), mat(0xf3f8fc, 0.95));
  top.position.set(smX, smY + 0.92, smZ);
  const nose = new T.Mesh(new T.ConeGeometry(0.04, 0.2, 6), mat(0xe67228));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(smX, smY + 0.92, smZ + 0.32);
  const scarf = new T.Mesh(new T.TorusGeometry(0.24, 0.045, 8, 16), mat(0x2b4e63));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(smX, smY + 0.72, smZ);
  winterProps.add(bot, top, nose, scarf);
  for (let i = 0; i < 6; i++) {
    const track = new T.Mesh(new T.CircleGeometry(0.11, 8), mat(0xb8cad8, 0.95));
    track.rotation.x = -Math.PI / 2;
    track.position.set(-0.2 + (i % 2) * 0.28, ground(0, -2 - i * 1.1) + 0.06, -2 - i * 1.1);
    winterProps.add(track);
  }
  scene.add(winterProps);

  // --- Year-1 key letter & brass keys beneath the till (persistent after Year 1) ---
  const keyLetter = new T.Group();
  keyLetter.position.set(EVENT_PLACES.keyLetter.x, 1.2, EVENT_PLACES.keyLetter.z);
  const env = new T.Mesh(new T.BoxGeometry(0.26, 0.018, 0.18), mat(0xfff1cf, 0.9));
  const keyRing = new T.Mesh(new T.TorusGeometry(0.042, 0.008, 6, 12), mat(0xcfa14e, 0.35, { metalness: 0.7 }));
  keyRing.rotation.x = Math.PI / 2;
  keyRing.position.set(0.06, 0.02, 0.02);
  keyLetter.add(env, keyRing);
  scene.add(keyLetter);

  // --- Physical diary on the upstairs desk (-2.85, 4.68, 9.45) ---
  const diaryBook = new T.Mesh(new T.BoxGeometry(0.32, 0.05, 0.24), mat(0x7c3426, 0.8));
  diaryBook.position.set(EVENT_PLACES.diary.x, 4.22 + 0.48, EVENT_PLACES.diary.z);
  diaryBook.rotation.y = 0.2;
  scene.add(diaryBook);

  function setSeason(seasonIndex) {
    hanami.visible = seasonIndex === 2;
    lamp.visible = matsuri.visible = seasonIndex === 3;
    autumnProps.visible = seasonIndex === 0;
    winterProps.visible = seasonIndex === 1;
  }
  setSeason(state.seasonIndex);

  function update(time, curState, nightStrength) {
    keyLetter.visible = isYearOneComplete(curState);
    const showFlies = curState.seasonIndex === 3 && nightStrength > 0.25;
    fireflies.visible = showFlies;
    if (showFlies) {
      for (let i = 0; i < ffCount; i++) {
        ffPos[i * 3] = -14 + (i % 7) * 2.2 + Math.sin(time * 0.8 + i) * 0.8;
        ffPos[i * 3 + 1] = -8.2 + Math.sin(time * 1.4 + i * 2) * 0.35;
        ffPos[i * 3 + 2] = -65.2 + Math.cos(time * 0.7 + i * 1.5) * 1.1;
      }
      ffGeo.attributes.position.needsUpdate = true;
    }
    const burstPhase = (time + 3) % 19;
    const showFw = curState.seasonIndex === 3 && curState.settings?.flashes && nightStrength > 0.5 && burstPhase < 1.6;
    fw.visible = Boolean(showFw);
    if (showFw) {
      fw.scale.setScalar(0.4 + burstPhase * 1.8);
      fw.material.opacity = Math.sin((burstPhase / 1.6) * Math.PI) * 0.75;
    }
  }

  function getInteractable({ x, z, floor, curState, announce, play, persist, syncGuide, unlockDecor, openDiary, openKeyLetter }) {
    if (floor === 'upstairs') {
      if (Math.hypot(x - EVENT_PLACES.diary.x, z - EVENT_PLACES.diary.z) < 1.9) {
        return {
          prompt: 'E  ·  Open your upstairs desk diary & photo wall',
          action: () => openDiary?.(),
        };
      }
      return null;
    }

    if (isYearOneComplete(curState) && Math.hypot(x - EVENT_PLACES.keyLetter.x, z - EVENT_PLACES.keyLetter.z) < 1.2) {
      return {
        prompt: 'E  ·  Read Fumi’s key letter beneath the till',
        action: () => {
          curState.rewards.keyLetterRead = true;
          unlockDecor?.('yuzu-dish');
          openKeyLetter?.();
          persist?.();
        },
      };
    }

    if (curState.seasonIndex === 2 && Math.hypot(x - EVENT_PLACES.hanami.x, z - EVENT_PLACES.hanami.z) < 2.5) {
      return {
        prompt: 'E  ·  Gather bamboo shoots under the cherry cloth',
        action: () => {
          curState.inventory.bamboo = (curState.inventory.bamboo || 0) + 1;
          unlockDecor?.('hanami-vase');
          play?.('harvest');
          announce?.('Gathered fresh spring bamboo shoots (+1) & a hanami bud vase');
          syncGuide?.();
          persist?.();
        },
      };
    }
    if (curState.seasonIndex === 3 && Math.hypot(x - EVENT_PLACES.matsuri.x, z - EVENT_PLACES.matsuri.z) < 2.5) {
      return {
        prompt: 'E  ·  Share summer watermelon & iced coffee',
        action: () => {
          curState.inventory.watermelon = (curState.inventory.watermelon || 0) + 1;
          curState.inventory.icedCoffee = (curState.inventory.icedCoffee || 0) + 1;
          play?.('serve');
          announce?.('Chilled watermelon and iced coffee tucked into your pantry');
          syncGuide?.();
          persist?.();
        },
      };
    }
    if (curState.seasonIndex === 0 && Math.hypot(x - EVENT_PLACES.mushrooms.x, z - EVENT_PLACES.mushrooms.z) < 2.4) {
      return {
        prompt: 'E  ·  Pick autumn mushrooms under the maples',
        action: () => {
          curState.inventory.mushrooms = (curState.inventory.mushrooms || 0) + 1;
          play?.('harvest');
          announce?.('Picked fragrant autumn mushrooms (+1)');
          syncGuide?.();
          persist?.();
        },
      };
    }
    if (curState.seasonIndex === 0 && Math.hypot(x - EVENT_PLACES.sweetPotato.x, z - EVENT_PLACES.sweetPotato.z) < 1.8) {
      return {
        prompt: 'E  ·  Roast sweet potato beside the stove',
        action: () => {
          curState.inventory.sweetPotato = (curState.inventory.sweetPotato || 0) + 1;
          play?.('soup');
          announce?.('Sweet roasted yakiimo ready by the fire (+1)');
          syncGuide?.();
          persist?.();
        },
      };
    }
    if (curState.seasonIndex === 1 && Math.hypot(x - EVENT_PLACES.snowman.x, z - EVENT_PLACES.snowman.z) < 2.2) {
      return {
        prompt: 'E  ·  Tidy the snowy scarf',
        action: () => {
          play?.('chime');
          announce?.('You brush fresh flakes off the snowman’s indigo scarf');
        },
      };
    }
    if (curState.seasonIndex === 1 && Math.hypot(x - EVENT_PLACES.ramen.x, z - EVENT_PLACES.ramen.z) < 1.9) {
      return {
        prompt: 'E  ·  Simmer hot winter ramen',
        action: () => {
          curState.inventory.ramen = (curState.inventory.ramen || 0) + 1;
          play?.('soup');
          announce?.('Steaming winter ramen added to your pantry (+1)');
          syncGuide?.();
          persist?.();
        },
      };
    }
    return null;
  }

  return { update, setSeason, getInteractable };
}
