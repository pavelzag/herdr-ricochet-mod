import {
  BALL_R,
  BALL_SPEED,
  BRICK_PAD,
  COLS,
  FLOOR_Y,
  LAUNCH_INTERVAL,
  MAX_AIM,
  MIN_AIM,
  ROWS,
  STRAIGHT_UP,
  clamp,
} from "./constants.js";

const ROW_DMG_WEIGHT = Array.from({ length: ROWS + 1 }, (_, r) => Math.pow(1.75, r));
const ROW_KILL_WEIGHT = Array.from({ length: ROWS + 1 }, (_, r) => Math.pow(2.3, r));
const ROW_THREAT_WEIGHT = Array.from({ length: ROWS + 1 }, (_, r) => Math.pow(2.0, r));
const MIN_VY = 0.16 * BALL_SPEED;
const PICKUP_HIT_R_SQ = (BALL_R + 0.25) * (BALL_R + 0.25);
const BALL_R_SQ = BALL_R * BALL_R;

function pushAimAngle(list, startX, startY, targetX, targetY) {
  if (targetY >= startY - 0.03) return;
  const ang = Math.atan2(targetY - startY, targetX - startX);
  if (ang >= MIN_AIM && ang <= MAX_AIM) {
    list.push(ang);
  }
}

function dedupeAngles(angles, minDelta) {
  if (angles.length === 0) return [];
  angles.sort((a, b) => a - b);
  const out = [angles[0]];
  for (let i = 1; i < angles.length; i++) {
    if (angles[i] - out[out.length - 1] >= minDelta) {
      out.push(angles[i]);
    }
  }
  return out;
}

/**
 * Generates coarse candidate angles: uniform sweep + direct/wall-mirrored
 * brick centers, brick corners, open ceiling channels, and +1 pickups.
 */
export function buildCoarseCandidates(launchX, bricks, pickups) {
  const raw = [];
  const startY = FLOOR_Y - BALL_R - 0.01;

  // 1. Uniform sweep across the full aiming arc
  const sweepCount = 73;
  for (let i = 0; i < sweepCount; i++) {
    const t = i / (sweepCount - 1);
    raw.push(MIN_AIM + t * (MAX_AIM - MIN_AIM));
  }

  // 2. Targeted angles for bricks (direct + left/right wall bounces + corners)
  const occupiedTop = new Set();
  for (const b of bricks) {
    if (b.row <= 2) occupiedTop.add(`${b.col},${b.row}`);
    const cx = b.col + 0.5;
    const cy = b.row + 0.5;
    pushAimAngle(raw, launchX, startY, cx, cy);
    // Single bounce off left or right wall
    pushAimAngle(raw, launchX, startY, -cx + 2 * BALL_R, cy);
    pushAimAngle(raw, launchX, startY, 2 * COLS - cx - 2 * BALL_R, cy);
    // Bottom corners for horizontal row sweeps & channel openings
    const botY = b.row + 1 - BRICK_PAD;
    pushAimAngle(raw, launchX, startY, b.col + BRICK_PAD, botY);
    pushAimAngle(raw, launchX, startY, b.col + 1 - BRICK_PAD, botY);
  }

  // 3. Ceiling channels through open columns in top rows
  for (let col = 0; col < COLS; col++) {
    if (!occupiedTop.has(`${col},1`)) {
      const cx = col + 0.5;
      pushAimAngle(raw, launchX, startY, cx, 0.5);
      pushAimAngle(raw, launchX, startY, -cx + 2 * BALL_R, 0.5);
      pushAimAngle(raw, launchX, startY, 2 * COLS - cx - 2 * BALL_R, 0.5);
    }
  }

  // 4. Direct and wall-bounced angles to +1 ball pickups
  for (const p of pickups) {
    if (p.row >= ROWS - 2) continue; // row 7 pickups auto-collect next turn
    const px = p.col + 0.5;
    const py = p.row + 0.5;
    pushAimAngle(raw, launchX, startY, px, py);
    pushAimAngle(raw, launchX, startY, -px + 2 * BALL_R, py);
    pushAimAngle(raw, launchX, startY, 2 * COLS - px - 2 * BALL_R, py);
  }

  return dedupeAngles(raw, 0.008);
}

/**
 * Deterministic physics simulation matching RicochetMod.stepBalls().
 * Uses flat typed arrays to minimize GC pressure and maximize throughput.
 */
