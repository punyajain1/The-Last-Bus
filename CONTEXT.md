# Last Bus Café · Harunoki Valley

A quiet first-person web game about living above a small café at the end of a mountain bus route in an imagined Japanese village. You wake upstairs above the café, grow daikon, simmer soup, brew coffee in a three-step ritual, ride a vintage scooter around the valley loop, photograph the ridges, and wander with your puppy.

## Story & current valley

The [v2 plan](v2.md) follows the first year after leaving Tokyo. The game continues after Fumi leaves you the keys. The [browser gallery](screenshots.html) includes matching seasonal views from the café, cedar lane and village.

- **First morning intro**: Opens directly over the live upstairs loft window overlooking the ridge and bus turnaround, with the puppy curled asleep on your slipper and the first red bus idling below. Clicking **Begin first morning** (or **Continue · Day X**) starts play with zero clutter.
- **Upstairs loft**: Futon (`E · Sleep until morning`), framed photo wall (displays snapshots taken with `K`), glowing descending stairs (`階段 ↓` / `↓ Café`), generous walk-on descent, and a temporary `↓ Go downstairs` action button while upstairs.
- **Last Bus Café**: Two clean cups, roasted coffee tin, wooden till with Fumi’s note tucked under (`N` or `E`), three-step coffee ritual (`place cup → scoop grounds → pour water → finish pour → serve`), daikon soup pot on the stove, east back door & sticky wooden step (`creaks` in rain, holds Jun’s pickles bowl the morning after delivery), personal mug reward on the shelf, and Emi’s coffee plant reward by the west window.
- **Kitchen garden**: Four raised daikon beds (Bed 1 starts ripe on arrival; watered seedlings advance when you sleep), narrow gate behind the kitchen, and outdoor stone sink (`洗い場`).
- **Bus turnaround & road loop**: Closed loop connecting café, shelter, hillside greenhouse, and Cedar Ridge overlook. Features a moving red rural bus with headlights and brake/idle audio, convex road mirror pole, bus timetable, and wooden **Village Favor Board** (`回覧板`).
- **Creek, blue footbridge & bathhouse (`湯`)**: Shimmering tributary creek spanned by a narrow painted blue footbridge (blocks scooter entry — park & walk!), steaming bathhouse, Jun caretaker (`daikon` delivery → next-morning pickles → return empty bowl → cedar creek bench reward).
- **Hillside greenhouse & Emi**: Sunlit glasshouse catching morning light with ripe red coffee cherries (`respawn on sleep`) traded for roasted beans; Emi visits the café on rainy days after your first trade and leaves a coffee plant by your window.
- **Cedar Ridge overlook**: Elevated deck looking west across the climbing road and glowing amber café window; leave Nao’s coffee flask (she raises it from the bus window on future runs) or press `K` to snap polaroids for the upstairs wall and pocket notebook.
- **Scooter & puppy**: Cream-and-vermilion step-through scooter with front wicker puppy basket (`E` on basket), rear delivery crate, brass bell (`B` / `Space`), forgiving steering, handlebar speedometer (visible only while riding), and full parked-spot persistence.

## Controls & UI

- Press `G` or click Vista while standing to cycle through the café, blue bridge and river gorge overlooks. Press `Esc` to return. The player and puppy stay in the world. `K` and `Shift+K` can capture any vista. Press `H` for a clear view.
- For the misty river, open `J`, choose daylight and Valley mist, then select the gorge. For warm windows against grey cedars, choose Summer storm and the café view. Turn off MacBook Air Mode in Pause for the full lighting effects.
- At a seat press `E` to sit, `R` to settle into the view, `F` to sip and `E` to stand. On the veranda press `L` near Mikan to sit quietly. At full trust use `E`.
- Use `Shift+K` for film, then collect developed prints from the next morning’s bus parcel. Keep up to 24 pictures in the album and pin four upstairs. Use the upstairs desk to write a diary entry.
- In `J`, choose automatic weather or hold a weather type. Lighting previews are independent. Relaxation slows both day and season to quarter speed. Menus and hidden tabs pause the simulation.

