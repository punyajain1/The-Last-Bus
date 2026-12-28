// Check daily routines with an accelerated calendar and normal walking and brewing speeds.
const assert = require('node:assert/strict');
const {chromium} = require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  const play=async seed=>{
    const page=await browser.newPage({viewport:{width:1152,height:720}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
    await page.addInitScript(seed=>{
      if(!localStorage.lastBusCafeSaveV1)localStorage.lastBusCafeSaveV1=JSON.stringify({
        version:2,day:3,introDone:true,weatherMode:'clear',
        settings:{muted:true,macAirMode:true,fpsCap:30,dprCap:1},...seed
      });
    },seed);
    await page.route('**/src/game.js',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('tickCalendar(relaxing?dt*.25:dt);',
        'tickCalendar((relaxing?dt*.25:dt)*(window.pace||1)); window.currentShop=shop;');
      await route.fulfill({response,body});
    });
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:8174/');
    await page.click('#startBtn');
    await page.waitForFunction(()=>window.currentShop);
    return page;
  };
  const save=p=>p.evaluate(()=>JSON.parse(localStorage.lastBusCafeSaveV1));
  const at=(x,z,yaw=0)=>({x,z,yaw,pitch:-.1,floor:'downstairs'});
  try{
    const cat=await play({player:at(-3.5,-.3,3)});
    await cat.keyboard.press('l');
    await cat.waitForSelector('body.resting');
    await cat.keyboard.press('r');
    await cat.waitForTimeout(1100);
    await cat.screenshot({path:'/private/tmp/harunoki-veranda.jpg'});
    await cat.waitForFunction(()=>JSON.parse(localStorage.lastBusCafeSaveV1).npcs.catTrust>=1);
    await cat.keyboard.press('e');
    assert.equal((await save(cat)).player.seated,false);
    await cat.close();
    console.log('Mikan approaches the seated player');
    const back=await play({player:at(4.88,8.38),inventory:{soup:2},npcs:{grandparentDay:3,grandparentVegReady:true}});
    for (const action of ['vegetables','bowl of soup']){
      const text=await back.textContent('#help');
      assert.ok(text.includes(action),text);
      await back.keyboard.press('e');
      await back.waitForTimeout(180);
    }
    await back.reload();
    await back.click('#startBtn');
    const saved=await save(back);
    assert.deepEqual([saved.npcs.soupLeftDay,saved.inventory.soup,saved.inventory.vegCrate],[3,1,2]);
    assert.doesNotMatch(await back.textContent('#help'),/bowl of soup|vegetables/);
    await back.close();
    console.log('Vegetables and soup once per basket');
    const cafe=await play({player:at(1.05,5.42,-1.57),inventory:{beans:5}});
    await cafe.evaluate(()=>{window.pace=24});
    const day=d=>cafe.waitForFunction(d=>JSON.parse(localStorage.lastBusCafeSaveV1).day===d,d,{timeout:55000});
    await day(4);
    assert.equal(await cafe.evaluate(()=>currentShop.stage),'away');
    await cafe.keyboard.press('o');
    assert.equal((await save(cafe)).cafe.open,true);
    await day(5);
    await cafe.evaluate(()=>{window.pace=1});
    await cafe.waitForFunction(()=>currentShop.stage==='waiting');
    console.log('Day closed and day open');
    await cafe.evaluate(()=>{window.pace=30});
    await cafe.waitForFunction(()=>JSON.parse(localStorage.lastBusCafeSaveV1).dayProgress>.61);
    await cafe.evaluate(()=>{window.pace=1});
    for(let i=0;i<5;i++)await cafe.keyboard.press('e');
    assert.equal((await save(cafe)).npcs.lastEveningCup,5);
    await cafe.reload();
    await cafe.click('#startBtn');
    await cafe.waitForFunction(()=>window.currentShop);
    assert.equal(await cafe.evaluate(()=>currentShop.stage),'away');
    assert.equal((await save(cafe)).cafe.cupsServed,1);
    assert.deepEqual(errors,[]);
    console.log('Final cup and evening reload PASS');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
