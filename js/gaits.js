import { STANDING } from './alpaca.js';
import { clamp, mix, smooth } from './ink.js';

const FULL = Math.PI * 2;
const wrap = (value) => value - Math.floor(value);

function step(phase, { duty, stride, rise }) {
  const at = wrap(phase);
  if (at < duty) {
    const push = smooth(0.62, 1, at / duty);
    return { x: stride * (0.5 - at / duty), y: 0, roll: push * 0.62 };
  }
  const swing = (at - duty) / (1 - duty);
  const drift = (duty - 1) / duty;
  const squared = swing * swing;
  const reach = (-2 * swing + 3) * squared - 0.5 + drift * swing * (1 - swing) * (1 - 2 * swing);
  return {
    x: stride * reach,
    y: -rise * Math.sin(Math.PI * Math.pow(swing, 0.82)),
    roll: mix(0.62, -0.2, smooth(0, 0.85, swing)) * (1 - smooth(0.86, 1, swing)),
  };
}

function gait({ offsets, duty, stride, rise, period, pose }) {
  return {
    speed: stride / (duty * period),
    at(time) {
      const phase = time / period;
      const feet = STANDING.map((home, i) => {
        const { x, y, roll } = step(phase + offsets[i], { duty, stride, rise: rise * (i % 2 ? 0.76 : 1.15) });
        return { x: home.x + x, y, roll };
      });
      return { feet, ...pose(phase) };
    },
  };
}

export const prance = gait({
  offsets: [0, 0.5, 0.5, 0], duty: 0.42, stride: 44, rise: 26, period: 0.7,
  pose: (phase) => {
    const sink = Math.cos(FULL * 2 * (phase - 0.21));
    const late = Math.cos(FULL * 2 * (phase - 0.29));
    const side = Math.sin(FULL * phase);
    return {
      lift: 2.5 + sink * 6,
      tilt: side * 0.03 - 0.035,
      shift: side * 1.4,
      arch: -late * 1.8,
      stretch: 1 + sink * 0.022,
      neck: -0.05 + late * 0.05,
      bend: 0.05 + late * 0.07,
      head: -0.06 - late * 0.06,
      tail: 0.3 - late * 0.2,
      ear: 0.1,
    };
  },
});

export const amble = gait({
  offsets: [0.75, 0.5, 0.25, 0], duty: 0.62, stride: 38, rise: 12, period: 1.35,
  pose: (phase) => {
    const step2 = FULL * 2 * phase;
    return {
      lift: 3.4 + Math.cos(step2) * 1.8,
      tilt: Math.sin(FULL * phase) * 0.018,
      shift: Math.sin(step2 + 0.6) * 1.8,
      arch: Math.sin(step2 - 0.8) * 1.2,
      neck: 0.13 + Math.sin(step2 - 0.4) * 0.05,
      bend: Math.sin(step2 - 1.3) * 0.09,
      head: -0.1 - Math.sin(step2 - 1.3) * 0.06,
      tail: Math.sin(FULL * phase - 0.9) * 0.16,
      ear: 0,
      flop: Math.sin(step2 - 1.9) * 0.05,
    };
  },
});

export const gallop = gait({
  offsets: [0.02, 0.5, 0.9, 0.38], duty: 0.27, stride: 60, rise: 24, period: 0.52,
  pose: (phase) => {
    const gather = Math.cos(FULL * (phase - 0.42));
    const rock = Math.sin(FULL * (phase - 0.42));
    return {
      lift: 1 - Math.abs(gather) * 9 + 7 * (1 - Math.abs(gather)),
      tilt: rock * 0.12 - 0.03,
      arch: -gather * 8,
      stretch: 1 - gather * 0.06,
      neck: 0.28 - rock * 0.13,
      bend: -0.12 - rock * 0.12,
      head: -0.2 + rock * 0.1,
      tail: 0.75 + rock * 0.25,
      ear: -0.1,
      flop: -0.35 - rock * 0.1,
    };
  },
});

const every = (seconds, time) => time - Math.floor(time / seconds) * seconds;

