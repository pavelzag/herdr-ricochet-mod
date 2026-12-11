import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { checking, closeOverlay, nextCommand, props, setShared, shared } from "herdr";

const COLS = 7;
const ROWS = 9;
const CELL = 50;
const BOARD_W = COLS * CELL; // 350
const BOARD_H = ROWS * CELL; // 450
const FLOOR_Y = 8.75;
const BALL_R = 0.14;
const BALL_SPEED = 10.5;
const LAUNCH_INTERVAL = 0.065;
const BRICK_PAD = 0.055;
const MIN_AIM = -Math.PI + 0.05;
const MAX_AIM = -0.05;
const STRAIGHT_UP = -Math.PI / 2;
const DRAG_SHOOT_PX = 10;
const TRAIL_MAX = 10;
const MAX_CONTINUES = 5;
const BOOT_DURATION = 1.6;
const LEADERBOARD_API = "https://herdr-ballz-leaderboard.vercel.app";

const BACKGROUNDS = [
  { id: 1, name: "Matrix", file: "mods/ricochet/bg1.svg" },
  { id: 2, name: "Outrun", file: "mods/ricochet/bg2.svg" },
  { id: 3, name: "Acid", file: "mods/ricochet/bg3.svg" },
  { id: 4, name: "PCB", file: "mods/ricochet/bg4.svg" },
  { id: 5, name: "Mandala", file: "mods/ricochet/bg5.svg" },
  { id: 6, name: "Glitch", file: "mods/ricochet/bg6.svg" },
  { id: 7, name: "Warp", file: "mods/ricochet/bg7.svg" },
  { id: 8, name: "Thermal", file: "mods/ricochet/bg8.svg" },
  { id: 9, name: "CRT", file: "mods/ricochet/bg9.svg" },
];

const PALETTE = [
  "#44d682", // 1..3
  "#a5e041", // 4..7
  "#f6c83a", // 8..14
  "#f88630", // 15..24
  "#f24a5c", // 25..39
  "#da44b9", // 40..59
  "#8462f6", // 60..89
  "#38c6f4", // 90+
];

const STYLES = [
  {
    id: 1,
    name: "Classic",
    short: "Clsc",
    accent: "#48daff",
    ballBg: "#ebf8ff",
    coreBg: "#ffffff",
    auraBg: "#48daff33",
    aimRgb: [103, 200, 255],
    trailColors: ["#48daff", "#38a9e0", "#226fa3"],
    trailMode: "taper",
    shape: "glossy",
  },
  {
    id: 2,
    name: "Fireball",
    short: "Fire",
    accent: "#ff7b29",
    ballBg: "#ff6a1a",
    coreBg: "#ffe46b",
    auraBg: "#ff480044",
    aimRgb: [255, 145, 64],
    trailColors: ["#ffe066", "#ff8424", "#e63922", "#8f1d14"],
    trailMode: "flame",
    shape: "core",
  },
  {
    id: 3,
    name: "Laser",
    short: "Lasr",
    accent: "#ff4fd8",
    ballBg: "#0d1017",
    coreBg: "#ff4fd8",
    auraBg: "#00f0ff44",
    aimRgb: [255, 96, 224],
    trailColors: ["#00f5ff", "#ff4fd8", "#9d4edd"],
    trailMode: "beam",
    shape: "ring",
  },
  {
    id: 4,
    name: "Rainbow",
    short: "Rnbw",
    accent: "#ff6ec7",
    ballBg: "#ffffff",
    coreBg: "#ffe66d",
    auraBg: "#ff6ec738",
    aimRgb: [168, 235, 255],
    trailColors: ["#ff4d6d", "#ff9e00", "#ffea00", "#38e54d", "#00bbf9", "#9b5de5"],
    trailMode: "beam",
    shape: "rainbow",
  },
  {
    id: 5,
    name: "Plasma",
    short: "Plsm",
    accent: "#b57bff",
    ballBg: "#8a4fff",
    coreBg: "#e9d5ff",
    auraBg: "#b57bff44",
    aimRgb: [181, 123, 255],
    trailColors: ["#e0aaff", "#9d4edd", "#5a189a"],
    trailMode: "spark",
    shape: "core",
  },
  {
    id: 6,
    name: "Matrix",
    short: "Mtrx",
    accent: "#39ff88",
    ballBg: "#0d2818",
    coreBg: "#39ff88",
    auraBg: "#39ff8838",
    aimRgb: [57, 255, 136],
    trailColors: ["#80ffaa", "#39ff88", "#169c4c", "#0c5228"],
    trailMode: "dash",
    shape: "ring",
  },
  {
    id: 7,
    name: "Solar",
    short: "Solr",
    accent: "#ffd147",
    ballBg: "#ffb703",
    coreBg: "#fff3b0",
    auraBg: "#ffd14744",
    aimRgb: [255, 209, 71],
    trailColors: ["#fff3b0", "#ffd147", "#fb8500"],
    trailMode: "spark",
    shape: "star",
  },
  {
    id: 8,
    name: "Retro",
    short: "Retr",
    accent: "#5ce1e6",
    ballBg: "#5ce1e6",
    coreBg: "#ffffff",
    auraBg: "#5ce1e630",
    aimRgb: [92, 225, 230],
    trailColors: ["#ffffff", "#5ce1e6", "#3888b8"],
    trailMode: "pixel",
    shape: "pixel",
  },
  {
    id: 9,
    name: "Ghost",
    short: "Ghst",
    accent: "#a5b4fc",
    ballBg: "#cbd5ffaa",
    coreBg: "#ffffffcc",
    auraBg: "#818cf830",
    aimRgb: [165, 180, 252],
    trailColors: ["#e0e7ff99", "#a5b4fc77", "#6366f155", "#4338ca33"],
    trailMode: "beam",
    shape: "ghost",
  },
];

function brickColor(hp) {
  if (hp <= 3) return PALETTE[0];
  if (hp <= 7) return PALETTE[1];
  if (hp <= 14) return PALETTE[2];
  if (hp <= 24) return PALETTE[3];
  if (hp <= 39) return PALETTE[4];
  if (hp <= 59) return PALETTE[5];
  if (hp <= 89) return PALETTE[6];
  return PALETTE[7];
}