- `WASD` walk or ride · Click / drag / Arrows look · `E` unified interact (`F` alias; sips when seated) · `O` quick open/close café · `B` / `Space` scooter bell while riding · `P` whistle for puppy · `K` photograph · `N` Fumi’s note.
- `M` raises the folded bus-route map from the bottom of the view (live player pin, red bus dot, scooter square, road loop, greenhouse, blue footbridge, clickable stops & compass waypoints).
- `J` or the season badge opens the calendar. Seasons advance after 12 minutes of play or on every fourth sleep. The clock pauses in the guide.
- `Tab` opens the pocket notebook (pantry strip, handwritten favors with charcoal SVG sketches, villagers, polaroid gallery) alongside **Seasons** and **Controls**.
- `Esc` opens Pause & Settings (save status, Save now, camera sensitivity, FOV, volume, mute, head bob off by default, New game).
- `T` cycle lighting · `C` advance season · `V` mute/unmute sound · `H` hide/show HUD.

## Scenery streaming and performance

- **F3** or **Pause → Performance panel** displays frame time, FPS, GPU time when supported, total calls and triangles across render passes, and scenery counts. A dash means GPU timing is unavailable or still pending. The panel is off by default.
- **Pause → Adaptive quality** is optional. With sustained slow frames, it simplifies distant tree cells first. Two further steps can reduce the chosen pixel ratio to 90% and 80%. Recovery requires eight seconds of stable samples and changes have a four-second cooldown. Both graphics presets retain their original settings by default.
- The queue uses 32 m cells, up to two seconds of velocity prediction, two in-flight generation requests and one batch attachment per frame. Nine metres of extra retention keeps loaded detail stable on reversals. The 2 ms check applies to starting speculative work. A synchronous job can take longer.
- The game keeps roads, colliders, mountains and building silhouettes resident. It caches the small furnishing GLBs after their first visit. The renderer culls static forest cells and terrain strips independently for each camera, including shadow and reflection cameras.
- The worker bakes the soil, stone, flagstone and dapple textures alongside model loading. It transfers buffers for seasonal trees, lane grass and fallen leaves. The garden uses the live road exclusion test on the main thread. Keep the Three.js core module available alongside the main Three.js module when packaging.
- Run `node --no-warnings --test tests/*.test.mjs` for deterministic worker, streaming, save and graphics checks. For a live comparison use the same preset, resolution, season and camera direction. Walk from the café down Cedar Lane, visit the turnaround, creek and summit, then return. Watch for stale scenery after turning around or switching seasons.

## Running locally

From `/Users/punyajain/Devlopment/game-2`, install locked dependencies with `npm ci` if needed, then run:

```bash
python3 -m http.server 8174 --bind 127.0.0.1
```

Open `http://127.0.0.1:8174/` in a WebGL 2 browser. Stop with `Ctrl+C`. No bundler required.

## Source layout

- `index.html`, `styles/valley.css` — live intro screen, sleep transition, HUD, handlebar speedometer, folded bus-route map, notebook, favor board, and pause/settings menu.
- `src/state.js` — full autosave schema (`lastBusCafeSaveV1`), favor pool, and overnight `advanceDay` logic.
- `src/world.js` — upstairs loft (with stepped front eave and visible descending stairs), kitchen garden, road loop, red bus, convex mirror, favor board, creek & blue footbridge, bathhouse & Jun, hillside greenhouse & Emi, Cedar Ridge overlook, scooter, and dynamic reward props.
- `src/game.js` — scene orchestration, unified `E` interaction system, scooter physics, photo capture, floor switching, autosaves, and input.
- `src/cafe.js` — 3-step coffee brewing ritual, darkening grounds, seasonal wind-bell strip, rotating Fumi dialogue, and Nao service.
- `src/villagers.js` — procedural 3D characters for Fumi, Nao, Emi, and Jun.
- `src/cast.js` — Shiba companion (upstairs sleeper on arrival, following with cliff/block clearance, scooter front basket riding, sitting by creek bench, petting).
- `src/guide.js` — folded bus-route map, pocket notebook, favor board, Pause/Settings, day transition card, compass scale, and announcements.
- `src/audio.js` — procedural Web Audio (wind, rain, creek babble, stove crackle, bus diesel idle & air brake hiss, scooter hum & brass bell, kettle rising pour, scoop, harvest, water, soup, sticky step creak, shutter click, sleep chime, morning birdsong, footsteps, wind chimes).
- `src/walk.js`, `src/trail.js`, `src/light.js`, `src/evening.js`, `src/teahouse.js`, `src/assets.js` — Jolt collision (with `teleport`), terrain/foliage (kept clear of loop/garden/overlook), lighting & post-FX, weather/noren/steam, interior joinery, and glTF loader.
- `src/seasons.js` draws the cherries at the café, along the trail and in the village. It shares the same branches across all four seasons, with hand-shaped clusters of flowers or leaves, a wind shader, spring petals and summer hydrangeas.
- `src/streaming.js` and `src/sim-worker.js` handle spatial indexing, worker scheduling, sector visibility and window lights.
- `src/scenery-worker.js`, `src/scenery-data.js`, `src/terrain-data.js` and `src/ground.js` share deterministic generators between the worker and synchronous fallback.
- `src/performance.js` handles adaptive quality and the optional performance panel.

