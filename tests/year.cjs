// Leave the first matsuri alone. Wait for it to return and share a snack next year.
const assert = require('node:assert/strict');
const { chromium } = require(require.resolve('playwright-core', {paths:[process.cwd(),process.cwd()+'/../game']}));

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1152,height:720}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text().slice(0,200)) });
    // Speed up only the shared clock in this test page, leaving thresholds and events intact.
    await page.route('**/src/game.js', async route => {
      const response = await route.fetch();
      const source = await response.text();
      const call = 'tickCalendar(relaxing?dt*.25:dt);';
      assert.ok(source.includes(call));
      await route.fulfill({response,body:source.replace(call,'tickCalendar((relaxing?dt*.25:dt)*30);')});
    });
    await page.addInitScript(() => {
      if (!localStorage.lastBusCafeSaveV1) localStorage.lastBusCafeSaveV1 = JSON.stringify({
        version:2, day:1, dayProgress:0, seasonIndex:3, seasonSeconds:0, introDone:true,
        player:{x:-.35,z:-52.8,yaw:1.55,pitch:-.1,floor:'downstairs'},
        settings:{muted:true,macAirMode:true,fpsCap:30,dprCap:1}
      });
    });
    const save = () => page.evaluate(() => JSON.parse(localStorage.lastBusCafeSaveV1));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8174/');
    await page.click('#startBtn');
    for (const [i,index] of [3,0,1,2,3].entries()) {
      await page.waitForFunction(i => {
        const s = JSON.parse(localStorage.lastBusCafeSaveV1);
        return s.day === i+1 && s.seasonSeconds >= 5 && s.seasonChanges === i;
      }, i, {timeout:60000});
      const s = await save();
      const prompt = await page.textContent('#help');
      console.log(s.day, s.seasonIndex, s.seasonChanges, prompt);
      assert.equal(s.seasonIndex,index);
      assert.equal(s.inventory.watermelon || 0,0);
      assert.equal(prompt.includes('watermelon'),index===3);
      assert.equal(await page.locator('dialog[open]').count(),0);
    }
    await page.keyboard.press('e');
    await page.reload();
    await page.click('#startBtn');
    const s = await save();
    assert.deepEqual([s.day,s.seasonChanges,s.seasonIndex,s.inventory.watermelon,s.inventory.icedCoffee],[5,4,3,1,1]);
    assert.deepEqual(errors,[]);
    console.log('PASS');
  } finally {
    await browser.close();
  }
})().catch(e => {console.error(e);process.exitCode=1});
