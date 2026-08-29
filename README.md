# akshanshkmr.github.io

A Codex-style interactive terminal portfolio. Visitors explore your experience, run slash commands, and play embedded terminal games. Pure static SPA: no build step, no backend, fast GitHub Pages deploys.

## Features

- **Interactive Command Surface**: Unified keyboard-driven `/resume` and `/theme` selections.
- **Direct-Text AI Chat Hook**: Natural language input routes to the chat surface when a runtime Gemini key or future server-side proxy is configured.
- **Embedded Easter Eggs**: `/dino` (console cactus-runner), `/snake`, `/barrel-roll`, `/matrix`, `/whoami`, `/vim`, `/sudo`.
- **Keyboard Shortcuts**: Arrow up/down command history, Tab/ArrowRight autocompletion, and `Ctrl+L` to clear.
- **ATS-Friendly Print Variant**: Clean modern slate PDF download available in `/resume` printing configurations.

## Setup & Local Development

Because this is a modern ES module static application, you must run it through a local HTTP server to bypass browser CORS security restrictions (do not double-click `index.html` to open as `file://`).

1. Navigate to the project root:
   ```bash
   cd akshanshkmr.github.io
   ```
2. Serve locally via Python (built-in on macOS):
   ```bash
   python3 -m http.server 8000
   ```
3. Open in your browser:
   ```
   http://localhost:8000
   ```

## Deploying

Simply commit and push your changes to `main`. The included GitHub Action workflow `.github/workflows/static.yml` automatically builds and deploys the static files to GitHub Pages.
