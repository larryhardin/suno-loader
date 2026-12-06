# Suno Loader

Electron desktop app that loads the [Suno](https://suno.com) AI music platform in a main window and displays real-time captured UI element information in a second window (ideal for multi-monitor setups).

A thin capture layer sits between your mouse/keyboard and the Suno page so you can inspect the target element (buttons, text fields, links, etc.) without interfering with normal use.

## Features

- **Dual-window layout**
  - Main window: full Suno UI (`https://suno.com`)
  - Output window: live log of hovered / clicked / focused elements
- **Ctrl+Shift+click trigger for server round-trips**
  - Hold Ctrl+Shift and click any button (or element) in Suno
  - The click is intercepted, the element is highlighted briefly, and the app captures the following ~8 seconds of network activity
  - Request method, URL, and body preview plus response status are shown in the secondary display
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

1. `main.js` creates two `BrowserWindow`s and sets up `session.webRequest` listeners.
2. The main window loads Suno and injects `inject.js` after the page finishes loading.
3. `inject.js` listens for mouse/keyboard events. On a normal click it just reports the element. On **Ctrl+Shift+click** it prevents the normal action, sends a `trigger-capture` event, and briefly outlines the element.
4. The main process starts an 8-second capture window and forwards all matching Suno-domain requests/responses to the output window.
5. Data is sent via IPC to `output.html`, which renders both element events and network round-trips.

## Project Structure

```
suno-loader/
├── main.js              # Window creation + IPC + network capture
├── inject.js            # DOM capture + Ctrl+Shift+click trigger
├── preload.js           # Context bridge for Suno window
├── output-preload.js    # Context bridge for output window
├── output.html          # Output panel UI
├── package.json
└── README.md
```

## Multi-Monitor

If you have more than one display, the Suno window opens on the primary display and the output panel opens on a secondary display (offset slightly so it stays visible). On a single monitor both windows simply appear side-by-side.

## Notes & Caveats

- Suno is a third-party web app. This tool only inspects the DOM and network traffic of your own session; it does not bypass login, rate limits, or terms of service.
- Ctrl+Shift+click is intercepted (so the real click does not fire). Normal clicks pass through.
- Request bodies are captured when present; full response bodies require additional CDP work if you need them later.
- Element selectors on SPAs can change. The current approach relies on live `event.target` rather than fragile static selectors.

## Possible Next Steps

- Full response body capture via Chrome DevTools Protocol
- Persist interesting elements / build a selector library
- Add a simple macro recorder (click sequences + form fills)
- Highlight the current element with an outline overlay
- Support for keyboard shortcuts to pin / clear the log
- Package as a standalone executable (`electron-builder`)

## License

MIT
