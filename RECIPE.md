# Ricochet

A 60 FPS arcade brick-breaker floating window mod for Herdr, created by Pavel Zagalsky (`zagalsky@gmail.com`), with 9 switchable ball and motion-trail styles, 9 psychedelic hacker SVG backgrounds, keyboard and drag aiming, a 5-continue limit, and an optional GitHub-authenticated global leaderboard.

![Ricochet](preview.png)

## What you see

- **Floating window (`392×600` px):** Deep slate frame (`#0d1017`, 10px rounded corners, 16px padding) that stays on top of the workspace without dimming it.
- **Draggable header bar (`28px` tall) & Tactical control toolbar (`26px` tall):**
  - Header left: `RICOCHET` style-accent badge and `R<round> · ×<balls> · HI <best>` status text.
  - Header right: `🏆` leaderboard toggle, `↻` reset (in-game), and `✕` close.
  - Toolbar: `⚡ AUTO` / `AUTO` AutoMod toggle (`O`), `1×`/`2×`/`4×`/`8×` speed pill (`F`, reverts to `1×` after each round), `BG1`–`BG9` background switcher (`Cmd+1`–`Cmd+9`), `1:Name` style switcher (`1`–`9`), `M:On` / `M:Off` hover-aim toggle (`M`), and live `AI Aiming…` / `AI Locked` / `AI Active` status when AutoMod is on.
- **Playfield (`350×450` px, `7×9` grid of `50×50` px cells):**
  - Full-color SVG psychedelic hacker background layer (`bg1.svg`–`bg9.svg`: Matrix, Outrun, Acid, PCB, Mandala, Glitch, Warp, Thermal, CRT) behind a `#090b1136` readability veil and danger line at row 8 (`#1c2230`, pulsing `#7a2430` / `#f24a5c` when bricks reach row 7).
  - Rounded numbered bricks (`5.5%` cell padding, 7px radius, 8-tier color palette `#44d682` → `#38c6f4`, flashing `#ffffff` for 85ms on hit) and pulsing green `+1` extra-ball pickup rings (`#62f5a5`).
  - Launcher orb, `×N` ball count, and launch angle pill (`↖ 42°` / `↑ 90°` / `↗ 42°`) along the floor line (`y = 8.75`).
- **Boot splash (`1.6s`) & Tactical Cyber HUD Main Menu:** Bouncing demo balls with active style trails behind a centered glass card (`#121724ee`, left accent rail, `RICOCHET` / `Precision Brick Breaker`), three tabular stat cards (`LAST`, `BEST`, `STYLE (1-9)`), `Space · Start New Run` and `T · Global Leaderboard` buttons, and clickable `Pavel Zagalsky · zagalsky@gmail.com` feedback link.
- **Leaderboard overlay (`316px` wide):** GitHub Device Flow sign-in bar and top-8 list showing rank, `@login`, `Clean` or `1C`–`5C` continue count, best round, and score.
- **Footer (`11px`, `#7d89a6`):** Context-sensitive key hints.

## How it behaves

- **Boot & Main Menu:** Plays the `1.6s` animated intro (`Space` skips to menu), then opens the Tactical Cyber HUD Main Menu (`Space` / `Enter` starts Round 1; `T` opens the leaderboard; `1`–`9` switches ball style; `Cmd+1`–`Cmd+9` switches backgrounds; `Esc` / `Q` closes). After Game Over (or pressing `Esc`/`Q` mid-run), returning to the Main Menu displays your last achieved round, score, and `Clean`/`1C`–`5C` status alongside `★ NEW BEST` when beaten.
- **Aiming:**
  - `←` / `→` (`A` / `D` / `H` / `L`) sweep smoothly at `1.05 rad/s` (`0.34 rad/s` with `Shift`) across `-177.1°` to `-2.9°`.
  - `↑` / `↓` (`W` / `S` / `K` / `J`) steepen or flatten the angle on the active side.
  - Clicking an unfocused window focuses it without firing; shooting by mouse requires a deliberate drag (`>= 10px`) and release (right-click or `Esc` cancels). Hover aiming defaults to `Move:Off` (`M` toggles).
