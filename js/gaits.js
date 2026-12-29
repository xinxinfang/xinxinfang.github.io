import { STANDING } from './alpaca.js';
import { clamp, mix, smooth } from './ink.js';

const FULL = Math.PI * 2;
const wrap = (value) => value - Math.floor(value);

function step(phase, { duty, stride, rise }) {
  const at = wrap(phase);
  if (at < duty) return { x: stride * (0.5 - at / duty), y: 0 };
  const swing = (at - duty) / (1 - duty);
  return { x: stride * (smooth(0, 1, swing) - 0.5), y: -rise * Math.sin(Math.PI * swing) };
}

function gait({ offsets, duty, stride, rise, period, pose }) {
  return {
    speed: stride / (duty * period),
    at(time) {
      const phase = time / period;
      const feet = STANDING.map((home, i) => {
        const moved = step(phase + offsets[i], { duty, stride, rise: rise * (i % 2 ? 0.8 : 1.15) });
        return { x: home.x + moved.x, y: home.y + moved.y };
      });
      return { feet, ...pose(phase) };
    },
  };
}

export const prance = gait({
  offsets: [0, 0.5, 0.5, 0], duty: 0.4, stride: 42, rise: 25, period: 0.66,
  pose: (phase) => {
    const bounce = Math.cos(FULL * 2 * (phase - 0.2));
    return {
      lift: -7 + bounce * 7,
      tilt: Math.sin(FULL * phase) * 0.035 - 0.03,
      neck: -0.03 + bounce * 0.05,
      head: -bounce * 0.07 - 0.03,
      tail: bounce * 0.28 + 0.24,
      ear: 0.16 + bounce * 0.22,
    };
  },
});

export const amble = gait({
  offsets: [0.75, 0.5, 0.25, 0], duty: 0.62, stride: 36, rise: 11, period: 1.35,
  pose: (phase) => ({
    lift: Math.cos(FULL * 2 * phase) * 1.4,
    tilt: Math.sin(FULL * phase) * 0.016,
    neck: 0.12 + Math.sin(FULL * 2 * phase) * 0.045,
    head: -0.08 - Math.sin(FULL * 2 * phase) * 0.04,
    tail: Math.sin(FULL * phase) * 0.12,
    ear: 0,
  }),
});

export function idle(time, mood = 0) {
  return {
    feet: STANDING,
    lift: Math.sin(time * 1.9 + mood) * 0.7,
    neck: Math.sin(time * 0.7 + mood) * 0.06,
    head: Math.sin(time * 0.9 + mood * 2) * 0.09,
    tail: Math.max(0, Math.sin(time * 2.3 + mood)) * 0.22,
    ear: Math.pow(Math.max(0, Math.sin(time * 1.3 + mood)), 14),
  };
}

export function graze(time, mood = 0) {
  const chew = Math.sin(time * 5 + mood);
  return {
    feet: STANDING,
    lift: 3,
    tilt: 0.09,
    neck: 2.14 + chew * 0.018,
    head: -0.42 + chew * 0.05,
    tail: Math.max(0, Math.sin(time * 1.7 + mood)) * 0.3,
    ear: Math.pow(Math.max(0, Math.sin(time * 1.1 + mood)), 10) * 0.8,
    open: Math.max(0, chew) * 0.4,
  };
}

export function nap(time, mood = 0) {
  const breath = Math.sin(time * 1.2 + mood);
  return {
    feet: STANDING,
    folded: 1,
    lift: 50 - breath * 0.7,
    neck: 0.05 + breath * 0.02,
    head: 0.12 + breath * 0.02,
    tail: 0,
    ear: -0.2,
    blink: 1,
  };
}

export function rear(up, { far, near, hop = 0, tilt = -0.92, neck = 0.8, head = 0.1, lift = -13, ...rest }) {
  const raised = [far, { x: 13, y: -hop }, near, { x: -23, y: -hop }];
  return {
    feet: STANDING.map((foot, i) => ({ x: mix(foot.x, raised[i].x, up), y: mix(foot.y, raised[i].y, up) })),
    lift: up * (lift - hop),
    tilt: up * tilt,
    neck: up * neck,
    head: up * head,
    ...rest,
  };
}

const NEUTRAL = { lift: 0, tilt: 0, spin: 0, neck: 0, head: 0, tail: 0, ear: 0, blink: 0, open: 0, folded: 0, grip: 0 };

export function blend(from, to, amount) {
  const t = clamp(amount);
  if (t <= 0) return from;
  if (t >= 1) return to;
  const pose = { feet: from.feet.map((foot, i) => ({ x: mix(foot.x, to.feet[i].x, t), y: mix(foot.y, to.feet[i].y, t) })) };
  Object.entries(NEUTRAL).forEach(([key, rest]) => {
    pose[key] = mix(from[key] ?? rest, to[key] ?? rest, t);
  });
  return pose;
}
