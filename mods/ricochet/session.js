import {
  COLS,
  FLOOR_Y,
  MAX_AIM,
  MAX_CONTINUES,
  MIN_AIM,
  ROWS,
  SPEED_STEPS,
  STRAIGHT_UP,
  clamp,
} from "./constants.js";
import { highestMilestone } from "./celebration.js";

export const SESSION_VERSION = 1;

export function normalizeSpeed(v) {
  const n = Number(v);
  return SPEED_STEPS.includes(n) ? n : 1;
}

/**
 * Builds a compact JSON-serializable snapshot of the active game session.
 * Returns null if there is no active run to save.
 */
export function serializeSession(state, inMenu = false) {
  const activePhase = state.savedActivePhase ?? state.phase;
  if (activePhase !== "aiming" && activePhase !== "shooting" && activePhase !== "gameover") {
    return null;
  }
  if (!Number.isFinite(state.round) || state.round < 1) {
    return null;
  }

  return {
    v: SESSION_VERSION,
    savedAt: Date.now(),
    phase: activePhase,
    inMenu: Boolean(inMenu),
    round: Math.floor(state.round),
    score: Math.max(0, Math.floor(state.score || 0)),
    continues: clamp(Math.floor(state.continues || 0), 0, MAX_CONTINUES),
    newBest: Boolean(state.newBest),
    totalBalls: Math.max(1, Math.floor(state.totalBalls || 1)),
    pendingExtra: Math.max(0, Math.floor(state.pendingExtra || 0)),
    ballsToLaunch: Math.max(0, Math.floor(state.ballsToLaunch || 0)),
    launchTimer: Number.isFinite(state.launchTimer) ? Math.max(0, state.launchTimer) : 0,
    launchX: clamp(Number.isFinite(state.launchX) ? state.launchX : COLS / 2, 0.45, COLS - 0.45),
    nextLaunchX:
      state.nextLaunchX !== null && Number.isFinite(state.nextLaunchX)
        ? clamp(state.nextLaunchX, 0.45, COLS - 0.45)
        : null,
    aimAngle: clamp(Number.isFinite(state.aimAngle) ? state.aimAngle : STRAIGHT_UP + 0.22, MIN_AIM, MAX_AIM),
    lastSide: state.lastSide < 0 ? -1 : 1,
    speedMult: normalizeSpeed(state.speedMult),
    autoMod: Boolean(state.autoMod),
    usedAutoMod: Boolean(state.usedAutoMod || state.autoMod),
    lastScoreMilestone: Number.isFinite(state.lastScoreMilestone)
      ? Math.max(0, Math.floor(state.lastScoreMilestone))
      : highestMilestone(state.score || 0),
    lastBallMilestone: Number.isFinite(state.lastBallMilestone)
      ? Math.max(0, Math.floor(state.lastBallMilestone))
      : highestMilestone(state.totalBalls || 1),
    bricks: (Array.isArray(state.bricks) ? state.bricks : [])
      .filter((b) => b && Number.isFinite(b.hp) && b.hp > 0)
      .map((b) => ({
        col: clamp(Math.floor(b.col), 0, COLS - 1),
        row: clamp(Math.floor(b.row), 0, ROWS - 1),
        hp: Math.max(1, Math.floor(b.hp)),
        maxHp: Math.max(1, Math.floor(b.maxHp || b.hp)),
      })),
    pickups: (Array.isArray(state.pickups) ? state.pickups : [])
      .filter((p) => p && Number.isFinite(p.col) && Number.isFinite(p.row))
      .map((p) => ({
        col: clamp(Math.floor(p.col), 0, COLS - 1),
        row: clamp(Math.floor(p.row), 0, ROWS - 1),
      })),
    balls:
      activePhase === "shooting" && Array.isArray(state.balls)
        ? state.balls
            .filter(
              (b) =>
                b &&
                Number.isFinite(b.x) &&
                Number.isFinite(b.y) &&
                Number.isFinite(b.vx) &&
                Number.isFinite(b.vy) &&
                b.y < FLOOR_Y,
            )
            .map((b) => ({
              x: b.x,
              y: b.y,
              vx: b.vx,
              vy: b.vy,
            }))
        : [],
  };
}

/**
 * Validates and hydrates a persisted session object. Returns null on invalid data.
 */
