import { idle, rear } from './gaits.js';
import { PALETTE, PASTELS, clamp, mix, smooth } from './ink.js';
import { PROPS } from './outfits.js';
import { confetti, once, puff } from './tricks.js';

const { ink, paper, blush, apricot, butter, aqua, lilac, sage } = PALETTE;
const hopping = (from, to, t) => (t < from || t > to ? 0 : Math.abs(Math.sin(((t - from) / 0.36) * Math.PI)));
const bow = (p) => 4 * p * (1 - p);

function ink2d(ctx, path, fill, weight = 2) {
  const shape = new Path2D(path);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(shape);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = weight;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(shape);
}

const TENNIS_GAP = 470;
const CONTACT = { x: TENNIS_GAP / 2 - 84, y: -146 };
const WALTZ_TEMPO = 84;
const HITS = Array.from({ length: 7 }, (_, i) => 1 + i * 0.74);
const SMASH = HITS.at(-1);
const LANDS = SMASH + 0.6;

function tennisBall(t) {
  if (t < HITS[0]) return { x: -CONTACT.x, y: CONTACT.y - 70 * bow(clamp((t - HITS[0] + 0.55) / 0.55)) };
  if (t >= LANDS) {
    const after = t - LANDS;
    return { x: CONTACT.x + 150 + 90 * (1 - Math.exp(-after * 2)), y: -8 - Math.abs(Math.sin(after * 7)) * 46 * Math.exp(-after * 2.6) };
  }
  if (t >= SMASH) {
    const p = (t - SMASH) / (LANDS - SMASH);
    return { x: mix(-CONTACT.x, CONTACT.x + 150, p), y: mix(CONTACT.y, -8, p) - 74 * bow(p) };
  }
  const turn = HITS.findLastIndex((hit) => t >= hit);
  const p = (t - HITS[turn]) / (HITS[turn + 1] - HITS[turn]);
  const from = turn % 2 ? CONTACT.x : -CONTACT.x;
  return { x: mix(from, -from, p), y: CONTACT.y - 84 * bow(p) };
}

function swing(t, hits) {
  return hits.reduce((sum, hit) => {
    const u = t - hit;
    return {
      wind: sum.wind + smooth(-0.4, -0.16, u) * (1 - smooth(-0.12, 0.02, u)),
      through: sum.through + smooth(-0.08, 0.04, u) * (1 - smooth(0.1, 0.36, u)),
    };
  }, { wind: 0, through: 0 });
}

function tennisPose(t, hits, seconds, cheer) {
  const up = smooth(0, 0.35, t) * (1 - smooth(seconds - 0.35, seconds, t));
  const { wind, through } = swing(t, hits);
  const joy = cheer * hopping(LANDS + 0.1, LANDS + 1.18, t);
  const shuffle = Math.abs(Math.sin(t * 8.5)) * 4;
  return rear(up, {
    far: { x: 48, y: -112 - joy * 40 },
    near: { x: 50 - wind * 30 + through * 16, y: -106 - wind * 20 - through * 12 - joy * 44 },
    hop: shuffle + through * 12 + joy * 34,
    neck: 0.78 + through * 0.12,
    head: 0.06 - wind * 0.12 - joy * 0.3,
    grip: up * (0.5 - wind * 1.5 + through * 0.75 - joy * 0.5),
    tail: through * 0.6 + joy,
    ear: through + joy * 0.6,
    open: joy * 0.8,
  });
}

function tennisNet(ctx) {
  ink2d(ctx, 'M-26 -74 L22 -58 L22 16 L-26 0 Z', 'rgb(241 235 219 / 0.5)', 1.6);
  ink2d(ctx, 'M-14 -70 L-14 4 M-2 -66 L-2 8 M10 -62 L10 12 M-26 -56 L22 -40 M-26 -38 L22 -22 M-26 -20 L22 -4', null, 1.1);
  ink2d(ctx, 'M-26 -78 L22 -62 L22 -54 L-26 -70 Z', paper, 1.8);
  ink2d(ctx, 'M-29 -80 L-23 -80 L-23 4 L-29 4 Z', blush, 1.8);
  ink2d(ctx, 'M19 -64 L25 -64 L25 20 L19 20 Z', blush, 1.8);
}

const CATCH_GAP = 430;
const CATCH = { thrown: 0.85, hit: 1.35, shut: 1.75, rest: 2.15, wobbles: [2.5, 3.1, 3.7], click: 4.3, open: 5.3, out: 5.7, gone: 6.4 };
const PREY = { x: CATCH_GAP / 2 - 8, y: -122 };

