# Our Little Arcade

A zero-cost, child-friendly mini-game platform for a father and son to imagine, build, and play together. It is a dependency-free static web app designed for iPad Safari and GitHub Pages.

## What is included

- **Комікс-клуб**, a Ukrainian comic-style arcade with a large illustrated play card, a sticker shelf, and an idea workshop.
- **Зоряний патруль** (originally Star Garden), a forgiving demonstration game with large touch targets, audio cues, pause/restart/home controls, and an untimed star hunt.
- **Драконяча печера**, a timed egg hunt with four dragon colors and an animated campfire finale. Enter a player name to track on-device records and rewards separately for 30- and 60-second rounds. Open the game with `?game=dragon-cave` or the leaderboard with `?page=leaderboard`.
- **Танчики**, a top-down toy arena with automatic fire, one-finger horizontal dragging, three difficulties and three levels with different bosses. Catch falling weapons like the laser, a 10-second shield, and a perk that slows rivals. Open it with `?game=tanks`. Left/right arrows or A and D also work.
- An optional player name and favorite game idea saved only on the current device. Open the person icon to add or clear the name.
- Local-only saved preferences, play counts, best scores, and achievements. No personal data, analytics, ads, accounts, or external requests.
- Progressive Web App metadata and offline caching, so the arcade can be added to an iPad Home Screen.
- A modular game registry for adding games without redesigning the platform.
- A GitHub Actions workflow that tests and deploys every push to `main`.

## Run locally

Node.js 20 or newer is the only development requirement.

```bash
npm run serve
```

Open <http://127.0.0.1:4173>. Run the automated checks with:

```bash
npm test
npm run check
```

## Add a game

1. Create a folder under `games/<game-id>/` containing its JavaScript and CSS.
2. Export a `mount(container, tools)` function that returns a cleanup function.
3. Add the game to `games/index.js` with a dynamic `load()` import.
4. Add its artwork and play button to the library in `app.js` and include it in the Pages package if it lives outside an existing asset directory.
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
