# Merry Secret Santa ✦ cozy pixel gift exchange

A warm little pixel-art Secret Santa built for **Merry Shipmas** (NERDCONF, Dec 12–19, 2026).

Wrap a gift, watch Santa's bag grow, and let the reindeer do the rest.

---

## What it does

- **Pixel self-portrait** – paint a 12×12 avatar with a Christmas palette, mirror mode, fill tool and a *Surprise me* generator.
- **Custom gift box** – design your own 10×10 pixel gift (random patterns: dots, stripes, snowflake, classic ribbon…).
- **Santa's corner** – a pixel Santa in the bottom-right with a gift sack: every guest you add drops one more gift into the bag (they fly in!). He bobs, chats and counts past 8 gifts with a ×N badge.
- **Falling snow** – layered pixel snowfall with drifting wind and twinkling stars, full screen, all night long.
- **The draw** – a fair derangement: nobody can draw their own name. Tap your name to draw.
- **Reindeer celebration** – when a gift is drawn: the box wobbles, bursts into confetti, a pixel reindeer gallops across the snow with a sparkle trail, and the gift-giver's avatar bounces in to celebrate with you.
- **Finale** – everybody's avatars bounce under the tree with their wrapped gifts.
- **Chiptune bells** – tiny WebAudio sounds (pop, jingle, gift burst) with a mute button.
- Saved automatically in `localStorage` – close the tab and come back later.

## Run it

```bash
python -m http.server 3000
```

Then open <http://localhost:3000>.

No build step, no dependencies. Google Fonts (*Press Start 2P* + *VT323*) load from the CDN when online; the app falls back to monospace offline.

## How to play

1. **Start an exchange** and name it.
2. **Add a guest** for every person: name, pixel avatar, gift name + custom gift box. Santa's bag fills up with each one.
3. **Start drawing** once everyone is in (2+ guests).
4. Each guest **taps their name**, the reindeer runs, and their gift is revealed with a celebration.
5. **See the finale** when everyone is done. Merry Christmas.

## Project layout

```
index.html        all screens and overlays
styles.css        cozy pixel Christmas styling
js/pixel.js       palette, grid model, canvas rendering helpers
js/sprites.js     hand-made sprites (Santa, sack, tree, reindeer) + random avatar/gift generators
js/editors.js     shared pixel painting widget (brush / eraser / fill / mirror)
js/santa.js       the corner Santa and his growing gift sack
js/snow.js        full-screen pixel snowfall
js/sound.js       tiny chiptune sound effects
js/app.js         state, screens, the draw, celebration and finale scenes
```

## Made with

Vanilla JS ES modules, canvas pixel art, localStorage, WebAudio, and a lot of cocoa. `prefers-reduced-motion` is respected.

---

*Merry Christmas, builder. ✦*
