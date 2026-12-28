// Tap the test page's output in Chrome. No microphone, sound device changes or
// other tabs. Optionally supply a WAV filename to listen to the 10-second mix.
const assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/../game']}));
const fs=require('node:fs');
function wav(values,rate){
  const out=Buffer.alloc(44+values.length*2);
  out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
  out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(1,22);
  out.writeUInt32LE(rate,24);out.writeUInt32LE(2*rate,28);
  out.writeUInt16LE(2,32);out.writeUInt16LE(16,34);out.write('data',36);
  out.writeUInt32LE(out.length-44,40);
  values.forEach((v,i)=>out.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+2*i));
  return out;
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1152,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/src/audio.js',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('master.connect(ctx.destination);',`
        master.connect(ctx.destination);
        window.testMix={ctx,master,track:()=>currentTrack};
      `);
      await route.fulfill({response,body});
    });
    await page.addInitScript(()=>localStorage.lastBusCafeSaveV1=JSON.stringify({
      version:2,dayProgress:.54,seasonIndex:3,weatherMode:'rain',introDone:true,
      player:{x:2.6,z:7.92,yaw:-1.5,pitch:-.1,floor:'downstairs'},
      settings:{muted:false,macAirMode:true}
    }));
    await page.goto(process.env.GAME_URL||'http://127.0.0.1:8174/',{waitUntil:'domcontentloaded'});
    await page.click('#startBtn');
    const rate=await page.evaluate(async()=>{
      const {ctx,master}=window.testMix;
      const mod=new Blob([`
        class Monitor extends AudioWorkletProcessor {
          process(inputs) {
            if(inputs[0]?.[0])this.port.postMessage(inputs[0][0]);
            return true;
          }
        }
        registerProcessor('monitor',Monitor);
      `],{type:'text/javascript'});
      await ctx.audioWorklet.addModule(URL.createObjectURL(mod));
      const meter=new AudioWorkletNode(ctx,'monitor');
      master.connect(meter).connect(ctx.destination);
      window.pcm=[];
      meter.port.onmessage=e=>window.pcm.push(...e.data);
      return ctx.sampleRate;
    });
    const output=[];
    async function check(label,millis,muted=false){
      await page.evaluate(()=>window.pcm.length=0);
      await page.waitForTimeout(millis);
      const {samples,track}=await page.evaluate(()=>({samples:window.pcm,track:window.testMix.track()}));
      assert.ok(samples.length>rate*.4);
      const tail=samples.slice(-Math.floor(rate*.4));
      const rms=Math.sqrt(tail.reduce((n,v)=>n+v*v,0)/tail.length);
      const peak=samples.reduce((n,v)=>Math.max(n,Math.abs(v)),0);
      console.log(label,track,'peak',peak.toFixed(4),'rms',rms.toFixed(6));
      assert.ok(peak<1);
      assert.ok(muted ? rms<.00001 : rms>.00001);
      for(const v of samples)output.push(v);
    }
    await check('room',1200);
    for(const [key,label,millis] of [['e','first record',3300],['e','second record',2600],['e','off',2000],['v','mute',1400],['v','resume',1000]]){
      await page.keyboard.press(key);
      await check(label,millis,label==='mute');
    }
    if(process.argv[2])fs.writeFileSync(process.argv[2],wav(output,rate));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