## Valley rendering and motion

The cedar trail runs from the café terrace to the bus turnaround. For the strongest dappled light, choose clear autumn daylight in `J` and walk downhill. `src/forest.js` builds the ridged cedar trunks, exposed roots and folded leaf litter. The leaves thin out in spring and summer and disappear in winter. The light projection and mossy flagstone material are in `src/surfaces.js`. The village retains its smaller paving pattern.

- `src/surfaces.js` bakes seamless Perlin patches, bumps and grain plus a paving height field into repeating roughness and normal maps. A second UV set keeps these separate from the painted contact shade. Wetness varies with the weather. A minimum-distance filter spaces tufts and trees.
- `src/light.js` snaps the sun target to shadow texels in light space. Full mode extracts HDR highlights before blurring, computes ambient occlusion and integrates distance mist along camera rays before ACES. Both profiles use backlit foliage and a warm Fresnel edge on the Shiba.
- `src/water.js` draws the creek and gorge as separate horizontal planes. Each visible channel has a half-resolution mirror in Full mode. The fragment shader estimates bed depth from distance to each bank for refraction and caustics. Mirror cameras exclude all reflective surfaces.
- `src/motion.js` models drag and rolling friction, and uses a downward ray to place the bobber. The cast follows a ballistic arc, bounces and settles on a damped spring. The Shiba turns toward its moving target with quaternion interpolation.
- Run `node --test tests/*.test.mjs` for the calendar, motion, surface and render setup checks. The render tests use a simulated renderer and do not measure GPU performance.

## Performance & MacBook Air Mode

- **MacBook Air Mode (`macAirMode: true` by default, toggleable in `Esc` Pause)**: Built specifically for fanless MacBook Air M2 laptops. When active it enables:
  - Direct-to-screen rendering in `src/light.js` (bypasses `HalfFloatType` offscreen buffer, per-frame `generateMipmaps`, 12-tap AO/blur/glow shader, and 10-step volumetric mist loop).
  - Sky-tinted water, ripples, depth-faded caustics and a glossy puddle without additional planar reflection passes.
  - `1024×1024` shadow map (`2048×2048` in Full mode), native canvas antialiasing where supported, low-power GPU preference and a 60 FPS cap. Default DPR caps are 1× in Air mode and 1.5× in Full mode.
  - The scenery queue covers six grass patches, six extra grass layers for Full mode, six outlying groves and five sets of roof tiles. The closest café trees are always present. Deterministic seeds keep plants in place when revisiting a patch.
  - GPU vertex-shader rain/snow in `src/evening.js` (zero CPU loop or buffer uploads, draw range capped at `900` streaks in MacBook Air Mode) and half-rate (~12.5 Hz) noren cloth/normal updates.
  - Static architectural parts share instanced batches. Three light slots in Air mode and nine in Full mode keep the number of lights stable when moving across the valley, avoiding shader recompiles at sector boundaries.
  - Freezes 3D redraws while dialogs or the settled intro screen are open (single redraw on season/lighting changes), and drops CSS `backdrop-filter: blur()` via `body.macAir`.
- **Always-on optimizations**: `visibilitychange` cancels `requestAnimationFrame` and suspends audio/physics, decoupled **50 Hz** fixed-timestep simulation with visual interpolation, `src/sim-worker.js` Web Worker sector and light spill calculations, deferred lazy-loading for downstairs `lantern` and `rice-ball` GLBs (KTX2/Basis transcoder active), reusable object pooling / scratch vectors, and dirty-gated Field Guide DOM sync.

## Spring and summer browser verification