export function simulateShot(angle, launchX, totalBalls, round, bricks, pickups, opts = {}) {
  const dt = opts.dt ?? 0.004;
  const maxSimBalls = opts.maxSimBalls ?? 60;
  const maxSimTime = opts.maxSimTime ?? 18;

  const nb = bricks.length;
  const bMinX = new Float64Array(nb);
  const bMaxX = new Float64Array(nb);
  const bMinY = new Float64Array(nb);
  const bMaxY = new Float64Array(nb);
  const bRow = new Int32Array(nb);
  const bHp = new Float64Array(nb);

  for (let i = 0; i < nb; i++) {
    const b = bricks[i];
    bMinX[i] = b.col + BRICK_PAD;
    bMaxX[i] = b.col + 1 - BRICK_PAD;
    bMinY[i] = b.row + BRICK_PAD;
    bMaxY[i] = b.row + 1 - BRICK_PAD;
    bRow[i] = b.row;
    bHp[i] = b.hp;
  }

  const np = pickups.length;
  const pX = new Float64Array(np);
  const pY = new Float64Array(np);
  const pRow = new Int32Array(np);
  const pGot = new Uint8Array(np);
  for (let i = 0; i < np; i++) {
    pX[i] = pickups[i].col + 0.5;
    pY[i] = pickups[i].row + 0.5;
    pRow[i] = pickups[i].row;
  }

  const realBalls = Math.max(1, totalBalls);
  const simBalls = Math.min(realBalls, maxSimBalls);
  const dmgPerHit = realBalls / simBalls;
  const interval = LAUNCH_INTERVAL * dmgPerHit;

  const bx = new Float64Array(simBalls);
  const by = new Float64Array(simBalls);
  const bvx = new Float64Array(simBalls);
  const bvy = new Float64Array(simBalls);

  const startY = FLOOR_Y - BALL_R - 0.01;
  const initVx = Math.cos(angle) * BALL_SPEED;
  const initVy = Math.sin(angle) * BALL_SPEED;

  // Spawn first ball immediately at t=0 (matches shoot())
  let activeCount = 1;
  bx[0] = launchX;
  by[0] = startY;
  bvx[0] = initVx;
  bvy[0] = initVy;

  let toLaunch = simBalls - 1;
  let launchTimer = 0;
  let simTime = 0;
  let nextLaunchX = null;

  let totalDamage = 0;
  let weightedDamage = 0;
  let bricksDestroyed = 0;
  let weightedKills = 0;
  let pickupsCollected = 0;
  let aliveBricks = nb;

  while ((activeCount > 0 || toLaunch > 0) && simTime < maxSimTime) {
    simTime += dt;

    if (toLaunch > 0) {
      launchTimer += dt;
      while (launchTimer >= interval && toLaunch > 0) {
        launchTimer -= interval;
        toLaunch -= 1;
        bx[activeCount] = launchX;
        by[activeCount] = startY;
        bvx[activeCount] = initVx;
        bvy[activeCount] = initVy;
        activeCount += 1;
      }
    }

    let k = 0;
    while (k < activeCount) {
      let x = bx[k] + bvx[k] * dt;
      let y = by[k] + bvy[k] * dt;
      let vx = bvx[k];
      let vy = bvy[k];

      if (x - BALL_R <= 0) {
        x = BALL_R + 1e-4;
        vx = Math.abs(vx);
      } else if (x + BALL_R >= COLS) {
        x = COLS - BALL_R - 1e-4;
        vx = -Math.abs(vx);
      }
      if (y - BALL_R <= 0) {
        y = BALL_R + 1e-4;
        vy = Math.abs(vy);
      }

      if (aliveBricks > 0) {
        for (let i = 0; i < nb; i++) {
          const hp = bHp[i];
          if (hp <= 0) continue;
          const minX = bMinX[i];
          const maxX = bMaxX[i];
          if (x < minX - BALL_R || x > maxX + BALL_R) continue;
          const minY = bMinY[i];
          const maxY = bMaxY[i];
          if (y < minY - BALL_R || y > maxY + BALL_R) continue;

          const cx = x < minX ? minX : x > maxX ? maxX : x;
          const cy = y < minY ? minY : y > maxY ? maxY : y;
          const dx = x - cx;
          const dy = y - cy;
          const distSq = dx * dx + dy * dy;

          if (distSq < BALL_R_SQ) {
            if (distSq > 1e-10) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const ny = dy / dist;
              x = cx + nx * (BALL_R + 1e-4);
              y = cy + ny * (BALL_R + 1e-4);
              const dot = vx * nx + vy * ny;
              if (dot < 0) {
                vx -= 2 * dot * nx;
                vy -= 2 * dot * ny;
              }
            } else {
              const l = Math.abs(x - minX);
              const r = Math.abs(maxX - x);
              const t = Math.abs(y - minY);
              const bt = Math.abs(maxY - y);
              const m = Math.min(l, r, t, bt);
              if (m === l) {
                x = minX - BALL_R - 1e-4;
                vx = -Math.abs(vx);
              } else if (m === r) {
                x = maxX + BALL_R + 1e-4;
                vx = Math.abs(vx);
              } else if (m === t) {
                y = minY - BALL_R - 1e-4;
                vy = -Math.abs(vy);
              } else {
                y = maxY + BALL_R + 1e-4;
                vy = Math.abs(vy);
              }
            }

            if (Math.abs(vy) < MIN_VY) {
              vy = vy >= 0 ? MIN_VY : -MIN_VY;
            }
            const mag = Math.hypot(vx, vy);
            if (mag > 1e-6) {
              vx = (vx / mag) * BALL_SPEED;
              vy = (vy / mag) * BALL_SPEED;
            }

            const dealt = hp < dmgPerHit ? hp : dmgPerHit;
            const nextHp = hp - dealt;
            const row = bRow[i];
            totalDamage += dealt;
            weightedDamage += dealt * ROW_DMG_WEIGHT[row];
            if (nextHp <= 1e-6) {
              bHp[i] = 0;
              aliveBricks -= 1;
              bricksDestroyed += 1;
              weightedKills += ROW_KILL_WEIGHT[row];
            } else {
              bHp[i] = nextHp;
            }
            break;
          }
        }
      }

      for (let j = 0; j < np; j++) {
        if (pGot[j]) continue;
        const dx = x - pX[j];
        const dy = y - pY[j];
        if (dx * dx + dy * dy <= PICKUP_HIT_R_SQ) {
          pGot[j] = 1;
          if (pRow[j] < ROWS - 2) {
            pickupsCollected += 1;
          }
        }
      }

      if (y + BALL_R >= FLOOR_Y && vy > 0) {
        if (nextLaunchX === null) {
          nextLaunchX = clamp(x, 0.45, COLS - 0.45);
        }
        activeCount -= 1;
        if (k < activeCount) {
          bx[k] = bx[activeCount];
          by[k] = by[activeCount];
          bvx[k] = bvx[activeCount];
          bvy[k] = bvy[activeCount];
        }
        continue;
      }

      bx[k] = x;
      by[k] = y;
      bvx[k] = vx;
      bvy[k] = vy;
      k += 1;
    }
  }

  let row7AliveCount = 0;
  let row7AliveHp = 0;
  let row6AliveCount = 0;
  let row6AliveHp = 0;
  let remainingBricks = 0;
  let remainingThreat = 0;
  let maxRemainingRow = 0;

  for (let i = 0; i < nb; i++) {
    const hp = bHp[i];
    if (hp <= 0) continue;
    remainingBricks += 1;
    const r = bRow[i];
    if (r > maxRemainingRow) maxRemainingRow = r;
    remainingThreat += hp * ROW_THREAT_WEIGHT[r];
    if (r >= ROWS - 2) {
      row7AliveCount += 1;
      row7AliveHp += hp;
    } else if (r === ROWS - 3) {
      row6AliveCount += 1;
      row6AliveHp += hp;
    }
  }

  let score = 0;
  // 1. Survival above all: leaving any brick on row 7 causes immediate Game Over.
  if (row7AliveCount > 0) {
    score -= 1_000_000 * row7AliveCount;
    score -= 20_000 * row7AliveHp;
  }
  // 2. Strong urgency for row 6 bricks (one turn from lethal).
  if (row6AliveCount > 0) {
    score -= 2_500 * row6AliveCount;
    score -= 350 * row6AliveHp;
  }
  // 3. Damage & brick kills weighted by row urgency.
  score += totalDamage * 18;
  score += weightedDamage * 12;
  score += bricksDestroyed * 95;
  score += weightedKills * 30;
  // 4. Lower overall remaining threat and reward clearing the board.
  score -= remainingThreat * 4;
  score -= maxRemainingRow * 220;
  if (remainingBricks === 0 && nb > 0) {
    score += 12_000;
  }
  // 5. +1 ball pickups compound over every future turn.
  const pickupValue = 450 + Math.min(Math.max(1, round), 40) * 18;
  score += pickupsCollected * pickupValue;
  // 6. Gentle landing-position tiebreaker (avoid extreme edges when otherwise equal).
  if (nextLaunchX !== null) {
    score -= Math.abs(nextLaunchX - COLS / 2) * 8;
  }

  return {
    angle,
    score,
    totalDamage,
    bricksDestroyed,
    pickupsCollected,
    row7AliveCount,
    nextLaunchX,
  };
}

