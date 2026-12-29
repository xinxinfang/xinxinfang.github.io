import { STANDING } from './alpaca.js';
import { idle, rear } from './gaits.js';
import { PASTELS, PALETTE, clamp, mix, smooth } from './ink.js';
import { PROPS } from './outfits.js';

const ROCK_TEMPO = 118;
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

export const puff = (alpaca, world) => {
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2;
    const from = alpaca.point(4 + Math.cos(angle) * 46, -92 + Math.sin(angle) * 62);
    world.spawn({
      kind: 'puff',
      x: from.x,
      y: from.y,
      vx: Math.cos(angle) * 130 * alpaca.scale,
      vy: Math.sin(angle) * 110 * alpaca.scale,
      drag: 3.4,
      gravity: -24,
      life: mix(0.5, 0.9, Math.random()),
      size: mix(16, 30, Math.random()) * alpaca.scale,
      color: PASTELS[i % PASTELS.length],
      turn: 0,
      spin: 0,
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

export const TRICKS = {
  popper: {
    seconds: 2.8,
    label: 'sets off a party popper',
    wear: (t) => (t < 1.5 ? PROPS.popper : PROPS.partyHat),
    pose: (t) => {
      const kick = t > 0.62 ? Math.exp(-(t - 0.62) * 5) : 0;
      const wind = smooth(0, 0.45, t) * (1 - smooth(0.6, 0.7, t));
      const hop = arc(1.2, 1.6, t) + arc(1.7, 2.1, t) + arc(2.2, 2.6, t);
      return {
        ...idle(t),
        feet: airborne(hop * 22),
        lift: wind * 9 - hop * 22,
        tilt: -kick * 0.16 + wind * 0.05,
        neck: wind * 0.2 - kick * 0.34,
        head: -0.2 - kick * 0.25,
        ear: kick,
        tail: hop * 0.5,
        blink: t > 0.56 && t < 0.86 ? 1 : 0,
      };
    },
    during: (t, alpaca, world) => once(alpaca, 'bang', t > 0.62, () => confetti(alpaca, world)),
  },
  dressUp: {
    seconds: 1.3,
    label: 'changes outfit',
    pose: (t) => {
      const hop = arc(0.15, 0.6, t);
      return { ...idle(t), feet: airborne(hop * 26), lift: -hop * 26, neck: -hop * 0.12, head: -smooth(0.5, 0.8, t) * 0.18, ear: hop, tail: hop * 0.6 };
    },
    during: (t, alpaca, world) => once(alpaca, 'change', t > 0.24, () => {
      puff(alpaca, world);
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
      neck: 0.06 + Math.sin(t * Math.PI / 0.8) * 0.11,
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
    seconds: 1.5,
    label: 'pronks for joy',
    pose: (t) => {
      const hop = arc(0.02, 0.46, t) + arc(0.48, 0.92, t) * 1.25 + arc(0.94, 1.42, t) * 1.5;
      return { feet: airborne(hop * 40, hop * 6), lift: -hop * 40, neck: -0.1 + hop * 0.08, head: -0.12, tail: 0.3 + hop * 0.5, ear: clamp(hop * 0.6), tilt: 0 };
    },
    travel: (t) => (t < 1.42 ? 120 : 0),
  },
};
