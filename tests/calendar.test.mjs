import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceClock,clockText,skyAt,DAY_SECONDS} from '../src/clock.js';
import {defaultState,advanceDay,loadState,saveState} from '../src/state.js';

test('four natural days, one delivery, no closed orders or bonus seasons',()=>{
  const s=defaultState();
  s.npcs.junDelivered=true;
  s.cafe.open=true;
  s.cafe.brewStep=2;
  let deliveries=0;
  for(let i=0;i<4*DAY_SECONDS*50;i++){
    if(advanceClock(s,.02)){
      const notes=advanceDay(s,()=>assert.fail('season shortcut'),false);
      deliveries+=notes.filter(n=>n.includes('pickles')).length;
    }
  }
  assert.deepEqual([s.day,s.sleeps,deliveries,s.cafe.open,s.cafe.brewStep],[5,0,1,true,2]);
  assert.equal(clockText(s.dayProgress),'06:00');
});
test('fourth sleep just before dawn starts a fresh clock',()=>{
  const s=defaultState();
  s.sleeps=3;
  s.dayProgress=.999999;
  let count=0;
  advanceDay(s,()=>++count);
  assert.equal(advanceClock(s,.02),false);
  assert.deepEqual([s.day,s.sleeps,count],[2,4,1]);
});
test('continuous dawn across rollover, stars at midnight, independent previews',()=>{
  const a=skyAt(1-1e-8),b=skyAt(0);
  assert.ok(Math.abs(a.warmth-b.warmth)<.00001);
  assert.equal(skyAt(.75).night,1);
  assert.equal(skyAt(.75,'day').daylight,1);
  assert.equal(clockText(.75),'00:00');
});
test('migrate a copy without overwriting a v1 save on quota failure',()=>{
  const old={version:1,day:7,inventory:{beans:9},lightMode:'golden',photos:[{id:9}],scooter:{x:14}};
  const raw=JSON.stringify(old);
  globalThis.localStorage={getItem:()=>raw,setItem(){throw Error('quota')}};
  const {state:s}=loadState();
  assert.deepEqual([s.sleeps,s.inventory.beans,s.photos,s.scooter.x],[6,9,old.photos,14]);
  assert.equal(saveState(s),false);
  assert.equal(localStorage.getItem(),raw);
});

import {weatherAt} from '../src/clock.js';
test('a saved front crosses noon gradually, independent of light mode',()=>{
  const s=defaultState();
  const at=h=>{s.dayProgress=(h-6)/24;return weatherAt(s)};
  assert.equal(at(11.9).rain,0);
  assert.ok(at(12.25).rain>0 && at(12.25).rain<at(13).rain);
  s.lightMode='dusk';
  assert.equal(at(16).rain,0);
  assert.equal(at(18).rain,.68);
  s.seasonIndex=3;
  const storm=at(15.25);
  assert.ok(storm.storm>0);
  assert.deepEqual(weatherAt(JSON.parse(JSON.stringify(s))),storm);
  s.seasonIndex=1;
  assert.equal(at(19).snow,1);
  assert.equal(at(19).rain,0);
});

import {busAt} from '../src/clock.js';
test('the timetable survives reload, finishes at night and resumes next morning',()=>{
  const at = minutes=>busAt((minutes-360)/1440);
  assert.equal(at(360).next,430);
  assert.equal(at(430).idle,false);
  assert.equal(at(540).idle,true);
  assert.equal(at(1121).final,true);
  assert.equal(at(1200).visible,true);
  assert.equal(at(1217).visible,false);
  assert.equal(at(1217).next,430);
});

test('v1 save migration fills default 2b home and kitchen fields',()=>{
  const raw=JSON.stringify({version:1,day:3,inventory:{beans:5}});
  globalThis.localStorage={getItem:()=>raw,setItem(){}};
  const {state:s}=loadState();
  assert.equal(s.inventory.beans,5);
  assert.deepEqual([s.inventory.pancakes,s.inventory.matcha,s.inventory.curry,s.inventory.omurice],[0,0,0,0]);
  assert.equal(s.home.slippersWorn,false);
  assert.equal(s.home.laundry,'hung');
  assert.deepEqual(s.home.decor.shelf,['mashiko-cup',null,null]);
  assert.deepEqual(s.home.decor.wall,['pass-card',null,null]);
});

import {buildBulletins,naoAtWheel,fishermanPresent,photographerPresent,isYearOneComplete} from '../src/radio.js';

test('radio bulletins match clock, weather, bus and season',()=>{
  const s=defaultState();
  s.weatherMode='rain';
  s.dayProgress=(18.7-6)/24;
  s.seasonIndex=3;
  const b=buildBulletins(s);
  assert.equal(b.length,4);
  assert.match(b[0].text,/Rain/);
  assert.match(b[1].text,/Final bus/);
  assert.match(b[3].text,/matsuri/i);
});

test('milestone 4 and 6b routines never duplicate gifts and obey schedules',()=>{
  const s=defaultState();
  s.dayProgress=(18.7-6)/24;
  assert.equal(naoAtWheel(s),true);
  s.dayProgress=0;
  assert.equal(naoAtWheel(s),false);
  s.day=7;
  assert.equal(fishermanPresent(s),true);
  s.seasonIndex=0;
  assert.equal(photographerPresent(s),true);
  s.day=2;
  advanceDay(s,null,true); // day 3 -> grandparent + recipe + parcel
  assert.equal(s.npcs.grandparentVegReady,true);
  const gDay=s.npcs.grandparentDay;
  s.npcs.grandparentVegReady=false;
  assert.equal(s.npcs.grandparentDay,gDay);
  s.worldExt.filmShots=2;
  advanceDay(s,null,false);
  assert.equal(s.worldExt.filmDeveloped,2);
  assert.equal(s.worldExt.filmShots,0);
  s.day=17;
  assert.equal(isYearOneComplete(s),true);
});

import {fumiAtBar,naoOnDutyOrHome} from '../src/radio.js';
test('Fumi visits before noon and Nao leaves after her final cup',()=>{
  const s=defaultState();
  assert.ok(fumiAtBar(s));
  s.dayProgress=.25;
  assert.ok(!fumiAtBar(s));
  s.dayProgress=(19-6)/24;
  assert.ok(naoOnDutyOrHome(s));
  s.dayProgress=(21-6)/24;
  assert.ok(!naoOnDutyOrHome(s));
  s.npcs.lastEveningCup=s.day;
  assert.ok(naoOnDutyOrHome(s));
  advanceDay(s,null,true);
  assert.ok(!naoOnDutyOrHome(s));
});

import {insertPhotos} from '../src/state.js';
test('album keeps pinned prints and empty frames when adding a new print at capacity',()=>{
  const state=defaultState();
  const album=Array.from({length:24},(_,i)=>({id:i+1}));
  state.wallSlots=[23,-1,2,3];
  state.wallPinned=[true,true,false,false];
  globalThis.localStorage={setItem(){}};
  assert.equal(insertPhotos(state,album,[{id:25}]),true);
  assert.equal(album.length,24);
  assert.equal(album[state.wallSlots[0]].id,24);
  assert.deepEqual(state.wallSlots.slice(1),[-1,2,3]);
  assert.equal(state.photos[0].id,25);
  const before=JSON.stringify({album,state});
  globalThis.localStorage.setItem=()=>{throw Error('quota')};
  assert.equal(insertPhotos(state,album,[{id:26}]),false);
  assert.equal(saveState(state),false);
  assert.equal(JSON.stringify({album,state}),before);
});