export function parseSession(raw) {
  if (!raw || typeof raw !== "object" || raw.v !== SESSION_VERSION) {
    return null;
  }
  const phase = raw.phase;
  if (phase !== "aiming" && phase !== "shooting" && phase !== "gameover") {
    return null;
  }
  const round = Number(raw.round);
  if (!Number.isFinite(round) || round < 1) {
    return null;
  }

  const bricks = Array.isArray(raw.bricks)
    ? raw.bricks
        .filter((b) => b && Number.isFinite(b.col) && Number.isFinite(b.row) && Number.isFinite(b.hp) && b.hp > 0)
        .map((b) => ({
          col: clamp(Math.floor(b.col), 0, COLS - 1),
          row: clamp(Math.floor(b.row), 0, ROWS - 1),
          hp: Math.max(1, Math.floor(b.hp)),
          maxHp: Math.max(1, Math.floor(b.maxHp || b.hp)),
          flash: 0,
        }))
    : [];

  const pickups = Array.isArray(raw.pickups)
    ? raw.pickups
        .filter((p) => p && Number.isFinite(p.col) && Number.isFinite(p.row))
        .map((p) => ({
          col: clamp(Math.floor(p.col), 0, COLS - 1),
          row: clamp(Math.floor(p.row), 0, ROWS - 1),
          pulse: 0,
        }))
    : [];

  const balls =
    phase === "shooting" && Array.isArray(raw.balls)
      ? raw.balls
          .filter(
            (b) =>
              b &&
              Number.isFinite(b.x) &&
              Number.isFinite(b.y) &&
              Number.isFinite(b.vx) &&
              Number.isFinite(b.vy) &&
              b.y < FLOOR_Y,
          )
          .map((b) => ({
            x: b.x,
            y: b.y,
            vx: b.vx,
            vy: b.vy,
            trail: [{ x: b.x, y: b.y }],
          }))
      : [];

  const ballsToLaunch = phase === "shooting" ? Math.max(0, Math.floor(Number(raw.ballsToLaunch) || 0)) : 0;

  // Safeguard: if saved as shooting with no balls remaining, recover cleanly into aiming
  const recoveredPhase = phase === "shooting" && balls.length === 0 && ballsToLaunch === 0 ? "aiming" : phase;

  return {
    v: SESSION_VERSION,
    savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
    phase: recoveredPhase,
    inMenu: Boolean(raw.inMenu),
    round: Math.floor(round),
    score: Math.max(0, Math.floor(Number(raw.score) || 0)),
    continues: clamp(Math.floor(Number(raw.continues) || 0), 0, MAX_CONTINUES),
    newBest: Boolean(raw.newBest),
    totalBalls: Math.max(1, Math.floor(Number(raw.totalBalls) || 1)),
    pendingExtra: recoveredPhase === "shooting" ? Math.max(0, Math.floor(Number(raw.pendingExtra) || 0)) : 0,
    ballsToLaunch: recoveredPhase === "shooting" ? ballsToLaunch : 0,
    launchTimer: recoveredPhase === "shooting" && Number.isFinite(raw.launchTimer) ? Math.max(0, raw.launchTimer) : 0,
    launchX: clamp(Number.isFinite(raw.launchX) ? raw.launchX : COLS / 2, 0.45, COLS - 0.45),
    nextLaunchX:
      recoveredPhase === "shooting" && raw.nextLaunchX !== null && Number.isFinite(raw.nextLaunchX)
        ? clamp(raw.nextLaunchX, 0.45, COLS - 0.45)
        : null,
    aimAngle: clamp(Number.isFinite(raw.aimAngle) ? raw.aimAngle : STRAIGHT_UP + 0.22, MIN_AIM, MAX_AIM),
    lastSide: Number(raw.lastSide) < 0 ? -1 : 1,
    speedMult: normalizeSpeed(raw.speedMult),
    autoMod: Boolean(raw.autoMod),
    usedAutoMod: Boolean(raw.usedAutoMod || raw.autoMod),
    lastScoreMilestone: Number.isFinite(raw.lastScoreMilestone)
      ? Math.max(0, Math.floor(raw.lastScoreMilestone))
      : highestMilestone(Math.max(0, Math.floor(Number(raw.score) || 0))),
    lastBallMilestone: Number.isFinite(raw.lastBallMilestone)
      ? Math.max(0, Math.floor(raw.lastBallMilestone))
      : highestMilestone(Math.max(1, Math.floor(Number(raw.totalBalls) || 1))),
    bricks,
    pickups,
    balls: recoveredPhase === "shooting" ? balls : [],
  };
}

export function serializeLastRun(lastRun) {
  if (!lastRun || !Number.isFinite(lastRun.round) || lastRun.round < 1) return null;
  return {
    round: Math.floor(lastRun.round),
    score: Math.max(0, Math.floor(lastRun.score || 0)),
    continues: clamp(Math.floor(lastRun.continues || 0), 0, MAX_CONTINUES),
    isNewBest: Boolean(lastRun.isNewBest && !lastRun.usedAutoMod),
    usedAutoMod: Boolean(lastRun.usedAutoMod),
  };
}

export function parseLastRun(raw) {
  if (!raw || typeof raw !== "object") return null;
  const round = Number(raw.round);
  if (!Number.isFinite(round) || round < 1) return null;
  const usedAutoMod = Boolean(raw.usedAutoMod);
  return {
    round: Math.floor(round),
    score: Math.max(0, Math.floor(Number(raw.score) || 0)),
    continues: clamp(Math.floor(Number(raw.continues) || 0), 0, MAX_CONTINUES),
    isNewBest: Boolean(raw.isNewBest && !usedAutoMod),
    usedAutoMod,
  };
}
