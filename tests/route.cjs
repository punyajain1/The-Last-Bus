// Replays the original 10.5s spring sweep at 1152 × 720, then checks real inputs.
// Playwright instruments only the isolated test page, never the game build.
const assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
const base=process.env.GAME_URL||'http://127.0.0.1:8174/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']});
  try{
    for(const lite of [true,false]){
      const p=await browser.newPage({viewport:{width:1152,height:720}});
      const errors=[];
      p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
      await p.route('**/src/game.js',async route=>{
        const res=await route.fetch();
        const body=(await res.text()).replace('  const alpha=physAccum/FIXED_DT;',`
          if(window.runAt!==undefined){
            renderer.info.autoReset=false;
            renderer.info.reset();
            const t=Math.min(1,(now-window.runAt)/10500);
            z=prevSimZ=-2-49*(1-Math.abs(2*t-1));
            x=prevSimX=path(z);
            yaw=Math.sin(t*6.28)*.1;
            pitch=-.075;
            if(t===1)window.complete=true;
          }
          const alpha=physAccum/FIXED_DT;`)
          .replace('  scheduleFrame();\n}',`  if(window.runAt!==undefined)window.samples.push([now,renderer.info.render.calls,renderer.info.render.triangles]);
          scheduleFrame();
        }`)
          .replace('loading.classList.add', 'window.readyAt=performance.now();loading.classList.add')+`
          window.stateNow=()=>({x,z,riding,mem:renderer.info.memory});
          window.stand=(a,b)=>{x=prevSimX=a;z=prevSimZ=b;move.teleport(x,z);yaw=0;pitch=-.05};
        `;
        await route.fulfill({response:res,body});
      });
      await p.addInitScript(lite=>localStorage.lastBusCafeSaveV1=JSON.stringify({
        version:2,seasonIndex:2,lightMode:'day',weatherMode:'clear',dayProgress:.23,
        scooter:{x:1,z:-5,yaw:Math.PI},settings:{macAirMode:lite,muted:true}
      }),lite);
      await p.goto(base,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.readyAt);
      await p.click('#startBtn');
      await p.click('#stairsBtn');
      await p.waitForTimeout(1000);
      console.log(lite?'Air':'Full',await p.evaluate(()=>{
        const g=document.querySelector('canvas').getContext('webgl2');
        const ext=g.getExtension('WEBGL_debug_renderer_info');
        return {gpu:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',readyMs:Math.round(window.readyAt)};
      }));
      const cdp=await p.context().newCDPSession(p);
      for(let i=0;i<3;i++){
        await p.evaluate(()=>{window.samples=[];window.complete=false;window.runAt=performance.now()});
        await p.waitForFunction(()=>window.complete);
        const stats=await p.evaluate(()=>{
          window.runAt=undefined;
          const s=window.samples;
          const ms=s.slice(1).map(([t],i)=>t-s[i][0]).sort((a,b)=>a-b);
          const mean=i=>Math.round(s.reduce((a,v)=>a+v[i],0)/s.length);
          return {fps:+(1000*ms.length/(s.at(-1)[0]-s[0][0])).toFixed(1),p95:+ms[Math.floor(ms.length*.95)].toFixed(1),
            max:+ms.at(-1).toFixed(1),over50:ms.filter(t=>t>50).length,calls:mean(1),triangles:mean(2),...window.stateNow().mem};
        });
        await cdp.send('HeapProfiler.collectGarbage');
        const heap=await cdp.send('Runtime.getHeapUsage');
        console.log(i+1,JSON.stringify({...stats,heapMB:+(heap.usedSize/1048576).toFixed(1)}));
      }
      await p.evaluate(()=>window.stand(0,-1.6));
      await p.keyboard.down('w'); await p.waitForTimeout(730); await p.keyboard.up('w');
      const walked=await p.evaluate(()=>window.stateNow());
      console.log('walk',walked.z);
      assert.ok(walked.z< -3);
      await p.keyboard.press('e');
      assert.ok(await p.evaluate(()=>window.stateNow().riding),await p.textContent('#help'));
      await p.keyboard.down('w'); await p.waitForTimeout(1570); await p.keyboard.up('w');
      await p.keyboard.press('e');
      const parked=await p.evaluate(()=>window.stateNow());
      console.log('park',parked.z);
      assert.ok(!parked.riding&&parked.z< -9);
      assert.deepEqual(errors,[]);
      await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
