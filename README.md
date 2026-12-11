# herdr-ricochet-mod

**Ricochet** — a 60 FPS arcade brick-breaker floating window mod for **Herdr**, created by **Pavel Zagalsky** (`zagalsky@gmail.com`).

## Demo

<p align="center">
  <img src="ricochet-demo.gif" alt="Ricochet Gameplay Demo" width="360" />
</p>

<p align="center">
  <a href="https://github.com/pavelzag/herdr-ricochet-mod/raw/main/ricochet-demo.mp4">Watch HD MP4</a> · <a href="https://herdr-ballz-leaderboard.vercel.app">Global Leaderboard</a>
</p>

## Features

- Draggable floating window inside Herdr (`kind: "window"`, remembers position)
- Tactical Cyber HUD Main Menu (`Space` to play, returns with your last round & score after Game Over)
- Smooth 60 FPS aiming (`←`/`→`/`↑`/`↓`, `Shift` fine-tune, or drag-to-aim) with launch angle indicator (`3°`–`90°`)
- Accidental mouse-touch protection (`Move:Off` hover mute by default, focus-first click guard, drag-threshold shooting)
- **9 ball + motion-trail styles** (`1`–`9`): Classic, Fireball, Laser, Rainbow, Plasma, Matrix, Solar, Retro, Ghost
- **9 psychedelic hacker backgrounds** (`Cmd+1`–`Cmd+9` or click `BG1`–`BG9`): Matrix, Outrun, Acid, PCB, Mandala, Glitch, Warp, Thermal, CRT
- Up to **5 continues** per run (`C` / `Continue`, clears bottom 3 rows)
- Optional **GitHub-authenticated global leaderboard** (`🏆` / `T`) hosted on Vercel (`https://herdr-ballz-leaderboard.vercel.app`)

## Screenshot

![Ricochet](preview.png)

## Network disclosure

Local gameplay makes zero network requests. Using the optional **`🏆` Leaderboard** connects to `https://herdr-ballz-leaderboard.vercel.app` and GitHub OAuth Device Flow (`read:user`). Clicking the feedback link opens `mailto:zagalsky@gmail.com`.

## Manual install

Copy `mods/ricochet` into `~/.config/herdr-app/mods/ricochet`, merge `keys.json` into `~/.config/herdr-app/keys.json` for `Cmd+1`–`Cmd+9` background shortcuts, and verify with:

```bash
herdr-app check ~/.config/herdr-app/mods/ricochet
```

Then open it from the Command Palette (`Cmd+Shift+P` → **Ricochet**).
