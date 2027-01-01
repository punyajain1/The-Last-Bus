import * as T from 'three';
import {batchArchitecture} from './streaming.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fishermanPresent, photographerPresent, naoAtWheel } from './radio.js';
import { villager } from './villagers.js';
import { PLACES } from './world.js';

export { naoAtWheel, fishermanPresent, photographerPresent };

function makeUmbrella(color = 0x2b4e63) {
  const g = new T.Group();
  const canopy = new T.Mesh(
    new T.ConeGeometry(0.68, 0.26, 12, 1, true),
    new T.MeshStandardMaterial({ color, roughness: 0.72, side: T.DoubleSide }),
  );
  canopy.position.y = 2.02;
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.015, 0.015, 0.72, 6),
    new T.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.8 }),
  );
  shaft.position.y = 1.66;
  g.add(canopy, shaft);
  g.visible = false;
  return g;
}

function makeStrayCat() {
  const g = new T.Group();
  const cream=0xfff3de, ginger=0xd87a32, ink=0x352b30, pink=0xe89587;
  const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  // Bake the calico patches, paws and face into one draw. The tail sways separately.
  function part(color,x,y,z,w,h,d,ear=false){
    const geo=ear ? new T.ConeGeometry(1,2,5) : new T.SphereGeometry(1,12,8);
    geo.scale(w,h,d).translate(x,y,z);
    const colors=new Float32Array(geo.attributes.position.count*3);
    const tint=new T.Color(color);
    for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    return geo;
  }
  const parts=[
    part(cream,0,.129,-.03,.139,.127,.211),
    part(ginger,.026,.173,-.093,.122,.097,.14),
    part(ink,-.082,.15,-.101,.063,.087,.093),
    part(cream,0,.263,.124,.152,.129,.139),
    part(pink,0,.25,.265,.017,.012,.01),
  ];
  for(const side of [-1,1]){
    const patch=side<0?ginger:ink;
    parts.push(
      part(patch,side*.092,.375,.123,.062,.085,.051,true),
      part(pink,side*.092,.381,.15,.038,.054,.03,true),
      part(patch,side*.077,.333,.151,.07,.059,.078),
      part(ink,side*.064,.275,.249,.015,.023,.012),
      part(cream,side*.061,.284,.26,.005,.006,.004),
      part(cream,side*.067,.033,.154,.057,.033,.073)
    );
  }
  const tail=new T.Mesh(mergeGeometries([
    part(ginger,0,.055,-.058,.031,.04,.118),
    part(ink,0,.112,-.143,.032,.089,.036),
    part(cream,0,.193,-.14,.031,.042,.035)
  ]),fur);
  tail.position.set(0,.055,-.17);
  g.add(new T.Mesh(mergeGeometries(parts),fur),tail);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root: g, tail };
}