function brickTextColor(hp) {
  return hp <= 14 ? "#0e1118" : "#f8fbff";
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export default class RicochetMod extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.bestRound = Number(shared("ricochet.best") ?? shared("ballz.best") ?? 0) || 0;
    this.bestScore = Number(shared("ricochet.bestScore") ?? shared("ballz.bestScore") ?? 0) || 0;
    const savedMute = shared("ricochet.muteMouseMove") ?? shared("ballz.muteMouseMove");
    this.muteMouseMove = savedMute === undefined || savedMute === null ? true : Boolean(savedMute);
    const savedStyle = Number(shared("ricochet.style") ?? shared("ballz.style") ?? 1);
    this.styleIdx = savedStyle >= 1 && savedStyle <= STYLES.length ? savedStyle - 1 : 0;
    const savedBg = Number(shared("ricochet.bg") ?? shared("ballz.bg") ?? 1);
    this.bgIdx = savedBg >= 1 && savedBg <= BACKGROUNDS.length ? savedBg - 1 : 0;
    this.ghAuth = shared("ricochet.github") ?? shared("ballz.github") ?? null;
    this.lastRun = null; // { round, score, continues, isNewBest }
    this.showLeaderboard = false;
    this.lbEntries = [];
    this.lbConfigured = true;
    this.lbLoading = false;
    this.lbError = null;
    this.lbStatus = null;
    this.deviceFlow = null;
    this.pollTask = null;
    this.held = { left: false, right: false, up: false, down: false, shift: false };
    this.drag = null;
    this.lastSide = 1;

    this.phase = "boot";
    this.bootTime = 0;
    this.animTime = 0;
    this.demoBalls = this.makeDemoBalls();
    this.round = 0;
    this.continues = 0;
    this.newBest = false;
    this.score = 0;
    this.totalBalls = 1;
    this.pendingExtra = 0;
    this.ballsToLaunch = 0;
    this.launchTimer = 0;
    this.launchX = COLS / 2;
    this.nextLaunchX = null;
    this.aimAngle = STRAIGHT_UP + 0.22;
    this.speedMult = 1;
    this.bricks = [];
    this.pickups = [];
    this.balls = [];
    this.particles = [];

    if (checking()) return;

    this.handle.focus();
    cx.bind_keys(
      BACKGROUNDS.map((bg) => ({
        keystroke: `cmd-${bg.id}`,
        action: `ricochet:bg${bg.id}`,
        context: "Ricochet",
      })),
    );
    cx.spawn(async (cx) => {
      for (;;) {
        const cmd = await nextCommand();
        if (cmd === "focus") {
          this.handle.focus();
        } else if (cmd.startsWith("bg")) {
          const n = Number(cmd.slice(2));
          if (n >= 1 && n <= BACKGROUNDS.length) {
            this.setBg(n - 1);
          }
        }
        cx.notify();
      }
    });
    this.lastMs = Date.now();
    this.timer = cx.timer.every(16, (cx) => {
      const now = Date.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastMs) / 1000));
      this.lastMs = now;
      if (!this.handle.is_focused()) {
        this.clearHeldKeys();
      }
      if (this.update(dt)) {
        if (this.pendingScoreSync) {
          this.pendingScoreSync = false;
          this.submitScore(cx, Math.max(this.round, this.bestRound), Math.max(this.score, this.bestScore));
        }
        cx.notify();
      }
    });
  }

  close() {
    this.timer?.cancel();
    this.timer = null;
    this.pollTask?.cancel();
    this.pollTask = null;
  }

  makeDemoBalls() {
    const angles = [-0.55, -1.15, -2.05, -2.55, -0.82];
    return angles.map((ang, i) => ({
      x: 1.2 + i * 1.15,
      y: 2.2 + (i % 3) * 1.6,
      vx: Math.cos(ang) * 5.8,
      vy: Math.sin(ang) * 5.8,
      trail: [],
    }));
  }

  activeStyle() {
    return STYLES[this.styleIdx] ?? STYLES[0];
  }

  setStyle(indexZeroBased) {
    const idx = ((indexZeroBased % STYLES.length) + STYLES.length) % STYLES.length;
    this.styleIdx = idx;
    setShared("ricochet.style", idx + 1);
  }

  activeBg() {
    return BACKGROUNDS[this.bgIdx] ?? BACKGROUNDS[0];
  }

  setBg(indexZeroBased) {
    const idx = ((indexZeroBased % BACKGROUNDS.length) + BACKGROUNDS.length) % BACKGROUNDS.length;
    this.bgIdx = idx;
    setShared("ricochet.bg", idx + 1);
  }

  clearHeldKeys() {
    this.held.left = false;
    this.held.right = false;
    this.held.up = false;
    this.held.down = false;
    this.held.shift = false;
  }

  enterMenu(recordLastRun = false) {
    if (recordLastRun && this.round > 0) {
      this.lastRun = {
        round: this.round,
        score: this.score,
        continues: this.continues,
        isNewBest: this.newBest,
      };
    }
    this.phase = "menu";
    this.balls = [];
    this.ballsToLaunch = 0;
    this.drag = null;
    this.clearHeldKeys();
    if (this.demoBalls.length === 0) {
      this.demoBalls = this.makeDemoBalls();
    }
  }

  startNewGame() {
    this.phase = "aiming";
    this.showLeaderboard = false;
    this.round = 0;
    this.continues = 0;
    this.newBest = false;
    this.score = 0;
    this.totalBalls = 1;
    this.pendingExtra = 0;
    this.ballsToLaunch = 0;
    this.launchTimer = 0;
    this.launchX = COLS / 2;
    this.nextLaunchX = null;
    this.aimAngle = STRAIGHT_UP + 0.22;
    this.lastSide = 1;
    this.speedMult = 1;
    this.bricks = [];
    this.pickups = [];
    this.balls = [];
    this.particles = [];
    this.drag = null;
    this.startNextRound();
  }

  continueGame() {
    if (this.phase !== "gameover" || this.continues >= MAX_CONTINUES) return;
    this.bricks = this.bricks.filter((b) => b.row < ROWS - 3);
    this.pickups = this.pickups.filter((p) => p.row < ROWS - 1);
    this.balls = [];
    this.ballsToLaunch = 0;
    this.pendingExtra = 0;
    this.speedMult = 1;
    this.continues += 1;
    this.drag = null;
    this.phase = "aiming";
  }

  dangerActive() {
    return (this.phase === "aiming" || this.phase === "shooting") && this.bricks.some((b) => b.row >= ROWS - 2);
  }

  startNextRound() {
    this.round += 1;
    if (this.round > this.bestRound) {
      this.bestRound = this.round;
      this.newBest = true;
      setShared("ricochet.best", this.bestRound);
    }
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      setShared("ricochet.bestScore", this.bestScore);
    }

    for (const b of this.bricks) b.row += 1;
    for (const p of this.pickups) p.row += 1;

    const keptPickups = [];
    for (const p of this.pickups) {
      if (p.row >= ROWS - 1) {
        this.totalBalls += 1;
      } else {
        keptPickups.push(p);
      }
    }
    this.pickups = keptPickups;

    if (this.bricks.some((b) => b.row >= ROWS - 1)) {
      this.phase = "gameover";
      this.lastRun = {
        round: this.round,
        score: this.score,
        continues: this.continues,
        isNewBest: this.newBest,
      };
      return;
    }

    this.spawnTopRow();
  }

  spawnTopRow() {
    const cols = [0, 1, 2, 3, 4, 5, 6];
    for (let i = cols.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cols[i], cols[j]] = [cols[j], cols[i]];
    }

    this.pickups.push({ col: cols[0], row: 1, pulse: 0 });

    const maxBricks = this.round >= 4 ? 5 : 4;
    const count = 2 + Math.floor(Math.random() * (maxBricks - 1));
    for (let i = 1; i <= count && i < cols.length; i++) {
      const heavy = this.round >= 3 && Math.floor(Math.random() * 6) === 0;
      const hp = heavy ? this.round * 2 : this.round;
      this.bricks.push({ col: cols[i], row: 1, hp, maxHp: hp, flash: 0 });
    }
  }

  adjustAim(delta) {
    if (this.phase !== "aiming") return;
    this.aimAngle = clamp(this.aimAngle + delta, MIN_AIM, MAX_AIM);
    if (this.aimAngle < STRAIGHT_UP - 1e-4) {
      this.lastSide = -1;
    } else if (this.aimAngle > STRAIGHT_UP + 1e-4) {
      this.lastSide = 1;
    }
  }

  adjustElevation(delta) {
    if (this.phase !== "aiming") return;
    if (delta > 0) {
      if (this.aimAngle < STRAIGHT_UP) {
        this.aimAngle = Math.min(STRAIGHT_UP, this.aimAngle + delta);
      } else if (this.aimAngle > STRAIGHT_UP) {
        this.aimAngle = Math.max(STRAIGHT_UP, this.aimAngle - delta);
      }
      return;
    }
    const amt = -delta;
    if (this.aimAngle < STRAIGHT_UP - 1e-4 || (Math.abs(this.aimAngle - STRAIGHT_UP) <= 1e-4 && this.lastSide < 0)) {
      this.lastSide = -1;
      this.aimAngle = Math.max(MIN_AIM, this.aimAngle - amt);
    } else {
      this.lastSide = 1;
      this.aimAngle = Math.min(MAX_AIM, this.aimAngle + amt);
    }
  }

  aimTowardPx(px, py) {
    if (this.phase !== "aiming") return false;
    const bx = px / CELL;
    const by = py / CELL;
    if (by >= FLOOR_Y - 0.03) return false;
    const angle = Math.atan2(by - FLOOR_Y, bx - this.launchX);
    this.aimAngle = clamp(angle, MIN_AIM, MAX_AIM);
    if (this.aimAngle < STRAIGHT_UP - 1e-4) {
      this.lastSide = -1;
    } else if (this.aimAngle > STRAIGHT_UP + 1e-4) {
      this.lastSide = 1;
    }
    return true;
  }

  shoot() {
    if (this.phase !== "aiming") return;
    this.phase = "shooting";
    this.ballsToLaunch = this.totalBalls;
    this.launchTimer = 0;
    this.nextLaunchX = null;
    this.pendingExtra = 0;
    this.drag = null;
    this.spawnOneBall();
  }

  cycleSpeed() {
    if (this.phase !== "shooting") return;
    this.speedMult = this.speedMult === 1 ? 2 : this.speedMult === 2 ? 4 : 1;
  }

  toggleMuteMouseMove() {
    this.muteMouseMove = !this.muteMouseMove;
    setShared("ricochet.muteMouseMove", this.muteMouseMove);
  }

  toggleLeaderboard(cx) {
    this.showLeaderboard = !this.showLeaderboard;
    if (this.showLeaderboard) {
      this.fetchLeaderboard(cx);
    }
  }

  fetchLeaderboard(cx) {
    this.lbLoading = true;
    this.lbError = null;
    cx.spawn(async (cx) => {
      try {
        const res = await fetch(`${LEADERBOARD_API}/api/leaderboard`);
        const data = await res.json();
        if (!res.ok) {
          this.lbError = data?.error || `HTTP ${res.status}`;
        } else {
          this.lbConfigured = Boolean(data?.configured);
          this.lbEntries = Array.isArray(data?.entries) ? data.entries : [];
        }
      } catch (err) {
        this.lbError = String(err);
      } finally {
        this.lbLoading = false;
        cx.notify();
      }
    });
  }

  submitScore(cx, roundOverride = null, scoreOverride = null) {
    const token = this.ghAuth?.token;
    if (!token) return;
    const round = roundOverride ?? Math.max(this.round, this.bestRound);
    const score = scoreOverride ?? Math.max(this.score, this.bestScore);
    if (round < 1) return;

    cx.spawn(async (cx) => {
      try {
        const res = await fetch(`${LEADERBOARD_API}/api/score`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            round,
            score,
            continues: this.continues ?? 0,
          }),
        });
        const data = await res.json();
        if (res.status === 401) {
          this.signOutGitHub();
          this.lbError = "GitHub session expired. Please sign in again.";
        } else if (res.ok && data?.ok) {
          this.lbStatus = data.rank ? `Rank #${data.rank} on global board` : "Score synced";
          if (this.showLeaderboard) {
            this.fetchLeaderboard(cx);
          }
        } else if (data?.error) {
          this.lbStatus = data.error === "storage_not_configured"
            ? "Attach Upstash Redis on Vercel to save scores"
            : data.error;
        }
      } catch {
        // Offline or transient network error
      }
      cx.notify();
    });
  }

  startGitHubLogin(cx) {
    this.pollTask?.cancel();
    this.pollTask = null;
    this.lbError = null;
    this.lbStatus = "Starting GitHub Device Flow…";

    cx.spawn(async (cx) => {
      try {
        const res = await fetch(`${LEADERBOARD_API}/api/auth/device`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          this.lbError = data.hint || data.error_description || data.error || `HTTP ${res.status}`;
          this.lbStatus = null;
          cx.notify();
          return;
        }
        this.deviceFlow = {
          device_code: data.device_code,
          user_code: data.user_code,
          verification_uri: data.verification_uri || "https://github.com/login/device",
          interval: Math.max(5, Number(data.interval || 5)),
          expiresAt: Date.now() + Number(data.expires_in || 900) * 1000,
        };
        cx.write_to_clipboard(data.user_code);
        cx.open_url(this.deviceFlow.verification_uri);
        this.lbStatus = `Code ${data.user_code} copied! Approve in browser…`;
        cx.notify();
        this.scheduleDevicePoll(cx);
      } catch (err) {
        this.lbError = String(err);
        this.lbStatus = null;
        cx.notify();
      }
    });
  }

  scheduleDevicePoll(cx) {
    if (!this.deviceFlow) return;
    if (Date.now() >= this.deviceFlow.expiresAt) {
      this.deviceFlow = null;
      this.lbError = "Device code expired. Try again.";
      this.lbStatus = null;
      return;
    }
    const waitMs = (this.deviceFlow.interval || 5) * 1000;
    this.pollTask = cx.timer.after(waitMs, (cx) => {
      this.pollDeviceOnce(cx);
    });
  }

  pollDeviceOnce(cx) {
    const flow = this.deviceFlow;
    if (!flow) return;
    cx.spawn(async (cx) => {
      try {
        const res = await fetch(`${LEADERBOARD_API}/api/auth/poll`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ device_code: flow.device_code }),
        });
        const data = await res.json();
        if (data.status === "authorized" && data.access_token && data.user) {
          this.ghAuth = { token: data.access_token, user: data.user };
          setShared("ricochet.github", this.ghAuth);
          this.deviceFlow = null;
          this.lbError = null;
          this.lbStatus = `Signed in as @${data.user.login}`;
          this.submitScore(cx, Math.max(this.round, this.bestRound), Math.max(this.score, this.bestScore));
          this.fetchLeaderboard(cx);
          cx.notify();
          return;
        }
        if (data.status === "pending") {
          if (data.error === "slow_down") {
            flow.interval = (flow.interval || 5) + 5;
          } else if (data.error === "expired_token" || data.error === "access_denied") {
            this.deviceFlow = null;
            this.lbError = data.error === "access_denied" ? "GitHub sign-in cancelled." : "Code expired.";
            this.lbStatus = null;
            cx.notify();
            return;
          }
          this.scheduleDevicePoll(cx);
          return;
        }
        this.deviceFlow = null;
        this.lbError = data.error || "Sign-in failed.";
        this.lbStatus = null;
      } catch {
        this.scheduleDevicePoll(cx);
        return;
      }
      cx.notify();
    });
  }

  cancelDeviceFlow() {
    this.pollTask?.cancel();
    this.pollTask = null;
    this.deviceFlow = null;
    this.lbStatus = null;
  }

  signOutGitHub() {
    this.cancelDeviceFlow();
    this.ghAuth = null;
    setShared("ricochet.github", null);
    this.lbStatus = "Signed out";
  }

  recallBalls() {
    if (this.phase !== "shooting") return;
    this.ballsToLaunch = 0;
    this.balls = [];
    this.finishTurn();
  }

  spawnOneBall() {
    if (this.ballsToLaunch <= 0) return;
    this.ballsToLaunch -= 1;
    const y = FLOOR_Y - BALL_R - 0.01;
    this.balls.push({
      x: this.launchX,
      y,
      vx: Math.cos(this.aimAngle) * BALL_SPEED,
      vy: Math.sin(this.aimAngle) * BALL_SPEED,
      trail: [{ x: this.launchX, y }],
    });
  }

  finishTurn() {
    this.totalBalls += this.pendingExtra;
    this.pendingExtra = 0;
    if (this.nextLaunchX !== null) {
      this.launchX = clamp(this.nextLaunchX, 0.45, COLS - 0.45);
      this.nextLaunchX = null;
    }
    this.speedMult = 1;
    this.phase = "aiming";
    this.startNextRound();
  }

  stepDemoBalls(realDt) {
    for (const b of this.demoBalls) {
      b.x += b.vx * realDt;
      b.y += b.vy * realDt;
      if (b.x - BALL_R <= 0) {
        b.x = BALL_R + 1e-4;
        b.vx = Math.abs(b.vx);
      } else if (b.x + BALL_R >= COLS) {
        b.x = COLS - BALL_R - 1e-4;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y - BALL_R <= 0) {
        b.y = BALL_R + 1e-4;
        b.vy = Math.abs(b.vy);
      } else if (b.y + BALL_R >= ROWS - 0.3) {
        b.y = ROWS - 0.3 - BALL_R - 1e-4;
        b.vy = -Math.abs(b.vy);
      }
      const last = b.trail[0];
      if (!last || Math.hypot(b.x - last.x, b.y - last.y) >= 0.04) {
        b.trail.unshift({ x: b.x, y: b.y });
        if (b.trail.length > TRAIL_MAX) b.trail.pop();
      }
    }
  }

  update(realDt) {
    this.animTime += realDt;
    let dirty = false;

    if (this.phase === "boot") {
      this.bootTime += realDt;
      this.stepDemoBalls(realDt);
      if (this.bootTime >= BOOT_DURATION) {
        this.phase = "menu";
      }
      return true;
    }

    if (this.phase === "menu") {
      this.stepDemoBalls(realDt);
      return true;
    }

    if (this.phase === "aiming") {
      const rate = this.held.shift ? 0.34 : 1.05;
      const step = rate * realDt;
      if (this.held.left && !this.held.right) {
        this.adjustAim(-step);
        dirty = true;
      } else if (this.held.right && !this.held.left) {
        this.adjustAim(step);
        dirty = true;
      }
      if (this.held.up && !this.held.down) {
        this.adjustElevation(step);
        dirty = true;
      } else if (this.held.down && !this.held.up) {
        this.adjustElevation(-step);
        dirty = true;
      }
    }

    for (const b of this.bricks) {
      if (b.flash > 0) {
        b.flash = Math.max(0, b.flash - realDt);
        dirty = true;
      }
    }
    for (const p of this.pickups) {
      p.pulse += realDt * 4.5;
      dirty = true;
    }
    if (this.dangerActive()) dirty = true;

    if (this.particles.length > 0) {
      dirty = true;
      const nextP = [];
      for (const p of this.particles) {
        p.x += p.vx * realDt;
        p.y += p.vy * realDt;
        p.vy += 4.5 * realDt;
        p.life -= realDt;
        if (p.life > 0) nextP.push(p);
      }
      this.particles = nextP;
    }

    if (this.phase !== "shooting") {
      return dirty;
    }

    const simDt = realDt * this.speedMult;
    const steps = Math.max(1, Math.ceil(simDt / 0.004));
    const stepDt = simDt / steps;

    for (let s = 0; s < steps; s++) {
      if (this.ballsToLaunch > 0) {
        this.launchTimer += stepDt;
        while (this.launchTimer >= LAUNCH_INTERVAL && this.ballsToLaunch > 0) {
          this.launchTimer -= LAUNCH_INTERVAL;
          this.spawnOneBall();
        }
      }
      this.stepBalls(stepDt);
      if (this.balls.length === 0 && this.ballsToLaunch === 0) {
        const prevBest = this.bestRound;
        this.finishTurn();
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          setShared("ricochet.bestScore", this.bestScore);
        }
        if (this.ghAuth?.token && (this.bestRound > prevBest || this.phase === "gameover")) {
          this.pendingScoreSync = true;
        }
        break;
      }
    }

    for (const ball of this.balls) {
      const last = ball.trail[0];
      if (!last || Math.hypot(ball.x - last.x, ball.y - last.y) >= 0.04) {
        ball.trail.unshift({ x: ball.x, y: ball.y });
        if (ball.trail.length > TRAIL_MAX) {
          ball.trail.pop();
        }
      }
    }
    return true;
  }

  stepBalls(dt) {
    const active = [];
    for (const ball of this.balls) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - BALL_R <= 0) {
        ball.x = BALL_R + 1e-4;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + BALL_R >= COLS) {
        ball.x = COLS - BALL_R - 1e-4;
        ball.vx = -Math.abs(ball.vx);
      }
      if (ball.y - BALL_R <= 0) {
        ball.y = BALL_R + 1e-4;
        ball.vy = Math.abs(ball.vy);
      }

      for (const b of this.bricks) {
        if (b.hp <= 0) continue;
        const minX = b.col + BRICK_PAD;
        const maxX = b.col + 1 - BRICK_PAD;
        const minY = b.row + BRICK_PAD;
        const maxY = b.row + 1 - BRICK_PAD;
        const cx = clamp(ball.x, minX, maxX);
        const cy = clamp(ball.y, minY, maxY);
        const dx = ball.x - cx;
        const dy = ball.y - cy;
        const distSq = dx * dx + dy * dy;

        if (distSq < BALL_R * BALL_R) {
          if (distSq > 1e-10) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = cx + nx * (BALL_R + 1e-4);
            ball.y = cy + ny * (BALL_R + 1e-4);
            const dot = ball.vx * nx + ball.vy * ny;
            if (dot < 0) {
              ball.vx -= 2 * dot * nx;
              ball.vy -= 2 * dot * ny;
            }
          } else {
            const l = Math.abs(ball.x - minX);
            const r = Math.abs(maxX - ball.x);
            const t = Math.abs(ball.y - minY);
            const bt = Math.abs(maxY - ball.y);
            const m = Math.min(l, r, t, bt);
            if (m === l) {
              ball.x = minX - BALL_R - 1e-4;
              ball.vx = -Math.abs(ball.vx);
            } else if (m === r) {
              ball.x = maxX + BALL_R + 1e-4;
              ball.vx = Math.abs(ball.vx);
            } else if (m === t) {
              ball.y = minY - BALL_R - 1e-4;
              ball.vy = -Math.abs(ball.vy);
            } else {
              ball.y = maxY + BALL_R + 1e-4;
              ball.vy = Math.abs(ball.vy);
            }
          }

          const minVy = 0.16 * BALL_SPEED;
          if (Math.abs(ball.vy) < minVy) {
            ball.vy = ball.vy >= 0 ? minVy : -minVy;
          }
          const mag = Math.hypot(ball.vx, ball.vy);
          if (mag > 1e-6) {
            ball.vx = (ball.vx / mag) * BALL_SPEED;
            ball.vy = (ball.vy / mag) * BALL_SPEED;
          }

          b.hp -= 1;
          b.flash = 0.085;
          this.score += 1;

          const col = brickColor(Math.max(1, b.hp));
          const count = b.hp === 0 ? 7 : 2;
          for (let k = 0; k < count; k++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.2 + Math.random() * 2.8;
            this.particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 0.8,
              life: 0.28 + Math.random() * 0.16,
              maxLife: 0.44,
              color: col,
            });
          }
          break;
        }
      }

      const nextPickups = [];
      for (const p of this.pickups) {
        const px = p.col + 0.5;
        const py = p.row + 0.5;
        const dx = ball.x - px;
        const dy = ball.y - py;
        const hitR = BALL_R + 0.25;
        if (dx * dx + dy * dy <= hitR * hitR) {
          this.pendingExtra += 1;
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2;
            this.particles.push({
              x: px,
              y: py,
              vx: Math.cos(ang) * 2.4,
              vy: Math.sin(ang) * 2.4,
              life: 0.28,
              maxLife: 0.28,
              color: "#62f5a5",
            });
          }
        } else {
          nextPickups.push(p);
        }
      }
      this.pickups = nextPickups;
      this.bricks = this.bricks.filter((b) => b.hp > 0);

      if (ball.y + BALL_R >= FLOOR_Y && ball.vy > 0) {
        if (this.nextLaunchX === null) {
          this.nextLaunchX = clamp(ball.x, 0.45, COLS - 0.45);
        }
        continue;
      }
      active.push(ball);
    }
    this.balls = active;
  }

  aimPreview() {
    if (this.phase !== "aiming") return [];
    const pts = [];
    let x = this.launchX;
    let y = FLOOR_Y - BALL_R - 0.01;
    let vx = Math.cos(this.aimAngle);
    let vy = Math.sin(this.aimAngle);
    const step = 0.04;
    let bounces = 0;
    let traveled = 0;

    while (traveled < 14.0) {
      x += vx * step;
      y += vy * step;
      traveled += step;

      if (x - BALL_R <= 0) {
        x = BALL_R + 1e-4;
        vx = Math.abs(vx);
        bounces += 1;
      } else if (x + BALL_R >= COLS) {
        x = COLS - BALL_R - 1e-4;
        vx = -Math.abs(vx);
        bounces += 1;
      }
      if (y - BALL_R <= 0) {
        y = BALL_R + 1e-4;
        vy = Math.abs(vy);
        bounces += 1;
      }
      if (y >= FLOOR_Y) break;

      const hit = this.bricks.some((b) => {
        const cx = clamp(x, b.col + BRICK_PAD, b.col + 1 - BRICK_PAD);
        const cy = clamp(y, b.row + BRICK_PAD, b.row + 1 - BRICK_PAD);
        const dx = x - cx;
        const dy = y - cy;
        return dx * dx + dy * dy < BALL_R * BALL_R;
      });
      if (hit) {
        pts.push({ x, y });
        break;
      }
      pts.push({ x, y });
      if (bounces > 2) break;
    }
    return pts;
  }

  onKeyDown(ev, cx) {
    const k = ev.key;
    const mods = ev.modifiers ?? {};
    this.held.shift = Boolean(mods.shift);
    const nudge = this.held.shift ? 0.004 : 0.01;

    if (mods.platform && !mods.control && !mods.alt && k >= "1" && k <= "9" && k.length === 1) {
      this.setBg(Number(k) - 1);
      cx.notify();
      return;
    }

    if (!mods.platform && !mods.control && !mods.alt && k >= "1" && k <= "9" && k.length === 1) {
      this.setStyle(Number(k) - 1);
      cx.notify();
      return;
    }

    if (k === "t") {
      this.toggleLeaderboard(cx);
      cx.notify();
      return;
    }

    if (k === "escape" || k === "q") {
      if (this.showLeaderboard) {
        this.showLeaderboard = false;
        cx.notify();
        return;
      }
      if (this.drag) {
        this.drag = null;
        cx.notify();
        return;
      }
      if (this.phase === "aiming" || this.phase === "shooting" || this.phase === "gameover") {
        this.enterMenu(true);
        cx.notify();
        return;
      }
      const ov = props()?.overlay;
      if (ov) closeOverlay(ov);
      return;
    }

    if (this.showLeaderboard) {
      return;
    }

    if (this.phase === "boot") {
      if (k === "space" || k === "enter" || ev.key_char === " ") {
        this.phase = "menu";
        cx.notify();
      }
      return;
    }

    if (this.phase === "menu") {
      if (k === "space" || k === "enter" || ev.key_char === " ") {
        this.startNewGame();
        cx.notify();
      } else if (k === "m") {
        this.toggleMuteMouseMove();
        cx.notify();
      }
      return;
    }

    if (k === "r") {
      this.startNewGame();
      cx.notify();
      return;
    }
    if (k === "c" && this.phase === "gameover") {
      this.continueGame();
      cx.notify();
      return;
    }
    if (k === "left" || k === "a" || k === "h") {
      this.held.left = true;
      if (!ev.is_held) {
        this.adjustAim(-nudge);
        cx.notify();
      }
      return;
    }
    if (k === "right" || k === "d" || k === "l") {
      this.held.right = true;
      if (!ev.is_held) {
        this.adjustAim(nudge);
        cx.notify();
      }
      return;
    }
    if (k === "up" || k === "w" || k === "k") {
      this.held.up = true;
      if (!ev.is_held) {
        this.adjustElevation(nudge);
        cx.notify();
      }
      return;
    }
    if (k === "down" || k === "s" || k === "j") {
      this.held.down = true;
      if (!ev.is_held) {
        this.adjustElevation(-nudge);
        cx.notify();
      }
      return;
    }
    if (k === "f") {
      this.cycleSpeed();
      cx.notify();
      return;
    }
    if (k === "b") {
      this.recallBalls();
      cx.notify();
      return;
    }
    if (k === "m") {
      this.toggleMuteMouseMove();
      cx.notify();
      return;
    }
    if (k === "space" || k === "enter" || ev.key_char === " ") {
      if (this.phase === "aiming") {
        this.shoot();
      } else if (this.phase === "shooting") {
        this.cycleSpeed();
      } else if (this.phase === "gameover") {
        if (k === "enter" && this.continues < MAX_CONTINUES) {
          this.continueGame();
        } else {
          this.enterMenu(true);
        }
      }
      cx.notify();
    }
  }

  onKeyUp(ev) {
    const k = ev.key;
    this.held.shift = Boolean(ev.modifiers?.shift);
    if (k === "left" || k === "a" || k === "h") this.held.left = false;
    if (k === "right" || k === "d" || k === "l") this.held.right = false;
    if (k === "up" || k === "w" || k === "k") this.held.up = false;
    if (k === "down" || k === "s" || k === "j") this.held.down = false;
  }

  renderTrail(board, ball, style, ballDiam) {
    const pts = ball.trail;
    if (!pts || pts.length < 2) return;
    const cols = style.trailColors;

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segDist = Math.hypot(a.x - b.x, a.y - b.y);
      const subSteps = style.trailMode === "dash" ? 1 : Math.min(4, Math.max(1, Math.ceil(segDist / 0.08)));

      for (let s = 0; s < subSteps; s++) {
        const u = s / subSteps;
        const t = (i + u) / (pts.length - 1);
        const px = a.x + (b.x - a.x) * u;
        const py = a.y + (b.y - a.y) * u;
        const c = cols[Math.min(cols.length - 1, Math.floor(t * cols.length))];

        if (style.trailMode === "pixel") {
          if (s > 0) continue;
          const sz = Math.max(3, ballDiam * (1 - t * 0.7));
          board.child(
            div().absolute().left(px * CELL - sz / 2).top(py * CELL - sz / 2).w(sz).h(sz).rounded(1).bg(c),
          );
        } else if (style.trailMode === "flame") {
          const jitter = Math.sin(this.animTime * 40 + i * 2.1 + s) * 2.2 * t;
          const sz = Math.max(3, ballDiam * (0.85 - t * 0.65));
          board.child(
            div()
              .absolute()
              .left(px * CELL - sz / 2 + jitter)
              .top(py * CELL - sz / 2)
              .w(sz)
              .h(sz)
              .rounded_full()
              .bg(c),
          );
        } else if (style.trailMode === "spark") {
          const offset = (i % 2 === 0 ? 1 : -1) * Math.sin(this.animTime * 28 + i) * 3 * t;
          const sz = Math.max(2.5, ballDiam * (0.72 - t * 0.5));
          board.child(
            div()
              .absolute()
              .left(px * CELL - sz / 2 + offset)
              .top(py * CELL - sz / 2 - offset * 0.5)
              .w(sz)
              .h(sz)
              .rounded_full()
              .bg(c),
          );
        } else if (style.trailMode === "dash") {
          const sz = Math.max(3, ballDiam * (0.68 - t * 0.4));
          board.child(
            div().absolute().left(px * CELL - sz / 2).top(py * CELL - sz / 2).w(sz).h(sz).rounded(2).bg(c),
          );
        } else if (style.trailMode === "beam") {
          const sz = Math.max(3.5, ballDiam * (0.78 - t * 0.45));
          board.child(
            div().absolute().left(px * CELL - sz / 2).top(py * CELL - sz / 2).w(sz).h(sz).rounded_full().bg(c),
          );
        } else {
          const sz = Math.max(2.5, ballDiam * (0.72 - t * 0.52));
          board.child(
            div().absolute().left(px * CELL - sz / 2).top(py * CELL - sz / 2).w(sz).h(sz).rounded_full().bg(c),
          );
        }
      }
    }
  }

  renderBall(board, ball, style, ballDiam) {
    const cxPx = ball.x * CELL;
    const cyPx = ball.y * CELL;
    const auraDiam = ballDiam + 6;

    board.child(
      div()
        .absolute()
        .left(cxPx - auraDiam / 2)
        .top(cyPx - auraDiam / 2)
        .w(auraDiam)
        .h(auraDiam)
        .rounded(style.shape === "pixel" ? 3 : 999)
        .bg(style.auraBg),
    );

    if (style.shape === "pixel") {
      board.child(
        div()
          .absolute()
          .left(cxPx - ballDiam / 2)
          .top(cyPx - ballDiam / 2)
          .w(ballDiam)
          .h(ballDiam)
          .rounded(2)
          .bg(style.ballBg)
          .child(div().absolute().left(2).top(2).w(4).h(4).bg(style.coreBg)),
      );
      return;
    }

    if (style.shape === "ring") {
      board.child(
        div()
          .absolute()
          .left(cxPx - ballDiam / 2)
          .top(cyPx - ballDiam / 2)
          .w(ballDiam)
          .h(ballDiam)
          .rounded_full()
          .bg(style.ballBg)
          .border(2.5)
          .border_color(style.coreBg)
          .flex()
          .items_center()
          .justify_center()
          .child(div().w(4).h(4).rounded_full().bg("#ffffff")),
      );
      return;
    }

    if (style.shape === "rainbow") {
      const idx = Math.floor(this.animTime * 8 + ball.x + ball.y) % style.trailColors.length;
      const bodyCol = style.trailColors[idx];
      board.child(
        div()
          .absolute()
          .left(cxPx - ballDiam / 2)
          .top(cyPx - ballDiam / 2)
          .w(ballDiam)
          .h(ballDiam)
          .rounded_full()
          .bg(bodyCol)
          .border(1.5)
          .border_color("#ffffff")
          .child(div().absolute().left(3).top(3).w(3.5).h(3.5).rounded_full().bg("#ffffff")),
      );
      return;
    }

    if (style.shape === "star") {
      board.child(
        div()
          .absolute()
          .left(cxPx - ballDiam / 2)
          .top(cyPx - ballDiam / 2)
          .w(ballDiam)
          .h(ballDiam)
          .rounded_full()
          .bg(style.ballBg)
          .flex()
          .items_center()
          .justify_center()
          .text_size(9)
          .font_bold()
          .text_color(style.coreBg)
          .child("✦"),
      );
      return;
    }

    if (style.shape === "core") {
      const coreDiam = ballDiam * 0.5;
      board.child(
        div()
          .absolute()
          .left(cxPx - ballDiam / 2)
          .top(cyPx - ballDiam / 2)
          .w(ballDiam)
          .h(ballDiam)
          .rounded_full()
          .bg(style.ballBg)
          .flex()
          .items_center()
          .justify_center()
          .child(div().w(coreDiam).h(coreDiam).rounded_full().bg(style.coreBg)),
      );
      return;
    }

    if (style.shape === "ghost") {
      board.child(
        div()
          .absolute()
          .left(cxPx - ballDiam / 2)
          .top(cyPx - ballDiam / 2)
          .w(ballDiam)
          .h(ballDiam)
          .rounded_full()
          .bg(style.ballBg)
          .border(1)
          .border_color("#ffffffbb"),
      );
      return;
    }

    board.child(
      div()
        .absolute()
        .left(cxPx - ballDiam / 2)
        .top(cyPx - ballDiam / 2)
        .w(ballDiam)
        .h(ballDiam)
        .rounded_full()
        .bg(style.ballBg)
        .border(1)
        .border_color(style.accent)
        .child(div().absolute().left(2.5).top(2.5).w(4).h(4).rounded_full().bg(style.coreBg)),
    );
  }

  renderMainMenu(board, style) {
    const lastLabel = this.lastRun ? `R${this.lastRun.round}` : "—";
    const lastSub = this.lastRun
      ? `${this.lastRun.score} pts${this.lastRun.continues > 0 ? ` · ${this.lastRun.continues}C` : " · Clean"}`
      : "No run yet";
    const bestLabel = this.bestRound > 0 ? `R${this.bestRound}` : "—";
    const bestSub = this.bestScore > 0 ? `${this.bestScore} pts` : "Record";

    const statCard = (id, title, val, sub, accentCol, onClick) => {
      const el = div()
        .flex_1()
        .p(9)
        .rounded(8)
        .bg("#0d111b")
        .border(1)
        .border_color("#242d42")
        .flex()
        .flex_col()
        .gap(2)
        .child(div().text_size(9).font_bold().text_color("#7d89a6").child(title))
        .child(div().text_size(15).font_bold().text_color(accentCol).child(val))
        .child(div().truncate().text_size(9).text_color("#8a95b0").child(sub));
      if (onClick) {
        return el
          .id(id)
          .cursor_pointer()
          .hover((s) => s.bg("#161d2e").border_color(accentCol))
          .on_mouse_down("left", (e, cx) => {
            cx.stop_propagation();
            this.handle.focus();
            onClick(e, cx);
          });
      }
      return el;
    };

    const card = v_flex()
      .w(308)
      .p(18)
      .gap(12)
      .bg("#121724ee")
      .border(1.5)
      .border_color("#2b354b")
      .rounded(12)
      // Tactical title row with left accent rail
      .child(
        h_flex()
          .items_center()
          .gap(10)
          .child(div().w(4).h(36).rounded(2).bg(style.accent))
          .child(
            v_flex()
              .gap(1)
              .child(div().text_size(20).font_bold().text_color("#ecf2ff").child("RICOCHET"))
              .child(div().text_size(10).font_semibold().text_color("#8a95b0").child("Precision Brick Breaker")),
          )
          .child(div().flex_1())
          .when(Boolean(this.lastRun?.isNewBest), (el) =>
            el.child(
              div()
                .px(7)
                .py(3)
                .rounded(5)
                .bg("#fccd4822")
                .border(1)
                .border_color("#fccd48")
                .text_size(9)
                .font_bold()
                .text_color("#fccd48")
                .child("★ NEW BEST"),
            ),
          ),
      )
      // 3 Tabular Stat Cards: LAST | BEST | STYLE
      .child(
        h_flex()
          .gap(8)
          .w_full()
          .child(statCard("ballz-stat-last", "LAST", lastLabel, lastSub, this.lastRun ? "#62f5a5" : "#8a95b0", null))
          .child(statCard("ballz-stat-best", "BEST", bestLabel, bestSub, "#fccd48", null))
          .child(
            statCard(
              "ballz-stat-style",
              "STYLE (1-9)",
              `${style.id}:${style.short}`,
              "Click to cycle",
              style.accent,
              (_e, cx) => {
                this.setStyle(this.styleIdx + 1);
                cx.notify();
              },
            ),
          ),
      )
      // Primary & Secondary Buttons
      .child(
        v_flex()
          .gap(8)
          .w_full()
          .child(
            div()
              .id("ballz-menu-play")
              .w_full()
              .py(9)
              .rounded(8)
              .bg(style.accent)
              .flex()
              .items_center()
              .justify_center()
              .text_size(12)
              .font_bold()
              .text_color("#090b11")
              .cursor_pointer()
              .hover((s) => s.bg("#ffffff"))
              .on_mouse_down("left", (_e, cx) => {
                cx.stop_propagation();
                this.handle.focus();
                this.startNewGame();
                cx.notify();
              })
              .child(this.lastRun ? "Space · Play Again" : "Space · Start New Run"),
          )
          .child(
            div()
              .id("ballz-menu-lb")
              .w_full()
              .py(8)
              .rounded(8)
              .bg("#1a2234")
              .border(1)
              .border_color("#2c3852")
              .flex()
              .items_center()
              .justify_center()
              .text_size(11)
              .font_semibold()
              .text_color(this.ghAuth?.user ? "#62f5a5" : "#ecf2ff")
              .cursor_pointer()
              .hover((s) => s.bg("#242f47").border_color(style.accent))
              .on_mouse_down("left", (_e, cx) => {
                cx.stop_propagation();
                this.handle.focus();
                this.toggleLeaderboard(cx);
                cx.notify();
              })
              .child(
                this.ghAuth?.user
                  ? `T · Global Leaderboard (@${this.ghAuth.user.login})`
                  : "T · Global Leaderboard & Sign In",
              ),
          ),
      )
      // Author credit
      .child(
        div()
          .id("ballz-menu-credit")
          .pt(2)
          .text_size(10)
          .text_color("#7d89a6")
          .cursor_pointer()
          .hover((s) => s.text_color("#48daff"))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            cx.open_url("mailto:zagalsky@gmail.com?subject=Herdr%20Ricochet");
          })
          .child("Pavel Zagalsky · zagalsky@gmail.com"),
      );

    board.child(
      div()
        .absolute()
        .left(0)
        .top(0)
        .w(BOARD_W)
        .h(BOARD_H)
        .bg("#090b1188")
        .flex()
        .items_center()
        .justify_center()
        .child(card),
    );
  }

  render() {
    const overlay = props()?.overlay;
    const style = this.activeStyle();
    const bg = this.activeBg();
    const dangerPulse = this.dangerActive() && Math.floor(this.animTime * 5) % 2 === 0;
    const borderCol = dangerPulse ? "#f24a5c" : "#2b3448";
    const preview = this.aimPreview();

    const board = div()
      .relative()
      .w(BOARD_W)
      .h(BOARD_H)
      .bg("#090b11")
      .border(1.5)
      .border_color(borderCol)
      .rounded(8)
      .overflow_hidden()
      .on_mouse_move((ev, cx) => {
        if (this.showLeaderboard || this.phase !== "aiming") return;
        if (this.drag && ev.pressed_button === "left") {
          const dist = Math.hypot(
            ev.local_position.x - this.drag.startX,
            ev.local_position.y - this.drag.startY,
          );
          if (dist >= DRAG_SHOOT_PX) {
            this.drag.moved = true;
          }
          if (this.drag.moved) {
            this.drag.valid = this.aimTowardPx(ev.local_position.x, ev.local_position.y);
            cx.notify();
          }
          return;
        }
        if (!this.muteMouseMove && this.handle.is_focused()) {
          this.aimTowardPx(ev.local_position.x, ev.local_position.y);
          cx.notify();
        }
      })
      .on_mouse_down("left", (ev, cx) => {
        cx.stop_propagation();
        const wasFocused = this.handle.is_focused();
        this.handle.focus();
        if (!wasFocused || this.showLeaderboard) {
          this.drag = null;
          cx.notify();
          return;
        }
        if (this.phase === "aiming" && ev.local_position) {
          this.drag = {
            startX: ev.local_position.x,
            startY: ev.local_position.y,
            moved: false,
            valid: false,
          };
          cx.notify();
        }
      })
      .on_mouse_down("right", (_ev, cx) => {
        if (this.drag) {
          cx.stop_propagation();
          this.drag = null;
          cx.notify();
        }
      })
      .on_mouse_up("left", (ev, cx) => {
        cx.stop_propagation();
        const d = this.drag;
        this.drag = null;
        if (!this.showLeaderboard && this.phase === "aiming" && d && d.moved && ev.local_position) {
          if (this.aimTowardPx(ev.local_position.x, ev.local_position.y)) {
            this.shoot();
          }
          cx.notify();
        }
      })
      .child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(BOARD_W)
          .h(BOARD_H)
          .child(image(bg.file).w(BOARD_W).h(BOARD_H)),
      )
      .child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(BOARD_W)
          .h(BOARD_H)
          .bg("#090b1136"),
      );

    const inGame = this.phase === "aiming" || this.phase === "shooting" || this.phase === "gameover";

    if (inGame) {
      board.child(
        div()
          .absolute()
          .left(0)
          .top((ROWS - 1) * CELL)
          .w(BOARD_W)
          .h(1)
          .bg(this.dangerActive() ? "#7a2430" : "#1c2230"),
      );

      const totalPts = Math.max(1, preview.length);
      const [ar, ag, ab] = style.aimRgb;
      for (let i = 0; i < preview.length; i += 3) {
        const pt = preview[i];
        const dotSize = i === 0 ? 5 : 4;
        const fade = 1 - (i / totalPts) * 0.45;
        const r = Math.round(ar * fade);
        const g = Math.round(ag * fade);
        const b = Math.round(ab * fade);
        const hex = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
        board.child(
          div()
            .absolute()
            .left(pt.x * CELL - dotSize / 2)
            .top(pt.y * CELL - dotSize / 2)
            .w(dotSize)
            .h(dotSize)
            .rounded(style.shape === "pixel" ? 1 : 999)
            .bg(hex),
        );
      }

      for (const p of this.pickups) {
        const pulse = Math.sin(p.pulse) * 0.5 + 0.5;
        const ringSize = 20 + pulse * 4;
        const cxPx = (p.col + 0.5) * CELL;
        const cyPx = (p.row + 0.5) * CELL;
        board.child(
          div()
            .absolute()
            .left(cxPx - ringSize / 2)
            .top(cyPx - ringSize / 2)
            .w(ringSize)
            .h(ringSize)
            .rounded_full()
            .border(2)
            .border_color(pulse > 0.45 ? "#62f5a5" : "#3bb878")
            .flex()
            .items_center()
            .justify_center()
            .text_size(10)
            .font_bold()
            .text_color("#62f5a5")
            .child("+1"),
        );
      }

      const padPx = BRICK_PAD * CELL;
      const brickSize = CELL - padPx * 2;
      for (const b of this.bricks) {
        const bg = b.flash > 0 ? "#ffffff" : brickColor(b.hp);
        const fg = b.flash > 0 ? "#0e1118" : brickTextColor(b.hp);
        board.child(
          div()
            .absolute()
            .left(b.col * CELL + padPx)
            .top(b.row * CELL + padPx)
            .w(brickSize)
            .h(brickSize)
            .rounded(7)
            .bg(bg)
            .flex()
            .items_center()
            .justify_center()
            .text_size(14)
            .font_bold()
            .text_color(fg)
            .child(`${b.hp}`),
        );
      }

      for (const pt of this.particles) {
        const sz = Math.max(3, (pt.life / pt.maxLife) * 6);
        board.child(
          div()
            .absolute()
            .left(pt.x * CELL - sz / 2)
            .top(pt.y * CELL - sz / 2)
            .w(sz)
            .h(sz)
            .rounded(style.shape === "pixel" ? 1 : 999)
            .bg(pt.color),
        );
      }
    }

    const ballDiam = BALL_R * 2 * CELL;
    const drawBalls = inGame ? this.balls : this.demoBalls;
    for (const ball of drawBalls) {
      this.renderTrail(board, ball, style, ballDiam);
    }
    for (const ball of drawBalls) {
      this.renderBall(board, ball, style, ballDiam);
    }

    if (inGame) {
      const floorPx = FLOOR_Y * CELL;
      if (this.phase === "aiming" || this.ballsToLaunch > 0) {
        const rem = this.phase === "aiming" ? this.totalBalls : this.ballsToLaunch;
        this.renderBall(board, { x: this.launchX, y: FLOOR_Y }, style, ballDiam);
        board.child(
          div()
            .absolute()
            .left(Math.min(BOARD_W - 34, this.launchX * CELL + 11))
            .top(floorPx - 7)
            .text_size(11)
            .font_bold()
            .text_color("#ecf2ff")
            .child(`×${rem}`),
        );
        if (this.phase === "aiming") {
          const elevRad = -this.aimAngle <= Math.PI / 2 ? -this.aimAngle : Math.PI + this.aimAngle;
          const elevDeg = Math.round((elevRad * 180) / Math.PI);
          const dirArrow =
            Math.abs(this.aimAngle - STRAIGHT_UP) < 0.03 ? "↑" : this.aimAngle < STRAIGHT_UP ? "↖" : "↗";
          const angleX = this.launchX > COLS * 0.5 ? 10 : BOARD_W - 52;
          board.child(
            div()
              .absolute()
              .left(angleX)
              .top(floorPx - 9)
              .px(6)
              .py(2)
              .rounded(4)
              .bg("#141925cc")
              .text_size(10)
              .font_semibold()
              .text_color(style.accent)
              .child(`${dirArrow} ${elevDeg}°`),
          );
        }
      }
      if (this.nextLaunchX !== null) {
        board.child(
          div()
            .absolute()
            .left(this.nextLaunchX * CELL - 5)
            .top(floorPx - 5)
            .w(10)
            .h(10)
            .rounded_full()
            .border(2)
            .border_color("#62f5a5"),
        );
      }
    }

    // Boot splash overlay
    if (this.phase === "boot" && !this.showLeaderboard) {
      const progress = clamp(this.bootTime / BOOT_DURATION, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const barW = Math.round(210 * eased);
      const pulseColors = ["#48daff", "#62f5a5", "#fccd48", "#ff6ec7", "#b57bff"];
      const logoBg = pulseColors[Math.floor(this.bootTime * 4) % pulseColors.length];

      board.child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(BOARD_W)
          .h(BOARD_H)
          .bg("#090b11aa")
          .flex()
          .items_center()
          .justify_center()
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            this.handle.focus();
            this.phase = "menu";
            cx.notify();
          })
          .child(
            v_flex()
              .w(286)
              .p(20)
              .gap(10)
              .items_center()
              .bg("#121724ee")
              .border(1.5)
              .border_color(style.accent)
              .rounded(12)
              .child(
                div()
                  .px(14)
                  .py(6)
                  .rounded(8)
                  .bg(logoBg)
                  .text_size(24)
                  .font_bold()
                  .text_color("#090b11")
                  .child("RICOCHET"),
              )
              .child(
                div()
                  .text_size(11)
                  .font_semibold()
                  .text_color("#8a95b0")
                  .child("ARCADE BRICK BREAKER"),
              )
              .child(
                div()
                  .w(210)
                  .h(5)
                  .rounded(3)
                  .bg("#1e2538")
                  .overflow_hidden()
                  .child(div().w(barW).h(5).rounded(3).bg(style.accent)),
              )
              .child(
                v_flex()
                  .pt(4)
                  .gap(3)
                  .items_center()
                  .child(
                    div()
                      .text_size(12)
                      .font_semibold()
                      .text_color("#ecf2ff")
                      .child("Created by Pavel Zagalsky"),
                  )
                  .child(
                    div()
                      .id("ballz-boot-email")
                      .px(8)
                      .py(2)
                      .rounded(4)
                      .text_size(11)
                      .text_color("#48daff")
                      .cursor_pointer()
                      .hover((s) => s.bg("#1c2a3a"))
                      .on_mouse_down("left", (_e, cx) => {
                        cx.stop_propagation();
                        cx.open_url("mailto:zagalsky@gmail.com?subject=Herdr%20Ricochet");
                      })
                      .child("Feedback? Email zagalsky@gmail.com"),
                  ),
              ),
          ),
      );
    }

    // Tactical Cyber HUD Main Menu
    if (this.phase === "menu" && !this.showLeaderboard) {
      this.renderMainMenu(board, style);
    }

    // Leaderboard overlay card
    if (this.showLeaderboard) {
      const card = v_flex()
        .w(316)
        .p(14)
        .gap(8)
        .bg("#141925")
        .border(1.5)
        .border_color(style.accent)
        .rounded(10)
        .on_mouse_down("left", (_e, cx) => {
          cx.stop_propagation();
          this.handle.focus();
        });

      card.child(
        h_flex()
          .items_center()
          .gap(8)
          .child(div().text_size(14).font_bold().text_color("#ecf2ff").child("🏆 Leaderboard"))
          .child(div().flex_1())
          .child(
            div()
              .id("ballz-lb-refresh")
              .px(7)
              .py(3)
              .rounded(5)
              .bg("#1f2638")
              .text_size(11)
              .text_color("#8a95b0")
              .cursor_pointer()
              .hover((s) => s.bg("#2b344c").text_color("#ecf2ff"))
              .on_mouse_down("left", (_e, cx) => {
                cx.stop_propagation();
                this.fetchLeaderboard(cx);
                cx.notify();
              })
              .child("↻"),
          )
          .child(
            div()
              .id("ballz-lb-close")
              .px(7)
              .py(3)
              .rounded(5)
              .bg("#1f2638")
              .text_size(11)
              .text_color("#8a95b0")
              .cursor_pointer()
              .hover((s) => s.bg("#3b232a").text_color("#f24a5c"))
              .on_mouse_down("left", (_e, cx) => {
                cx.stop_propagation();
                this.showLeaderboard = false;
                cx.notify();
              })
              .child("✕"),
          ),
      );

      if (this.ghAuth?.user) {
        card.child(
          h_flex()
            .p(8)
            .gap(6)
            .items_center()
            .bg("#0f1420")
            .border(1)
            .border_color("#252f44")
            .rounded(7)
            .child(div().text_size(11).font_bold().text_color("#62f5a5").child(`@${this.ghAuth.user.login}`))
            .child(div().flex_1())
            .child(
              div()
                .id("ballz-lb-sync")
                .px(8)
                .py(3)
                .rounded(5)
                .bg("#1c2a3a")
                .text_size(10)
                .font_semibold()
                .text_color("#48daff")
                .cursor_pointer()
                .on_mouse_down("left", (_e, cx) => {
                  cx.stop_propagation();
                  this.submitScore(cx, Math.max(this.round, this.bestRound), Math.max(this.score, this.bestScore));
                  cx.notify();
                })
                .child("Sync Best"),
            )
            .child(
              div()
                .id("ballz-gh-signout")
                .px(7)
                .py(3)
                .rounded(5)
                .bg("#272e40")
                .text_size(10)
                .text_color("#8a95b0")
                .cursor_pointer()
                .on_mouse_down("left", (_e, cx) => {
                  cx.stop_propagation();
                  this.signOutGitHub();
                  cx.notify();
                })
                .child("Sign out"),
            ),
        );
      } else if (this.deviceFlow) {
        card.child(
          v_flex()
            .p(8)
            .gap(6)
            .items_center()
            .bg("#0f1420")
            .border(1)
            .border_color("#48daff")
            .rounded(7)
            .child(div().text_size(11).text_color("#8a95b0").child("Enter this code on GitHub (copied):"))
            .child(div().text_size(16).font_bold().text_color("#fccd48").child(this.deviceFlow.user_code))
            .child(
              h_flex()
                .gap(8)
                .child(
                  div()
                    .id("ballz-gh-open")
                    .px(8)
                    .py(3)
                    .rounded(5)
                    .bg("#48daff")
                    .text_size(10)
                    .font_bold()
                    .text_color("#0e1118")
                    .cursor_pointer()
                    .on_mouse_down("left", (_e, cx) => {
                      cx.stop_propagation();
                      cx.write_to_clipboard(this.deviceFlow.user_code);
                      cx.open_url(this.deviceFlow.verification_uri);
                    })
                    .child("Open GitHub"),
                )
                .child(
                  div()
                    .id("ballz-gh-cancel")
                    .px(8)
                    .py(3)
                    .rounded(5)
                    .bg("#272e40")
                    .text_size(10)
                    .text_color("#ecf2ff")
                    .cursor_pointer()
                    .on_mouse_down("left", (_e, cx) => {
                      cx.stop_propagation();
                      this.cancelDeviceFlow();
                      cx.notify();
                    })
                    .child("Cancel"),
                ),
            ),
        );
      } else {
        card.child(
          h_flex()
            .p(8)
            .gap(8)
            .items_center()
            .bg("#0f1420")
            .border(1)
            .border_color("#252f44")
            .rounded(7)
            .child(div().text_size(11).text_color("#8a95b0").child("Sign in to post your best round"))
            .child(div().flex_1())
            .child(
              div()
                .id("ballz-gh-signin")
                .px(9)
                .py(4)
                .rounded(5)
                .bg("#62f5a5")
                .text_size(11)
                .font_bold()
                .text_color("#0e1118")
                .cursor_pointer()
                .on_mouse_down("left", (_e, cx) => {
                  cx.stop_propagation();
                  this.startGitHubLogin(cx);
                  cx.notify();
                })
                .child("GitHub Sign In"),
            ),
        );
      }

      if (this.lbError) {
        card.child(div().text_size(10).text_color("#f24a5c").child(this.lbError));
      } else if (this.lbStatus) {
        card.child(div().text_size(10).text_color("#48daff").child(this.lbStatus));
      }

      const list = v_flex().gap(4).w_full();
      if (this.lbLoading) {
        list.child(div().py(16).text_size(11).text_color("#8a95b0").child("Loading leaderboard…"));
      } else if (!this.lbConfigured) {
        list.child(
          div()
            .py(12)
            .text_size(11)
            .text_color("#fccd48")
            .child("Upstash Redis not attached on Vercel yet."),
        );
      } else if (this.lbEntries.length === 0) {
        list.child(div().py(12).text_size(11).text_color("#8a95b0").child("No scores yet — be the first!"));
      } else {
        for (const e of this.lbEntries.slice(0, 8)) {
          const rankCol = e.rank === 1 ? "#fccd48" : e.rank === 2 ? "#d5deef" : e.rank === 3 ? "#e69d6c" : "#8a95b0";
          const contTag = Number(e.continues || 0) === 0 ? "Clean" : `${e.continues}C`;
          const contCol = Number(e.continues || 0) === 0 ? "#48daff" : "#8a95b0";
          list.child(
            h_flex()
              .px(8)
              .py(4)
              .rounded(5)
              .bg("#0f1420")
              .items_center()
              .gap(8)
              .child(div().w(24).text_size(11).font_bold().text_color(rankCol).child(`#${e.rank}`))
              .child(div().flex_1().truncate().text_size(11).font_semibold().text_color("#ecf2ff").child(`@${e.login}`))
              .child(div().text_size(10).text_color(contCol).child(contTag))
              .child(div().text_size(11).font_bold().text_color("#62f5a5").child(`R${e.best_round}`))
              .child(div().w(44).text_size(10).text_color("#8a95b0").child(`${e.best_score}`)),
          );
        }
      }
      card.child(list);
      card.child(
        div()
          .id("ballz-lb-credit")
          .pt(4)
          .text_size(10)
          .text_color("#7d89a6")
          .cursor_pointer()
          .hover((s) => s.text_color("#48daff"))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            cx.open_url("mailto:zagalsky@gmail.com?subject=Herdr%20Ricochet");
          })
          .child("by Pavel Zagalsky · Send feedback: zagalsky@gmail.com"),
      );

      board.child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(BOARD_W)
          .h(BOARD_H)
          .bg("#090b11d8")
          .flex()
          .items_center()
          .justify_center()
          .child(card),
      );
    }

    // Game Over overlay card
    if (this.phase === "gameover" && !this.showLeaderboard) {
      const contLeft = Math.max(0, MAX_CONTINUES - this.continues);
      board.child(
        div()
          .absolute()
          .left(0)
          .top(0)
          .w(BOARD_W)
          .h(BOARD_H)
          .bg("#090b11cc")
          .flex()
          .items_center()
          .justify_center()
          .child(
            v_flex()
              .w(284)
              .p(18)
              .gap(10)
              .items_center()
              .bg("#181c28")
              .border(1.5)
              .border_color("#f24a5c")
              .rounded(10)
              .child(div().text_size(18).font_bold().text_color("#f24a5c").child("GAME OVER"))
              .child(
                div()
                  .text_size(13)
                  .text_color("#ecf2ff")
                  .child(`Round ${this.round}  ·  ${this.score} pts`),
              )
              .when(this.newBest, (el) =>
                el.child(div().text_size(12).font_bold().text_color("#fccd48").child("★ NEW BEST ROUND ★")),
              )
              .when(contLeft === 0, (el) =>
                el.child(div().text_size(11).text_color("#8a95b0").child("No continues left (5/5 used)")),
              )
              .child(
                h_flex()
                  .gap(8)
                  .pt(4)
                  .when(contLeft > 0, (el) =>
                    el.child(
                      div()
                        .id("ballz-continue")
                        .px(11)
                        .py(6)
                        .rounded(6)
                        .bg("#62f5a5")
                        .text_size(12)
                        .font_bold()
                        .text_color("#0e1118")
                        .cursor_pointer()
                        .on_mouse_down("left", (_e, cx) => {
                          cx.stop_propagation();
                          this.handle.focus();
                          this.continueGame();
                          cx.notify();
                        })
                        .child(`Continue (${contLeft})`),
                    ),
                  )
                  .child(
                    div()
                      .id("ballz-gameover-menu")
                      .px(11)
                      .py(6)
                      .rounded(6)
                      .bg(style.accent)
                      .text_size(12)
                      .font_bold()
                      .text_color("#0e1118")
                      .cursor_pointer()
                      .on_mouse_down("left", (_e, cx) => {
                        cx.stop_propagation();
                        this.handle.focus();
                        this.enterMenu(true);
                        cx.notify();
                      })
                      .child("Main Menu"),
                  )
                  .child(
                    div()
                      .id("ballz-gameover-lb")
                      .px(9)
                      .py(6)
                      .rounded(6)
                      .bg("#272e40")
                      .text_size(12)
                      .text_color("#fccd48")
                      .cursor_pointer()
                      .on_mouse_down("left", (_e, cx) => {
                        cx.stop_propagation();
                        this.handle.focus();
                        this.enterMenu(true);
                        this.toggleLeaderboard(cx);
                        cx.notify();
                      })
                      .child("🏆"),
                  ),
              ),
          ),
      );
    }

    // Draggable header bar
    const hudTitle = inGame
      ? `R${this.round} · ×${this.totalBalls} · HI ${this.bestRound}`
      : this.bestRound > 0
        ? `HI R${this.bestRound}`
        : "Arcade";

    const header = h_flex()
      .w(BOARD_W)
      .h(34)
      .items_center()
      .gap(6)
      .cursor_grab()
      .child(
        div()
          .px(7)
          .py(3)
          .rounded(5)
          .bg(style.accent)
          .text_size(11)
          .font_bold()
          .text_color("#0d1017")
          .child("RICOCHET"),
      )
      .child(
        div()
          .text_size(12)
          .font_semibold()
          .text_color("#ecf2ff")
          .child(hudTitle),
      )
      .child(div().flex_1())
      .when(this.phase === "shooting", (el) =>
        el.child(
          div()
            .id("ballz-speed")
            .px(6)
            .py(3)
            .rounded(5)
            .bg(this.speedMult === 1 ? "#2a3346" : this.speedMult === 2 ? "#fccd48" : "#f24a5c")
            .text_size(11)
            .font_bold()
            .text_color(this.speedMult === 1 ? "#ecf2ff" : "#0d1017")
            .cursor_pointer()
            .on_mouse_down("left", (_e, cx) => {
              cx.stop_propagation();
              this.handle.focus();
              this.cycleSpeed();
              cx.notify();
            })
            .child(`${this.speedMult}×`),
        ),
      )
      .child(
        div()
          .id("ballz-leaderboard-btn")
          .px(6)
          .py(3)
          .rounded(5)
          .bg(this.showLeaderboard ? "#2b3750" : "#1e2536")
          .text_size(11)
          .font_semibold()
          .text_color(this.ghAuth?.user ? "#62f5a5" : "#fccd48")
          .cursor_pointer()
          .hover((s) => s.bg("#2c3448"))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            const wasFocused = this.handle.is_focused();
            this.handle.focus();
            if (!wasFocused) {
              cx.notify();
              return;
            }
            this.toggleLeaderboard(cx);
            cx.notify();
          })
          .child("🏆"),
      )
      .child(
        div()
          .id("ballz-bg")
          .px(6)
          .py(3)
          .rounded(5)
          .bg("#1e2536")
          .text_size(11)
          .font_semibold()
          .text_color("#a5b4fc")
          .cursor_pointer()
          .hover((s) => s.bg("#2c3448"))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            const wasFocused = this.handle.is_focused();
            this.handle.focus();
            if (!wasFocused) {
              cx.notify();
              return;
            }
            this.setBg(this.bgIdx + 1);
            cx.notify();
          })
          .child(`BG${bg.id}`),
      )
      .child(
        div()
          .id("ballz-style")
          .px(6)
          .py(3)
          .rounded(5)
          .bg("#1e2536")
          .text_size(11)
          .font_semibold()
          .text_color(style.accent)
          .cursor_pointer()
          .hover((s) => s.bg("#2c3448"))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            const wasFocused = this.handle.is_focused();
            this.handle.focus();
            if (!wasFocused) {
              cx.notify();
              return;
            }
            this.setStyle(this.styleIdx + 1);
            cx.notify();
          })
          .child(`${style.id}:${style.name}`),
      )
      .child(
        div()
          .id("ballz-mute-mouse")
          .px(6)
          .py(3)
          .rounded(5)
          .bg(this.muteMouseMove ? "#252b3b" : "#1c2a3a")
          .text_size(11)
          .font_semibold()
          .text_color(this.muteMouseMove ? "#8a95b0" : "#48daff")
          .cursor_pointer()
          .hover((s) => s.bg("#2c3448"))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            const wasFocused = this.handle.is_focused();
            this.handle.focus();
            if (!wasFocused) {
              cx.notify();
              return;
            }
            this.toggleMuteMouseMove();
            cx.notify();
          })
          .child(this.muteMouseMove ? "Move:Off" : "Move:On"),
      )
      .when(inGame, (el) =>
        el.child(
          div()
            .id("ballz-reset")
            .px(6)
            .py(3)
            .rounded(5)
            .text_size(12)
            .text_color("#8a95b0")
            .cursor_pointer()
            .hover((s) => s.bg("#242b3c").text_color("#ecf2ff"))
            .on_mouse_down("left", (_e, cx) => {
              cx.stop_propagation();
              const wasFocused = this.handle.is_focused();
              this.handle.focus();
              if (!wasFocused) {
                cx.notify();
                return;
              }
              this.startNewGame();
              cx.notify();
            })
            .child("↻"),
        ),
      )
      .when(Boolean(overlay), (el) =>
        el.child(
          div()
            .id("ballz-close")
            .px(6)
            .py(3)
            .rounded(5)
            .text_size(12)
            .text_color("#8a95b0")
            .cursor_pointer()
            .hover((s) => s.bg("#3b232a").text_color("#f24a5c"))
            .on_mouse_down("left", (_e, cx) => {
              cx.stop_propagation();
              closeOverlay(overlay);
            })
            .child("✕"),
        ),
      );

    const footerText = this.showLeaderboard
      ? "T / Esc: Back · Sign in with GitHub to sync"
      : this.phase === "boot"
        ? "Created by Pavel Zagalsky · zagalsky@gmail.com"
        : this.phase === "menu"
          ? "Space Play · T Top · 1-9 Style · ⌘1-9 BG"
          : this.phase === "aiming"
            ? "←/→/↑/↓ Aim · Space Shoot · 1-9/⌘1-9 Style/BG"
            : this.phase === "shooting"
              ? "Space/F Speed · B Recall · 1-9/⌘1-9 Style/BG"
              : this.continues < MAX_CONTINUES
                ? "C/Enter Continue · Space Menu · T Leaderboard"
                : "Space/Enter Main Menu · T Leaderboard";

    let root = v_flex()
      .size_full()
      .p(16)
      .gap(8)
      .items_center()
      .bg("#0d1017")
      .rounded(10)
      .key_context("Ricochet")
      .track_focus(this.handle)
      .on_key_down((ev, cx) => this.onKeyDown(ev, cx))
      .on_key_up((ev) => this.onKeyUp(ev))
      .on_window_mouse_up("left", (_ev, cx) => {
        if (this.drag) {
          this.drag = null;
          cx.notify();
        }
      });

    for (const item of BACKGROUNDS) {
      root = root.on_action(`ricochet:bg${item.id}`, (_ev, cx) => {
        this.setBg(item.id - 1);
        cx.notify();
      });
    }

    return root
      .child(header)
      .child(board)
      .child(div().text_size(11).text_color("#7d89a6").child(footerText));
  }
}
