export const COLS = 7;
export const ROWS = 9;
export const CELL = 50;
export const BOARD_W = COLS * CELL; // 350
export const BOARD_H = ROWS * CELL; // 450
export const FLOOR_Y = 8.75;
export const BALL_R = 0.14;
export const BALL_SPEED = 10.5;
export const LAUNCH_INTERVAL = 0.065;
export const BRICK_PAD = 0.055;
export const MIN_AIM = -Math.PI + 0.05;
export const MAX_AIM = -0.05;
export const STRAIGHT_UP = -Math.PI / 2;
export const DRAG_SHOOT_PX = 10;
export const TRAIL_MAX = 10;
export const MAX_CONTINUES = 5;
export const BOOT_DURATION = 1.6;
export const SPEED_STEPS = [1, 2, 4, 8];
export const LEADERBOARD_API = "https://herdr-ballz-leaderboard.vercel.app";

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