export function buildResidents({ scene, box, cube, ground, camera, houses, villageOffset, state, streamer }) {
  // Elderly fisherman at the blue footbridge.
  const fisherman = villager(scene, 'jun');
  fisherman.root.position.set(-8.6, ground(-8.6, -63.0), -63.0);
  const fishUmb = makeUmbrella(0x475e4c);
  fisherman.root.add(fishUmb);
  const fishRod = new T.Mesh(
    new T.CylinderGeometry(0.012, 0.022, 2.2, 6),
    new T.MeshStandardMaterial({ color: 0x7b5836, roughness: 0.8 }),
  );
  fishRod.position.set(0.28, 1.15, 0.65);
  fishRod.rotation.x = 0.85;
  fisherman.root.add(fishRod);

  // Visiting photographer on the autumn maple trail.
  const photographer = villager(scene, 'emi');
  photographer.root.position.set(-1.6, ground(-1.6, -19.5), -19.5);
  const photoUmb = makeUmbrella(0x8e3b2e);
  photographer.root.add(photoUmb);
  const camBody = new T.Mesh(
    new T.BoxGeometry(0.18, 0.12, 0.1),
    new T.MeshStandardMaterial({ color: 0x2a2a2d, roughness: 0.45 }),
  );
  camBody.position.set(0, 1.24, 0.28);
  photographer.root.add(camBody);

  // Grandparent's seasonal vegetables basket on the café back step.
  const vegBasket = new T.Group();
  vegBasket.position.set(4.88, 0.13, 8.38);
  const basketBase = new T.Mesh(new T.CylinderGeometry(0.18, 0.14, 0.12, 14), new T.MeshStandardMaterial({ color: 0x9b7042, roughness: 0.9 }));
  basketBase.position.y = 0.06;
  vegBasket.add(basketBase);
  for (const [ox, oz, col] of [[-0.06, -0.02, 0x5d8b46], [0.06, 0.03, 0xd86e34], [0, -0.05, 0xf2ebd4]]) {
    const v = new T.Mesh(new T.SphereGeometry(0.065, 8, 6), new T.MeshStandardMaterial({ color: col, roughness: 0.85 }));
    v.position.set(ox, 0.13, oz);
    vegBasket.add(v);
  }
  scene.add(vegBasket);

  // Morning bus parcel crate beside the turnaround shelter.
  const parcel = new T.Group();
  parcel.position.set(3.85, ground(3.85, -46.8), -46.8);
  const parcelBox = new T.Mesh(new T.BoxGeometry(0.42, 0.30, 0.36), new T.MeshStandardMaterial({ color: 0xc29864, roughness: 0.92 }));
  parcelBox.position.y = 0.15;
  const twine = new T.Mesh(new T.BoxGeometry(0.43, 0.31, 0.04), new T.MeshStandardMaterial({ color: 0xb83c28, roughness: 0.8 }));
  twine.position.y = 0.15;
  parcel.add(parcelBox, twine);
  scene.add(parcel);

  // Fumi's handwritten morning recipe note slip on the tea bar.
  const recipeNote = new T.Mesh(
    new T.BoxGeometry(0.24, 0.012, 0.18),
    new T.MeshStandardMaterial({ color: 0xfff0c9, roughness: 0.95 }),
  );
  recipeNote.position.set(-1.78, 1.015, 5.66);
  recipeNote.rotation.y = 0.25;
  scene.add(recipeNote);

  // Stray calico cat on the café veranda (moves closer as trust rises 0..3; trust never decays).
  const cat = makeStrayCat();
  scene.add(cat.root);

  // Rain umbrellas floating politely above village shopfronts for Emi & Jun (tracked via their world positions).
  const emiUmbrella = makeUmbrella(0x2f5a69);
  const junUmbrella = makeUmbrella(0x3b4d5a);
  scene.add(emiUmbrella, junUmbrella);

  // Village shop night shutters (drawn after dusk) & glowing upstairs room accents.
  const shutters = [];
  const upperWindows = [];
  const sobaWindow = new T.Group();
  const houseFrames=new T.Group();
  scene.add(sobaWindow);
  for (const [hx, hz, w, d] of houses) {
    const wz = hz + villageOffset;
    const wy = ground(hx, wz);
    const panel = box(hx, wy + 1.55, wz + d / 2 + 0.22, w * 0.88, 1.72, 0.06, 0x3b312a);
    panel.visible = false;
    shutters.push(panel);
    const litMat = new T.MeshStandardMaterial({
      color: 0xffd28c,
      emissive: 0xff9b38,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const frameStart=scene.children.length;
    const upper = new T.Mesh(new T.BoxGeometry(w * 0.34, 0.56, 0.08), litMat);
    upper.position.set(hx, wy + 3.54, wz + d / 2 + 0.09);
    for (const col of [-1,-.5,0,.5,1]) {
      box(hx+col*w*.17,wy+3.54,wz+d/2+.15,.058,.63,.05,0x543623);
    }
    for (const row of [-1,1]) box(hx,wy+3.54+row*.28,wz+d/2+.15,w*.36,.065,.08,0x543623);
    const group=hx===12?sobaWindow:houseFrames;
    group.add(...scene.children.slice(frameStart));
    if(hx===12)sobaWindow.add(upper);
    else scene.add(upper);
    upperWindows.push(litMat);
  }
  batchArchitecture(houseFrames,cube);
  batchArchitecture(sobaWindow,cube);
  scene.add(houseFrames);

  const _east = new T.Vector3(1, 0, 0);
  const _south = new T.Vector3(0, 0, 1);

  let quietSeconds = 0;
  function update(time, curState, weather, emiPos, onVeranda, dt) {
    const rain = weather.rain > 0.15;
    const night = curState.dayProgress > 0.56 || curState.dayProgress < 0.04;
    const bathActive = streamer ? streamer.isSectorActive('bathhouse') : true;
    const villageActive = streamer ? streamer.isSectorActive('village') : true;

    const showFish = fishermanPresent(curState);
    fisherman.root.visible = showFish && bathActive;
    fishUmb.visible = rain && showFish;
    if (fisherman.root.visible) fisherman.draw(camera, time + 1.1, false, false, _east);

    const showPhoto = photographerPresent(curState);
    photographer.root.visible = showPhoto;
    photoUmb.visible = rain && showPhoto;
    if (photographer.root.visible) photographer.draw(camera, time + 2.3, false, false, _south);

    vegBasket.visible = Boolean(curState.npcs?.grandparentVegReady);
    parcel.visible = Boolean(curState.npcs?.parcelReady);
    recipeNote.visible = curState.npcs?.fumiRecipeDay === curState.day && curState.npcs?.fumiNotesRead < curState.day;

    quietSeconds = onVeranda ? quietSeconds + dt : 0;
    if (quietSeconds >= 12 && curState.npcs.catTrust < 3) {
      curState.npcs.catTrust++;
      quietSeconds = 0;
    }
    const trust = Math.min(3, curState.npcs?.catTrust || 0);
    const pos = cat.root.position;
    const ease = pos.y === 0 ? 1 : 1 - Math.exp(-dt * 1.6);
    pos.x += (-3.78 + trust * .032 - pos.x) * ease;
    pos.z += (-1.83 + trust * .394 - pos.z) * ease;
    pos.y = .596;
    cat.root.rotation.y = .77 + trust*.096 + Math.sin(time * .5) * .08;
    cat.tail.rotation.z = Math.sin(time * (onVeranda ? 1.8 : 0.9)) * 0.25;

    emiUmbrella.visible = rain && !emiPos?.atCafe && (!streamer || streamer.isSectorActive('greenhouse'));
    if (emiPos && !emiPos.atCafe) emiUmbrella.position.set(emiPos.x, ground(emiPos.x, emiPos.z), emiPos.z);
    junUmbrella.visible = rain && bathActive;
    junUmbrella.position.set(PLACES.jun.x, ground(PLACES.jun.x, PLACES.jun.z), PLACES.jun.z);

    if (villageActive) {
      for (const s of shutters) s.visible = night;
      for (const m of upperWindows) m.emissiveIntensity = night ? 1.55 : 0.05;
    }
  }

  function getInteractable({ x, z, floor, curState, announce, play, persist, syncGuide, unlockDecor, collectFilm, rest }) {
    if (floor !== 'downstairs') return null;

    // Stray calico cat on the veranda (trust rises peacefully, never decays).
    const catPos = cat.root.position;
    if (Math.hypot(x - catPos.x, z - catPos.z) < 2.1) {
      const trust = curState.npcs.catTrust || 0;
      return {
        prompt: trust >= 3 ? 'E  ·  Sit quietly with Mikan the cat' : 'E  ·  Offer a quiet hand     L  ·  Sit with the stray cat',
        altWall: () => rest('veranda'),
        action: () => {
          if (trust >= 3) return rest('veranda');
          if (curState.npcs.catTrust < 3) curState.npcs.catTrust += 1;
          play?.('pet');
          announce?.(
            curState.npcs.catTrust >= 3
              ? 'The calico cat curls right beside your boots and purrs'
              : `The cat steps closer (trust ${curState.npcs.catTrust}/3)`,
          );
          persist?.();
        },
      };
    }

    // Grandparent's seasonal vegetables on the café back step.
    if (curState.npcs.grandparentVegReady && Math.hypot(x - 4.88, z - 8.38) < 1.8) {
      return {
        prompt: 'E  ·  Gather grandparent’s vegetables',
        action: () => {
          curState.npcs.grandparentVegReady = false;
          curState.inventory.vegCrate = (curState.inventory.vegCrate || 0) + 2;
          play?.('harvest');
          announce?.('Fresh cabbages and leeks from the village grandparent (+2)');
          syncGuide?.();
          persist?.();
        },
      };
    }

    if (curState.npcs.grandparentDay > curState.npcs.soupLeftDay && curState.inventory.soup > 0 &&
        Math.hypot(x - 4.88, z - 8.38) < 1.8) {
      return {
        prompt: 'E  ·  Leave a bowl of soup for the neighbor',
        action: () => {
          curState.inventory.soup--;
          curState.npcs.soupLeftDay = curState.npcs.grandparentDay;
          play?.('serve');
          announce?.('A bowl of daikon soup is waiting by the empty basket.');
          syncGuide?.();
          persist?.();
        },
      };
    }

    // Morning bus parcel & developed film prints.
    if (curState.npcs.parcelReady && Math.hypot(x - 3.85, z + 46.8) < 2.6) {
      return {
        prompt: 'E  ·  Open morning bus parcel',
        action: () => {
          if (curState.worldExt?.filmDeveloped > 0) {
            const n = curState.worldExt.filmDeveloped;
            if (!collectFilm()) return;
            curState.worldExt.filmDeveloped = 0;
            announce?.(`Opened ${n} developed print${n > 1 ? 's' : ''} from the morning bus!`);
          } else {
            unlockDecor?.('kokeshi');
            announce?.('A cedar kokeshi doll arrived on the morning bus — place it upstairs!');
          }
          curState.npcs.parcelReady = false;
          play?.('paper');
          syncGuide?.();
          persist?.();
        },
      };
    }

    // Fumi's handwritten morning recipe note.
    if (recipeNote.visible && Math.hypot(x + 1.78, z - 5.66) < 1.8) {
      return {
        prompt: 'E  ·  Read Fumi’s morning recipe note',
        action: () => {
          curState.npcs.fumiNotesRead = curState.day;
          play?.('paper');
          announce?.('Fumi’s note: “Try butter on the warm griddle pancakes — or curry on rainy nights.”', 5.0);
          persist?.();
        },
      };
    }

    // Elderly fisherman at the blue footbridge on Sunday mornings.
    if (fishermanPresent(curState) && Math.hypot(x + 8.6, z + 63.0) < 2.6) {
      return {
        prompt: curState.npcs.borrowedRod ? 'E  ·  Chat with the fisherman' : 'E  ·  Borrow a bamboo fishing rod',
        action: () => {
          curState.npcs.fishermanMet = true;
          curState.npcs.borrowedRod = true;
          play?.('chime');
          announce?.('Fisherman · “Try the wooden pier just beside the bridge. Cast, wait for a ripple, and reel in gently.”', 4.8);
          persist?.();
        },
      };
    }

    // Visiting autumn photographer on the maple trail.
    if (photographerPresent(curState) && Math.hypot(x + 1.6, z + 19.5) < 2.8) {
      return {
        prompt:
          curState.photos?.length > 0 && !curState.home.decorOwned.includes('autumn-card')
            ? 'E  ·  Swap a ridge photo for an autumn postcard'
            : 'E  ·  Talk to the visiting photographer',
        action: () => {
          if (curState.photos?.length > 0 && !curState.home.decorOwned.includes('autumn-card')) {
            curState.npcs.photographerTrades = (curState.npcs.photographerTrades || 0) + 1;
            unlockDecor?.('autumn-card');
            play?.('shutter');
            announce?.('Traded a print for the Autumn maple postcard — pin it upstairs!');
          } else {
            play?.('chime');
            announce?.('Photographer · “Snap a photo with K when the maples glow — I’ll trade you a postcard.”', 4.5);
          }
          persist?.();
        },
      };
    }
    return null;
  }

  return { update, getInteractable, sobaWindow };
}
