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
- `M` raises the folded bus-route map into the lower half of the view (live player pin, red bus dot, scooter square, road loop, greenhouse, blue footbridge, clickable stops & compass waypoints).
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
- `src/streaming.js`, `src/sim-worker.js` — proximity-based sector visibility and `PointLight` streaming with hysteresis, reusable object pooling, and a dedicated Web Worker offloading sector proximity, nearest window spill, and procedural terrain height chunk sampling.

## Performance & MacBook Air Mode

- **MacBook Air Mode (`macAirMode: true` by default, toggleable in `Esc` Pause)**: Built specifically for fanless MacBook Air M2 laptops. When active it enables:
  - Direct-to-screen rendering in `src/light.js` (bypasses `HalfFloatType` offscreen buffer, per-frame `generateMipmaps`, 12-tap AO/blur/glow shader, and 10-step volumetric mist loop).
  - Lightweight glossy puddle instead of the planar `Reflector` second scene render in rainy village blue hour.
  - `1024×1024` shadow map (`2048×2048` in Full mode), `antialias: false` + `powerPreference: 'low-power'`, and **30 FPS / 1.0× DPR** defaults (`60 FPS / 1.5×` in Full mode).
  - Chunked **~3,500-tuft** wide-blade grass LOD (`3` frustum-culled trail chunks, switching instantaneously with the full ~17,200-tuft chunks in Full mode).
  - GPU vertex-shader rain/snow in `src/evening.js` (zero CPU loop or buffer uploads, draw range capped at `900` streaks in MacBook Air Mode) and half-rate (~12.5 Hz) noren cloth/normal updates.
  - Prunes 3 redundant overhead café lantern `PointLight`s while keeping `readingLight`, `porchLight`, `embers`, `upLight`, and `stairGlow` warm.
  - Freezes 3D redraws while dialogs or the settled intro screen are open (single redraw on season/lighting changes), and drops CSS `backdrop-filter: blur()` via `body.macAir`.
- **Always-on optimizations**: `visibilitychange` cancels `requestAnimationFrame` and suspends audio/physics, decoupled **25 Hz** fixed-timestep simulation with visual interpolation, `src/sim-worker.js` Web Worker sector/chunk/spill offload, deferred lazy-loading for downstairs `plant`, `lantern`, and `rice-ball` GLBs (KTX2/Basis transcoder active), reusable object pooling / scratch vectors, and dirty-gated Field Guide DOM sync.

## Latest verification

- All 14 modules in `src/` pass `node --check`.
- Verified live in headless Chrome (SwiftShader WebGL) across the opening upstairs intro, lower-half folded bus-route map, pocket notebook with live polaroid photo capture, Pause & Settings (head bob default off, live save status), kitchen garden daikon harvest, bus turnaround & favor board, blue footbridge & bathhouse with Jun, hillside greenhouse & Emi, Cedar Ridge overlook sightline, scooter mounting & bell, and `↓ Go downstairs` button visibility. Zero page errors, console errors, or failed HTTP requests during checks.
- Fixed after screenshot review: restored missing `let sip = 0` declaration, flipped front porch eave angle so it slopes downward outside the upstairs north window, enlarged lower-half bus-route map cap so the full loop & legend fit, moved two cedar trees out of the kitchen garden edge, refined terrain `bands` near `x = 19` to eliminate the hillside kink at the greenhouse, shifted the speedometer readout below the pivot dot, added prominent glowing descending stairs + auto-descend + `↓ Go downstairs` button upstairs, and toggled `stairsBtn.hidden` synchronously inside `goFloor()`.
- Background preview server was stopped before the final edits; ports `8174` and `8175` are clear.
