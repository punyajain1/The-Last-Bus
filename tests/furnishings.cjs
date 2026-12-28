// Start the local game server, then run node tests/furnishings.cjs.
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
const assert=require('node:assert/strict');
const preview=require('node:fs').existsSync('assets/harunoki/local/storefronts.glb');
const views={
  publicShop:[-5.79,-43.22,.32,.046,16,'lane'],
  washitsu:[.24,7.0,2.32,-.32,16,'cafe','upstairs'],
  deskAction:[-2.36,7.9,2.6,-.17,16,'cafe','upstairs'],
  baths:[-13.22,-72.55,1.01,-.065,16,'baths'],
  onsen:[-15.28,-75.14,1.03,-.32,17,'baths'],
  onsenAction:[-15.62,-75.5,1.29,-.18,17,'station'],
  nightShrine:[-16.1,-87.04,.055,.002,20,'shrine'],
  teabar:[.65,4.34,1.6,-.27,9,'cafe'],
  booth:[.6,6.16,-3.11,-.19,15,'cafe'],
  boothAction:[1.35,6.16,Math.PI,-.2,14,'cafe'],
  counter:[.64,5.32,-1.47,-.08,15,'cafe'],
  loft:[-.42,7.65,.86,-.28,10,'cafe','upstairs'],
  shop:[-5.79,-43.22,.32,.046,16,'lane'],
  soba:[5.06,-52.46,-.81,-.04,17,'lane'],
  station:[-.42,-73.49,.28,-.11,18,'station'],
  vendingAction:[-1.3,-75.5,0,0,20,'station'],
  shrineAction:[-16.5,-92.25,0,0,10,'shrine'],
  shrine:[-15.25,-87.99,.24,.01,17,'shrine'],
};
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const issues=[];
  try{
    for (const [name,[x,z,yaw,pitch,hour,zone,floor='downstairs']] of Object.entries(views)){
      if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
      if(!preview && zone==='baths')continue;
      const local=preview && name!=='publicShop';
      const p=await browser.newPage({viewport:{width:1152,height:720}});
      const loaded=[];
      p.on('pageerror',e=>issues.push(e.message));
      p.on('console',m=>{if(m.type()==='error'||m.text().includes('Unable to load scenery'))issues.push(m.text())});
      p.on('response',res=>{if(res.url().includes('/assets/harunoki/')&&res.ok())loaded.push(res.url().split('/').pop())});
      await p.addInitScript(save=>localStorage.lastBusCafeSaveV1=JSON.stringify(save),{
        version:2,dayProgress:(hour-6)/24,seasonIndex:2,weatherMode:'clear',introDone:true,
        player:{x,z,yaw,pitch,floor}
      });
      const url=new URL(process.env.GAME_URL||'http://127.0.0.1:8174/');
      if(!local)url.searchParams.set('publicBuild','1');
      const privateRequests=[];
      p.on('request',req=>{if(req.url().includes('/harunoki/local/'))privateRequests.push(req.url())});
      await p.goto(url.href,{waitUntil:'domcontentloaded'});
      await p.click('#startBtn',{timeout:15000});
      await p.keyboard.press('h');
      await p.waitForTimeout(1800);
      console.log(name,loaded,issues);
      assert(loaded.includes(zone+'.glb'));
      if(zone==='cafe')assert.deepEqual(loaded,['cafe.glb']);
      if(!local)assert.deepEqual(privateRequests,[]);
      if(local && (name==='shop'||name==='soba'))assert(loaded.includes('storefronts.glb'));
      if(name==='deskAction')assert.match(await p.locator('#help').textContent(),/writing desk/);
      if (name.endsWith('Action')) {
        if(name==='boothAction'){
          await p.keyboard.down('w');
          await p.waitForFunction(()=>document.querySelector('#help').textContent.includes('café booth'),null,{timeout:5000});
          await p.keyboard.up('w');
        }
        await p.keyboard.press('e');
        if(name==='deskAction'){
          await p.waitForSelector('#diary[open]',{timeout:3000});
          await p.click('#closeDiary');
          await p.keyboard.press('l');
        }
        const saved=await p.evaluate(()=>JSON.parse(localStorage.lastBusCafeSaveV1));
        if(['boothAction','deskAction','onsenAction'].includes(name)) {
          if(name==='onsenAction')assert(saved.worldExt.onsenVisits>0);
          await p.waitForSelector('body.resting',{timeout:3000});
          await p.keyboard.press('r');
          await p.waitForSelector('body.relaxing',{timeout:3000});
          await p.keyboard.press('e');
          assert.equal(await p.locator('body.resting,body.relaxing').count(),0);
        } else if(name==='vendingAction') assert.equal(saved.inventory.canCoffee,1);
        else assert(saved.worldExt.shrineVisited && saved.home.decorOwned.includes('shrine-charm'));
      } else if(name!=='publicShop')await p.screenshot({path:'screenshots/furnishings-'+name+'.jpg',quality:92});
      await p.close();
    }
    assert.deepEqual(issues,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
