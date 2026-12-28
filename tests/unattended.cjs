// Default run takes 30 real minutes. --fast only accelerates the calendar for regression checks.
const assert = require('node:assert/strict');
const {chromium} = require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1152,height:720}});
    const fast=process.argv.includes('--fast');
    if(fast)await page.route('**/src/game.js',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('tickCalendar(relaxing?dt*.25:dt);','tickCalendar((relaxing?dt*.25:dt)*30);');
      await route.fulfill({response,body});
    });
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
    await page.addInitScript(()=>{
      localStorage.lastBusCafeSaveV1=JSON.stringify({
        version:2,day:4,dayProgress:12.7/24,seasonIndex:0,seasonSeconds:480,weatherMode:'rain',
        introDone:true,stoveFuel:300,
        player:{x:-1.1,z:7.45,yaw:1.52,pitch:-.09,floor:'downstairs'},
        cafe:{open:true,cupsServed:1,brewStep:2,cupChoice:0,customer:'nao'},
        puppy:{following:false,atScooter:false,x:-1.81,z:9.05,upstairs:false},
        settings:{muted:true,macAirMode:true,fpsCap:30,dprCap:1}
      });
    });
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:8174/',{waitUntil:'domcontentloaded'});
    await page.click('#startBtn');
    await page.keyboard.press('e');
    await page.keyboard.press('r');
    await page.waitForSelector('body.relaxing');
    const start=Date.now();
    const sample=async()=>page.evaluate(()=>{
      const s=JSON.parse(localStorage.lastBusCafeSaveV1);
      return {day:s.day,progress:s.dayProgress,season:s.seasonIndex,open:s.cafe.open,
        stage:s.cafe.brewStep,customer:s.cafe.customer,
        view:[s.player.yaw,s.player.pitch],seated:s.player.seated,
        relaxed:document.body.classList.contains('relaxing'),
        hud:getComputedStyle(document.getElementById('hud')).visibility,
        modal:!!document.querySelector('dialog[open],#dayFade:not([hidden])'),
        visible:!document.hidden,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)};
    });
    const first=await sample();
    for(let i=0;i<=30;i++){
      await page.waitForTimeout(Math.max(0,start+(fast?2000:60000)*i-Date.now()));
      const s=await sample();
      console.log(new Date().toISOString(),i,JSON.stringify(s));
      assert.deepEqual(errors,[]);
      assert.deepEqual([s.visible,s.open,s.seated,s.relaxed,s.hud,s.modal,s.stage,s.customer],
        [true,true,true,true,'hidden',false,2,'nao']);
      assert.deepEqual(s.view,first.view);
    }
    const end=await sample();
    assert.equal(end.day,5);
    assert.equal(end.season,1);
    await page.keyboard.press('r');
    await page.keyboard.press('e');
    const resumed=await sample();
    assert.deepEqual([resumed.seated,resumed.relaxed,resumed.stage,resumed.customer],[false,false,2,'nao']);
    console.log('PASS',Date.now()-start);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