/**
 * Creates a non-blocking, time-budgeted two-stage coarse-to-fine angle solver.
 * Call `solver.step(budgetMs)` each frame until `res.done === true`.
 */
export function createAutoSolver({ launchX, totalBalls, round, bricks, pickups }) {
  const snapBricks = bricks.map((b) => ({ col: b.col, row: b.row, hp: b.hp }));
  const snapPickups = pickups.map((p) => ({ col: p.col, row: p.row }));

  const coarseAngles = buildCoarseCandidates(launchX, snapBricks, snapPickups);
  const coarseResults = [];
  let stage = 1; // 1 = coarse, 2 = fine, 3 = done
  let cursor = 0;
  let fineAngles = [];
  let bestAngle = STRAIGHT_UP;
  let bestScore = -Infinity;
  let bestSummary = null;

  const prepareFineStage = () => {
    coarseResults.sort((a, b) => b.score - a.score);
    const peaks = [];
    for (const r of coarseResults) {
      if (peaks.every((p) => Math.abs(p - r.angle) >= 0.035)) {
        peaks.push(r.angle);
        if (peaks.length >= 6) break;
      }
    }
    const offsets = [-0.024, -0.015, -0.008, -0.004, -0.002, 0, 0.002, 0.004, 0.008, 0.015, 0.024];
    const rawFine = [];
    for (const p of peaks) {
      for (const off of offsets) {
        const a = clamp(p + off, MIN_AIM, MAX_AIM);
        rawFine.push(a);
      }
    }
    fineAngles = dedupeAngles(rawFine, 0.0015);
    // Reset bestScore before exact Stage 2 evaluation so exact scores aren't
    // distorted by approximate Stage 1 scores.
    bestScore = -Infinity;
    bestSummary = null;
    cursor = 0;
    stage = 2;
  };

  return {
    step(budgetMs = 8) {
      if (stage === 3) {
        return { done: true, bestAngle, bestScore, bestSummary, progress: 1 };
      }

      // Edge case: no bricks and no pickups
      if (snapBricks.length === 0 && snapPickups.length === 0) {
        stage = 3;
        return { done: true, bestAngle: STRAIGHT_UP, bestScore: 0, bestSummary: null, progress: 1 };
      }

      const t0 = Date.now();
      let evaluated = 0;

      while (stage < 3) {
        if (stage === 1) {
          if (cursor >= coarseAngles.length) {
            prepareFineStage();
            continue;
          }
          const ang = coarseAngles[cursor++];
          const res = simulateShot(ang, launchX, totalBalls, round, snapBricks, snapPickups, {
            dt: 0.008,
            maxSimBalls: 16,
            maxSimTime: 12,
          });
          coarseResults.push(res);
          if (res.score > bestScore) {
            bestScore = res.score;
            bestAngle = ang;
            bestSummary = res;
          }
        } else if (stage === 2) {
          if (cursor >= fineAngles.length) {
            stage = 3;
            break;
          }
          const ang = fineAngles[cursor++];
          const res = simulateShot(ang, launchX, totalBalls, round, snapBricks, snapPickups, {
            dt: 0.004,
            maxSimBalls: 60,
            maxSimTime: 18,
          });
          if (res.score > bestScore) {
            bestScore = res.score;
            bestAngle = ang;
            bestSummary = res;
          }
        }

        evaluated += 1;
        if (evaluated >= 2 && Date.now() - t0 >= budgetMs) {
          break;
        }
      }

      const progress =
        stage === 3
          ? 1
          : stage === 1
            ? (cursor / Math.max(1, coarseAngles.length)) * 0.55
            : 0.55 + (cursor / Math.max(1, fineAngles.length)) * 0.45;

      return {
        done: stage === 3,
        bestAngle,
        bestScore,
        bestSummary,
        progress,
      };
    },
  };
}

/**
 * Synchronous convenience wrapper (runs the full two-stage solver to completion).
 */
export function findBestAngleSync(state) {
  const solver = createAutoSolver(state);
  let out = solver.step(10_000);
  while (!out.done) {
    out = solver.step(10_000);
  }
  return out;
}
