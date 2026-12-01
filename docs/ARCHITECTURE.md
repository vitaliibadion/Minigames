# Architecture decisions

## Static, dependency-free web platform

The arcade uses plain HTML, CSS, and JavaScript modules. This keeps loading fast, avoids paid services and supply-chain overhead, and deploys directly to GitHub Pages. There is intentionally no backend, account system, tracking, or build step.

## Modular games

`games/index.js` is the game registry. Each game is loaded only when selected and exposes a `mount()` function with its own cleanup. The main app owns navigation and the consistent home, restart, pause, and sound controls. Shared capabilities are kept in `core/`.

## Browser-only data

Preferences, progress, and achievements use `localStorage` with versioned keys and defensive parsing. The information stays on the device. Games remain playable if storage is unavailable.

## iPad and accessibility

Controls use at least 58px touch targets, safe-area insets, pointer events, responsive portrait/landscape layouts, visible keyboard focus, reduced-motion support, and semantic labels. Web Audio starts only after a gesture. Spoken instructions use the browser's built-in speech synthesizer when available.

## Offline support

The service worker caches the app shell and all game assets. Paths remain relative so the same source works at a GitHub Pages project subpath. When adding or changing cached files, update the asset list and bump the cache name.

## Deployment

GitHub Actions runs tests and syntax checks, then publishes the repository as a Pages artifact. GitHub-hosted static assets and browser-native APIs keep ongoing infrastructure cost at zero.