- **AutoMod (`O` / `⚡ AUTO`):** Non-blocking two-stage coarse-to-fine physics solver (`auto-solver.js`) that evaluates candidate angles (uniform sweep + brick centers/corners + open ceiling channels + `+1` pickups + wall bounces), refines the top 6 peaks with exact circle-AABB simulation, prioritizes eliminating lethal row-7 bricks and row-6 threats, briefly telegraphs the locked angle, and fires automatically. Speed (`1×`–`8×`), backgrounds (`Cmd+1`–`Cmd+9`), and ball styles (`1`–`9`) remain freely switchable at any time. Any run that enables AutoMod is marked `usedAutoMod` (persisted in session) and excluded from local `bestRound`/`bestScore` updates and global leaderboard submissions.
- **Milestone Celebrations (`celebration.js`):** Triggers tiered non-blocking fireworks, shockwave rings, fluttering confetti, twinkling stars, and an elastic bounce-in milestone banner whenever total ball count reaches `×50, ×100, ×250, ×500, ×1000, ×2500, ×5000, ×10000, ...`.
- **Session Save & Recovery (`session.js`):** Silently persists the active game state (`ricochet.session`) on round start, shot launch, every 1.5s while shooting, aim settle, continue, AutoMod changes, menu pause, and `close()`. Reopening after a stop, reload, or crash restores the exact round, bricks, pickups, in-flight balls, angle, and AutoMod state.
- **Shooting & Physics:** Sub-stepped (`<= 0.004s`) circle-vs-AABB collision with brick damage, burst particles, 10-point interpolated ball motion trails, `F`/`Space` speed toggle (`1× → 2× → 4× → 8×`, auto-reverts to `1×` when the round finishes), and `B` early ball recall.
- **Styles (`1`–`9`) & Backgrounds (`Cmd+1`–`Cmd+9`):** Switches live between 9 ball + trail themes (`1:Classic`, `2:Fireball`, `3:Laser`, `4:Rainbow`, `5:Plasma`, `6:Matrix`, `7:Solar`, `8:Retro`, `9:Ghost`) and 9 SVG backgrounds (`Cmd+1`–`Cmd+9` or clicking `BG1`–`BG9`).
- **Game Over & Continues:** Up to **5 continues** per run (`Continue (N)` button or `C` / `Enter`), clearing the bottom three rows while preserving round/balls/score; `Main Menu` returns to the HUD with your achieved score.
- **Network & GitHub Auth:** Only runs when clicking `🏆` / pressing `T` or syncing a personal best while signed in; uses `https://herdr-ballz-leaderboard.vercel.app` and GitHub Device Flow (`read:user`), and `mailto:zagalsky@gmail.com` when clicking the feedback email link.

## Built from

- `mods/ricochet/mod.json` — `"place": "none"`, `"focusable": true`, `"overlay": { "kind": "window", "key": "ricochet", "keep": true, "width": 392, "height": 600 }`, and `"palette"` entry for `mod.open`.
- `mods/ricochet/main.js` — `RicochetMod` `View` using `gpui-kit` (`View`, `div`, `image`), `gpui-base` (`h_flex`, `v_flex`), `herdr` (`checking`, `closeOverlay`, `nextCommand`, `props`, `shared`, `setShared`), and `fetch` / `cx.open_url` / `cx.write_to_clipboard` / `cx.timer` / `cx.bind_keys`.
- `mods/ricochet/constants.js` — Shared board, physics, speed, and aiming constants.
- `mods/ricochet/auto-solver.js` — Incremental two-stage physics-exact optimal angle solver for AutoMod.
- `mods/ricochet/celebration.js` — Milestone progression (`50, 100, 250, 500, 1000, 2500, ...`) and procedural fireworks/confetti celebration engine.
- `mods/ricochet/session.js` — Session and last-run serialization, validation, and recovery helpers.
- `mods/ricochet/bg1.svg`–`bg9.svg` — 9 full-color vector backgrounds.
- `keys.json` — `"mod:ricochet"` bindings for `cmd-1`..`cmd-9`.
- Persistent shared keys: `ricochet.best`, `ricochet.bestScore`, `ricochet.bestContinues`, `ricochet.style`, `ricochet.bg`, `ricochet.muteMouseMove`, `ricochet.github`, `ricochet.autoMod`, `ricochet.session`, `ricochet.lastRun`.

## Watch out

- `on_mouse_down` in header controls calls `cx.stop_propagation()` and ignores the first click if `!this.handle.is_focused()`, while the header bar background leaves propagation intact so dragging the bar moves the floating window.
- `init()` guards timers and `nextCommand()` loops behind `if (checking()) return;` so `herdr-app check` exits cleanly.

## Done when

- `herdr-app check ~/.config/herdr-app/mods/ricochet` prints `check passed`.
- Opening `Ricochet` via Command Palette displays the `1.6s` boot animation with `Pavel Zagalsky` / `zagalsky@gmail.com`, lands on the Tactical Cyber HUD Main Menu, enters Round 1 on `Space`, responds to `←`/`→`/`↑`/`↓`, `1`–`9` style switching, and `Cmd+1`–`Cmd+9` background switching, enforces max 5 continues clearing 3 rows on Game Over, and opens the `🏆` leaderboard card without errors.
