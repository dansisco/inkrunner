# Ink Runner

Ink Runner is a browser-based platformer built with Phaser 3.  
The game uses a hand-drawn notebook-paper style and includes 6 levels, enemy encounters, a boss arena, and a final darkness level.

## Quick Start

No build step is required.

1. Open `ink-runner/index.html` in a browser, or serve the folder with a simple static server.
2. Enter the gate password when prompted: `thaneiscool`.
3. Play.

Example local server:

```bash
cd ink-runner
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Controls

- Move: `Arrow Keys` or `WASD`
- Jump: `Space` or `W` / `ArrowUp`
- Dash: `Shift` (hold to keep dashing)
- Punch/Attack: `F`
- Fireworks: `P`
- Toggle darkness effect: `K`

## Dev / Skip Shortcuts

- Skip to Level 2: `N`
- Skip to Level 3: `M`
- Skip to Level 4: `B`
- Skip to Level 5: `V`
- Skip to Level 6: `C`

## Project Structure

- `ink-runner/index.html`: Entry point, password gate, Phaser CDN include
- `ink-runner/main.js`: Game logic, level construction, combat, boss encounter
- `ink-runner/style.css`: Global styling and gate UI
- `ink-runner/img/`: Paper background assets

## Notes

- The project currently loads Phaser from CDN (`jsdelivr`).
- Most graphics are generated in code at runtime via Phaser graphics APIs.
