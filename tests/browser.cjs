// Run against a local static server with playwright-core and Chrome available.
const assert = require('node:assert/strict');
const {chromium} = require(require.resolve('playwright-core', {paths:[process.cwd(), process.cwd()+'/../game']}));
const base = process.env.GAME_URL || 'http://127.0.0.1:8174/';
async function verify() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const errors = [];
    async function play(seed) {
      const page = await browser.newPage({viewport:{width:1152,height:720}});
      page.on('pageerror',error=>{errors.push(error.message); console.error(error)});
      page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.error(msg.text().slice(0,200))}});
      if(seed) await page.addInitScript(save=>{
        if(!localStorage.lastBusCafeSaveV1)localStorage.lastBusCafeSaveV1=JSON.stringify(save);
      },seed);
      await page.goto(base,{waitUntil:'domcontentloaded'});
      await page.click('#startBtn');
      return page;
    }
    const save = page=>page.evaluate(()=>JSON.parse(localStorage.lastBusCafeSaveV1));
    const nearDawn = {version:2,day:4,sleeps:3,dayProgress:.999,seasonSeconds:719.28,
      introDone:true,player:{floor:'upstairs',x:2.35,z:8.4},npcs:{junDelivered:true}};
    const p=await play(nearDawn);
    await p.waitForFunction(()=>JSON.parse(localStorage.lastBusCafeSaveV1).day===5);
    const first=await save(p);
    assert.equal(first.sleeps,3);
    assert.equal(first.seasonIndex,1);
    assert.ok(first.npcs.picklesReady);
    assert.equal(first.beds[2].stage,'growing');
    console.log('Natural morning + season boundary');
    await p.keyboard.press('j');
    const sky=p.locator('#skyChoices button');
    await sky.filter({hasText:'Night'}).click();
    const preview=await save(p);
    await p.waitForTimeout(600);
    await sky.filter({hasText:'Follow the sky'}).click();
    assert.equal((await save(p)).dayProgress,preview.dayProgress);
    await p.keyboard.press('Escape');
    await p.keyboard.press('e');
    await p.waitForSelector('#wakeBtn');
    const morning=await save(p);
    assert.deepEqual([morning.day,morning.sleeps,morning.seasonIndex,morning.dayProgress],[6,4,2,0]);
    await p.click('#wakeBtn');
    await p.close();
    console.log('Preview pause + fourth sleep');
    const legacy=await play({version:1,day:4,lightMode:'dusk',introDone:true,inventory:{beans:8}});
    const migrated=await save(legacy);
    assert.deepEqual([migrated.version,migrated.sleeps,migrated.inventory.beans,migrated.lightMode],[2,3,8,'auto']);
    await legacy.close();
    console.log('v1 migration');
    const summer=await play({version:2,dayProgress:10/24,seasonIndex:3,weatherSeed:62,introDone:true});
    await summer.keyboard.press('j');
    assert.match(await summer.textContent('#forecast'),/Summer storm/);
    await summer.reload();
    await summer.click('#startBtn');
    await summer.keyboard.press('j');
    assert.match(await summer.textContent('#forecast'),/Summer storm/);
    await summer.selectOption('#weatherChoice','clear');
    await summer.locator('#skyChoices button').filter({hasText:'Blue hour'}).click();
    assert.match(await summer.textContent('#forecast'),/Clear/);
    await summer.keyboard.press('Escape');
    await summer.waitForTimeout(300);
    await summer.keyboard.press('j');
    await summer.selectOption('#weatherChoice','rain');
    await summer.locator('#skyChoices button').filter({hasText:'Daylight'}).click();
    assert.match(await summer.textContent('#forecast'),/Rain/);
    await summer.keyboard.press('Escape');
    await summer.waitForTimeout(300);
    await summer.close();
    console.log('Storm reload, dry twilight and daytime rain');
    const fresh=await play();
    await fresh.click('#stairsBtn');
    await fresh.waitForTimeout(450);
    assert.match(await fresh.textContent('#timeButton'),/06:/);
    await fresh.close();
    const relax=await play({
      version:2,day:1,dayProgress:(18.7-6)/24,seasonIndex:0,weatherMode:'rain',
      introDone:true,stoveFuel:0,
      player:{x:-1.6,y:0,z:8.6,yaw:2.09,pitch:-0.22,floor:'downstairs'},
      cafe:{open:true,cupsServed:1,brewStep:2,cupChoice:0,customer:'nao'},
      puppy:{following:false,atScooter:false,x:-1.81,z:9.05,upstairs:false}
    });
    await relax.keyboard.press('l');
    await relax.waitForTimeout(150);
    assert.ok((await save(relax)).stoveFuel>170);
    const loft=await play({
      version:2,day:1,dayProgress:(19.81-6)/24,seasonIndex:0,weatherMode:'rain',
      introDone:true,player:{x:0,y:4.22,z:5.7,yaw:0,pitch:-0.2,floor:'upstairs'},
      puppy:{following:false,atScooter:false,x:-1.65,z:6.45,upstairs:true}
    });
    await loft.keyboard.press('e');
    await loft.keyboard.press('r');
    await loft.waitForTimeout(150);
    assert.equal(await loft.evaluate(()=>document.body.classList.contains('relaxing')),true);
    await loft.keyboard.press('e');
    await loft.waitForTimeout(150);
    assert.equal((await save(loft)).player.seated,false);
    await loft.close();
    const win=await play({
      version:2,day:1,dayProgress:(18.7-6)/24,seasonIndex:0,weatherMode:'rain',
      introDone:true,stoveFuel:300,
      player:{x:-1.1,y:0,z:7.45,yaw:1.52,pitch:-0.09,floor:'downstairs'},
      cafe:{open:true,cupsServed:1,brewStep:2,cupChoice:0,customer:'nao'},
      puppy:{following:false,atScooter:false,x:-1.81,z:9.05,upstairs:false},
      settings:{muted:true,reduceMotion:true,macAirMode:true,fpsCap:60,dprCap:1}
    });
    await win.keyboard.press('e');
    await win.waitForTimeout(150);
    assert.equal((await save(win)).player.seated,true);
    await win.keyboard.press('h');
    await win.keyboard.press('r');
    await win.waitForTimeout(150);
    const relaxedState=await win.evaluate(()=>({
      cls:document.body.className,
      hud:getComputedStyle(document.getElementById('hud')).visibility,
      save:JSON.parse(localStorage.lastBusCafeSaveV1),
      time:document.getElementById('timeButton').textContent
    }));
    assert.ok(relaxedState.cls.includes('relaxing')&&relaxedState.cls.includes('hideHud'));
    assert.equal(relaxedState.hud,'hidden');
    assert.equal(relaxedState.save.cafe.brewStep,2);
    assert.equal(relaxedState.save.cafe.customer,'nao');
    assert.equal(relaxedState.save.settings.muted,true);
    await win.keyboard.press('f');
    await win.keyboard.press('c');
    await win.keyboard.press('Escape');
    await win.waitForSelector('#pause[open]');
    await win.keyboard.press('Escape');
    await win.waitForTimeout(200);
    assert.equal(await win.evaluate(()=>document.body.classList.contains('relaxing')),true);
    await win.keyboard.press('r');
    await win.waitForTimeout(150);
    const restored=await win.evaluate(()=>({
      cls:document.body.className,
      save:JSON.parse(localStorage.lastBusCafeSaveV1)
    }));
    assert.ok(!restored.cls.includes('relaxing'));
    assert.ok(restored.cls.includes('hideHud'));
    assert.equal(restored.save.settings.muted,true);
    assert.equal(restored.save.seasonIndex,1);
    assert.equal(restored.save.cafe.brewStep,2);
    await win.keyboard.press('e');
    await win.waitForTimeout(150);
    assert.equal((await save(win)).player.seated,false);
    assert.equal((await save(win)).cafe.brewStep,2);
    // Simulate unattended session + hidden tab resume.
    await win.keyboard.press('e');
    await win.keyboard.press('r');
    await win.waitForTimeout(200);
    const beforeHide=await save(win);
    await win.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await win.waitForTimeout(250);
    await win.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await win.waitForTimeout(250);
    const afterResume=await save(win);
    assert.equal(afterResume.cafe.brewStep,2);
    assert.equal(afterResume.cafe.customer,'nao');
    assert.ok(afterResume.dayProgress-beforeHide.dayProgress<0.01);
    await relax.close();
    await win.close();
    console.log('2a stove, relaxation, order preservation, mute/HUD, season, pause and hidden tab');
    const homePage=await play({
      version:2,day:5,dayProgress:(18.6-6)/24,seasonIndex:1,weatherMode:'snow',
      introDone:true,player:{x:-0.2,y:0,z:6.4,yaw:1.05,pitch:-0.32,floor:'downstairs'}
    });
    await homePage.waitForTimeout(200);
    assert.match(await homePage.textContent('#help'),/kotatsu/);
    assert.equal((await save(homePage)).home.laundry,'damp');
    await homePage.close();
    const slip=await play({
      version:2,day:1,dayProgress:(9-6)/24,seasonIndex:0,weatherMode:'clear',
      introDone:true,player:{x:1.35,y:4.22,z:6.55,yaw:-0.9,pitch:-0.58,floor:'upstairs'}
    });
    await slip.keyboard.press('e');
    await slip.waitForTimeout(120);
    assert.equal((await save(slip)).home.slippersWorn,true);
    await slip.close();
    const dec=await play({
      version:2,day:1,dayProgress:(10-6)/24,seasonIndex:0,weatherMode:'clear',
      introDone:true,player:{x:3.1,y:4.22,z:8.5,yaw:-1.57,pitch:-0.04,floor:'upstairs'}
    });
    await dec.keyboard.press('e');
    await dec.keyboard.press('e');
    await dec.keyboard.press('l');
    await dec.waitForTimeout(150);
    const placed=(await save(dec)).home.decor;
    assert.equal(placed.shelf[1],'moss-pot');
    assert.equal(placed.wall[1],'pass-card');
    await dec.reload();
    await dec.click('#startBtn');
    await dec.waitForTimeout(200);
    assert.deepEqual((await save(dec)).home.decor,placed);
    await dec.close();
    const cook=await play({
      version:2,day:1,dayProgress:(11-6)/24,seasonIndex:2,weatherMode:'clear',
      introDone:true,player:{x:1.95,y:0,z:2.98,yaw:-1.35,pitch:-0.34,floor:'downstairs'}
    });
    for(let i=0;i<3;i++)await cook.keyboard.press('e');
    await cook.waitForTimeout(150);
    assert.equal((await save(cook)).inventory.pancakes,1);
    await cook.close();
    const laundry=await play({
      version:2,day:1,dayProgress:(13-6)/24,seasonIndex:3,weatherMode:'rain',
      introDone:true,player:{x:7.4,y:0,z:8.6,yaw:-1.35,pitch:0.04,floor:'downstairs'}
    });
    await laundry.waitForTimeout(200);
    assert.equal((await save(laundry)).home.laundry,'damp');
    await laundry.keyboard.press('e');
    await laundry.waitForTimeout(150);
    assert.equal((await save(laundry)).home.laundry,'brought_in');
    await laundry.close();
    console.log('2b kotatsu, slippers, shelf/wall decor reload, pancakes and rain laundry');
    // 3: record player, village radio subtitle (even when muted), and Pause mix controls
    const snd=await play({
      version:2,day:1,dayProgress:(18.7-6)/24,seasonIndex:3,weatherMode:'rain',introDone:true,
      player:{x:2.6,y:0,z:7.92,yaw:-1.5,pitch:-0.1,floor:'downstairs'},
      settings:{muted:true,macAirMode:true,fpsCap:60,dprCap:1}
    });
    await snd.keyboard.press('e'); // jazz
    await snd.waitForTimeout(150);
    assert.equal((await save(snd)).audio.record,'jazz');
    await snd.keyboard.press('Escape');
    await snd.waitForSelector('#musicRange');
    await snd.keyboard.press('Escape');
    await snd.close();
    const rad=await play({
      version:2,day:1,dayProgress:(18.7-6)/24,seasonIndex:3,weatherMode:'rain',introDone:true,
      player:{x:-1.3,y:0,z:6.24,yaw:1.5,pitch:-0.15,floor:'downstairs'},
      settings:{muted:true,macAirMode:true,fpsCap:60,dprCap:1}
    });
    await rad.keyboard.press('e');
    await rad.waitForTimeout(150);
    assert.match(await rad.textContent('#radioCaption'),/Rain/);
    await rad.keyboard.press('e');
    assert.match(await rad.textContent('#radioCaption'),/Final bus/);
    await rad.close();
    // 4: stray cat trust, grandparent veg
    const cat=await play({
      version:2,day:3,dayProgress:(8-6)/24,seasonIndex:0,weatherMode:'clear',introDone:true,
      player:{x:-3.5,y:0,z:-0.3,yaw:3.0,pitch:-0.25,floor:'downstairs'},
      npcs:{grandparentVegReady:true}
    });
    await cat.keyboard.press('e');
    await cat.waitForTimeout(120);
    assert.equal((await save(cat)).npcs.catTrust,1);
    await cat.close();
    // 5a-5c: fishing pier, station vending machine, hidden shrine charm, summit
    const fish=await play({
      version:2,day:1,dayProgress:(9-6)/24,seasonIndex:2,weatherMode:'clear',introDone:true,
      player:{x:-6.2,y:-8.7,z:-66.8,yaw:3.1,pitch:-0.15,floor:'downstairs'}
    });
    await fish.keyboard.press('e');
    assert.equal((await save(fish)).worldExt.fishingCast,'waiting');
    await fish.close();
    const vend=await play({
      version:2,day:1,dayProgress:(20-6)/24,seasonIndex:0,weatherMode:'clear',introDone:true,
      player:{x:-1.3,y:0,z:-75.5,yaw:0,pitch:0,floor:'downstairs'}
    });
    await vend.keyboard.press('e');
    assert.equal((await save(vend)).inventory.canCoffee,1);
    await vend.close();
    const shrine=await play({
      version:2,day:1,dayProgress:(10-6)/24,seasonIndex:0,weatherMode:'clear',introDone:true,
      player:{x:-16.5,y:0,z:-92.5,yaw:0,pitch:0,floor:'downstairs'}
    });
    await shrine.keyboard.press('e');
    const shSave=await save(shrine);
    assert.equal(shSave.worldExt.shrineVisited,true);
    assert.ok(shSave.home.decorOwned.includes('shrine-charm'));
    await shrine.close();
    // 6a: spring hanami bamboo + vase
    const han=await play({
      version:2,day:1,dayProgress:(10-6)/24,seasonIndex:2,weatherMode:'clear',introDone:true,
      player:{x:0.4,y:0,z:-17.5,yaw:0,pitch:-0.2,floor:'downstairs'}
    });
    await han.keyboard.press('e');
    const hanSave=await save(han);
    assert.equal(hanSave.inventory.bamboo,1);
    assert.ok(hanSave.home.decorOwned.includes('hanami-vase'));
    await han.close();
    // 6b: upstairs diary + film shot + key letter after year 1
    const dry=await play({
      version:2,day:17,dayProgress:(10-6)/24,seasonIndex:0,weatherMode:'clear',introDone:true,
      player:{x:-2.85,y:4.22,z:8.6,yaw:3.1,pitch:-0.3,floor:'upstairs'}
    });
    await dry.keyboard.press('e');
    await dry.waitForSelector('#diary[open]');
    await dry.fill('#diaryText','Rain on the cedar roof.');
    await dry.click('#saveDiaryBtn');
    await dry.click('#filmBtn');
    assert.equal((await save(dry)).worldExt.filmShots,1);
    await dry.click('#closeDiary');
    await dry.close();
    const keyP=await play({
      version:2,day:17,dayProgress:(10-6)/24,seasonIndex:0,weatherMode:'clear',introDone:true,
      player:{x:2.35,y:0,z:7.08,yaw:-1.5,pitch:-0.1,floor:'downstairs'}
    });
    await keyP.keyboard.press('e');
    await keyP.waitForSelector('#keyLetter[open]');
    await keyP.click('#closeKeyLetter');
    assert.equal((await save(keyP)).rewards.keyLetterRead,true);
    assert.ok((await save(keyP)).home.decorOwned.includes('yuzu-dish'));
    await keyP.close();
    console.log('3-6b audio, radio, cat, fishing, station, shrine, hanami, diary, film and key letter');
    assert.deepEqual(errors,[]);
    console.log('PASS');
  } finally { await browser.close(); }
}
verify().catch(e=>{console.error(e);process.exitCode=1});
