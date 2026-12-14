# herdr-ricochet-mod

**Ricochet** — a 60 FPS arcade brick-breaker floating window mod for **[Herdr App](https://herdr.dev)**, created by **Pavel Zagalsky** (`zagalsky@gmail.com`).

> Using **Herdr TUI** (`herdr`) instead of Herdr App? Install [`herdr-ricochet`](https://github.com/pavelzag/herdr-ricochet) (`herdr plugin install pavelzag/herdr-ricochet`).

## Demo

<p align="center">
  <img src="ricochet-demo.gif" alt="Ricochet Gameplay Demo" width="360" />
</p>

<p align="center">
  <a href="https://github.com/pavelzag/herdr-ricochet-mod/raw/main/ricochet-demo.mp4">Watch HD MP4</a> · <a href="https://herdr-ballz-leaderboard.vercel.app">Global Leaderboard</a>
</p>

## Install

### Option 1: One-line installer

**macOS / Linux:**

```bash
curl -fsSL https://raw.githubusercontent.com/pavelzag/herdr-ricochet-mod/main/install.sh | sh
```

**Windows (PowerShell):**

```powershell
irm https://raw.githubusercontent.com/pavelzag/herdr-ricochet-mod/main/install.ps1 | iex
```

This installs `mods/ricochet` into `~/.config/herdr-app/mods/ricochet`, safely merges `Cmd+1`–`Cmd+9` background shortcuts into `keys.json` (with a `.bak` backup), and validates the mod with `herdr-app check`.

### Option 2: Ask your agent inside Herdr App

Paste this prompt into any agent running inside Herdr App:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/pavelzag/herdr-ricochet-mod
```

### Launch

No restart needed — Herdr App live-reloads mods immediately:

1. Press **`Cmd+Shift+P`** (macOS) or **`Ctrl+Shift+P`** (Linux/Windows) to open the Command Palette.
2. Type **`Ricochet`** and press `Enter`.

### Uninstall

```bash
rm -rf ~/.config/herdr-app/mods/ricochet
```

Optionally remove the `"mod:ricochet"` block from `~/.config/herdr-app/keys.json`.

## Features

- Draggable floating window inside Herdr (`kind: "window"`, `keep: true`, remembers position)
- Tactical Cyber HUD Main Menu (`Space` to play/resume, returns with your last round & score after Game Over)
- **AutoMod AI (`O` / `⚡ AUTO`)** — two-stage physics-exact angle solver that plays automatically, prioritizes lethal-row survival, ceiling ricochet channels, and `+1` pickups while allowing live speed (`1×`/`2×`/`4×`/`8×`), background (`Cmd+1`–`Cmd+9`), and ball style (`1`–`9`) changes at any time (**unranked** — never contributes to local personal bests or the global leaderboard)
- **Milestone Celebrations (`×50`, `×100`, `×250`, `×500`, `×1,000`, `×2,500`, …)** — multi-wave neon fireworks, fluttering confetti ribbons, expanding shockwave rings, twinkling stars, and tiered pop-in banners whenever your ball count hits a milestone
- **Automatic Session Save & Crash Recovery** — silently persists round, score, bricks, pickups, in-flight balls, launch angle, speed, and AutoMod state so closing, reloading, or crashing resumes from the exact place you last played
- Smooth 60 FPS aiming (`←`/`→`/`↑`/`↓`, `Shift` fine-tune, or drag-to-aim) with launch angle indicator (`3°`–`90°`)
- Accidental mouse-touch protection (`M:Off` hover mute by default, focus-first click guard, drag-threshold shooting)
- **Speed Control (`F` / `1×`–`8×`)** — speed up any round (`1×`, `2×`, `4×`, `8×`) in manual or AutoMod play, automatically reverting to `1×` when the round finishes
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