function throwingHand(t) {
  const wind = smooth(0.35, 0.65, t) * (1 - smooth(0.72, 0.86, t));
  const through = smooth(0.74, 0.86, t) * (1 - smooth(1.1, 1.5, t));
  return { x: 50 - wind * 38 + through * 28, y: -112 - wind * 34 - through * 14 };
}

function catchBall(t) {
  if (t < CATCH.thrown) {
    const hand = throwingHand(t);
    return { x: hand.x - CATCH_GAP / 2, y: hand.y - 16, turn: 0, open: 0 };
  }
  if (t < CATCH.hit) {
    const p = (t - CATCH.thrown) / (CATCH.hit - CATCH.thrown);
    return { x: mix(76 - CATCH_GAP / 2, PREY.x, p), y: mix(-140, PREY.y, p) - 66 * bow(p), turn: p * Math.PI * 4, open: 0 };
  }
  if (t < CATCH.shut) return { ...PREY, turn: 0, open: smooth(CATCH.hit, CATCH.hit + 0.08, t) * (1 - smooth(CATCH.shut - 0.1, CATCH.shut, t)) };
  if (t < CATCH.rest) {
    const p = (t - CATCH.shut) / (CATCH.rest - CATCH.shut);
    const y = p < 0.6 ? mix(PREY.y, -20, (p / 0.6) ** 2) : -20 - 22 * bow((p - 0.6) / 0.4);
    return { x: PREY.x, y, turn: 0, open: 0 };
  }
  const turn = CATCH.wobbles.reduce((sum, start, i) => {
    const p = clamp((t - start) / 0.42);
    return sum + Math.sin(p * Math.PI * 2) * 0.5 * (i % 2 ? -1 : 1);
  }, 0);
  return { x: PREY.x + turn * 12, y: -20, turn, open: smooth(CATCH.open, CATCH.open + 0.1, t) };
}

function preySize(t) {
  if (t < CATCH.open) return 1 - smooth(CATCH.hit + 0.02, CATCH.shut - 0.08, t);
  const p = clamp((t - CATCH.open) / (CATCH.out - CATCH.open));
  return p + Math.sin(p * Math.PI) * 0.16;
}

function drawCatchBall(ctx, t) {
  const { x, y, turn, open } = catchBall(t);
  const size = 1 - smooth(CATCH.gone - 0.3, CATCH.gone, t);
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  const half = (top) => {
    ctx.save();
    ctx.rotate(top ? -open * 0.9 : 0);
    ctx.translate(0, top ? -open * 9 : 0);
    ink2d(ctx, top ? 'M-20 0 A20 20 0 0 1 20 0 Z' : 'M-20 0 A20 20 0 0 0 20 0 Z', top ? blush : paper, 2.6);
    if (top) ink2d(ctx, 'M-11 -11 C-8 -14 -4 -16 0 -16', null, 1.6);
    ctx.restore();
  };
  half(false);
  half(true);
  if (open < 0.4) {
    ink2d(ctx, 'M-20 0 L20 0', null, 4.6);
    ink2d(ctx, 'M6.4 0 A6.4 6.4 0 1 1 -6.4 0 A6.4 6.4 0 1 1 6.4 0 Z', paper, 2.6);
  }
  ctx.restore();
}

function drawFlash(ctx, t) {
  const pulse = (at) => smooth(at - 0.02, at + 0.08, t) * (1 - smooth(at + 0.14, at + 0.42, t));
  const glow = pulse(CATCH.hit) + pulse(CATCH.open);
  if (glow <= 0) return;
  ctx.save();
  ctx.globalAlpha = glow * 0.85;
  const light = ctx.createRadialGradient(PREY.x, -100, 8, PREY.x, -100, 150);
  light.addColorStop(0, '#fffaf0');
  light.addColorStop(0.5, 'rgb(255 246 226 / 0.8)');
  light.addColorStop(1, 'rgb(255 246 226 / 0)');
  ctx.fillStyle = light;
  ctx.fillRect(PREY.x - 150, -250, 300, 300);
  ctx.restore();
}

const PIANO_GAP = 356;

