const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  const scenes={
    matsuri:[19.85,3,'clear',.6,-45.95,.25,.09],
    twilight:[19.7,2,'clear',-.46,7.45,1.55,.06],
    rain:[13,3,'rain',.25,-52,.98,.08],
    stars:[23,0,'clear',-.46,7.45,1.55,.23],
  };
  try{
    const sweep=[];
    for(const [seasonIndex,season] of ['autumn','winter','spring','summer'].entries()){
      for(const [place,view] of Object.entries({
        window:[-.46,7.45,1.55,-.04],
        lane:[.4,-2.9,0,-.045],
        village:[1.4,-48,-.02,.015],
      })){
        const key=season+'-'+place;
        scenes[key]=[12,seasonIndex,'clear',...view];
        sweep.push(key);
      }
    }
    const chosen=process.argv.includes('--seasons')?sweep:process.argv.slice(2);
    for(const name of chosen){
      const [hour,seasonIndex,weatherMode,x,z,yaw,pitch,floor='downstairs']=scenes[name];
      const p=await browser.newPage({viewport:{width:1152,height:720}});
      p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
      p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,140))}});
      await p.addInitScript(save=>localStorage.lastBusCafeSaveV1=JSON.stringify(save),{
        version:2,dayProgress:(hour-6)/24,seasonIndex,weatherMode,introDone:true,
        player:{x,z,yaw,pitch,floor},rewards:{creekBench:true}
      });
      await p.goto(process.env.GAME_URL||'http://127.0.0.1:8174/',{waitUntil:'domcontentloaded'});
      await p.click('#startBtn');
      await p.keyboard.press('h');
      await p.waitForTimeout(1300);
      await p.screenshot({path:'screenshots/v2-'+name+'.jpg',quality:91});
      console.log(name);
      await p.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