- Ran `node --check` on 17 browser modules and `git diff --check` on the web changes. Used the local Python server above and temporary Playwright scripts in isolated Chrome profiles. The [gallery](screenshots.html) opens with six matching views of the trail, café and village.
- Checked the calendar, the season key, the warm and cool lighting choices, walking, a save, and switching between Air and Full mode. Inspected captures in Chrome using Apple M2 Metal and a separate SwiftShader run. The software renderer ran considerably slower.
- Replayed a 10.5-second camera sweep along the path from the café to the village and back in daylight, using a temporary test harness at 1152 × 720 in Air mode. The final M2 comparison against the previous Git version averaged 209 versus 561 draw calls and 324,627 versus 494,776 triangles per frame. Both runs held the 60 FPS cap and had a 16.7 ms 95th-percentile frame interval. The first render took 814 ms versus 884 ms in that pair. Startup varied between runs. These local samples do not predict performance on other devices.
- Checked 20 unload and rebuild cycles in Node. Sampled the road spline at 481 points to check tree placement. All new trunks cleared its centerline by at least 3.25 m. The queue streams scenery while the base terrain, colliders, buildings and critical models load at startup.

## Field guide verification

- All 16 modules in `src/` passed `node --check`. The browser changes passed `git diff --check`.
- Ran the browser game on localhost with Playwright and headless Chrome using SwiftShader. In an isolated profile, checked all four season cards, three lighting modes, the notebook, controls, Fumi’s note, HUD toggle, pause, and saving and reloading a winter waypoint. The season badge now opens the calendar directly.
- Used a test save at 719.3 seconds in summer. Opening the calendar held the clock for 2.2 seconds. Closing it let autumn begin automatically and the game saved the change. A separate Node check of `advanceDay` confirmed season callbacks on days 5, 9, 13 and 17.

- Fixed the map overlapping its stop list on narrow screens and the canvas clearing when resizing while paused. Confirmed the route, all six stops and Clear waypoint fit at 1152×720, 850×500, 768×600 and 390×844. No browser errors or failed HTTP responses occurred during the final checks.
- Saved eight Chrome captures in [the screenshot gallery](screenshots.html). Stopped the temporary server on port 8174.

## Earlier playtest
- Verified live in headless Chrome (SwiftShader WebGL) across the opening upstairs intro, lower-half folded bus-route map, pocket notebook with live polaroid photo capture, Pause & Settings (head bob default off, live save status), kitchen garden daikon harvest, bus turnaround & favor board, blue footbridge & bathhouse with Jun, hillside greenhouse & Emi, Cedar Ridge overlook sightline, scooter mounting & bell, and `↓ Go downstairs` button visibility. Zero page errors, console errors, or failed HTTP requests during checks.
- Fixed after screenshot review: restored missing `let sip = 0` declaration, flipped front porch eave angle so it slopes downward outside the upstairs north window, enlarged lower-half bus-route map cap so the full loop & legend fit, moved two cedar trees out of the kitchen garden edge, refined terrain `bands` near `x = 19` to eliminate the hillside kink at the greenhouse, shifted the speedometer readout below the pivot dot, added prominent glowing descending stairs + auto-descend + `↓ Go downstairs` button upstairs, and toggled `stairsBtn.hidden` synchronously inside `goFloor()`.
- Background preview server was stopped before the final edits; ports `8174` and `8175` are clear.


### v2 · 1a

Added the 06:00 rollover, smooth sky, stars, preview lighting and v1 migration. A natural dawn preserves service. Only sleeps count toward the fourth-sleep season shortcut. The hourly continuation should resume from v2.md. Verified with `node --test tests/*.test.mjs` (4 passed), `python3 -m http.server 8174 --bind 127.0.0.1` and `node tests/browser.cjs` (Chrome, Playwright Core from the sibling game workspace). Covered a simultaneous dawn and season change, deliveries, the fourth sleep, paused previews, migration and a new game. Reload uses the same save key. Smoke tests run in isolated profiles.


### v2 · 1b

Seeded, saved weather with a 30-minute in-world fade. Calendar J offers forecast and fixed weather. Rain, snow, sky, sound, Emi and the back step use the same front. Repeated both suites. Five unit tests and Chrome passed including a summer storm reload, dry blue hour and rainy daylight.


### v2 · 1c

Connected the weather shader, ridge haze, cloud shadows, floating chimney steam, sliding drops on side panes only, swaying grass and noren, wet trail stones, existing outside puddle and lamp intensities. Added rare shooting stars and opt-in lightning and photo flashes. Chrome smoke tests passed. Ran `node tests/views.cjs twilight rain stars` and inspected the night window and rainy village. Flash timing and meteor appearance still need a long-session visual check.


### v2 · 2a

