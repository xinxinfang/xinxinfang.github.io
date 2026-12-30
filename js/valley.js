import { clamp } from './ink.js';

export const VALLEY = { width: 12200, height: 1500, tiles: 4, span: 3200 };
export const PLAINS = 10600;
export const PEAK = { x: 3840, summit: 330, foot: 1230 };

export function footpath(y) {
  const down = clamp((y - PEAK.summit) / (PEAK.foot - PEAK.summit));
  const turn = Math.asin(0.97 * Math.sin(Math.PI * 7 * Math.pow(down, 0.82))) / (Math.PI / 2);
  return PEAK.x + turn * (14 + 236 * down) * Math.min(1, down * 12) + 40 * down;
}
