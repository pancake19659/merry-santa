# Getting Merry Secret Santa online

The app is one small Python server (`server.py`) that serves the static files **and** the room/gift API. Any host that can run Python or a Docker container works. It reads the port from `$PORT` or the first CLI argument.

## Option A - Render (easiest free option)

1. Push this folder to a GitHub repository.
2. On <https://render.com> → *New* → *Web Service* → connect the repo.
3. Settings:
   - **Runtime:** Docker (it will pick up the `Dockerfile` automatically), or "Python" with
     - **Build command:** `echo no build needed`
     - **Start command:** `python server.py`
   - **Health check path:** `/api/health`
4. Deploy, wait for the green status, and open the `https://<name>.onrender.com` URL.

> Free instances sleep after inactivity - the first visitor wakes it up in ~30 s. Good enough for a hackathon link; upgrade for judging week if you want it always warm.

## Option B - Railway

1. Push to GitHub, then <https://railway.app> → *New Project* → *Deploy from GitHub repo*.
2. Railway detects the `Dockerfile` and the `$PORT` variable automatically.
3. Generate a public domain in *Settings → Networking*.

## Option C - any VPS / machine with Docker

```bash
docker build -t merry-santa .
docker run -d -p 80:3000 --name merry-santa -v merry-santa-data:/app/data merry-santa
```

Mount `/app/data` on a volume so rooms and gifts survive restarts.

## Option D - PythonAnywhere (free, no card)

`wsgi.py` is a ready-made WSGI entry point, so the whole app runs as one Python web app with persistent disk.

1. Create a free account at <https://www.pythonanywhere.com> (no card needed) and grab your API token from *Account → API token*.
2. Upload this folder to `/home/<user>/merry-santa` (Files tab, or the API).
3. *Web tab → Add a new web app → Manual configuration →* pick a Python version (3.10+).
4. Point the WSGI configuration file at the app:

   ```python
   import sys
   path = '/home/<user>/merry-santa'
   if path not in sys.path:
       sys.path.insert(0, path)
   from wsgi import application
   ```

5. Reload the web app. It lives at `https://<user>.pythonanywhere.com`.

## Option E - Hugging Face Spaces (static edition only)

Spaces now require a payment method for Docker/Gradio SDKs; the **static** SDK still works for free. Push `index.html`, `styles.css`, `js/`, `manifest.webmanifest`, `sw.js` and the icons to a static Space and prepend this frontmatter to its README:

```yaml
---
title: Merry Secret Santa
emoji: 🎅
colorFrom: red
colorTo: green
sdk: static
pinned: false
---
```

The live link is `https://<user>-<space>.static.hf.space`. Party mode and every scene work there; online rooms and shared gift links need the Python server.

## Option F - your own computer + a tunnel (quick demo only)

```bash
python server.py 3000
# in another terminal, e.g. with cloudflared installed:
cloudflared tunnel --url http://localhost:3000
```

You get a temporary `https://xxx.trycloudflare.com` link. It dies when the tunnel or computer stops - **not suitable for the contest**, which needs a link that stays up during judging (Dec 21-23).

## Notes

- Data lives in `data/rooms/*.json` and `data/gifts/*.json` - back them up / mount them if you care about old rooms.
- The service worker needs HTTPS (or localhost) - all real hosts provide HTTPS.
- No dependencies: only Python 3.10+ is required.