Added R relaxation mode (HUD hidden, steaming mug lifted, F sips with free refills, quarter-speed world clock, reduced-motion instant transitions, free look, and clean R/E/Esc return) across the west café window, north loft window seat, creek bench (and grassy bank before reward), and Cedar Ridge overlook, plus stove fuel (`stoveFuel`, L or E when empty-handed) and the scheduled bus (`busAt`, six departures 07:10–18:40, overnight layup after 20:16). Fixed during visual inspection: swapped `sitBeside(px, pz, py)` → `(px, py, pz)` so Mugi curls beside each seat instead of floating outside, placed Mugi on the indigo cushion at the window seat and clear of the north wall in the loft, removed the leftover v1 front porch gable triangle (`src/game.js`) and truss beams (`src/teahouse.js`) blocking the north loft bus sightline, positioned the loft seat to frame the final bus over the sloped eave, pulled back and corrected the mug sip tilt toward the viewer, added cancellable `R` view easing with zero drift, and initialized `place.textContent` on load so downstairs saves show `Last Bus Café`.

Verified with `node --check src/*.js`, `git diff --check`, `node --test tests/*.test.mjs` (6 passed), and `python3 -m http.server 8174 --bind 127.0.0.1` + `node tests/browser.cjs` (PASS, zero console/page errors; covered stove refueling, north loft relaxation, window relaxation, active order preservation, mute/HUD restore, season change, pause, and hidden-tab resume). Inspected Chrome captures for window seat/relax/sip/Mugi, loft 18:41/18:48/19:49/19:53/20:28, trail final bus, creek bench, Cedar Ridge, stove embers vs lit log, and café exterior. Saved four captures in [screenshots.html](screenshots.html). Still remaining for release checks: a full 30-minute real-time unattended window session and live Web Audio listening check.


### v2 · 2b

Added `src/home.js` and `home` / kitchen inventory fields in `src/state.js`: winter kotatsu (patterned indigo/crimson quilt, soft underside ember glow, woven basket of mikan oranges, Mugi beside it on the cushion, kotatsu seat prompt), upstairs threshold slippers (`E` toggle persisted across reloads), weather-sensitive back garden laundry line (sways with `weather.wind`, turns damp in rain/snow, dries automatically when clear, `E` hangs or brings in), forgiving 3-step kitchen stations with no timers or burnt meals (cedar side counter for griddle pancakes, curry rice and omurice; tea-bar north corner for whisked matcha; cooked items appear in the pocket notebook pantry strip when stocked), and dedicated upstairs east-wall placement slots (3 shelf ceramic/plant slots with `E` + 3 postcard rail wall slots with `L`, starter owned items ready for milestone 6 collecting). Updated `src/guide.js` bindings and pantry chips.

Fixed during screenshot inspection: moved the upstairs picture rail to the bottom edge of the *Harunoki Pass* postcard so it acts as a ledge instead of crossing the image, raised the matcha liquid and curry fill above the solid cylinder tops so both are clearly visible, and attached the curry pot knob directly to its lid so it hides when simmering. Verified with `node --check src/*.js`, `node --test tests/*.test.mjs` (7 passed, including v1 migration defaults for `home`/kitchen), and `node tests/browser.cjs` (PASS, zero console/page errors; covered winter kotatsu + snow-damp laundry, slippers toggle, shelf/wall `E`/`L` placement + reload persistence, 3-step pancakes cook, and bringing in rain-damp laundry). Saved five captures in [screenshots.html](screenshots.html).


### v2 · 3–6b

