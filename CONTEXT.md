# Last Bus Café · Harunoki Valley

A quiet first-person web game set on a cliff above an imaginary Japanese mountain village. The café sits outside the village. The player can keep it closed, sit by the window with coffee, call the Shiba, or follow the cedar trail downhill. There is no deadline. The visual references inform the layered hills, warm interiors and restrained compass.

## Current café and villagers

Fumi and Nao are original three-dimensional characters. Fumi works behind the window counter in a floral wrap, linen apron, bronze glasses and flower hairpin. Nao drives the first bus and wears an indigo coat, peaked cap, red scarf and fare bag. Both blink, look toward the player and bow. Nao follows the cedar road on foot. The old avatar experiments and the pixel sprites are retired.

The [creator’s gallery for The Watcher’s Retreat](https://arinwald.itch.io/the-watchers-retreat-firewatch-tribute) informed the choice of low amber light, layers of deep green forest and wood that picks up long shadows. The opening illustration, villagers and café are original. The café floor and veranda use diffuse wood with no mirror or specular component. Only the outdoor rain puddle still has a planar reflection.

The tea counter faces the mountain window. The other counter has a brass dripper, handwritten order slip and six vertical menu boards. The room uses timber joinery, shoji, a mountain scroll, tatami, zabuton and an indigo wave motif shared by the tea runner and entrance curtain. The veranda has a bench, paper lanterns and a rice ball sign. The café serves black coffee in the playable loop. Other menu items are scenery.

- Walk up to the window counter and face Fumi. Press F for rotating seasonal remarks (three lines per season, plus a post-service line after Nao is served).
- Open the café with O (inside or on the veranda). Nao takes about 30 seconds to walk up from the bus stop. Closing before she arrives turns her back. Once she arrives, her order stays open until served.
- Face the coffee counter by the menu. Press F to brew and F again after three seconds to serve. Nao bows and thanks you, waits for 14 seconds while the tray clears smoothly, and walks back. If the shop stays open, she sets out again after 25 more seconds at the bus stop.
- Press F near the Shiba to pet it, or near the cliffside overlook, trailhead sign, bus stop timetable, or vermilion torii for quiet landmark moments. The wind-bell paper strip updates with each season (`紅葉`, `雪影`, `花風`, `涼風`).

## Running locally

From the project directory, install locked dependencies with `npm ci` if needed. Run `python3 -m http.server 8174 --bind 127.0.0.1`, then open [the café](http://127.0.0.1:8174/). Stop with Ctrl+C. No bundler is required. The browser needs WebGL 2.

- WASD walks. Click to look with the mouse, drag freely without locking, or use the arrow keys.
- E sits or stands near the table. F sips while seated and handles conversations, service, petting the Shiba, and inspecting landmarks while standing.
- P calls the puppy. M opens the Trail Map tab of the Field Guide; J opens the Seasons calendar tab; `?` opens the Controls tab. Enter or Esc closes an open sheet.
- N reads Fumi’s letter. O opens or closes the café. V mutes or restores procedural sound and foley.
- T cycles golden hour, daylight and blue hour. Golden hour is the default for new saves. H hides or restores the HUD. C advances the season. Each season lasts 12 active minutes with a gradual colour change over the last 45 seconds. The Field Guide and letter pause the clock.

## Project files and assets

- `src/game.js` owns the scene, input, landmark prompts and clock. `src/walk.js` handles movement and Jolt. `src/trail.js`, `src/light.js` and `src/evening.js` cover terrain details, lighting and weather.
- `src/guide.js` owns the Field Guide dialog (Trail Map with 6 clickable stops, compass waypoints, discovery tracking, Seasons calendar with year progress and lighting selector, and Controls sheet), the header season seal/meter, scrolling compass scale, and transient status announcements.
- `src/audio.js` synthesizes Web Audio ambience (valley breeze muffled indoors, blue-hour rain, stove warmth and crackle, occasional wind chimes) and foley (footsteps, door bell, drip/brew, serve chime, whistle, petting, paper rustle, sip, torii bell, season chime) with zero external audio files.
- `src/cafe.js` owns service, cup count persistence, seasonal wind-bell lettering, rotating dialogue, signs, tray and order slip. `src/cast.js` contains the Shiba with cliff/block clearance, veranda height, and petting response. `src/assets.js` loads glTF assets using Three.js, Meshopt and KTX2 support.
- The puppy is from [Quaternius Ultimate Animated Animals](https://quaternius.com/packs/ultimateanimatedanimals.html). Additional [Quaternius nature models](https://quaternius.com/packs/ultimatenature.html), [Kenney furniture](https://kenney.nl/assets/furniture-kit), [Kenney food](https://kenney.nl/assets/food-kit) and [Poly Haven assets](https://polyhaven.com/) are staged locally under CC0. The tea set, round table, potted plant, oil lamp, wood planks and rice ball are now in play. The unused furniture and forest GLBs are stored locally and skipped at startup.
- `src/villagers.js` builds the characters from custom cross sections, painted skin and cloth materials, and joints for walking and bowing. Nao follows a curve sampled along the existing road. `src/teahouse.js` draws the custom signs, joinery, lanterns and textiles. `src/evening.js` moves the printed curtain. Japanese lettering uses the browser’s available Japanese fonts.
- [Screenshots](screenshots.html) is a separate gallery of in-game captures in `screenshots/`.

## Work and checks

- Earlier asset work used npm, curl, glTF Transform and Sharp to prepare local assets. The VRM experiment and sampled human motion were retired. The game no longer requests the human motion data.
- Ran `npm uninstall --ignore-scripts --offline --no-audit --no-fund @pixiv/three-vrm` and checked the source, manifest and lockfile for leftover avatar references.
- Ran `node --check` on cast.js, assets.js, cafe.js and game.js. All passed.
- Ran `node /tmp/harunoki-counter.cjs` with Playwright Core and headless Chrome against the local preview. This temporary harness positioned the camera and advanced time in the browser without changing the shipped clock. Verified the order prompt, brew, serve, cup pickup and cleared counter in blue hour and daylight. No JavaScript errors appeared. That test predates the current cast.

## Latest polish pass

- Wired and styled the complete HUD and Field Guide redesign across `index.html`, `styles/valley.css`, `src/guide.js` and `src/game.js` (season seal and progress meter, scrolling compass tick tape, rotating waypoint needle and arrival auto-clear, announcement banner, 6-stop trail map with forest/paths/fog/discovery tracking, Seasons calendar with instant season and lighting selection, 16-row Controls sheet, `J`/`?`/`V`/`Enter` shortcuts, and smooth loading-screen fade-out).
- Added procedural Web Audio ambience and foley in `audio.js` with persistent mute toggle (`V` and header button) and automatic suspension when the tab is hidden.
- Polished `cafe.js`, `cast.js`, `walk.js` and `game.js`: 3 seasonal remarks per season plus post-service line, seasonal wind-bell paper strip texture, smooth tray pickup animation, persisted `cupsServed` counter, Shiba cliff/block clearance, veranda height fix and petting interaction, quiet landmark prompts (cliffside overlook, trailhead sign, bus timetable, vermilion torii), and defensive Jolt half-extent clamping.
- Ran `node --check` on all 12 JavaScript modules. All passed.
- Ran headless Playwright Core + Chrome (SwiftShader WebGL) verification against `http://127.0.0.1:8174/`, covering HUD elements, map rendering, pinning and clearing waypoints, season/sky switching, controls grid, live waypoint pill, opening the café, whistling, mute toggle, movement/compass updates, Fumi’s note, window seat/sip, and `J`/`?`/`Enter` shortcuts. All checks passed with 0 page/console errors and 0 failed requests (only Chrome’s `ReadPixels` performance warnings during software screenshots). Stopped the local server.
