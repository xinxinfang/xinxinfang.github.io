import { bounce, idle, rear } from './gaits.js';
import { PALETTE, PASTELS, clamp, mix, smooth } from './ink.js';
import { PROPS } from './outfits.js';
import { confetti, once } from './tricks.js';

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
    shift: up * (through * 7 - wind * 6),
    arch: up * (wind * 5 - through * 4),
    neck: 0.78 + through * 0.12,
    bend: up * (through * 0.2 - wind * 0.16),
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
const CATCH = {
  thrown: 0.85, hit: 1.35, shut: 1.95, rest: 2.4, wobbles: [2.7, 3.25, 3.8], click: 4.35,
  open: 5.2, leap: 5.55, out: 6.05, closed: 6.5, back: 6.55, gone: 7.2,
};
const PREY = { x: CATCH_GAP / 2 - 8, y: -122 };
const HOME_POCKET = { x: 70 - CATCH_GAP / 2, y: -96 };
const BALL = 20;
const JUMP_OUT = [[CATCH.leap, CATCH.out + 0.1, 52]];
const CELEBRATE = [[7.3, 7.68, 26], [7.73, 8.11, 26]];

const throwOf = (t) => ({
  wind: smooth(0.35, 0.65, t) * (1 - smooth(0.72, 0.86, t)),
  through: smooth(0.74, 0.86, t) * (1 - smooth(1.1, 1.5, t)),
});

function throwingHand(t) {
  const { wind, through } = throwOf(t);
  return { x: 50 - wind * 38 + through * 28, y: -112 - wind * 34 - through * 14 };
}

const springOpen = (since) => (since <= 0 ? 0 : 1 - Math.exp(-since * 9) * Math.cos(since * 13));

function lidOf(t) {
  if (t < CATCH.rest) return springOpen(t - CATCH.hit) * (1 - smooth(CATCH.shut - 0.16, CATCH.shut, t));
  return springOpen(t - CATCH.open) * (1 - smooth(CATCH.closed - 0.18, CATCH.closed, t));
}

function catchBall(t) {
  const open = lidOf(t);
  if (t < CATCH.thrown) {
    const hand = throwingHand(t);
    return { x: hand.x - CATCH_GAP / 2, y: hand.y - 16, turn: 0, open };
  }
  if (t < CATCH.hit) {
    const p = (t - CATCH.thrown) / (CATCH.hit - CATCH.thrown);
    return { x: mix(76 - CATCH_GAP / 2, PREY.x, p), y: mix(-140, PREY.y, p) - 66 * bow(p), turn: p * Math.PI * 4, open };
  }
  if (t < CATCH.shut) return { x: PREY.x, y: PREY.y - Math.sin(clamp((t - CATCH.hit) / 0.5) * Math.PI) * 10, turn: 0, open };
  if (t < CATCH.rest) {
    const p = (t - CATCH.shut) / (CATCH.rest - CATCH.shut);
    const y = p < 0.6 ? mix(PREY.y, -BALL, (p / 0.6) ** 2) : -BALL - 22 * bow((p - 0.6) / 0.4);
    return { x: PREY.x, y, turn: 0, open };
  }
  if (t > CATCH.back) {
    const p = smooth(CATCH.back, CATCH.gone, t);
    return { x: mix(PREY.x, HOME_POCKET.x, p), y: mix(-BALL, HOME_POCKET.y, p) - 90 * bow(p), turn: -p * Math.PI * 4, open };
  }
  const turn = CATCH.wobbles.reduce((sum, start, i) => {
    const p = clamp((t - start) / 0.42);
    return sum + Math.sin(p * Math.PI * 2) * (1 - p * 0.35) * 0.55 * (i % 2 ? -1 : 1);
  }, 0);
  return { x: PREY.x + turn * BALL, y: -BALL, turn, open };
}

function preySize(t) {
  if (t < CATCH.open) return 1 - smooth(CATCH.hit + 0.16, CATCH.shut - 0.14, t);
  return smooth(CATCH.leap - 0.05, CATCH.out - 0.05, t);
}

function drawShell(ctx, { lid, mouth }) {
  ink2d(ctx, `M-20 0 A20 20 0 0 ${lid ? 1 : 0} 20 0 Z`, lid ? blush : paper, 2.6);
  if (lid) ink2d(ctx, 'M-12 -10.5 C-9 -13.8 -5 -15.8 -1 -16', null, 1.6);
  ctx.beginPath();
  ctx.ellipse(0, 0, BALL, mouth, 0, 0, Math.PI * 2);
  ctx.fillStyle = lid ? PALETTE.field : butter;
  ctx.fill();
  ctx.lineWidth = mix(4.6, 3, mouth / 7);
  ctx.stroke();
}