- **3 (Audio, vinyl & radio)**: Added pure `src/radio.js` (`buildBulletins`, `RECORD_TRACKS`, schedule predicates) and upgraded `src/audio.js` with `ambienceBus`/`musicBus`/`radioBus`, waterfall roar, kettle hiss, summer cicadas, indoor muffling, café distance fade, lazy-started procedural vinyl loops (`off`/`jazz`/`guitar`, zero duplicate loops), and radio tuning burst. Added the spinning record player by the counter shelves, glowing village radio on the tea bar with persistent subtitled `#radioCaption` (readable muted), and separate Music/Radio/Ambience sliders in Pause (`src/guide.js`, `index.html`).
- **4 (Residents, cat & village life)**: Added `src/residents.js` with rain umbrellas, Sunday-morning fisherman with borrowable rod, autumn maple-trail photographer (`autumn-card` postcard trade), back-step grandparent vegetables (`day % 3`, non-duplicating), morning bus parcels (`kokeshi` or developed film prints), Fumi's morning recipe notes, veranda stray calico cat (`catTrust` 0–3, never decays), village night shutters with lit upstairs windows, and `shop.setBusBusy(naoAtWheel(gs))` so Nao never appears at the counter and wheel simultaneously.
- **5a–5c (Valley extensions)**: Added `src/valley-ext.js` with the wooden creek fishing pier (cast, wait, reel trout, `L` catch-and-release), steaming outdoor onsen terrace overlooking the gorge, seasonally colored rice terraces, roadside honesty stall, old railway and station with glowing vending machine (`canCoffee`), marked `P` scooter parking bays, cedar fork signpost, hidden forest shrine (`shrine-charm`, walking-only path blocking scooter), waterfall with mist and audio zone, mountain lookout, and snowy summit with a south-facing view of Harunoki's glowing café beacon (`playerGroundY` handles ramp elevation cleanly). Expanded the folded map (`viewBox="-40 -122 85 141"`) to 12 stops and verified at `850×500` and `390×844`.
- **6a–6b (Seasons, diary, film & key letter)**: Added `src/seasons-events.js` with spring hanami cloth + bamboo shoots (`hanami-vase`), summer matsuri lanterns + creek fireflies + watermelon/iced coffee + optional flash-gated fireworks, autumn trail mushrooms + stove-roasted sweet potatoes, winter snowman + tracks + hot ramen, upstairs desk diary (`lastBusCafeDiaryV1`), separate photo album (`lastBusCafeAlbumV1`) with 4-frame wall slot picker, disposable film camera (`Shift+K` or Diary button; develops on next morning bus), and Fumi's year-one key letter beneath the till (`day >= 17` or 4 season changes; unlocks `yuzu-dish` and never ends the game). Expanded `DECOR_ITEMS` in `src/home.js` with all unlockable ceramics, postcards, and charms.

Verified with `node --check src/*.js`, `git diff --check`, `node --test tests/*.test.mjs` (9/9 passed), and `node tests/browser.cjs` (PASS, zero page/console errors; covered 1a–6b end to end). Visually inspected Chrome captures across radio captions, stray cat, onsen, station, shrine, waterfall, snowy summit, hanami, matsuri, snowman, `850×500`/`390×844` maps, and key letter. Fixed interaction priority (`stairsUp` tightened and `homeDown`/`evDown` placed ahead of `till`), cleared the onsen deck off the cliff railing, removed duplicate radio toast, widened `#keyLetter` so the `鍵` seal sits clear of the heading, and moved `hanami` out of the left trail rock. Saved six captures in [screenshots.html](screenshots.html). The release checks follow below.

### v2 · Release review

- Ran `node tests/views.cjs --seasons` at noon for the same window, lane and village views across four seasons. Inspected the 12-view grid in Chrome and verified all 58 gallery images loaded. The summer table was floating on the road. Moved it to the west verge with a timber frame, lanterns and a noren. Recaptured with `node tests/views.cjs summer-village matsuri`.
- Ran `node tests/audio.cjs /private/tmp/harunoki-v2-mix.wav` and listened to the test page’s Web Audio output. Heard the room and rain, both record settings, ambience, mute and resume. The 11.5-second capture peaked at 0.058 or less, with a silent mute tail. This checks the digital mix, independent of speaker settings.
- Ran `node tests/release.cjs` in isolated Chrome profiles. Confirmed v1 photos, beds, inventory, favors, puppy basket, scooter, season and settings survive migration and another reload. Simulated failed writes, then retried. Fixed misleading save messages, diary hotkeys, draft loss on quota errors, pinned wall frames and old texture cleanup. Film now records a real image and the next morning’s parcel delivers the print. Each roll holds six exposures. Existing pre-image counters cannot recover a missing photograph.
- Verified summit pin and clear, weather and controls at 850 × 500 and 390 × 844. Made the narrow chart taller and reset the scroll position when switching sheets. The photo and quota test plus the earlier tests passed with `node --test tests/*.test.mjs` and `node tests/browser.cjs`.
- Ran `node tests/trails.cjs` in Chrome. Walked from the railway past the lookout to the summit and back, then checked the onsen, waterfall and shrine seats. Fixed the mountain slope under the player and Mugi, the sky clipping on the north trail, an obstructed shrine view and distant scenery cost. Added stonework, lamps and foam by the falls. The gallery includes the evening views.
- Ran `node tests/year.cjs` with a 30× test clock. Let the first matsuri pass, waited through autumn, winter and spring, then shared watermelon and iced coffee at the next matsuri. Reload preserved the snack and four season changes.
- Ran `node tests/village.cjs` with an accelerated calendar. Left the café closed for a day, opened it for the next day, served a final cup and reloaded. Fumi visits before noon. Nao waits for the bus to stop before starting her walk, goes home after her evening cup and never waves from the bus while visiting. An active brew remains available even if the next bus departs. The back step accepts one thank-you bowl per vegetable basket. Mikan now moves along the red bench as you sit with her. Verified trust, the bowl, and the morning view with Mugi in Chrome. All 63 gallery images loaded.