export function idle(time, mood = 0) {
  const breath = Math.sin(time * 1.9 + mood);
  const lean = Math.sin(time * 0.53 + mood);
  const curious = smooth(0.25, 0.6, Math.sin(time * 0.43 + mood * 3));
  const drowsy = smooth(0.35, 0.7, -Math.sin(time * 0.43 + mood * 3));
  return {
    feet: STANDING,
    lift: 1 + breath * 0.8,
    shift: lean * 2.6,
    tilt: lean * 0.012,
    arch: breath * 0.8,
    stretch: 1 + breath * 0.007,
    neck: Math.sin(time * 0.7 + mood) * 0.05 + curious * 0.14 - drowsy * 0.05,
    bend: Math.sin(time * 0.7 + mood - 0.8) * 0.08 - curious * 0.12 + drowsy * 0.16,
    head: Math.sin(time * 0.9 + mood * 2) * 0.07 - curious * 0.16 + drowsy * 0.12,
    tail: Math.max(0, Math.sin(time * 2.3 + mood)) * 0.22,
    ear: Math.pow(Math.max(0, Math.sin(time * 1.3 + mood)), 14) + curious * 0.25,
    blink: Number(every(3.7, time + mood * 5) < 0.13),
  };
}

export function graze(time, mood = 0) {
  const chew = Math.sin(time * 5 + mood);
  return {
    feet: STANDING,
    lift: 3 + chew * 0.3,
    tilt: 0.09,
    arch: 1.5,
    shift: Math.sin(time * 0.6 + mood) * 2,
    neck: 2.14 + Math.sin(time * 0.8 + mood) * 0.05,
    bend: chew * 0.03,
    head: -0.42 + chew * 0.06,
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
    arch: 1.5 + breath * 1.4,
    stretch: 1 + breath * 0.008,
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

export function bounce(t, hops) {
  const sum = { height: 0, crouch: 0, rock: 0, joy: 0 };
  hops.forEach(([from, to, height]) => {
    const p = (t - from) / (to - from);
    sum.crouch = Math.max(sum.crouch, Math.exp(-(((t - from) / 0.06) ** 2)), Math.exp(-(((t - to) / 0.075) ** 2)));
    if (p <= 0 || p >= 1) return;
    sum.joy = 4 * p * (1 - p);
    sum.height = sum.joy * height;
    sum.rock = Math.sin(FULL * p);
  });
  const { height, crouch, rock, joy } = sum;
  return {
    feet: STANDING.map((foot, i) => ({
      x: foot.x + (i % 2 ? -1 : 1) * joy * 5,
      y: -height * 1.12 - joy * (i % 2 ? 6 - rock * 7 : 9 + rock * 7),
      roll: joy * 0.3,
    })),
    lift: crouch * 13 - height,
    tilt: -rock * Math.min(0.13, height * 0.004),
    arch: crouch * 3 - joy * 2.5,
    stretch: 1 + crouch * 0.05 - joy * 0.03,
    joy,
    crouch,
  };
}

const NEUTRAL = {
  lift: 0, tilt: 0, spin: 0, shift: 0, arch: 0, stretch: 1, neck: 0, bend: 0, head: 0, tail: 0, ear: 0, flop: 0,
  blink: 0, open: 0, folded: 0, grip: 0,
};
const LATE = { neck: 0.06, bend: 0.14, head: 0.16, tail: 0.18, ear: 0.2, flop: 0.2 };
const STEP_ORDER = [0.16, 0.3, 0, 0.12];
const STEP_LENGTH = 0.7;

function stepAcross(from, to, amount) {
  const t = smooth(0, STEP_LENGTH, amount);
  const travel = Math.abs(to.x - from.x);
  return {
    x: mix(from.x, to.x, t),
    y: mix(from.y, to.y, t) - Math.sin(Math.PI * t) * Math.min(9, travel * 0.4),
    roll: mix(from.roll ?? 0, to.roll ?? 0, t),
  };
}

export function blend(from, to, amount) {
  const t = clamp(amount);
  if (t <= 0) return from;
  if (t >= 1) return to;
  const pose = { feet: from.feet.map((foot, i) => stepAcross(foot, to.feet[i], t - STEP_ORDER[i])) };
  Object.entries(NEUTRAL).forEach(([key, rest]) => {
    const late = LATE[key] ?? 0;
    pose[key] = mix(from[key] ?? rest, to[key] ?? rest, clamp((t - late) / (1 - late)));
  });
  return pose;
}
