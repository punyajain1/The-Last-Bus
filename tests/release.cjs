// Release checks for migration, real photo data, quota errors and narrow guides.
const assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
const base=process.env.GAME_URL||'http://127.0.0.1:8174/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  try{
    const p=await browser.newPage({viewport:{width:1152,height:720}});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.lastBusCafeSaveV1));
    const key=k=>p.keyboard.press(k);
    async function reloadAt(changes={}){
      await p.evaluate(changes=>{
        // Subsequent pagehide autosaves otherwise replace the test's teleport.
        sessionStorage.testChanges=JSON.stringify(changes);
      },changes);
      await p.reload();
      await p.click('#startBtn');
      await p.waitForTimeout(150);
    }
    await p.addInitScript(()=>{
      const photo={id:1,day:1,caption:'Home',dataUrl:document.createElement('canvas').toDataURL()};
      const first={version:1,day:4,seasonIndex:3,seasonSeconds:300,introDone:true,lightMode:'day',
        player:{x:-2.85,z:8.6,yaw:3.1,pitch:-.3,floor:'upstairs'},photos:[photo],
        acceptedFavors:['jun-daikon'],completedFavors:['emi-soup'],beds:[{stage:'seeded',watered:true},{stage:'ripe',watered:false},{stage:'empty'},{stage:'growing'}],
        puppy:{following:false,atScooter:true,x:8,z:-12,upstairs:false},scooter:{x:8,z:-12,yaw:1.5},
        settings:{muted:true,volume:.36,fov:72,macAirMode:true}};
      const current=JSON.parse(localStorage.lastBusCafeSaveV1||'null')||first;
      localStorage.lastBusCafeSaveV1=JSON.stringify({...current,...JSON.parse(sessionStorage.testChanges||'{}')});
      delete sessionStorage.testChanges;
    });
    await p.goto(base,{waitUntil:'domcontentloaded'});
    await p.click('#startBtn');
    await reloadAt();
    const migrated=await saved();
    assert.equal(migrated.version,2);
    assert.deepEqual([migrated.day,migrated.seasonIndex,migrated.sleeps],[4,3,3]);
    assert.deepEqual([migrated.settings.volume,migrated.settings.muted,migrated.settings.fov],[.36,true,72]);
    assert.deepEqual([migrated.scooter.x,migrated.scooter.z,migrated.scooter.yaw,migrated.puppy.atScooter],[8,-12,1.5,true]);
    assert.deepEqual([migrated.beds[0].stage,migrated.beds[0].watered,migrated.acceptedFavors,migrated.completedFavors],
      ['seeded',true,['jun-daikon'],['emi-soup']]);
    assert.equal(migrated.photos[0].caption,'Home');
    console.log('v1 migration and second reload');
    await key('e');
    await p.waitForSelector('#diary[open]');
    await p.locator('#diaryText').pressSequentially('Morning by the window.');
    assert.equal(await p.inputValue('#diaryText'),'Morning by the window.');
    await p.evaluate(()=>{
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(...args){
        if(window.blockStorage)throw new DOMException('Quota full','QuotaExceededError');
        return original.apply(this,args);
      };
      window.blockStorage=true;
    });
    await p.click('#saveDiaryBtn');
    assert.match(await p.textContent('#diaryStatus'),/draft/);
    assert.ok(await p.inputValue('#diaryText'));
    await p.evaluate(()=>window.blockStorage=false);
    await p.click('#saveDiaryBtn');
    await p.selectOption('#wallPicker select:first-of-type >> nth=0','0');
    await p.click('#closeDiary');
    await key('k');
    const quick=await saved();
    assert.ok(quick.photos[0].dataUrl.length>4000);
    assert.equal(quick.photos[1].id,1);
    assert.equal(quick.wallSlots[0],1);
    await key('Shift+k');
    const shot=await saved();
    const film=shot.worldExt.filmRoll[0];
    assert.ok(film.dataUrl.length>4000);
    assert.equal(shot.worldExt.filmShots,1);
    assert.ok(!shot.photos.some(photo=>photo.id===film.id));
    await key('Escape');
    await p.waitForSelector('#pause[open]');
    await p.evaluate(()=>window.blockStorage=true);
    const prior=await saved();
    await p.click('#saveNowBtn');
    assert.match(await p.textContent('#saveStatus'),/failed/);
    assert.deepEqual(await saved(),prior);
    await p.evaluate(()=>window.blockStorage=false);
    await p.click('#saveNowBtn');
    assert.match(await p.textContent('#saveStatus'),/Saved/);
    await p.click('#resumePauseBtn');
    console.log('Storage-full recovery, pinned wall frame, film negative');
    await reloadAt({player:{floor:'downstairs',x:3.85,z:-46.8,yaw:0,pitch:0},dayProgress:.999});
    await p.waitForFunction(()=>JSON.parse(localStorage.lastBusCafeSaveV1).npcs.parcelReady);
    await key('e');
    const delivered=await saved();
    assert.equal(delivered.worldExt.filmDeveloped,0);
    assert.equal(delivered.npcs.parcelReady,false);
    assert.equal(delivered.photos[0].dataUrl,film.dataUrl);
    assert.equal(delivered.photos[delivered.wallSlots[0]].id,1);
    await reloadAt();
    assert.equal((await saved()).photos[0].id,film.id);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.lastBusCafeDiaryV1)[0].text),'Morning by the window.');
    console.log('Developed print and diary survived another reload');
    for(const [width,height] of [[850,500],[390,844]]){
      await p.setViewportSize({width,height});
      await key('m');
      await p.waitForSelector('#map');
      await p.waitForTimeout(350);
      await p.screenshot({path:'/private/tmp/cafe-map-'+width+'.jpg'});
      assert.equal(await p.locator('#map').evaluate(el=>el.scrollTop),0);
      assert.ok(await p.evaluate(()=>document.getElementById('paper').scrollWidth<=document.getElementById('paper').clientWidth+1));
      await p.locator('.placeBtn').filter({hasText:'Snowy summit'}).click();
      assert.equal(await p.getAttribute('#targetRing','visibility'),'visible');
      await p.click('#unpin');
      await p.click('button[data-page=calendar]');
      await p.selectOption('#weatherChoice','clear');
      await p.click('button[data-page=controls]');
      await p.locator('#bindings').getByText(/relax or return/i).scrollIntoViewIfNeeded();
      await key('Escape');
      console.log('Guide',width,height);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