### v2 · Performance on the test Mac

Ran `node tests/route.cjs` in headless Chrome on Apple M2 Metal at 1152 × 720. Each profile replayed the 10.5-second spring daylight camera sweep three times, then walked, mounted the scooter, rode and parked with keyboard input. Counts include render passes. Heap figures are JavaScript memory after garbage collection, excluding GPU memory.

| Profile | First render | FPS | 95th percentile | Frames over 50 ms | Mean draw calls | Mean triangles | Heap after each trip in MiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Earlier Air baseline | 814 ms | 60 | 16.7 ms | — | 209 | 324,627 | — |
| v2 Air | 606 ms | 60 | 16.7–16.8 ms | 0 | 240 | 331,109 | 24.8 / 24.9 / 25.1 |
| v2 Full | 561 ms | 60 | 16.7 ms | 0 | 245 | 416,713 | 25.1 / 25.2 / 25.3 |

The extra detail costs about 31 calls per frame in Air. Geometry and texture counts stabilized after the second sweep. Startup varied between runs, including 825 ms in Air and 902 ms in Full in an earlier pass. These measurements cover the local route and machine only. Browser tests use temporary profiles and the locally available Playwright Core package. Start the server described above before running them. The clock overrides used for the year and village checks are confined to those test pages.

## Free model integration · 28 December 2026

The Chrome gallery in [screenshots.html](screenshots.html) opens with twelve views of the furnishings. The initial pass kept the existing café layout, village houses, seasons and save format. Village interiors are still proposed in [v3.md](v3.md).

