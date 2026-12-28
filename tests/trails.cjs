// Visit each new resting view at night. Walk up from the railway and return.
const assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
const base=process.env.GAME_URL||'http://127.0.0.1:8174/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const errors=[];
    const page=await browser.newPage({viewport:{width:1152,height:720}});
    page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,180))}});
    await page.addInitScript(()=>{
      const [x,z]=JSON.parse(sessionStorage.point||'[-3.22,-76.5]');
      localStorage.lastBusCafeSaveV1=JSON.stringify({
        version:2,dayProgress:.61,seasonIndex:0,weatherMode:'clear',introDone:true,
        player:{x,z,yaw:0,pitch:-.02,floor:'downstairs'},
        puppy:{following:true,upstairs:false,x,z:z+1},
        settings:{muted:true,reduceMotion:true}
      });
    });
    const key=k=>page.keyboard.press(k);
    const help=()=>page.textContent('#help');
    const pos=()=>page.evaluate(()=>JSON.parse(localStorage.lastBusCafeSaveV1).player);
    async function visit(name,action='e'){
      await page.waitForTimeout(350);
      console.log(name,await help());
      await key(action);
      await key('r');
      await page.waitForTimeout(650);
      assert.ok(await page.evaluate(()=>document.body.classList.contains('relaxing')),name);
      if(process.env.VIEWS)await page.screenshot({path:process.env.VIEWS+'/'+name+'.jpg',quality:90});
      await key('f');
      await key('e');
      assert.equal((await pos()).seated,false);
    }
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.click('#startBtn');
    const walk=async (key,label)=>{
      await page.keyboard.down(key);
      try{
        await page.waitForFunction(name=>document.querySelector('#help').textContent.includes(name),label,{timeout:14000});
      }finally{await page.keyboard.up(key)}
      await page.waitForTimeout(250);
    };
    await walk('w','view from the lookout');
    await visit('lookout');
    await walk('w','snowy summit');
    await visit('summit');
    assert.ok((await pos()).z< -111);
    await page.keyboard.down('s');
    await page.waitForFunction(()=>document.getElementById('place').textContent==='Old station',null,{timeout:14000});
    await page.keyboard.up('s');
    console.log('Back at the railway');
    for(const [name,x,z,action] of [['onsen',-15.62,-75.5,'e'],['waterfall',10.75,-93,'e'],['shrine',-15,-92.5,'l']]){
      await page.evaluate(coords=>sessionStorage.point=JSON.stringify(coords),[x,z]);
      await page.reload();
      await page.click('#startBtn');
      await visit(name,action);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
