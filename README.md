# janiheikkinen.com

Personal portfolio and dashboard site built with Angular 22, Tailwind CSS 4, and TypeScript.

Live site: [janiheikkinen.com](https://janiheikkinen.com).

## Getting Started

Use **Node.js 26**, matching the GitHub Actions workflows, and npm. The `packageManager` field in [package.json](package.json) records the project's npm version.

```bash
git clone https://github.com/Janimeister/janiheikkinen.com.git
cd janiheikkinen.com
npm ci
npm start
```

Open `http://localhost:4200/`. The development server automatically uses [proxy.conf.mjs](proxy.conf.mjs) for electricity and departures API requests. Electricity needs no key. Departures need a free [Digitransit subscription key](https://portal-api.digitransit.fi) in `DIGITRANSIT_SUBSCRIPTION_KEY` (`DIGITRANSIT_SUBSCRIPTION_KEY=… npm start`); without one the departures page shows its error card, and the tests mock the API either way.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Angular 22](https://angular.dev) (standalone components, signals, Signal Forms) |
| Language | [TypeScript 6](https://www.typescriptlang.org) |
| Build tool | [Vite](https://vite.dev) via `@angular/build` |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) via `@tailwindcss/postcss` — neo-brutalist design system, see [docs/design-system.md](docs/design-system.md) |
| Routing | Angular Router with lazy-loaded page components, in English at the root and Finnish under `/fi` |
| Rendering | Every page prerendered to static HTML at build time with `@angular/ssr`, then hydrated in the browser |
| Data fetching | Angular `httpResource()` and `HttpClient` APIs |
| E2E testing | [Playwright](https://playwright.dev) |
| Accessibility testing | [axe-core/playwright](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright) |
| Unit testing | [Vitest](https://vitest.dev) through Angular's native `@angular/build:unit-test` builder |

## Architecture

```
src/app/
├── pages/                   # Routed page components
│   ├── home.component.ts        # Landing page
│   ├── weather.component.ts     # Weather data (Open-Meteo API)
│   ├── electricity.component.ts # Electricity prices (api.porssisahko.net)
│   ├── trams.component.ts       # ASCII map of Helsinki's tram network
│   ├── departures.component.ts  # Live departures from any HSL stop (Digitransit)
│   ├── github.component.ts      # GitHub activity (GitHub REST API)
│   ├── ascii.component.ts       # Procedural ASCII art generator
│   ├── chat.component.ts        # AI chat with a model that runs in the browser
│   ├── packet-panic.component.ts    # Packet Panic game
│   ├── ascii-abyss.component.ts    # ASCII Abyss game
│   ├── orbital.component.ts     # Satellite flight game
│   ├── evolution.component.ts   # Pixel meadow survival game
│   ├── spora.component.ts       # Daily Helsinki tram game
│   ├── snake.component.ts       # Classic Snake game
│   ├── pet.component.ts         # Virtual pet simulator
│   ├── sorting.component.ts     # Sorting algorithms visualizer
│   ├── searching.component.ts   # Search algorithms visualizer
│   ├── pathfinding.component.ts # Weighted grid pathfinding visualizer
│   ├── third-party-notices.component.ts # Third-party license notices
│   └── not-found.component.ts   # Page shown for unknown addresses
├── components/
│   ├── hero/                # Hero section with typing effect and deco shapes
│   ├── navbar/              # Compact header and Explore dialog
│   ├── language-toggle/     # EN/FI language switcher
│   ├── footer/              # Site footer
│   ├── shared/              # PageHeaderComponent, GlowCardComponent, FloatingOrbComponent, DataStatusComponent
│   └── cookie-notice/       # Privacy note (storage and third-party services)
├── navigation/              # Page registry, search, page cards, titles, meta tags, hreflang links, scroll and focus on page changes
├── sorting/                  # Sorting algorithms, metadata and event generators
├── searching/                # Search algorithms and event generators
├── pathfinding/              # Weighted grid algorithms and event generators
├── packet-panic/               # Packet Panic simulation
├── ascii-abyss/               # ASCII Abyss simulation
├── orbital/                  # Flight model, missions and canvas chart
├── evolution/                # Inheritance, foraging, seasons and pixel art renderer
├── spora/                    # Timetable simulation, replay format and SVG network
├── trams/                    # Tram map grid, ASCII rasteriser, MQTT client, HFP parsing and live feed
│   └── components/           # The tram page's parts: controls, toolbar, map canvas, details, legend
├── departures/               # Digitransit GraphQL queries, response parsing and recent stops
│   └── components/           # The departures page's parts: stop search and departure board
├── ascii/                    # The ASCII art generators
├── chat/                     # The chat's model worker, engine and model storage
│   └── components/           # The chat page's parts: model card and conversation
├── electricity/              # Cheapest-run search, the "Best time to run" planner and the chart's scale
├── visualization/            # Shared playback, metadata types and category nav
├── i18n/                    # Signal-based runtime translations and language URLs
│   └── pages/               # Each page's own copy, one file per page and language
├── platform.ts              # Browser-only helpers for prerendered pages
├── storage.ts               # localStorage that never throws, even when the browser blocks it
├── live-data.ts             # Keeps an open tab's API data fresh, and on screen when a refresh fails
├── early-input.ts           # Keeps what is typed before the app has started
├── app.routes.ts            # Route definitions, once per language
├── app.routes.server.ts     # Which routes the build prerenders (all of them)
├── app.config.ts            # Application configuration
└── app.config.server.ts     # Additions for prerendering
```

Theme tokens and animation keyframes are centralized in `src/styles.css`. The visual language ("Paper & Ink" neo-brutalism — cream background, 2px ink borders, hard offset shadows, flat pop-color fills) is documented in [docs/design-system.md](docs/design-system.md).

## Explore Navigation

The compact header keeps the home logo, current page, language toggle and **Explore** button visible. Explore opens a searchable, grouped page launcher; on mobile it fills the screen. `Ctrl+K` / `Cmd+K` opens or closes it, and Escape dismisses it. The dialog contains keyboard focus, restores focus when dismissed and prevents background scrolling. Typing part of a page's name suggests matching pages right under the search field, best match first with the typed part underlined: names that start with it, then names with a word that does, then names that contain it, then pages found by description, category or keyword. Accents are optional (`saa` finds *Sää*). The arrow keys move through the suggestions and Enter opens one, while focus stays in the search field (an ARIA combobox). **Surprise me** opens a different experiment or game.

The homepage displays the same page cards below the introduction. Add a page to `src/app/navigation/page-registry.ts` with its lazy component loader, category and translation keys. That single entry supplies the route in both languages, the launcher entry, the homepage card, the prerendered HTML files and the sitemap entries. The copy the launcher and browser tab need (heading, description, keywords, meta description) goes in `src/app/i18n/translations.ts` and `translations.fi.ts`; the rest of the page's copy goes in `src/app/i18n/pages/` (see [Language Support](#language-support)). Third-party notices remain a footer destination.

Navigation behavior and dialog accessibility are covered in `e2e/navigation.spec.ts`; registry/search behavior and component state also have unit tests.

## Algorithms Visualizer

The **Sorting**, **Searching**, and **Pathfinding** routes share one playback controller for event timing, speed changes, pause/resume, single stepping, reset, and cancellation. Algorithm generators produce typed events; page components apply those events to visualization state. Each algorithm's name, description, category, complexity, requirements, and relevant characteristics live beside its generator in a catalog.

- Sorting supports Bubble, Insertion, Merge, and Quick Sort with up to 80 values. Its complexity metadata describes the standard algorithm and excludes the extra state used to animate it.
- Searching compares Linear and Binary Search over 5–80 ordered distinct values. The target can be typed, picked from the data, or set to a value that is absent.
- Pathfinding compares BFS, Dijkstra, and A* on a 10 × 12 grid. Users can move endpoints and edit walls or terrain costs; tile entry costs are 1, 3, or 8. Diagonal movement is disabled. BFS minimizes moves and ignores weights, while Dijkstra and A* minimize total terrain cost.

The elapsed counters show visualization playback time, including the chosen delay. They are not computational benchmarks. Pure algorithm correctness tests live alongside each algorithm catalog; page behavior and representative browser flows are covered by component and Playwright tests.

See [docs/algorithms-visualizer.md](docs/algorithms-visualizer.md) for event and cost-model details.

## Language Support

The app supports English and Finnish through a small runtime i18n layer in `src/app/i18n/`. Each language has its own address for every page: English at the root (`/weather`), Finnish under `/fi` (`/fi/weather`). The address decides the language, so a page can be shared, bookmarked and indexed in either one, and each page links to its twin with `hreflang`. The EN/FI control in the navbar is a pair of links to the current page in each language, keeping its query string.

- **Links** inside the app are written with `LanguageService.path('/weather')`, which keeps a Finnish visitor under `/fi`.
- **Remembering the choice:** clicking the control stores the language in `localStorage` under `app-language`. A small inline script in `index.html` sends a visitor who chose Finnish from an English address to the same page under `/fi`, before anything is drawn. Following a link to `/fi/...` does not change the stored choice.
- **Loading:** the copy every page needs (navigation, launcher, page headings, meta descriptions) is in `translations.ts` and ships in the main bundle. Each page's own copy lives in `src/app/i18n/pages/{page}.en.ts`, which travels with that page's lazy chunk, and `{page}.fi.ts`, which the route fetches with the shared Finnish copy before the page is shown. An English visit never downloads Finnish, and no visit downloads the copy of pages it doesn't open.
- The browser tab title, meta description, canonical link and `<html lang>` follow the address.

Static UI copy is translated in the app. External content such as GitHub repository descriptions, cat facts, and third-party notice file contents is shown as returned by its source.

## Prerendering

`npm run build` writes every page, in both languages, to its own HTML file (`@angular/ssr` with `outputMode: "static"`), so the content is there before any JavaScript runs and for crawlers and link previews. The browser then hydrates that HTML instead of redrawing it.

- **No API is called at build time.** Pages request data only in the browser (`injectIsBrowser()` in `src/app/platform.ts`), and the HTML holds their loading placeholders. A build never depends on a third-party service and never publishes stale data.
- **Browser-only state waits for the browser.** Stored settings (the virtual pet, the tram view) are read after the first render, so a returning visitor never sees the default state flash by first. The privacy note is in every page's HTML, hidden unless the script in `src/index.html` finds it hasn't been dismissed, so it is in place from the first paint and nothing below it moves when the app starts. Random starting data (the visualizers' numbers) is handed from the prerendered page to the app, which starts from what is already on screen.
- **Early input is kept.** Clicks made before the app has started are replayed by Angular; text typed and options picked in that time are restored by `src/app/early-input.ts`.
- **Layout for GitHub Pages.** `scripts/prerender-routes.mjs` (npm's `postbuild`) turns `weather/index.html` into `weather.html`, which Pages serves at `/weather` without a redirect, turns the prerendered `/404` page into `404.html`, and writes `sitemap.xml` with each page's `hreflang` alternates. `scripts/serve-pages.mjs` serves the result the way Pages does, for `npm run test:production`.
- `ng serve` renders pages on request the same way, so the e2e tests exercise hydration too (`e2e/prerender.spec.ts`).

## External APIs

| Page | API | Notes |
|---|---|---|
| Weather | [Open-Meteo](https://open-meteo.com) | Free, no key required |
| Electricity | [api.porssisahko.net](https://api.porssisahko.net) | Dev: proxied via `proxy.conf.mjs`; Prod: routed through a Cloudflare Worker (`porssisahko-proxy.janimeister.workers.dev`) |
| Departures | [Digitransit routing API](https://digitransit.fi/en/developers/apis/1-routing-api/) (HSL, GraphQL) | Needs a subscription key. Dev: proxied via `proxy.conf.mjs` with `DIGITRANSIT_SUBSCRIPTION_KEY`; Prod: the Cloudflare Worker in [workers/digitransit-proxy](workers/digitransit-proxy) adds the key |
| GitHub | [GitHub REST API](https://docs.github.com/en/rest) | Unauthenticated — 60 req/hr |
| Home | [Cat Facts](https://catfact.ninja) | Random cat fact in the hero section |
| Trams | [HSL GTFS](https://www.hsl.fi/en/hsl/open-data) and [OpenStreetMap](https://www.openstreetmap.org) | Build time only, via `scripts/build-tram-map.mjs`; the page reads the committed `public/data/helsinki-trams.json` |
| Chat | [Hugging Face](https://huggingface.co/onnx-community/gemma-3-270m-it-ONNX) | Model files only, downloaded by the browser when the visitor asks; no key |
| Trams (live) | [HSL High-frequency positioning](https://github.com/HSLdevcom/digitransit-site/blob/master/src/pages/en/developers/apis/5-realtime-api/vehicle-positions/high-frequency-positioning/index.md) | MQTT over WebSocket, `wss://mqtt.hsl.fi`, no key; the browser connects directly |

## Electricity: Best Time to Run

The electricity page has a **Best time to run** card. Pick a dishwasher, washing machine, sauna or EV charging preset (or set your own run time in 15-minute steps up to 12 h and the energy per run), optionally a **ready by** time, and it finds the cheapest start among the prices published so far.

- `src/app/electricity/cheapest-run.ts` tries starting now and at every later slot boundary, and averages the price over the run weighted by the minutes spent in each 15-minute slot. Runs that cross a gap in the data, go past the last known price or end after the ready-by time are skipped; ties go to the earliest start.
- The card shows the start and finish, the delay to set on a machine's delay-start timer, the average price, and the cost then, if started now and the saving for the given energy. It assumes the appliance draws power evenly. The chosen window is marked under the price chart.
- The settings are kept in `localStorage` (`electricity-run`) once changed.

## Departures Page

The `/departures` page is a departure board for any HSL stop or station.

- **Search.** Type at least three characters of a stop's name or its code (`H1234`). Results list stations (which group a metro or train station's platforms) first, then stops, with their lines. Five busy places are offered as starting points, searched by name so no stop id goes stale.
- **Board.** The next 12 departures from the Digitransit routing API (`stoptimesWithoutPatterns`, cancellations included, drop-off-only calls left out), shown like HSL's own displays: `now`, minutes up to 10, then the clock time. Real-time estimates are marked with a dot, delays of a minute or more get a `+N min` tag, cancellations are struck through, and stations show the platform. Trams wear their line's colour from the tram map.
- **Refresh.** The board reloads every 30 seconds while the tab is visible, at once when it becomes visible again after that, and on **Refresh**. Countdowns tick every 10 seconds between loads.
- **Addresses and recents.** The chosen stop is in the address (`?stop=HSL:1130446` or `?station=HSL:1000202`), so boards can be bookmarked and shared. The last five stops are kept in `localStorage` (`departures-recent`); without a stop in the address the page opens the most recent one.
- **API key.** Digitransit needs a subscription key, which must not ship in the browser bundle. [workers/digitransit-proxy/worker.js](workers/digitransit-proxy/worker.js) adds it on Cloudflare, forwards only the page's three GraphQL queries (`Search`, `StopDepartures`, `StationDepartures`), matched word for word with their variables checked (`allowedRequest()` in `src/app/departures/digitransit.ts`), from this site's origins (and localhost), and refuses bodies over 4 KB. Data © Digitransit, CC BY 4.0.

## Tram Map Page

The `/trams` page draws Helsinki's tram network and its trams live in ASCII, following [docs/tram-tracker-plan.md](docs/tram-tracker-plan.md). All four milestones are done: the static map, live trams, interaction (line filters, selection details, pause) and polish (smooth mode, trails, remembered views, phone tuning).

- **Grid.** One character is 0.001° × 0.001° (about 55 m × 111 m in Helsinki), which matches a monospace cell's 1 : 2 shape, so there is no projection. The views are *City centre* (140 × 67), *Whole network* (0.0015° cells, 128 × 48) and *Compact* (60 × 40, the default on narrow screens, which scrolls sideways). The font size is fitted to the card from a measured character width.
- **Layers.** Parks (`,`), sea and lakes (`~`), tracks filled with each line's colour (ink where several lines share a track, `+` where lines cross), stops (`o`) and district labels placed on free cells. Pure ASCII is the default because the web font's subsets have no box-drawing glyphs; the **Unicode** toggle switches to `─ │ ╱ ╲ ┼`.
- **Live trams.** `src/app/trams/mqtt-lite.ts` is a small MQTT 3.1.1 client over WebSocket (CONNECT, SUBSCRIBE, QoS 0 PUBLISH, pings), so there's no MQTT dependency. The page subscribes only to HFP geohash levels 0–3, which fire when a tram enters another 0.001° cell, i.e. another character, cutting traffic about 14× compared with every position. The broker delivers every position four times, so messages are deduplicated on vehicle and timestamp; Raide-Jokeri (line 15), missing positions and trams outside the map are dropped. `TramFeedService` reconnects with backoff (1 s → 30 s), disconnects while the tab is hidden or the browser is offline, dims trams after 3 minutes without an update and drops them after 6. Trams are drawn on a second, transparent `<pre>` over the static map: the line number on ink in the line's colour, grey for depot runs and quiet trams, `*` where labels would overlap or touch.
- **Lines and details.** Line chips follow chosen lines only, each with its own MQTT subscription (plus the variant route ids seen so far); depot runs can be hidden. Every tram on the map is an invisible button over its label, grouped by line in a `<nav>` that doubles as the accessible list of trams (one Tab stop, arrow keys between trams). Selecting one shows its headsign, speed, schedule, doors, next stop and last update. **Pause** disconnects until resumed.
- **Motion.** **Smooth** subscribes to every position (about once a second per tram, ~15× the data), glides trams from one fix to the next and makes them go grey after 15 s and disappear after 60 s without an update. **Trails** dot the last 8 cells each tram passed, in its line's colour, snapped to its track. With `prefers-reduced-motion`, trails start off and smooth mode doesn't glide.
- **Remembered views.** The view, character set, smooth mode and trails are kept in `localStorage` (`trams-view`), so the page opens the way it was left; without storage it falls back to the defaults.
- **Phones.** Narrow screens open on the *Compact* view, the controls are smaller and wrap in groups, trams have larger tap areas on touch screens, and selecting a tram scrolls its details into view.
- **Full screen.** The **Full screen** button opens the map over the whole viewport (and the browser's own full screen where the Fullscreen API exists; iPhone Safari gets the overlay only). The map starts fitted to the screen, `−`/`+` zoom it, and it pans by scrolling. **Exit full screen**, `Esc` or leaving the browser's full screen closes it.
- **Map data.** `node scripts/build-tram-map.mjs` downloads the HSL GTFS feed (tram routes are `route_type` 0, which leaves out line 15; `stop_times.txt` is never unzipped), keeps the busiest shape per line plus any branches the other shapes add, and fetches coastline, lakes, parks and place names from Overpass with retries across mirrors. If Overpass is down it falls back to the osmdata.openstreetmap.de land polygons (sea only). Geometry is simplified to 10 m and rounded to 5 decimals. Downloads are cached in `.cache/tram-map/`; use `--refresh` to fetch again. Set `NODE_USE_ENV_PROXY=1` behind a proxy. Re-run it when the network changes, and commit the JSON.

## Local AI Chat Page

The `/chat` page is a chat with [Gemma 3 270M](https://huggingface.co/onnx-community/gemma-3-270m-it-ONNX), a small language model that runs in the visitor's browser with [Transformers.js](https://huggingface.co/docs/transformers.js) on WebGPU. There is no server: what is typed never leaves the device.

- **Download on request.** Nothing is fetched until the visitor presses **Download model**. The browser then gets the model from Hugging Face, pinned to one revision (`MODEL_REVISION` in `src/app/chat/model.ts`): about 293 MB (`q4f16`) on GPUs with 16-bit floats (`shader-f16`), about 344 MB (`q4`) on the rest. The card shows the progress and the download can be cancelled.
- **Storage and deletion.** Transformers.js keeps the files in Cache Storage (`transformers-cache`). The card reads that cache to say what is on the device and how much space it takes (`src/app/chat/model-storage.ts`); **Delete model** ends the worker and deletes the cache. On a later visit a stored model only needs **Start the model**, and no connection: the worker fixes the revision in the address of every file (`env.remotePathTemplate`), because the library's own checks before loading ignore the `revision` option and would ask Hugging Face about `main`. Only weights of the current revision count as the model being on the device; files left by an earlier `MODEL_REVISION` are removed when the page opens.
- **Worker.** The model runs in a Web Worker (`src/app/chat/chat.worker.ts`), so the page stays responsive, and the library (about 550 kB) loads only when the model is started. Ending the worker is what frees the model's memory: cancelling, deleting and leaving the page all do it. The page and the worker talk through the messages in `src/app/chat/protocol.ts`; `ChatEngine` (`src/app/chat/chat-engine.ts`) holds the state.
- **Runtime files.** The ONNX Runtime WebAssembly files are copied from `node_modules/onnxruntime-web` to `/ort/` at build time (`assets` in `angular.json`) and served by this site, so Hugging Face is the only third party involved. Their names are in `src/app/chat/runtime.ts`; the production smoke test asks for both, since a copy that matches nothing would not fail the build.
- **Conversation.** Answers stream in word by word and can be stopped. The model is shown only the last few messages (`contextWindow()`), there is no system prompt, and the conversation lives in memory until the page is left. A question whose answer never got a word (stopped at once, or failed) stays on the page but is left out of what the model sees, because Gemma's chat format refuses two messages in a row from the same side. A model that fails in the middle of an answer is ended and has to be started again; the conversation carries on with it.
- **Requirements.** WebGPU: recent Chrome, Edge and Safari. Other browsers get a message instead of the download button. GitHub Pages can't send the headers multi-threaded WebAssembly needs, so there is no CPU fallback.
- **Tests.** The e2e tests replace WebGPU and the worker with a stand-in (`e2e/chat-model.ts`) that speaks the same protocol and writes to the real Cache Storage, so they never download the model.

## ASCII Art Page

The `/ascii` page procedurally generates ASCII art using eight algorithms:

- **Plasma** — multiple layered sine/cos components, including horizontal, vertical, diagonal, and radial terms, are combined and normalised to `[0, 1]`, producing organic flowing colour-field patterns. Scale and phase are seeded randomly for unique results every generation.
- **Mandelbrot** — classic Mandelbrot set iteration with smooth (continuous) colouring via escape-time logarithmic normalisation. One of six hand-picked interesting regions is chosen randomly per generation, each with a preset zoom level.
- **Wave Interference** — three to five point wave sources are placed at random positions, each emitting circular sine waves with their own wavelength and phase. The superposition of all waves is normalised to `[0, 1]`, creating moiré-style interference patterns.
- **Spiral Galaxy** — logarithmic spiral arms (2–4 arms, seeded tightness and rotation) rendered with a Gaussian arm-width kernel, a bright Gaussian galactic-centre blob, and sparse hash-noise star field.
- **Terrain** — layered-sine heightmap for foreground and background mountain ridges, hash-noise star/tree placement, a circular moon, and a sinusoidal water surface at the bottom.
- **Coral Bloom** — lightweight reaction-diffusion approximation: random activator blobs seed a scalar field, which is then iterated through a box-blur → logistic-growth / feed-kill → clamp loop to grow organic coral / lichen structures.
- **Wind Lines** — a vector flow field built from layered trigonometric functions, then sampled by tracing hundreds of short streamlines through it. Sparse cells show directional characters (`-`, `|`, `/`, `\`); dense cells use the luminance ramp.
- **Island Contours** — a height field shaped with three radial quadratic/parabolic falloff island bumps plus layered sine noise, rendered as a topographic map: contour lines are detected by comparing each cell's elevation band against its neighbours, and each band is drawn with an elevation-appropriate character.

Characters reveal via a smooth radial wave animation from centre outward. Each generation uses a random seed for unique results.

## ASCII Abyss

Open `/ascii-abyss` or `/fi/ascii-abyss` under **Play**. Guide `@` through three floors. Find `k` on each floor and step on `>` to descend or escape. Pick up `$` for gold and `+` to heal. Arrow keys, WASD and the on-screen pad move one tile. Bumping into a wall takes no turn.

Shadows (`S`) within seven walking steps follow the shortest path every second move. Contact costs one health and disperses the shadow. Press **F** or tap the lantern to freeze shadows and pass through them safely for six steps, once per floor.

The first dungeon uses seed 13. **New dungeon** generates another layout. **Retry this dungeon** replays the same three floors. Runs stay in memory and reloads return to the starting dungeon.

## Packet Panic

Open `/packet-panic` or `/fi/packet-panic` under **Play**. Wire each numbered source to A, B or C, then send a burst. Deliver at least 95% of the traffic across a stage. You can step through the bursts or use **Auto-send** for a four-second countdown. Opening Explore or leaving the tab pauses the countdown.

Router capacity is 2, 3 or 4 packets per burst, with delays of 1, 2 or 3 respectively. Overflow waits behind a failed or busy router and adds two delay units per burst. Packets expire above four units. The next burst and outage are visible in advance. The final burst includes one last attempt to deliver queued packets. The browser stores only the best winning scores for the three stages (`packet-panic-best`). All traffic is simulated locally.

## Orbital

Open `/orbital` or `/fi/orbital` under **Play**. Launch a satellite through the numbered rings in order and reach the station within 14 seconds. All six missions are available from the start.

- Drag on the chart to set angle and speed. Fine-tune with the sliders, arrow keys or step buttons. The dotted path covers two seconds by default. **Preview full path** predicts the result, and **Adjust launch** keeps the previous flight visible for comparison.
- A successful flight earns three stars at or below the mission’s target launch speed, two within 25 units above it and one at higher speeds. Only the best ratings are saved in the browser (`orbital-stars`). You can play with storage disabled.

The preview and animation share one trajectory computed at 120 steps per second with velocity Verlet integration. Planets stay fixed and moons follow circular orbits. Both pull the satellite with inverse-square gravity in game units. Each retry starts at the same moon phase.

## Evolution.exe

Open `/evolution` or `/fi/evolution` under **Play**. Guide Pip, Fin and Bud through eight generations. The goal is to finish winter with at least 20 offspring from at least two families.

- Before each generation, boost one family’s speed, sight or stamina. Speed and sight improve foraging at an energy cost. Stamina slows energy loss.
- Berries ripen at the start and again after three and seven seconds. Place three extra berries by tapping the meadow or use a family button to place one by its weakest member. You can pause, switch between 1× and 3× playback, or simulate the remaining time immediately.
- Each surviving creature has one child per two berries eaten, up to two children. Children inherit their parent’s traits and have a 50% chance of a one-point mutation, bounded to 1–6. The meadow holds 36 creatures. The population chart starts with the 15 founders and adds a column after each generation.

The game starts in world 42. **New world** changes the seed. **Retry this world** reuses the seed so you can test different decisions. The simulation runs at 30 fixed steps per second and the canvas renders independently. Only the largest winning population is saved in browser storage (`evolution-best`). Reloading starts a fresh game.

## SPORA

Open `/spora` or `/fi/spora` to play a daily Helsinki tram challenge. Tap a green stop or use the arrow keys to depart. Choose a turn while moving to queue it. Press **P** to pause or resume. The optional bell sounds when passengers reach home.

Each 60-second loop starts with the same crowds. Drive a new tram alongside your earlier runs and maximize the number of people home in one minute. Each tram takes up to eight passengers closer to their destinations. Riders can transfer at any stop. The earlier trams reserve their tracks, so a conflicting turn waits until the track is free. **Skip to end** simulates the remaining time with the current orders. Rewinding a loop erases that route and all later ones after confirmation.

The Helsinki calendar date determines the crowd and the event at 30 seconds. The nine-stop schematic uses simulated demand and needs no live transit feed or API key. The simulation advances at 20 ticks per second. A replay stores the date, departure ticks and next stops in the URL fragment. Opening a replay leaves the viewer’s save untouched. The browser remembers completed daily routes (`spora-daily`) and the best daily score (`spora-best`) when storage is available.

## Snake Game Page

The `/snake` page is a classic Snake game rendered on an HTML5 canvas, built with Angular signals and `requestAnimationFrame` for smooth gameplay.

**Controls:**
- **Desktop:** Arrow keys or WASD to steer, Space/P to pause, Enter to start/restart.
- **Mobile:** Swipe on the canvas to change direction, or use the on-screen D-pad buttons (shown only on small screens).

**Features:**
- Progressive speed increase as the score grows (5 speed levels).
- Persistent high score stored in `localStorage`.
- Pauses by itself when the tab is hidden. Keys pressed on links, buttons and text fields keep their usual meaning.
- Fixed-size canvas for consistent gameplay and rendering.
- Touch-optimised — `touch-none` canvas prevents scroll interference, dedicated D-pad for precise control on mobile.

## Virtual Pet Page

The `/pet` page is a virtual pet simulator. Each run starts with a mystery egg that hatches into one of eight randomly-assigned species (kitten, puppy, dragonling, alien, fox, bunny, chick, axolotl), each with its own personality and colour accent.

**Care mechanics:**
- Four core stats — **Hunger**, **Happiness**, **Energy**, **Cleanliness** — plus overall **Health**.
- All four core stats decay over real time (including while the tab is closed, capped at 8 hours of offline decay).
- Five care actions: **Feed**, **Play**, **Clean**, **Sleep/Wake**, and **Give Medicine**.
- Pets progress through life stages — Baby → Child → Teen → Adult — based on real-time age, with the displayed sprite changing accordingly.
- Health passively recovers when the pet is well cared for, and drops when core stats stay at zero. If Health reaches 0, the pet passes away and a new egg must be hatched.

**Randomness:**
- Which species hatches from each egg is random.
- While awake, the pet may trigger random events (surprise snacks, new friends, sneezes, burst of energy, …) that nudge stats in either direction. Events appear in the on-screen log.

**Persistence:**
- Pet state (species, name, age, stats) is stored in `localStorage` so your pet keeps growing across visits.

## Commands

### Development server

Start the dev server with the proxy configuration (required for the Electricity and Departures APIs; Departures also need `DIGITRANSIT_SUBSCRIPTION_KEY`):

```bash
npx ng serve --port 4200
```

Open `http://localhost:4200/` in your browser. The app reloads automatically on file changes.

### Production build

```bash
npx ng build
```

Production browser assets are written to `dist/janiheikkinen-com/browser/`. A local production build uses the Worker URL in [src/environments/environment.prod.ts](src/environments/environment.prod.ts).

### Watch mode (development build)

```bash
npm run watch
```

### Unit tests

Unit tests use Vitest through Angular's native zoneless test builder:

```bash
npm test
```

To run in watch mode during development:

```bash
npm run test:watch
```

Specs sit next to the code they test. Data shaping and game rules live in plain modules (for example `src/app/weather/forecast.ts`, `src/app/snake/snake-game.ts`) so they can be tested without rendering a page.

To see which files no unit test touches, run:

```bash
npm run test:coverage
```

It prints the files that aren't fully covered and writes an HTML report to `coverage/`. CI runs the same command and uploads the report; there are no thresholds, since pages like the tram map are mostly covered by the browser tests instead.

### End-to-end tests

Install the browser binaries and required system libraries once, then run the suite:

```bash
npx playwright install --with-deps
npx playwright test
```

Tests cover navigation, page structure, what each page renders, and the algorithm visualizers in Chromium, Firefox, and WebKit. Playwright starts the local development server automatically. HTML reports are written to `playwright-report/`.

There is one spec file per page (`e2e/weather.spec.ts`, `e2e/snake.spec.ts`, …). The tests never call the live APIs: [e2e/api-mocks.ts](e2e/api-mocks.ts) answers Open-Meteo, Pörssisähkö, GitHub, Digitransit and the cat-fact service from fixtures in [e2e/fixtures/api-data.ts](e2e/fixtures/api-data.ts), and fails a test if a page reaches any other third-party host. Error cards are tested on purpose with `failApi()`, and pages that depend on the time freeze the clock at a fixed moment in Helsinki.

### Accessibility tests

Automated accessibility checks using axe-core scan every page for WCAG 2.0 and 2.1 A/AA rule violations:

```bash
npx playwright test e2e/accessibility.spec.ts
```

These checks run as part of the full Playwright suite. Navigation tests also exercise keyboard interaction and focus management; automated checks do not replace a manual accessibility review.

## CI and Deployment

[Tests](.github/workflows/test.yml) runs on pull requests to `main`, on manual dispatch, and when called by the deployment workflow. It checks formatting (`npm run format:check`; `npm run format` fixes it), the production build, Vitest unit tests, and Playwright end-to-end/accessibility tests. Browser and production smoke reports are retained for seven days.

CI uses Node.js 26 and installs the exact npm version declared in `package.json` (`npm@12.2.3`). Actions are pinned to reviewed commit SHAs and updated through Dependabot. Playwright rejects focused (`test.only`) tests in CI and uploads HTML reports for every completed, non-cancelled run, including successful retries. Its GitHub reporter annotates the run with failures and with flaky tests, ones that only passed on a retry, so retries don't hide them.

Chromium, Firefox, and WebKit run in separate CI jobs, each installing only its browser. The existing **E2E & Accessibility Tests** check remains the aggregate gate and succeeds only when every browser passes.

[Deploy to GitHub Pages](.github/workflows/deploy.yml) runs on pushes to `main` or manual dispatch. It waits for all test jobs before building and deploying the site.

For deployment, configure:

- GitHub Pages to use **GitHub Actions** as its source.
- A repository **variable** named `PORSSISAHKO_WORKER_URL` containing the electricity proxy's base URL, for example `https://porssisahko-proxy.janimeister.workers.dev`.

- A repository **variable** named `DIGITRANSIT_PROXY_URL` containing the departures proxy's URL, for example `https://digitransit-proxy.janimeister.workers.dev`. Set it only once that Worker is deployed (below).

The deployment build requires both variables, fails without them, and generates `src/environments/environment.prod.ts` from them. The electricity Worker is managed outside this repository.

The departures Worker lives in [workers/digitransit-proxy](workers/digitransit-proxy) and is deployed by hand with [Wrangler](https://developers.cloudflare.com/workers/wrangler/):

```bash
cd workers/digitransit-proxy
npx wrangler secret put DIGITRANSIT_SUBSCRIPTION_KEY   # the key from portal-api.digitransit.fi
npx wrangler deploy
```

`npm run test:workers` checks the Worker with Node's test runner and a mocked upstream (origins and CORS, the 4 KB limit, the query allowlist and what goes upstream); CI runs it with the unit tests.

The workflow builds with base href `/` and publishes `dist/janiheikkinen-com/browser/`. The custom domain is recorded in [public/CNAME](public/CNAME).

### Pages, titles and the sitemap

The build prerenders every page in both languages (see [Prerendering](#prerendering)), and [scripts/prerender-routes.mjs](scripts/prerender-routes.mjs) (npm's `postbuild`) lays the files out for GitHub Pages: `/weather` is served from `weather.html` and `/fi/weather` from `fi/weather.html`, both with HTTP 200, and the two home pages from `index.html` and `fi/index.html`. It also writes `sitemap.xml`, listing every page with its `hreflang` alternates, and checks that each page carries its own canonical link. Unknown addresses get `404.html`, the prerendered not-found page marked `noindex`, which still boots the app.

`PageTitleStrategy` sets each page's title, meta description, canonical link, `hreflang` alternates and social tags, while prerendering and on every navigation in the browser. Titles repeat each page's `<h1>` translation key (`titleKey`); descriptions use the `meta.*` keys.

### Production smoke checks

Browser system dependency installation has two bounded attempts and fails clearly if both fail. The production build job and the deployment build both run a Chromium smoke check before the Pages artifact is uploaded. It checks application startup in both languages, script, style and font loading, that the app takes each prerendered page over without a hydration mismatch, that every sitemap page is served with HTTP 200, its own title, canonical link and content, and that unknown addresses get the not-found page with HTTP 404, independently of external APIs.

Run the same smoke check locally after building:

```bash
npm run build
npx playwright install --with-deps chromium
npm run test:production
```

The smoke check serves the existing build on port 4300 and writes its report to `playwright-production-report/`. It does not rebuild or start the development server.
