import { BOARD_H, BOARD_W, clamp } from "./constants.js";

const RAINBOW = ["#48daff", "#62f5a5", "#fccd48", "#ff7b29", "#ff4fd8", "#b57bff"];

/**
 * Milestone sequence: 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, ...
 * Returns the highest milestone <= value (or 0 if value < 50).
 */
export function highestMilestone(value) {
  if (!Number.isFinite(value) || value < 50) return 0;
  let best = 50;
  let scale = 100;
  for (;;) {
    for (const mult of [1, 2.5, 5]) {
      const m = Math.round(scale * mult);
      if (m <= value) {
        best = m;
      } else {
        return best;
      }
    }
    scale *= 10;
    if (scale > 1e12) return best;
  }
}

export function formatMilestoneNumber(n) {
  return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function withAlpha(hex, alpha) {
  const byte = Math.round(clamp(alpha, 0, 1) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex.slice(0, 7)}${byte}`;
}

export function milestoneTheme(value, kind) {
  const isBalls = kind === "balls";
  if (value >= 5000) {
    return {
      tier: 4,
      prismatic: true,
      accent: "#ff4fd8",
      secondary: "#48daff",
      glow: "#fccd48",
      palette: RAINBOW,
      kicker: isBalls ? "✦ BALL SWARM OVERDRIVE ✦" : "✦ LEGENDARY MILESTONE ✦",
      subtitle: isBalls ? `${formatMilestoneNumber(value)} BALLS · COSMIC SWARM!` : `${formatMilestoneNumber(value)} PTS · GODLIKE!`,
    };
  }
  if (value >= 1000) {
    return {
      tier: 3,
      prismatic: false,
      accent: "#ff4fd8",
      secondary: "#b57bff",
      glow: "#48daff",
      palette: ["#ff4fd8", "#b57bff", "#48daff", "#fccd48", "#ffffff"],
      kicker: isBalls ? "✦ MEGA SWARM ✦" : "✦ MEGA MILESTONE ✦",
      subtitle: isBalls
        ? `${formatMilestoneNumber(value)} BALLS · UNSTOPPABLE!`
        : value >= 2500
          ? `${formatMilestoneNumber(value)} PTS · UNSTOPPABLE!`
          : `${formatMilestoneNumber(value)} PTS · THOUSAND CLUB!`,
    };
  }
  if (value >= 250) {
    return {
      tier: 2,
      prismatic: false,
      accent: "#fccd48",
      secondary: "#ff7b29",
      glow: "#ffe46b",
      palette: ["#fccd48", "#ff7b29", "#ff4fd8", "#62f5a5", "#ffffff"],
      kicker: isBalls ? "✦ BALL SWARM ✦" : "✦ HOT STREAK ✦",
      subtitle: isBalls
        ? `${formatMilestoneNumber(value)} BALLS · POWER SURGE!`
        : value >= 500
          ? `${formatMilestoneNumber(value)} PTS · SUPERSTAR!`
          : `${formatMilestoneNumber(value)} PTS · ON FIRE!`,
    };
  }
  return {
    tier: 1,
    prismatic: false,
    accent: "#48daff",
    secondary: "#62f5a5",
    glow: "#a5f3fc",
    palette: ["#48daff", "#62f5a5", "#fccd48", "#b57bff", "#ffffff"],
    kicker: isBalls ? "✦ BALL MILESTONE ✦" : "✦ MILESTONE REACHED ✦",
    subtitle: isBalls
      ? `${formatMilestoneNumber(value)} BALLS · GROWING STRONG!`
      : value >= 100
        ? `${formatMilestoneNumber(value)} PTS · CENTURY!`
        : `${formatMilestoneNumber(value)} PTS · WARMING UP!`,
  };
}

function spawnFireworkBurst(celeb, cx, cy, count) {
  const pal = celeb.theme.palette;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const speed = 75 + Math.random() * 140;
    const life = 0.65 + Math.random() * 0.4;
    celeb.sparks.push({
      x: cx,
      y: cy,
      px: cx,
      py: cy,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 25,
      size: 3.5 + Math.random() * 3,
      life,
      maxLife: life,
      color: pal[i % pal.length],
    });
  }
  celeb.rings.push({
    x: cx,
    y: cy,
    radius: 8,
    maxRadius: 95 + celeb.theme.tier * 22,
    age: 0,
    duration: 0.65,
    color: pal[Math.floor(Math.random() * pal.length)],
  });
}

/**
 * Creates a live celebratory animation state for a milestone (`value`, `kind`: "score" | "balls").
 */
export function createCelebration(value, kind = "score") {
  const theme = milestoneTheme(value, kind);
  const duration = 2.45;
  const pal = theme.palette;
  const centerX = BOARD_W / 2;
  const bannerY = 152;

  const confetti = [];
  const confettiCount = 22 + theme.tier * 4;
  for (let i = 0; i < confettiCount; i++) {
    const fromLeft = i % 2 === 0;
    const startX = fromLeft ? 18 + Math.random() * 60 : BOARD_W - 18 - Math.random() * 60;
    const startY = bannerY + 25 + (Math.random() - 0.5) * 60;
    const vx = (fromLeft ? 1 : -1) * (55 + Math.random() * 135);
    const vy = -(120 + Math.random() * 170);
    confetti.push({
      x: startX,
      y: startY,
      vx,
      vy,
      w: 5 + Math.random() * 4,
      h: 3 + Math.random() * 4,
      phase: Math.random() * Math.PI * 2,
      spin: 8 + Math.random() * 10,
      sway: 18 + Math.random() * 24,
      color: pal[i % pal.length],
      life: duration - 0.15 - Math.random() * 0.4,
      maxLife: duration,
    });
  }

  const stars = [];
  const glyphs = ["✦", "★", "◆", "✧"];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    stars.push({
      x: centerX + Math.cos(ang) * (78 + (i % 2) * 32),
      y: bannerY + Math.sin(ang) * (34 + (i % 2) * 18),
      vy: -(16 + Math.random() * 22),
      phase: i * 0.9,
      glyph: glyphs[i % glyphs.length],
      color: pal[i % pal.length],
      size: 11 + (i % 3) * 3,
    });
  }

  const celeb = {
    value,
    kind,
    label: `×${formatMilestoneNumber(value)}`,
    theme,
    age: 0,
    duration,
    burstsFired: 1,
    rings: [
      {
        x: centerX,
        y: bannerY,
        radius: 16,
        maxRadius: 185,
        age: 0,
        duration: 0.9,
        color: theme.accent,
      },
      {
        x: centerX,
        y: bannerY,
        radius: 6,
        maxRadius: 140,
        age: -0.14,
        duration: 0.85,
        color: theme.secondary,
      },
    ],
    sparks: [],
    confetti,
    stars,
  };

  spawnFireworkBurst(celeb, centerX, bannerY - 8, 18 + theme.tier * 2);
  return celeb;
}

/**
 * Advances celebration physics by `dt` seconds. Returns true while still active.
 */
export function stepCelebration(celeb, dt) {
  celeb.age += dt;
  if (celeb.age >= celeb.duration) return false;

  // Staggered secondary firework bursts for juicy arcade cadence
  if (celeb.burstsFired === 1 && celeb.age >= 0.28) {
    celeb.burstsFired = 2;
    spawnFireworkBurst(celeb, 86, 108, 14 + celeb.theme.tier * 2);
  } else if (celeb.burstsFired === 2 && celeb.age >= 0.56) {
    celeb.burstsFired = 3;
    spawnFireworkBurst(celeb, BOARD_W - 86, 114, 14 + celeb.theme.tier * 2);
  } else if (celeb.theme.tier >= 3 && celeb.burstsFired === 3 && celeb.age >= 0.92) {
    celeb.burstsFired = 4;
    spawnFireworkBurst(celeb, BOARD_W / 2, 84, 18);
  }

  // Update rings
  const nextRings = [];
  for (const r of celeb.rings) {
    r.age += dt;
    if (r.age < r.duration) {
      if (r.age >= 0) {
        const t = r.age / r.duration;
        const eased = 1 - Math.pow(1 - t, 3);
        r.radius = 10 + (r.maxRadius - 10) * eased;
      }
      nextRings.push(r);
    }
  }
  celeb.rings = nextRings;

  // Update firework sparks
  const nextSparks = [];
  const drag = Math.pow(0.22, dt);
  for (const s of celeb.sparks) {
    s.life -= dt;
    if (s.life <= 0) continue;
    s.px = s.x;
    s.py = s.y;
    s.vx *= drag;
    s.vy = s.vy * drag + 160 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    nextSparks.push(s);
  }
  celeb.sparks = nextSparks;

  // Update fluttering confetti
  const nextConfetti = [];
  for (const c of celeb.confetti) {
    c.life -= dt;
    if (c.life <= 0 || c.y > BOARD_H + 16) continue;
    c.vx *= Math.pow(0.45, dt);
    c.vy += 260 * dt;
    c.x += (c.vx + Math.sin(celeb.age * 5.5 + c.phase) * c.sway) * dt;
    c.y += c.vy * dt;
    nextConfetti.push(c);
  }
  celeb.confetti = nextConfetti;

  // Update floating stars
  for (const st of celeb.stars) {
    st.y += st.vy * dt;
  }

  return true;
}

export function celebrationBorderColor(celeb) {
  if (!celeb) return null;
  const pal = celeb.theme.prismatic ? RAINBOW : [celeb.theme.accent, celeb.theme.secondary, celeb.theme.glow];
  return pal[Math.floor(celeb.age * 9) % pal.length];
}
