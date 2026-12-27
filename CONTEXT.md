# Last Bus Café · Harunoki Valley

A quiet first-person web game about living above a small café at the end of a mountain bus route in an imagined Japanese village. You wake upstairs above the café, grow daikon, simmer soup, brew coffee in a three-step ritual, ride a vintage scooter around the valley loop, photograph the ridges, and wander with your puppy.

## Story & current valley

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

- `WASD` walk or ride · Click / drag / Arrows look · `E` unified interact (`F` alias; sips when seated) · `O` quick open/close café · `B` / `Space` scooter bell while riding · `P` whistle for puppy · `K` photograph · `N` Fumi’s note.
- `M` raises the folded bus-route map from the bottom of the view (live player pin, red bus dot, scooter square, road loop, greenhouse, blue footbridge, clickable stops & compass waypoints).
- `J` or the season badge opens the calendar. Seasons advance after 12 minutes of play or on every fourth sleep. The clock pauses in the guide.
- `Tab` opens the pocket notebook (pantry strip, handwritten favors with charcoal SVG sketches, villagers, polaroid gallery) alongside **Seasons** and **Controls**.
- `Esc` opens Pause & Settings (save status, Save now, camera sensitivity, FOV, volume, mute, head bob off by default, New game).
- `T` cycle lighting · `C` advance season · `V` mute/unmute sound · `H` hide/show HUD.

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
- `src/streaming.js`, `src/sim-worker.js` — a worker checks sector distances and nearby window lights. The scenery queue creates up to one batch per frame, prioritizes nearby chunks and releases their instance buffers nine metres beyond the load radius. Roads, tree colliders and building shells stay resident.

## Performance & MacBook Air Mode

- **MacBook Air Mode (`macAirMode: true` by default, toggleable in `Esc` Pause)**: Built specifically for fanless MacBook Air M2 laptops. When active it enables:
  - Direct-to-screen rendering in `src/light.js` (bypasses `HalfFloatType` offscreen buffer, per-frame `generateMipmaps`, 12-tap AO/blur/glow shader, and 10-step volumetric mist loop).
  - Lightweight glossy puddle instead of the planar `Reflector` second scene render in rainy village blue hour.
  - `1024×1024` shadow map (`2048×2048` in Full mode), native canvas antialiasing where supported, low-power GPU preference and a 60 FPS cap. Default DPR caps are 1× in Air mode and 1.5× in Full mode.
  - The scenery queue covers six grass patches, six extra grass layers for Full mode, six outlying groves and five sets of roof tiles. The closest café trees are always present. Deterministic seeds keep plants in place when revisiting a patch.
  - GPU vertex-shader rain/snow in `src/evening.js` (zero CPU loop or buffer uploads, draw range capped at `900` streaks in MacBook Air Mode) and half-rate (~12.5 Hz) noren cloth/normal updates.
  - Static architectural parts share instanced batches. Three light slots in Air mode and nine in Full mode keep the number of lights stable when moving across the valley, avoiding shader recompiles at sector boundaries.
  - Freezes 3D redraws while dialogs or the settled intro screen are open (single redraw on season/lighting changes), and drops CSS `backdrop-filter: blur()` via `body.macAir`.
- **Always-on optimizations**: `visibilitychange` cancels `requestAnimationFrame` and suspends audio/physics, decoupled **25 Hz** fixed-timestep simulation with visual interpolation, `src/sim-worker.js` Web Worker sector and light spill calculations, deferred lazy-loading for downstairs `lantern` and `rice-ball` GLBs (KTX2/Basis transcoder active), reusable object pooling / scratch vectors, and dirty-gated Field Guide DOM sync.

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
