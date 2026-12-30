import { clamp } from './ink.js';

const FULL = Math.PI * 2;
const TICK = 1 / 120;
const HARDEST_JOLT = { x: 170, y: 420 };
const FARTHEST = 18;

const spring = (beatsPerSecond, damping) => ({
  stiffness: (FULL * beatsPerSecond) ** 2,
  drag: 2 * damping * FULL * beatsPerSecond,
  x: 0, y: 0, vx: 0, vy: 0,
});

function advance(lag, axis, seconds) {
  const speed = `v${axis}`;
  lag[speed] += (-lag.stiffness * lag[axis] - lag.drag * lag[speed]) * seconds;
  lag[axis] = clamp(lag[axis] + lag[speed] * seconds, -FARTHEST, FARTHEST);
}

export class Follow {
  constructor() {
    this.flesh = spring(2.9, 0.44);
    this.wisps = spring(2.1, 0.24);
    this.last = null;
    this.speed = { x: 0, y: 0 };
  }

  step(x, y, seconds) {
    if (seconds <= 0) return;
    const speed = this.last ? { x: (x - this.last.x) / seconds, y: (y - this.last.y) / seconds } : { x: 0, y: 0 };
    ['x', 'y'].forEach((axis) => {
      const jolt = clamp(speed[axis] - this.speed[axis], -HARDEST_JOLT[axis], HARDEST_JOLT[axis]);
      this.flesh[`v${axis}`] -= jolt;
      this.wisps[`v${axis}`] -= jolt;
    });
    this.last = { x, y };
    this.speed = speed;
    const ticks = Math.ceil(seconds / TICK);
    for (let i = 0; i < ticks; i += 1) {
      [this.flesh, this.wisps].forEach((lag) => ['x', 'y'].forEach((axis) => advance(lag, axis, seconds / ticks)));
    }
  }

  dress(pose, facing) {
    const { flesh, wisps } = this;
    const forward = flesh.x * facing;
    const trailing = wisps.x * facing;
    return {
      ...pose,
      tilt: (pose.tilt ?? 0) + forward * 0.005,
      arch: (pose.arch ?? 0) - flesh.y * 0.28,
      stretch: clamp((pose.stretch ?? 1) + flesh.y * 0.006, 0.86, 1.14),
      neck: (pose.neck ?? 0) + forward * 0.008 + flesh.y * 0.006,
      bend: (pose.bend ?? 0) + forward * 0.024 + flesh.y * 0.02,
      head: (pose.head ?? 0) + forward * 0.01 + flesh.y * 0.018,
      ear: (pose.ear ?? 0) + wisps.y * 0.03,
      flop: (pose.flop ?? 0) + trailing * 0.032,
      drape: clamp(trailing * 0.05 + wisps.y * 0.02, -0.6, 0.6),
      tail: clamp((pose.tail ?? 0) - trailing * 0.04 - wisps.y * 0.045, -0.4, 1.5),
    };
  }
}
