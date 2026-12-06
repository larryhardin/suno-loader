# Suno Loader

Electron desktop app that loads the [Suno](https://suno.com) AI music platform in a main window and displays real-time captured UI element information in a second window (ideal for multi-monitor setups).

A thin capture layer sits between your mouse/keyboard and the Suno page so you can inspect the target element (buttons, text fields, links, etc.) without interfering with normal use.

## Features

- **Dual-window layout**
  - Main window: full Suno UI (`https://suno.com`)
  - Output window: live log of hovered / clicked / focused elements
- Automatically positions the output window on a secondary monitor when available
- Captures useful element metadata:
  - Tag, id, class, role
  - `aria-label`, `placeholder`, `name`, `type`
  - Visible text snippet
- Lightweight, non-blocking capture (mousemove is throttled in the output panel)
- Ready for extension (macros, automation, accessibility overlays, etc.)

## Quick Start

```bash
git clone https://github.com/larryhardin/suno-loader.git
cd suno-loader
npm install
npm start
```

### Development

```bash
npm run dev   # starts with extra logging
```

## How It Works

1. `main.js` creates two `BrowserWindow`s.
2. The main window loads Suno and injects `inject.js` after the page finishes loading.
3. `inject.js` listens for `mousemove`, `click`, and `focusin` (capture phase) and extracts element info.
4. Data is sent via IPC (`preload.js` → main process → `output-preload.js`) to the output window.
5. `output.html` renders a clean, scrollable log.

## Project Structure

```
suno-loader/
├── main.js              # Window creation + IPC routing
├── inject.js            # DOM capture script (injected into Suno)
├── preload.js           # Context bridge for Suno window
├── output-preload.js    # Context bridge for output window
├── output.html          # Output panel UI
├── package.json
└── README.md
```

## Multi-Monitor

If you have more than one display, the Suno window opens on the primary display and the output panel opens on a secondary display (offset slightly so it stays visible). On a single monitor both windows simply appear side-by-side.

## Notes & Caveats

- Suno is a third-party web app. This tool only inspects the DOM that is already rendered in your browser session; it does not bypass login, rate limits, or terms of service.
- The capture layer is passive by default (it does not `preventDefault` or block clicks). You can easily extend `inject.js` if you want to intercept or rewrite interactions.
- Element selectors on SPAs can change. The current approach relies on live `event.target` rather than fragile static selectors, which makes it more resilient.

## Possible Next Steps

- Persist interesting elements / build a selector library
- Add a simple macro recorder (click sequences + form fills)
- Highlight the current element with an outline overlay
- Support for keyboard shortcuts to pin / clear the log
- Package as a standalone executable (`electron-builder`)

## License

MIT
