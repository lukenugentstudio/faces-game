Jordan Reece: Faces – Hall of Mirrors (HTML5 microgame)

Files:
- index.html   → main entry point
- style.css    → styling + overlays
- game.js      → canvas-based endless runner
- assets/background.png → faint hall-of-mirrors backdrop (replace with final still if desired)

To run locally:
- Use a simple static server (for example: `python -m http.server` in this folder)
- Open http://localhost:8000/index.html in your browser.

To embed on a website:
1. Upload this entire folder to your web host, e.g. /faces-game/
2. On the Jordan Reece site, embed:

   <iframe src="/faces-game/index.html"
           width="100%"
           height="600"
           style="border:none; max-width:960px; width:100%; aspect-ratio:16/9;">
   </iframe>

Visual notes:
- Player = stylised Jordan (suit, red hair, golden tie) from Faces artwork.
- Corridor = abstracted baroque hall-of-mirrors with gold rails and marble floor.
- Fire = angular N64-style flame shapes.
- Ghouls = mirror silhouettes with magenta eyes.
- Phone = pink rotary phone glowing at the end of the run.

Tweak parameters near the top of game.js to adjust speed, distanceToPhone, spawn intervals, etc.
