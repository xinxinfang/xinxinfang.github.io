import { STANDING } from './alpaca.js';
import { bounce, idle, rear } from './gaits.js';
import { PASTELS, PALETTE, clamp, mix, smooth } from './ink.js';
import { PROPS } from './outfits.js';

const ROCK_TEMPO = 118;
const CHEERS = [[1.2, 1.6, 22], [1.7, 2.1, 22], [2.2, 2.6, 22]];
const CHANGE = [[0.24, 0.62, 24]];
const DRESSING = { toss: 0.32, back: 0.5, neck: 0.85, face: 1, hat: 1.15, crest: 1.15 };
const WORN_AT = { hat: [6, -38], crest: [4, -28], face: [14, -8], neck: [4, -20], back: [-3, -6] };
const PULLED_FROM = { hat: [40, -176], crest: [40, -172], face: [48, -152], neck: [38, -112], back: [-3, -84] };
const PRONKS = [[0.1, 0.52, 38], [0.56, 0.98, 48], [1.02, 1.5, 58]];
const airborne = (height, reach = 0) => STANDING.map((foot, i) => ({
  x: foot.x + (i % 2 ? -reach : reach),
  y: foot.y - height,
}));

const arc = (from, to, t) => (t < from || t > to ? 0 : 4 * ((t - from) / (to - from)) * (1 - (t - from) / (to - from)));

export const confetti = (alpaca, world) => {
  const muzzle = alpaca.point(74, -152);
  for (let i = 0; i < 90; i += 1) {
    const angle = -Math.PI / 2 + alpaca.facing * mix(0.1, 1.05, Math.random());
    const speed = mix(260, 980, Math.random()) * alpaca.scale;
    world.spawn({
      kind: i % 9 === 0 ? 'streamer' : 'confetti',
      x: muzzle.x,
      y: muzzle.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      drag: 1.9,
      gravity: 420,
      life: mix(1.8, 3.4, Math.random()),
      size: mix(9, 17, Math.random()) * alpaca.scale,
      color: i % 5 === 0 ? PALETTE.ink : PASTELS[i % PASTELS.length],
      turn: Math.random() * 6,
      spin: mix(-9, 9, Math.random()),
    });
  }
};

export const note = (alpaca, world, index) => {
  const from = alpaca.point(82, -146);
  world.spawn({
    kind: 'note',
    x: from.x,
    y: from.y,
    vx: alpaca.facing * mix(20, 70, Math.random()),
    vy: -mix(70, 120, Math.random()),
    drag: 0.2,
    gravity: -10,
    life: 2,
    size: 17 * alpaca.scale,
    color: index % 2 ? PALETTE.ink : PASTELS[index % PASTELS.length],
    turn: mix(-0.3, 0.3, Math.random()),
    spin: 0,
    double: index % 3 === 0,
  });
};

const spark = (alpaca, world, index) => {
  const from = alpaca.point(40, -96);
  const angle = -Math.PI / 2 + mix(-1.15, 1.15, Math.random());
  world.spawn({
    kind: 'bolt',
    x: from.x,
    y: from.y,
    vx: Math.cos(angle) * 250 * alpaca.scale,
    vy: Math.sin(angle) * 270 * alpaca.scale,
    drag: 1.6,
    gravity: 0,
    life: 1.1,
    size: mix(15, 24, Math.random()) * alpaca.scale,
    color: PASTELS[index % PASTELS.length],
    turn: mix(-0.5, 0.5, Math.random()),
    spin: 0,
  });
};

export const once = (alpaca, key, ready, action) => {
  if (!ready || alpaca.cues.has(key)) return;
  alpaca.cues.add(key);
  action();
};

const thud = (since) => (since <= 0 ? 0 : Math.exp(-since * 8) * Math.sin(since * 15) * 1.7);

