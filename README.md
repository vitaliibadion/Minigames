# Our Little Arcade

A zero-cost, child-friendly mini-game platform for a father and son to imagine, build, and play together. It is a dependency-free static web app designed for iPad Safari and GitHub Pages.

## What is included

- **Перший політ**, a 3D flight around a toy castle beside an airfield. Drag anywhere over the scene to steer, use + and − to change speed, and use the yellow button for takeoff and landing. Keyboard and gamepad controls are also available. Open with `?game=first-flight` in a browser with WebGL 2. Open it online once to cache the flight for offline play.
- **Колядки разом**, picture-led singing lessons for «Щедрик» and «Нова радість стала». Listen to a short line, echo it at your own pace, and sing along. Open with `?game=carols` or jump to the five verses of «Нова радість стала» with `?game=carols&song=nova-radist-stala`. The latter uses a file chosen on the device and timed to the 2017 МАЛДІВИ performance with its original introduction (1:58). [«Щедрик» recording and attribution](assets/shchedryk/solomiya/ATTRIBUTION.md)

- **Комікс-клуб**, a Ukrainian comic-style arcade with a large illustrated play card, a sticker shelf, and an idea workshop.
- **Зоряний патруль** (originally Star Garden), a forgiving demonstration game with large touch targets, audio cues, pause/restart/home controls, and an untimed star hunt.
- **Драконяча печера**, a timed egg hunt with four dragon colors and an animated campfire finale. Enter a player name to track on-device records and rewards separately for 30- and 60-second rounds. Open the game with `?game=dragon-cave` or the leaderboard with `?page=leaderboard`.
- **Танчики**, a top-down toy arena with automatic fire, one-finger horizontal dragging, three difficulties and three levels with different bosses. Catch falling weapons like the laser, a 10-second shield, and a perk that slows rivals. Open it with `?game=tanks`. Left/right arrows or A and D also work.
- **Car Logo Challenge**, a 60-second English listening quiz with four logo choices, a searchable A–Z learning catalog, and a local top-10 leaderboard. Play and Learn share three difficulty levels with familiar European marques, European and American marques, or all 435 logos. In the quiz, **Повторити назву** plays the prompt again and shows its English spelling. Open it with `?game=car-logos`.
- An optional player name and favorite game idea saved only on the current device. Open the person icon to add or clear the name.
- Local-only saved preferences, play counts, best scores, and achievements. The arcade uses no accounts, analytics, or ads. The build downloads car logos from the pinned dataset.
- Progressive Web App metadata and offline caching, so the arcade can be added to an iPad Home Screen.
- A modular game registry for adding games without redesigning the platform.
- A GitHub Actions workflow that tests and deploys every push to `main`.

## Run locally

Node.js 20 or newer is the only development requirement.

```bash
npm install
npm run dev
```

Open <http://127.0.0.1:4173>. Development and production builds sync the logos if the catalog is missing. The first sync needs internet access and stores generated files in `public/logos/`.

```bash
npm run sync-logos
npm test
npm run check
npm run build
npm run preview
```

Stop the dev server before previewing on the same port. `npm run build` writes a self-contained production site to `dist/`. The browser integration test runs when you open <http://127.0.0.1:4173/tests/browser/car-logos.html> on the dev server. It verifies the round, duplicate-click protection, the score in the leaderboard, and the catalog's speech calls using a test voice.

The flight source and approved models are in [sources/first-flight](sources/first-flight/README.md). To update the simulator, run `npm ci` and `node build.mjs` there and copy the generated `Flight.html` to `games/first-flight/`. The club's regular build uses the bundled simulator.

## Car logo data and pronunciation

- `games/car-logos/game.js` mounts the game into the club. `screens.js` contains the screens and reusable card, audio, and timer components. `questions.js` and `round.js` manage question order, the deadline, and scoring. `logos.js`, `speech.js`, and `records.js` handle the catalog, English voices, and local saves.
- `npm run sync-logos` downloads the pinned [Car Logos Dataset](https://github.com/filippofilip95/car-logos-dataset) metadata and uses its `image.optimized` addresses. The script reuses existing valid images, reports failures, and updates the manifest when all logos are available.
- To add new brands, update to a dataset tag that includes them. In `scripts/sync-logos.mjs`, update the pinned source, then sync into a fresh generated `public/logos/` directory and rebuild. Update the version shown in the credits when changing the tag.
- To change how a brand sounds, add its slug and English pronunciation to `speechNames` in `games/car-logos/logos.js`. For example, `bmw: "B M W"` makes the browser pronounce the letters separately.
- The source project licenses its code and metadata under MIT. The logos are their owners’ trademarks and are used for identification and learning. The game has no affiliation with the manufacturers.

## Add a game

1. Create a folder under `games/<game-id>/` containing its JavaScript and CSS.
2. Export a `mount(container, tools)` function that returns a cleanup function.
3. Add the game to `games/index.js` with a dynamic `load()` import.
4. Add its artwork and play button to the library in `app.js`. Add any new top-level asset directory to `scripts/build.mjs`.
5. Add new files to the offline asset list in `service-worker.js` and bump the cache version.

Shared browser storage and sound helpers live in `core/`. Every game receives the shared sound player and should use the consistent host toolbar for home, restart, pause, and sound.

## Publish on GitHub Pages

The repository includes `.github/workflows/deploy-pages.yml`. Once the project is pushed to a GitHub repository:

1. Open **Settings → Pages** in GitHub.
2. Under **Build and deployment**, choose **GitHub Actions** as the source if it is not already selected.
3. Push to `main` or run the workflow manually from the **Actions** tab.

The permanent address will be `https://<github-user>.github.io/<repository-name>/`.

On iPad, open that address in Safari, tap **Share**, then **Add to Home Screen** for an app-like shortcut and offline play after the first visit.

## Child-first game design rhythm

Before adding a new game, ask one short, playful question at a time. Offer two to four visual choices and always leave room for a completely new idea. Once the exciting parts are clear, summarize the idea, make the smallest playable version, play together, and turn the child's feedback into the next tiny update.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for technical decisions and [docs/GAME-BACKLOG.md](docs/GAME-BACKLOG.md) for the lightweight game backlog.