function drawCatchBall(ctx, t) {
  const { x, y, turn, open } = catchBall(t);
  const size = 1 - smooth(CATCH.gone - 0.12, CATCH.gone, t);
  if (size <= 0) return;
  const mouth = 7 * clamp(open * 1.4);
  const yaw = clamp(open) * 1.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  ctx.save();
  ctx.translate(-BALL, 0);
  ctx.rotate(-open * 1.75);
  ctx.translate(BALL, 0);
  drawShell(ctx, { lid: true, mouth });
  ctx.restore();
  const glow = open * (1 - smooth(CATCH.leap + 0.05, CATCH.leap + 0.3, t));
  if (glow > 0.05) drawBeam(ctx, glow);
  drawShell(ctx, { lid: false, mouth });
  ctx.beginPath();
  ctx.ellipse(BALL * Math.sin(yaw) * 0.94, mouth * Math.cos(yaw), Math.max(2.6, 6.4 * Math.cos(yaw)), 6.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

function drawBeam(ctx, glow) {
  const strength = clamp(glow);
  const light = ctx.createLinearGradient(0, 0, 0, -120);
  light.addColorStop(0, `rgb(255 243 200 / ${strength})`);
  light.addColorStop(0.5, `rgb(255 247 222 / ${0.6 * strength})`);
  light.addColorStop(1, 'rgb(255 247 222 / 0)');
  ctx.fillStyle = light;
  ctx.fill(new Path2D(`M-17 0 L${-26 * strength} -120 L${62 * strength} -120 L17 0 Z`));
}

function drawFlash(ctx, t) {
  const pulse = (at) => smooth(at - 0.02, at + 0.1, t) * (1 - smooth(at + 0.16, at + 0.5, t));
  [[CATCH.hit, PREY.y], [CATCH.open, -60]].forEach(([at, y]) => {
    const glow = pulse(at);
    if (glow <= 0) return;
    ctx.save();
    ctx.globalAlpha = glow * 0.8;
    const light = ctx.createRadialGradient(PREY.x, y, 8, PREY.x, y, 140);
    light.addColorStop(0, '#fffaf0');
    light.addColorStop(0.5, 'rgb(255 246 226 / 0.7)');
    light.addColorStop(1, 'rgb(255 246 226 / 0)');
    ctx.fillStyle = light;
    ctx.fillRect(PREY.x - 140, y - 140, 280, 280);
    ctx.restore();
  });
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
    shift: up * sway * 3 * side,
    arch: up * sway * 2 * side,
    bend: up * Math.sin(pulse / 3 - 0.6) * 0.16 * side,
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

function sparkle({ x, y, scale }, world, { count, speed, from, to }) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI * mix(from, to, (i + 0.5) / count);
    world.spawn({
      kind: 'star', x, y: y - 30 * scale,
      vx: Math.cos(angle) * speed * scale, vy: Math.sin(angle) * speed * scale,
      drag: 2.4, gravity: 0, life: 0.9, size: 12 * scale, color: PASTELS[i % PASTELS.length], turn: 0, spin: 2,
    });
  }
}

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
    seconds: 8.45,
    gap: CATCH_GAP,
    label: 'An alpaca catches another one in a ball, then lets it out in a new outfit.',
    lead: (t) => {
      const caught = smooth(CATCH.gone - 0.12, CATCH.gone, t) * (1 - smooth(CATCH.gone, CATCH.gone + 0.12, t));
      const joy = hopping(CATCH.click + 0.05, CATCH.click + 0.77, t);
      if (t > 5.2) {
        const hops = bounce(t, CELEBRATE);
        return { ...idle(t), ...hops, neck: -caught * 0.12, tail: hops.joy * 0.6, ear: hops.joy * 0.5 + caught };
      }
      const hope = smooth(CATCH.shut, CATCH.rest, t) * (1 - smooth(CATCH.click - 0.05, CATCH.click + 0.1, t));
      const sway = Math.sin(t * 2.6);
      const { wind, through } = throwOf(t);
      return rear(smooth(0, 0.3, t) * (1 - smooth(4.9, 5.2, t)), {
        far: { x: 46 + sway * 3, y: -100 - joy * 46 - hope * 6 },
        near: { x: throwingHand(t).x + sway * 2, y: throwingHand(t).y - joy * 40 - hope * 8 },
        hop: joy * 34,
        tilt: -0.92 - wind * 0.1 + through * 0.12 + hope * 0.06 + sway * 0.015,
        shift: through * 10 - wind * 9 + sway * 2,
        neck: 0.8 + hope * 0.1 - wind * 0.08,
        bend: hope * 0.14 + through * 0.16 - wind * 0.2 + sway * 0.05,
        head: 0.1 - joy * 0.3 + hope * 0.06,
        arch: wind * 5 - through * 3 - joy * 3 + sway,
        ear: joy,
        tail: joy,
        open: joy * 0.8,
      });
    },
    partner: (t) => {
      const alarm = smooth(CATCH.thrown, CATCH.hit, t) * (1 - smooth(CATCH.shut, CATCH.rest, t));
      const daze = smooth(CATCH.out + 0.1, CATCH.out + 0.2, t) * (1 - smooth(6.9, 7.2, t));
      const hops = bounce(t, t < 6.8 ? JUMP_OUT : CELEBRATE);
      return {
        ...idle(t),
        ...hops,
        shift: -alarm * 9,
        neck: -alarm * 0.26 + Math.sin(t * 11) * 0.08 * daze,
        bend: -alarm * 0.3 + Math.sin(t * 11 - 0.9) * 0.2 * daze,
        head: -alarm * 0.2 + Math.sin(t * 11 - 1.6) * 0.14 * daze,
        ear: alarm + hops.joy * 0.5,
        open: alarm,
        tail: hops.joy * 0.6,
      };
    },
    size: preySize,
    anchor: (t) => (t < CATCH.rest ? -PREY.y : BALL * 1.5),
    focus: (t) => catchBall(t).x,
    front: (ctx, t) => {
      drawFlash(ctx, t);
      drawCatchBall(ctx, t);
    },
    during: (t, { lead, partner }, world) => {
      once(lead, 'click', t > CATCH.click, () => sparkle(partner, world, { count: 7, speed: 210, from: 0, to: 1 }));
      once(lead, 'open', t > CATCH.open, () => {
        partner.outfit = world.nextOutfit(partner);
      });
      once(lead, 'leap', t > CATCH.leap, () => sparkle(partner, world, { count: 9, speed: 380, from: 0.12, to: 0.88 }));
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