function undress(alpaca, world) {
  Object.entries(alpaca.outfit).filter(([, draw]) => draw).forEach(([slot, draw], i) => {
    const from = alpaca.point(...PULLED_FROM[slot]);
    world.spawn({
      kind: 'garment', draw, center: WORN_AT[slot], facing: alpaca.facing,
      x: from.x, y: from.y,
      vx: -alpaca.facing * mix(150, 330, Math.random()) * alpaca.scale, vy: -mix(330, 460, Math.random()) * alpaca.scale,
      drag: 0.7, gravity: 900, life: 1.05, size: alpaca.scale, turn: 0, spin: -alpaca.facing * (5 + i * 1.5),
    });
  });
}

function dropOn(ctx, since) {
  const p = clamp(since / 0.3);
  const squash = thud(since - 0.3);
  ctx.translate(6, -25 - 190 * (1 - p * p));
  ctx.rotate(Math.sin(since * 16) * 0.28 * (1 - p));
  ctx.scale(1 + squash * 0.24, 1 - squash * 0.3);
  ctx.translate(-6, 25);
}

const ARRIVALS = {
  back: (ctx, since) => {
    const p = clamp(since / 0.42);
    const float = 1 - p;
    const ripple = thud(since - 0.42) * 0.12;
    ctx.translate(Math.sin(since * 13) * 13 * float, -165 * float ** 1.4);
    ctx.rotate(Math.sin(since * 13 + 1) * 0.3 * float);
    ctx.scale(1 + ripple - float * 0.08, 1 - ripple + Math.sin(since * 20) * 0.14 * float);
  },
  neck: (ctx, since) => {
    const p = smooth(0, 0.24, since);
    const snap = 1 + (1 - p) * 0.9 - thud(since - 0.2) * 0.16;
    ctx.translate(4, -20);
    ctx.rotate((1 - p) * -2.4);
    ctx.scale(snap, snap);
    ctx.translate(-4, 20);
  },
  face: (ctx, since) => {
    const away = 1 - smooth(0, 0.26, since);
    ctx.translate(away * 46, away * -34 + thud(since - 0.24) * 2.5);
    ctx.rotate(away * 1.1);
  },
  hat: dropOn,
  crest: dropOn,
};

const LANDED = { back: 0.42, neck: 0.24, face: 0.26, hat: 0.3, crest: 0.3 };

function dressing(outfit, t) {
  const slots = Object.entries(ARRIVALS).map(([slot, move]) => {
    const since = t - DRESSING[slot];
    if (since <= 0 || !outfit[slot]) return [slot, null];
    return [slot, (ctx, sprites, pose) => {
      ctx.save();
      ctx.globalAlpha *= smooth(0, 0.09, since);
      move(ctx, since);
      outfit[slot](ctx, since < LANDED[slot] ? null : sprites, pose);
      ctx.restore();
    }];
  });
  return { ...Object.fromEntries(slots), tuck: outfit.hat ? smooth(0.22, 0.3, t - DRESSING.hat) : 0 };
}