| Creator pack | In the game |
| --- | --- |
| [Kitchen & Cafe](https://reodesuxz.itch.io/low-poly-kitchen-cafe-pack) | Coffee grinder, loft mug and shelf teapot |
| [Cafe Drinks & Pastries](https://reodesuxz.itch.io/low-poly-cafe-drinks-pastries-pack) | Kettle, coffee beans, cookies, sugar, napkins and cheesecake |
| [Japanese Town](https://reodesuxz.itch.io/low-poly-japanese-town-pack) | Drink machines, tea bench, bamboo, ema rack and shrine bell |
| [Sushi & Japan Street](https://reodesuxz.itch.io/low-poly-sushi-japan-street-pack) | Shoji, maneki-neko, soba cart, stools, bicycles, sauce and chopsticks |
| [Japanese Shrine](https://reodesuxz.itch.io/low-poly-japanese-shrine-pack) | Bonsai, parasol, purification basin, guardian statues, fortune slips and stone lantern |

All five are by reodesuxz. The original ZIPs, extracted Blender 4.3 scenes, 144 GLBs, READMEs and individual LICENSE.txt files are in `~/Downloads/Last Bus Cafe - Blender/` outside the served project. The licenses permit commercial game use and modifications. Keep the original packs private. Standalone redistribution, resale and training use are prohibited.

- Used the free itch.io download flow, verified the archives with Python zipfile, inspected the licenses and used the creator's GLBs. Blender is unnecessary for this import.

### BOOTH furniture

Verified the two ZIPs already in Downloads with Python zipfile. Copied and extracted them alongside the five packs above. Both original Blender projects and the unused pieces stay outside the game. Keep the sources private and distribute the furniture only as part of the game.

| Source | Use |
| --- | --- |
| [Little Atelier · Counter and stool](https://booth.pm/ja/items/8923227) | Two adjoining sections under the indigo runner and two stools. Converted the FBXs with their diffuse textures. The build uses a matte finish in place of the unsupported FBX gloss and reflection maps. |
| [sozai-yasan-v · Retro café set](https://booth.pm/ja/items/9433575) | Espresso machine, green booth, round table, tableware, cake cabinet and plant. The extra chair, stool, till and sign duplicate existing furnishings and stay in the source folder. |

Skipped the [farmhouse](https://booth.pm/ja/items/4188667) at the player's request due to size. The [tea room](https://booth.pm/ja/items/8999624) previously returned 404 and is absent.

- Walk up to the round table by the rear shoji. Press **E** to sit, **R** to relax, **F** to sip and **E** to stand. Simple furniture stays in place until the detailed scene loads. Both use the same collision shapes. The plank floor stays matte with soft contact shadows. The loft sign now faces into the room.
- Build on Node 24 with the root dependencies installed. The one-time art tools install used `npm --prefix tools install --prefer-offline --ignore-scripts --no-audit --no-fund`. For a clean checkout use `npm --prefix tools ci`, then `npm --prefix tools run build`. The optional argument after `--` overrides the private source directory. Keep the five itch.io GLB folders named as in `tools/build-furnishings.mjs` and preserve the BOOTH folders `Counter_Stool/Texture` and `cafe-furniture-set-01/glb`.
- The first seven packs supplied 52 placements across four regional files totaling 621,376 bytes. Meshopt geometry and 512 px WebP textures kept the first café file at 286,812 bytes, up from 153,292. Art tools stay out of browser imports. Keep collision shapes in `src/assets.js`, `src/teahouse.js` and `src/game.js` aligned with the placements.
- Chrome checks use disposable saves and Playwright Core. Start a local server and run `GAME_URL=http://127.0.0.1:18973/ node tests/furnishings.cjs` with the corresponding URL. Eight screenshots cover the café, loft, lane, station and shrine. Three action checks cover walking to the booth and sitting, relaxing and standing, getting canned coffee and collecting the shrine charm.
- The local run on port 18973 passed all 11 checks with no reported browser errors. Only cafe.glb was fetched from the four furnishing files while at home. The server closed after the run. Node syntax checks and `git diff --check` passed.

### User-supplied packs · 28 December 2026

Verified all four archives with Python zipfile and compared the café pack against the earlier copy using `cmp`. The files were identical. Kept the original six retro café pieces in place. Extracted the other three archives into `~/Downloads/Last Bus Cafe - Blender/` and normalized the Windows paths in the village kit. All edits use the supplied GLBs. Blender is optional for changing the original models.

| Pack and private source folder | In-game use |
| --- | --- |
| Japanese Tatami Room & Furniture v1.3 by Nyanjirou Workshop · `Washitsu/Models/Individual` | Tatami around the desk and futon, floor chair, chest, tea tray, scroll and fusuma. Walk to the upstairs desk, press **E** for the diary or **L** to sit, **R** to relax and **E** to stand. Seasonal postcards fill empty photo slots. |
| Night Shrine Path v1.0 by geneshokai · `AI94_NightShrine/parts` | A gravel court, torii, sacred rope, paper lanterns, stone guardians, stone path, purification pavilion, cedars, lattice doors, bell and offering box. The original wish racks and bamboo stay. The bench moved to the left of the walkable approach. |
| Japan Stylized Low-Poly 55 · `Japan_Stylized_LowPoly_55/GLB` | Private preview of the machiya shop, soba teahouse, farm cart, rice rack, barrels, garden plantings, stone lantern, onsen screen, noren gate, wash station and tubs. Shopfronts are exterior swaps. |

**Distribution** — The room and shrine licenses allow use inside a finished game. Keep individual models and source files private. The 55-pack README says its distribution license is undecided. Keep `assets/harunoki/local/` out of any public upload, including when copying files outside Git. Git ignores that directory. The game requests both preview files on loopback hosts only. Add `?publicBuild=1` to the local URL to use the original shop shells and bath without preview requests.

**Build** — Ran `HARUNOKI_PREVIEW=1 npm --prefix tools run build` with Node 24. Plain `npm --prefix tools run build` only regenerates the four ordinary regions. It leaves any previous private files on disk. The four GLBs total 855,132 bytes. The café requests 357,508 bytes and the forest shrine requests 261,108. Two optional local chunks add 160,392 bytes around the village and bathhouse. Source ZIPs and art tools stay out of browser imports.

**Verification** — All 18 cases passed in Chrome with `GAME_URL=http://127.0.0.1:18973/ node tests/furnishings.cjs`. The test captured 12 views and checked booth seating, desk diary and seating, onsen rest, station vending, shrine bow and a public-mode shop load without either preview request. Rechecked the bath entrance after reframing. Node syntax checks, the 12 gallery links and `git diff --check` passed. The loopback server was stopped.
