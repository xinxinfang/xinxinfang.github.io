import { clamp, mix } from './ink.js';

export const VALLEY = { width: 12200, height: 1500, tiles: 4, span: 3200 };
export const PLAINS = 10600;
export const PEAK = { x: 3840, summit: 330 };
export const CAIRNS = [{ x: 3839, y: 330 }, { x: 3911, y: 447 }, { x: 3949, y: 559 }, { x: 4056, y: 692 }, { x: 4141, y: 850 }];

const SKYLINE_STEP = 20;
const SKYLINE = [
  3840, 3851, 3890, 3911, 3922, 3933, 3949, 3962, 3970, 3986, 3999, 4013, 4030, 4048,
  4056, 4067, 4073, 4084, 4097, 4109, 4124, 4148, 4160, 4169, 4183, 4196, 4220, 4227,
  4240, 4248, 4269, 4290, 4315, 4330, 4349, 4364, 4385, 4409, 4434, 4466, 4503, 4524,
];

export function skyline(y) {
  const down = clamp((y - PEAK.summit) / SKYLINE_STEP, 0, SKYLINE.length - 1);
  const at = Math.min(SKYLINE.length - 2, Math.floor(down));
  return mix(SKYLINE[at], SKYLINE[at + 1], down - at);
}
