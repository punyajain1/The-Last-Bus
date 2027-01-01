import {backlight} from './surfaces.js';
import * as T from 'three';

export function companion(scene, models, ground, rim, blocks = [], initialPuppy = null) {
  const { scene: dog, animations } = models.shiba;
  const mixer = new T.AnimationMixer(dog);
  const actions = {};
  for (const clip of animations) actions[clip.name.split('|').pop()] = mixer.clipAction(clip);
  dog.scale.setScalar(0.236);
  const coats=new Set();
  const heading=new T.Quaternion(), up=new T.Vector3(0,1,0);
  dog.traverse((n) => {
    if (!n.isMesh) return;
    n.castShadow=n.receiveShadow=true;
    if(!coats.has(n.material)){
      coats.add(n.material);
      backlight(n.material,'rim');
    }
    n.material.roughness = 0.88;
    n.material.metalness = 0;
    n.material.emissive.copy(n.material.color).multiplyScalar(0.17);
  });

  const rest = actions.Death;
  rest.play();
  rest.paused = true;
  rest.time = rest.getClip().duration;
  mixer.update(0);
  const body = dog.getObjectByName('Torso');
  const bodyScale = body.scale.clone();
  const bedDownstairs = new T.Vector3(-1.81, 0.338, 9.05);
  const bedUpstairs = new T.Vector3(-1.65, 4.35, 6.42);
  let upstairs = initialPuppy ? Boolean(initialPuppy.upstairs) : true;
  const bed = upstairs ? bedUpstairs.clone() : bedDownstairs.clone();

  dog.position.copy(bed);
  dog.rotation.y = 2.31;
  scene.add(dog);
  dog.traverse((n) => {
    if (n.isMesh) n.frustumCulled = false;
  });

  let active;
  let playing = 0;
  let petting = 0;
  let following = Boolean(initialPuppy?.following);
  let inBasket = false;
  let resting = !following;
  const steps = [];
  const destination = new T.Vector3();
  const tail = dog.getObjectByName('Tail1');
  const baseTail = tail.quaternion.clone();

  if (following && initialPuppy) {
    rest.stop();
    dog.position.set(initialPuppy.x || 0, ground(initialPuppy.x || 0, initialPuppy.z ?? 6) + 0.12, initialPuppy.z ?? 6);
  }

  function play(name) {
    if (!actions[name] || active === actions[name]) return;
    active?.fadeOut(0.23);
    active = actions[name];
    active.reset().fadeIn(0.23).play();
  }

  function call() {
    inBasket = false;
    resting = false;
    if (!following) {
      rest.stop();
      body.scale.copy(bodyScale);
    }
    following = true;
    playing = 1.6;
  }

  function setFloor(isUpstairs, nearX = 1.0, nearZ = 8.4) {
    upstairs = isUpstairs;
    if (!following && !inBasket) {
      bed.copy(upstairs ? bedUpstairs : bedDownstairs);
      dog.position.copy(bed);
      resting = true;
      rest.play();
      rest.paused = true;
      rest.time = rest.getClip().duration;
      mixer.update(0);
    } else if (!inBasket) {
      steps.length = 0;
      dog.position.set(nearX, (upstairs ? 4.22 : ground(nearX, nearZ)) + 0.12, nearZ);
    }
  }

  function setInBasket(flag, basketPos = null, scooterYaw = 0) {
    inBasket = flag;
    if (flag) {
      rest.stop();
      resting = false;
      following = false;
      play('Idle');
      if (basketPos) {
        dog.position.copy(basketPos);
        dog.rotation.y = scooterYaw;
      }
    } else {
      following = true;
      playing = 1.2;
      steps.length = 0;
    }
  }

  function sitBeside(px, py, pz, facing = 2.31) {
    if (inBasket) return;
    following = false;
    resting = true;
    steps.length = 0;
    bed.set(px, py, pz);
    dog.position.copy(bed);
    dog.rotation.y = facing;
    active?.stop();
    active = null;
    rest.reset().play();
    rest.paused = true;
    rest.time = rest.getClip().duration;
    mixer.update(0);
  }

  function pet() {
    petting = 3.2;
    if (following || inBasket) playing = 1.4;
  }

  function keepClear(p) {
    if (upstairs) {
      p.x = T.MathUtils.clamp(p.x, -3.6, 3.6);
      p.z = T.MathUtils.clamp(p.z, 5.4, 9.6);
      return;
    }
    if (rim) p.x = Math.max(p.x, rim(p.z) + 1.1);
    for (const [bx, bz, w, d] of blocks) {
      const dx = p.x - bx;
      const dz = p.z - bz;
      if (Math.abs(dx) < w && Math.abs(dz) < d) {
        const ox = w - Math.abs(dx);
        const oz = d - Math.abs(dz);
        if (ox < oz) p.x = bx + (dx >= 0 ? w : -w);
        else p.z = bz + (dz >= 0 ? d : -d);
      }
    }
  }

  function update(player, time, dt, basketPos = null, scooterYaw = 0) {
    petting = Math.max(0, petting - dt);
    if (inBasket && basketPos) {
      dog.position.copy(basketPos);
      dog.rotation.y = scooterYaw + Math.sin(time * 2.1) * 0.08;
      play('Idle');
      tail.quaternion.copy(baseTail);
      mixer.update(dt);
      tail.rotation.z += 0.2 * Math.sin(time * 9);
      return;
    }

    const last = steps.at(-1);
    destination.copy(player).setY(0);
    if (following && (!last || last.distanceTo(destination) > 0.35)) steps.push(destination.clone());
    if (steps.length > 1500) steps.splice(2, 1);

    if (!following) {
      const breathSpeed = petting > 0 ? 4.5 : 2;
      if (resting && rest.paused) {
        body.scale.x = bodyScale.x * (1 + (petting > 0 ? 0.05 : 0.036) * Math.sin(time * breathSpeed));
        dog.position.y = bed.y + 0.02 + 0.005 * Math.sin(time * breathSpeed);
      } else {
        tail.quaternion.copy(baseTail);
        mixer.update(dt);
        tail.rotation.z += (petting > 0 ? 0.26 : 0.14) * Math.sin(time * (petting > 0 ? 12 : 6));
      }
      return;
    }

    const p = dog.position;
    const distance = Math.hypot(player.x - p.x, player.z - p.z);
    let walking = false;
    let facing=dog.rotation.y;
    let budget = Math.min(dt, 0.24) * 4.2;
    while (steps.length && budget > 0 && distance > 1.35) {
      const dx = steps[0].x - p.x;
      const dz = steps[0].z - p.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.003) {
        steps.shift();
        continue;
      }
      const stride = Math.min(length, budget);
      p.x += (stride * dx) / length;
      p.z += (stride * dz) / length;
      facing = Math.atan2(dx, dz);
      budget -= stride;
      walking = true;
    }
    if (distance < 1.35) {
      steps.length = 0;
      facing = Math.atan2(player.x - p.x, player.z - p.z);
    }
    dog.quaternion.slerp(heading.setFromAxisAngle(up,facing),1-Math.exp(-12*dt));
    keepClear(p);
    if (upstairs) {
      p.y = 4.22 + 0.05;
    } else {
      const indoors = p.z > 1.5 && p.z < 10.6 && Math.abs(p.x) < 4.5;
      const onVeranda = p.z > -1.2 && p.z <= 1.5 && Math.abs(p.x) < 4.5;
      p.y = ground(p.x, p.z) + (indoors ? 0.12 : onVeranda ? 0.075 : 0.05);
    }
    if (playing > 0 && !walking) {
      playing = Math.max(0, playing - dt);
      play('Jump_ToIdle');
    } else play(walking ? 'Walk' : 'Idle');
    tail.quaternion.copy(baseTail);
    mixer.update(dt * (walking ? 2 : 1));
    tail.rotation.z += (petting > 0 ? 0.28 : 0.16) * Math.sin(time * (petting > 0 ? 14 : 10));
  }

  return {
    call,
    pet,
    setFloor,
    setInBasket,
    sitBeside,
    update,
    get following() {
      return following;
    },
    get inBasket() {
      return inBasket;
    },
    get upstairs() {
      return upstairs;
    },
    get position() {
      return dog.position;
    },
    distanceTo(px, pz, py = null) {
      if (py !== null && Math.abs(dog.position.y - py) > 2.2) return Infinity;
      return Math.hypot(dog.position.x - px, dog.position.z - pz);
    },
  };
}