function pianoPose(t, { left }, side) {
  const up = smooth(0, 0.4, t) * smooth(0, 0.5, left);
  const pulse = (t * Math.PI * WALTZ_TEMPO) / 60;
  const beat = Math.sin(pulse * 2 + side * 1.4);
  const sway = Math.sin(pulse / 3);
  return rear(up, {
    far: { x: 74, y: -112 - Math.max(0, beat) * 13 },
    near: { x: 66, y: -110 - Math.max(0, -beat) * 13 },
    tilt: -0.86 + sway * 0.05 * side,
    neck: 0.76 + sway * 0.13 * side,
    head: 0.2 - sway * 0.12 * side,
    tail: sway * 0.3,
    blink: up * Number(Math.sin(t * 0.7 + side) > -0.5),
  });
}

function drawPiano(ctx) {
  ink2d(ctx, 'M-74 -66 L-66 -66 L-69 0 L-75 0 Z', PALETTE.field, 2);
  ink2d(ctx, 'M66 -66 L74 -66 L75 0 L69 0 Z', PALETTE.field, 2);
  ink2d(ctx, 'M-5 -66 L5 -66 L3 8 L-3 8 Z', PALETTE.field, 2);
  ink2d(ctx, 'M-66 -118 C-58 -190 6 -206 72 -196 L66 -118 Z', '#2b4fae', 2.4);
  ink2d(ctx, 'M-54 -126 C-46 -176 8 -192 60 -186', null, 1.4);
  ctx.strokeStyle = paper;
  ctx.lineWidth = 1.5;
  ctx.stroke(new Path2D('M-48 -128 C-40 -172 10 -184 56 -178 M-28 -128 C-22 -156 12 -168 52 -162'));
  ink2d(ctx, 'M52 -190 L40 -114', null, 3);
  ink2d(ctx, 'M-88 -110 C-88 -116 -84 -118 -78 -118 L78 -118 C84 -118 88 -116 88 -110 L84 -72 C82 -64 76 -62 68 -62 L-68 -62 C-76 -62 -82 -64 -84 -72 Z', PALETTE.ink, 2.6);
  ink2d(ctx, 'M-70 -108 L70 -108 L67 -72 L-67 -72 Z', paper, 1.6);
  [[-46, blush], [0, butter], [46, aqua]].forEach(([x, tint]) => {
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 6.5, -90 + Math.sin(angle) * 6.5, 5, 0, Math.PI * 2);
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, -90, 3, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
  });
  ink2d(ctx, 'M-34 -90 C-28 -98 -18 -98 -12 -90 M12 -90 C18 -82 28 -82 34 -90 M-26 -95 L-24 -102 M24 -85 L26 -78', null, 1.6);
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.scale(side, 1);
    ink2d(ctx, 'M78 -112 L122 -106 L122 -98 L82 -98 Z', paper, 2.2);
    ink2d(ctx, 'M88 -110.6 L88 -98 M95 -109.6 L95 -98 M102 -108.7 L102 -98 M109 -107.8 L109 -98 M116 -106.8 L116 -98', null, 1.1);
    ink2d(ctx, 'M91 -110 L91 -104 M98 -109 L98 -104 M112 -107.4 L112 -102.6', null, 3);
    ctx.restore();
  });
}

const drift = (duet, world, kind, index) => world.spawn({
  kind,
  x: duet.center + mix(-150, 150, Math.random()) * duet.lead.scale,
  y: duet.lead.y - mix(150, 220, Math.random()) * duet.lead.scale,
  vx: mix(-40, 40, Math.random()),
  vy: -mix(50, 110, Math.random()),
  drag: 0.15,
  gravity: -8,
  life: mix(2.4, 3.8, Math.random()),
  size: mix(10, 17, Math.random()) * duet.lead.scale,
  color: kind === 'star' ? butter : PASTELS[index % PASTELS.length],
  turn: mix(-0.2, 0.2, Math.random()),
  spin: 0,
  double: index % 3 === 0,
});

