# Merry Secret Santa ✦ cozy pixel gift exchange

A warm little pixel-art Secret Santa built for **Merry Shipmas** (NERDCONF, Dec 12–19, 2026).

Wrap a gift, watch Santa's bag grow, and let the reindeer do the rest.

---

## Three ways to play

- **Party mode** – everyone on one device. Pass the phone/tablet around, each guest registers with their avatar and gift, then each person draws and unwraps on their own page. After opening, a **Next** button hands the device to a random elf who hasn't opened theirs yet.
- **Online rooms** – everyone on their own device. The host creates a room, guests join with the room code and a personal key. Each guest can only edit their own gift. When everybody has saved theirs, the host presses **Exchange gifts!** and all gifts swap at once. After opening, **Next elf →** hands the device on: the next person types their own key and keeps unwrapping. Gift photos can be uploaded too.
- **Direct gift** – one gift for one far-away person. Wrap it, get a link, send the link: opening it drops straight into a popping gift box that unwraps into your gift. No key, the link is the gift.

## A simpler, guided flow (v2)

This version answers player feedback that the steps felt winding and the choices came too early:

- The home screen shows one path - **Start an exchange** (or **Continue**) - and tucks online rooms and direct gifts under **more ways to play**.
- Every exchange screen carries the same little 1-2-3 strip: add guests → draw names → open gifts.
- Adding a guest is a two-step wizard: *who you are* (name + avatar), then *the gift* (name + wrap). Everything starts pre-filled with a surprise, so the fastest path is typing a name and pressing Next.
- Online rooms need one button instead of two: leave the room code empty to start a room, type a code to join one. The secret key is generated for you and only steps forward when you join.
- The room itself tells you where you are: wrap your gift → wait for the others → open your gift.

## What it does

- **Pixel self-portrait** – paint a 16×16 avatar with a Christmas palette, mirror mode, fill tool and a *Surprise me* generator. Stamp on festive parts: **7 hairstyles** (short, bob, long, pigtails, bun, curly, braids), 7 hats (Santa hat, elf hat, beanie, earmuffs, antlers, crown, holly), 4 outfits (scarf, sweater, coat, bow tie) and extras (snowflake, star, glasses) – all drawn in your picked color.
- **Custom gift box** – design your own 12×12 pixel gift with a ribbon, bow and decorations (holly, star, tag, dots, candy stripes, heart), plus random patterns – or upload a gift photo in online rooms.
- **Cozy winter scene** – a snowy night landscape behind everything: layered hills and mountains, a whole little town with warm windows on the far hill, pine trees, a hopping snow bunny, a snowman, a frozen pond, holly bushes, shooting stars, a detailed log cabin with glowing windows, a wreath, a lantern and chimney smoke, moon and twinkling stars.
- **Santa's corner** – a pixel Santa in the bottom-right with a gift sack: every guest you add drops one more gift into the bag (they fly in!). He bobs, chats and counts past 8 gifts with a ×N badge.
- **Falling snow** – layered pixel snowfall with wind gusts, big cross-shaped flakes and snow glints.
- **The draw** – a fair derangement: nobody can draw their own name. Each person has a personal page and unwraps their own gift on a dedicated opening stage.
- **Reindeer celebration** – when a gift is opened: the box wobbles, bursts into confetti, a pixel reindeer gallops across the snow, and the gift-giver's avatar bounces in with a big happy smile under a spotlight.
- **Background music + chiptune bells** – a soft looping Jingle Bells with WebAudio, mute button included.
- **PWA** – installable, works offline once loaded.
- Saved automatically in `localStorage` (and rooms on the server) – close the tab and come back later.

## Run it

```bash
python server.py
```

Then open <http://localhost:3000>. (`server.py` serves the app and the room API; it needs nothing beyond the Python standard library.)

No build step, no npm. Google Fonts (*Press Start 2P* + *VT323*) load from the CDN when online; the app falls back to monospace offline.

## How to play

1. **Party mode:** *Start an exchange* → add every guest with the two-step wizard (name + avatar, then gift + wrap) → *Draw the names ✦* → each guest taps their name, opens their gift, enjoys the reindeer.
2. **Online rooms:** *more ways to play* → *Online rooms* → type your name and hit *Start a room ✦* (or type a room code first to join) → design your gift → **Save my gift** → the host hits **Exchange gifts!** once everyone is ready → everyone opens their gift on their own device.

## Project layout

```
index.html            all screens and overlays
styles.css            cozy pixel Christmas styling
server.py             static server + tiny JSON room API (stdlib only)
manifest.webmanifest  PWA manifest
sw.js                 service worker (network-first, offline fallback)
js/pixel.js           palette, grid model, canvas rendering helpers
js/sprites.js         hand-made sprites (Santa, sack, tree, reindeer) + avatar/gift generators and stamps
js/editors.js         shared pixel painting widget (brush / eraser / fill / mirror)
js/partchips.js       the stamp buttons under an editor
js/santa.js           the corner Santa and his growing gift sack
js/snow.js            winter night scene + pixel snowfall
js/opening.js         the gift-unwrapping stage
js/online.js          multiplayer rooms (join, edit your gift, exchange, upload)
js/direct.js          one gift for one person: wrap, share the link, they unwrap
js/sound.js           chiptune sound effects + background music
js/app.js             state, screens, the draw, personal pages, finale
```

## Made with

Vanilla JS ES modules, canvas pixel art, localStorage, WebAudio, Python stdlib and a lot of cocoa. `prefers-reduced-motion` is respected.

---

*Merry Christmas, builder. ✦*