export const TRICKS = {
  popper: {
    seconds: 2.8,
    label: 'sets off a party popper',
    wear: (t) => (t < 1.5 ? PROPS.popper : PROPS.partyHat),
    pose: (t) => {
      const kick = t > 0.62 ? Math.exp(-(t - 0.62) * 5) : 0;
      const wind = smooth(0, 0.45, t) * (1 - smooth(0.6, 0.7, t));
      const hops = bounce(t, CHEERS);
      return {
        ...idle(t),
        ...hops,
        lift: wind * 9 + hops.lift,
        tilt: -kick * 0.16 + wind * 0.05 + hops.tilt,
        arch: wind * 5 - kick * 4 + hops.arch,
        shift: wind * 5 - kick * 8,
        neck: wind * 0.2 - kick * 0.34,
        bend: wind * 0.3 - kick * 0.35,
        head: -0.2 - kick * 0.25,
        ear: kick + hops.joy * 0.4,
        tail: hops.joy * 0.5,
        blink: t > 0.56 && t < 0.86 ? 1 : 0,
      };
    },
    during: (t, alpaca, world) => once(alpaca, 'bang', t > 0.62, () => confetti(alpaca, world)),
  },
  dressUp: {
    seconds: 2.6,
    label: 'changes outfit',
    wear: (t, alpaca) => (t < DRESSING.toss ? null : dressing(alpaca.outfit, t)),
    pose: (t) => {
      const dip = smooth(0, 0.16, t) * (1 - smooth(0.2, 0.32, t));
      const flick = smooth(0.2, 0.34, t) * (1 - smooth(0.4, 0.68, t));
      const watching = smooth(0.62, 0.85, t) * (1 - smooth(DRESSING.hat + 0.2, DRESSING.hat + 0.34, t));
      const proud = smooth(1.7, 1.95, t);
      const saddled = thud(t - DRESSING.back - 0.42);
      const crowned = thud(t - DRESSING.hat - 0.3);
      const hops = bounce(t, CHANGE);
      const pose = {
        ...idle(t),
        ...hops,
        lift: hops.lift + dip * 9 + saddled * 6 + crowned * 9,
        arch: hops.arch + dip * 4 - saddled * 5 - proud * 3,
        stretch: hops.stretch + crowned * 0.05,
        neck: dip * 0.42 - flick * 0.3 - watching * 0.06 + crowned * 0.1 - proud * 0.1,
        bend: dip * 0.4 - flick * 0.45 - watching * 0.2 + crowned * 0.25,
        head: dip * 0.2 - flick * 0.4 - watching * 0.26 + crowned * 0.22 - proud * 0.14,
        ear: flick * 0.6 + crowned * 0.9 + proud * 0.3,
        tail: flick * 0.6 + proud * (0.5 + Math.sin(t * 17) * 0.3),
        blink: Number(t > DRESSING.hat + 0.3 && t < DRESSING.hat + 0.46),
      };
      pose.feet = pose.feet.map((foot, i) => (i === 2 ? { ...foot, x: foot.x + proud * 15, y: foot.y - proud * 21 } : foot));
      return pose;
    },
    during: (t, alpaca, world) => once(alpaca, 'toss', t > DRESSING.toss, () => {
      undress(alpaca, world);
      alpaca.outfit = world.nextOutfit(alpaca);
    }),
  },
  backflip: {
    seconds: 1.5,
    label: 'does a backflip',
    pose: (t) => {
      const crouch = smooth(0, 0.18, t) * (1 - smooth(0.2, 0.28, t));
      const land = smooth(1.04, 1.1, t) * (1 - smooth(1.12, 1.4, t));
      const height = arc(0.24, 1.06, t) * 128;
      const tuck = arc(0.24, 1.06, t);
      return {
        feet: airborne(height + tuck * 20, -tuck * 12),
        lift: crouch * 18 + land * 15 - height,
        arch: tuck * 9 + crouch * 4 + land * 3,
        stretch: 1 + crouch * 0.05 + land * 0.06 - tuck * 0.07,
        bend: tuck * 0.5,
        spin: -Math.PI * 2 * smooth(0.28, 1.03, t),
        neck: tuck * 0.35 + crouch * 0.3,
        head: tuck * 0.2,
        tail: tuck * 0.8,
        ear: tuck * 0.8,
        tilt: 0,
      };
    },
  },
  serenade: {
    seconds: 6.7,
    label: 'plays the pan flute',
    wear: () => PROPS.panflute,
    pose: (t) => ({
      ...idle(t),
      lift: Math.abs(Math.sin(t * Math.PI / 0.8)) * -5,
      tilt: Math.sin(t * Math.PI / 0.8) * 0.045,
      shift: Math.sin(t * Math.PI / 0.8) * 4,
      arch: Math.cos(t * Math.PI / 0.4) * 1.6,
      neck: 0.06 + Math.sin(t * Math.PI / 0.8) * 0.11,
      bend: Math.sin(t * Math.PI / 0.8 - 0.8) * 0.14,
      head: 0.1 + Math.sin(t * Math.PI / 0.4) * 0.05,
      blink: Math.sin(t * 1.3) > -0.3 ? 1 : 0,
      tail: Math.sin(t * Math.PI / 0.4) * 0.3,
    }),
    during: (t, alpaca, world) => {
      world.dance(t);
      const count = Math.floor(t / 0.45);
      once(alpaca, `note${count}`, true, () => note(alpaca, world, count));
    },
  },
  maracas: {
    seconds: 2.7,
    label: 'dances on two legs',
    pose: (t) => {
      const up = smooth(0, 0.3, t) * (1 - smooth(2.35, 2.65, t));
      const beat = Math.sin(t * Math.PI / 0.15);
      const sway = Math.sin(t * Math.PI / 0.3);
      const raised = [
        { x: 56 + beat * 9, y: -122 - beat * 13 }, { x: 2 + Math.max(0, sway) * 5, y: -Math.max(0, sway) * 9 },
        { x: 50 - beat * 9, y: -104 + beat * 13 }, { x: -20 - Math.max(0, -sway) * 5, y: -Math.max(0, -sway) * 9 },
      ];
      return {
        feet: STANDING.map((foot, i) => ({ x: mix(foot.x, raised[i].x, up), y: mix(foot.y, raised[i].y, up) })),
        lift: mix(0, -13 - Math.abs(sway) * 4, up),
        tilt: up * (-0.92 + sway * 0.07),
        shift: up * sway * 5,
        arch: up * (sway * 5 - 1),
        stretch: 1 + up * Math.abs(sway) * 0.03,
        bend: up * -sway * 0.16,
        neck: up * (0.78 - sway * 0.1),
        head: up * (0.1 + sway * 0.14),
        tail: up * beat * 0.4,
        ear: up * Math.abs(beat) * 0.4,
        open: up * 0.5,
      };
    },
  },
  guitar: {
    seconds: 7,
    label: 'shreds on the electric guitar',
    wear: () => PROPS.guitar,
    pose: (t, { left }) => {
      const up = smooth(0, 0.3, t) * smooth(0, 0.4, left);
      const strum = Math.sin((t * Math.PI * ROCK_TEMPO) / 15);
      const bang = Math.sin((t * Math.PI * ROCK_TEMPO) / 60);
      const solo = smooth(3.6, 4.2, t);
      return rear(up, {
        far: { x: 88 - Math.sin(t * 9) * 8, y: -108 + Math.sin(t * 9) * 4 },
        near: { x: 45 + strum * 3, y: -80 + strum * 8 },
        lift: -12 + Math.abs(bang) * 3,
        tilt: -0.9 - solo * 0.12,
        shift: up * bang * 2.5,
        arch: up * (bang * 2.5 - solo * 4),
        bend: up * (bang * 0.18 * (1 - solo) - solo * 0.3),
        neck: 0.84 + bang * 0.2 * (1 - solo) - solo * 0.42,
        head: 0.14 + bang * 0.2 * (1 - solo) - solo * 0.3,
        tail: up * bang * 0.3,
        ear: up * Math.abs(bang) * 0.8,
        open: up * solo * 0.8,
        blink: up * solo,
      });
    },
    during: (t, alpaca, world) => {
      world.dance((t * ROCK_TEMPO) / 150);
      const count = Math.floor(t * 2.4);
      once(alpaca, `spark${count}`, true, () => spark(alpaca, world, count));
    },
  },
  pronk: {
    seconds: 1.65,
    label: 'pronks for joy',
    pose: (t) => {
      const hops = bounce(t, PRONKS);
      return { ...hops, neck: -0.1 + hops.joy * 0.06, head: -0.12, tail: 0.3 + hops.joy * 0.5, ear: hops.joy * 0.5 };
    },
    travel: (t) => (t > 0.1 && t < 1.5 ? 120 : 0),
  },
};