export const DUETS = {
  tennis: {
    seconds: LANDS + 1.7,
    gap: TENNIS_GAP,
    label: 'Two alpacas play a tennis rally.',
    wear: [PROPS.tennis, PROPS.rival],
    lead: (t) => tennisPose(t, HITS.filter((_, i) => i % 2 === 0), DUETS.tennis.seconds, 1),
    partner: (t) => tennisPose(t, [...HITS.filter((_, i) => i % 2), LANDS - 0.1], DUETS.tennis.seconds, 0),
    focus: (t) => tennisBall(t).x,
    behind: tennisNet,
    front: (ctx, t) => {
      const { x, y } = tennisBall(t);
      ctx.beginPath();
      ctx.arc(x, y, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e3d06f';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ink2d(ctx, `M${x - 6} ${y - 6} Q${x} ${y} ${x - 6} ${y + 6}`, null, 1.4);
    },
    during: (t, { lead }, world) => {
      once(lead, 'win', t > LANDS + 0.1, () => confetti(lead, world));
    },
  },
  capture: {
    seconds: 7.6,
    gap: CATCH_GAP,
    label: 'An alpaca catches another one in a ball, then lets it out in a new outfit.',
    lead: (t) => {
      const up = smooth(0, 0.3, t) * (1 - smooth(4.9, 5.2, t));
      const joy = hopping(CATCH.click + 0.05, CATCH.click + 0.77, t);
      const late = hopping(6.1, 7.18, t);
      if (t > 5.2) return { ...idle(t), lift: -late * 30, feet: idle(t).feet.map((foot) => ({ x: foot.x, y: -late * 30 })), ear: late, tail: late };
      return rear(up, {
        far: { x: 46, y: -100 - joy * 46 },
        near: { ...throwingHand(t), y: throwingHand(t).y - joy * 40 },
        hop: joy * 34,
        head: 0.1 - joy * 0.3,
        ear: joy,
        tail: joy,
        open: joy * 0.8,
      });
    },
    partner: (t) => {
      const alarm = smooth(CATCH.thrown, CATCH.hit, t) * (1 - smooth(CATCH.shut, CATCH.rest, t));
      const daze = smooth(CATCH.out, CATCH.out + 0.1, t) * (1 - smooth(6, 6.2, t));
      const hop = hopping(6.1, 7.18, t);
      return {
        ...idle(t),
        feet: idle(t).feet.map((foot) => ({ x: foot.x, y: -hop * 30 })),
        lift: -hop * 30,
        neck: -alarm * 0.3 + Math.sin(t * 17) * 0.09 * daze,
        head: -alarm * 0.25 + Math.sin(t * 17 + 1) * 0.2 * daze,
        ear: alarm + hop,
        open: alarm,
        tail: hop,
      };
    },
    size: preySize,
    focus: (t) => catchBall(t).x,
    front: (ctx, t) => {
      drawFlash(ctx, t);
      drawCatchBall(ctx, t);
    },
    during: (t, { lead, partner }, world) => {
      once(lead, 'click', t > CATCH.click, () => {
        for (let i = 0; i < 7; i += 1) {
          const angle = -Math.PI * ((i + 0.5) / 7);
          world.spawn({
            kind: 'star', x: partner.x, y: partner.y - 30 * partner.scale,
            vx: Math.cos(angle) * 210 * partner.scale, vy: Math.sin(angle) * 210 * partner.scale,
            drag: 2.4, gravity: 0, life: 0.9, size: 12 * partner.scale, color: butter, turn: 0, spin: 2,
          });
        }
      });
      once(lead, 'open', t > CATCH.open, () => {
        partner.outfit = world.nextOutfit(partner);
        puff(partner, world);
      });
    },
  },
  piano: {
    seconds: 9,
    gap: PIANO_GAP,
    dusk: true,
    label: 'Two alpacas play a duet on one piano.',
    lead: (t, mood) => pianoPose(t, mood, 1),
    partner: (t, mood) => pianoPose(t, mood, -1),
    behind: drawPiano,
    during: (t, duet, world) => {
      const count = Math.floor(t * 2.6);
      once(duet.lead, `drift${count}`, true, () => drift(duet, world, count % 3 ? 'star' : 'note', count));
    },
  },
  nuzzle: {
    seconds: 2.8,
    gap: 172,
    label: 'Two alpacas touch noses.',
    lead: (t) => nuzzlePose(t, 1),
    partner: (t) => nuzzlePose(t, -1),
    during: (t, duet, world) => once(duet.lead, 'heart', t > 0.7, () => world.spawn({
      kind: 'heart', x: duet.center, y: duet.lead.y - 186 * duet.lead.scale, vx: 0, vy: -70, drag: 0.3, gravity: 0,
      life: 2, size: 14 * duet.lead.scale, color: [blush, apricot, lilac, sage][Math.floor(Math.random() * 4)], turn: 0, spin: 0,
    })),
  },
};

function nuzzlePose(t, side) {
  const close = smooth(0, 0.5, t) * (1 - smooth(2.3, 2.75, t));
  const rub = Math.sin(t * 5.2) * close;
  return {
    ...idle(t),
    neck: close * 0.26 + rub * 0.05 * side,
    head: close * -0.06 + rub * 0.1 * side,
    tilt: close * 0.03,
    tail: Math.abs(rub) * 0.5,
    blink: Number(close > 0.8),
  };
}
