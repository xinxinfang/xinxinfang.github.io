import { STANDING } from './alpaca.js';
import { blend, bounce, gallop, idle, nap, rear } from './gaits.js';
import { PALETTE, clamp, mix, random, smooth } from './ink.js';
import { BROW, cloth, strokes, tieKnot, tuckIntoWool } from './outfits.js';

const { ink, paper, blush, apricot, butter, sage, aqua, lilac, sand } = PALETTE;
const FULL = Math.PI * 2;
const FLOOR = 1400;
const DEPTH = 46;
const ON_CLOUD = 34;

const BEAT = {
  crouch: 0.42, gone: 1.5, enter: 1.95, hover: 4.1, storm: 4.75, circle: 6.7, circled: 10.6,
  calm: 10.3, down: 12.5, shrink: 12.55, hop: 12.75, landed: 13.25, end: 14.1,
};
const FAN = [
  [0, 0.9], [4.05, 0.9], [4.5, -1.65], [4.74, 1.7], [5.0, 1.5], [5.26, -1.5], [5.5, -1.7], [5.76, 2.05], [6.15, 1.75], [6.75, 0.9],
];
const SWINGS = [4.6, 5.12, 5.62];
const HOP = [[BEAT.hop, BEAT.landed, 0]];

const cruise = (p, ramp = 0.22) => {
  const t = clamp(p);
  const top = 1 / (1 - ramp);
  if (t < ramp) return (top * t * t) / (2 * ramp);
  if (t > 1 - ramp) return 1 - (top * (1 - t) ** 2) / (2 * ramp);
  return top * (t - ramp / 2);
};
const along = (keys, t) => {
  const next = keys.findIndex(([at]) => at > t);
  if (next < 0) return keys.at(-1)[1];
  if (next === 0) return keys[0][1];
  const [from, a] = keys[next - 1];
  const [to, b] = keys[next];
  return mix(a, b, smooth(from, to, t));
};
const curve = (points, u) => {
  const v = 1 - u;
  return points[0].map((_, axis) => v ** 3 * points[0][axis] + 3 * v * v * u * points[1][axis] + 3 * v * u * u * points[2][axis] + u ** 3 * points[3][axis]);
};

function fanTurn(t) {
  const conducting = smooth(BEAT.circle, BEAT.circle + 0.6, t) * (1 - smooth(BEAT.down - 0.5, BEAT.down, t));
  return along(FAN, t) + conducting * Math.sin((t - BEAT.circle) * 3.1) * 0.5;
}

const strength = (t) => smooth(BEAT.storm, BEAT.storm + 1.7, t) * (1 - smooth(BEAT.calm, BEAT.calm + 1.5, t));

function funnelAt(storm, height, t) {
  const { half, ceiling } = storm;
  const roam = Math.sin((t - BEAT.storm) * 0.85) * 0.2 * half * smooth(BEAT.storm, BEAT.storm + 2, t);
  const dying = smooth(BEAT.calm, BEAT.calm + 1.6, t);
  const width = Math.min(560, half * 0.43) * (0.35 + 0.65 * smooth(BEAT.storm, BEAT.storm + 1.8, t)) * (1 + dying * 0.5);
  return {
    x: roam + Math.sin(t * 1.9 - height * 3.1) * (18 + 66 * height),
    y: FLOOR - height * (ceiling + 170),
    radius: 26 + width * height ** 1.3,
  };
}

function riderPath(storm, t) {
  const { exit, half, hero, ceiling } = storm;
  const perch = [exit * half * 0.5, Math.min(560, ceiling * 0.66)];
  if (t < BEAT.gone) {
    const p = clamp((t - BEAT.crouch) / (BEAT.gone - BEAT.crouch));
    return { x: mix(hero.from.x, exit * (half + 240), p ** 1.9), rise: 0, depth: hero.from.depth };
  }
  if (t < BEAT.hover) {
    const u = 1 - (1 - clamp((t - BEAT.enter) / (BEAT.hover - BEAT.enter))) ** 1.9;
    const [x, rise] = curve([[exit * (half + 420), ceiling * 0.8], [exit * half * 0.35, ceiling * 1.12], [-exit * half * 0.42, ceiling * 0.12], perch], u);
    return { x, rise, depth: 0.5 };
  }
  const round = -FULL * cruise((t - BEAT.circle) / (BEAT.circled - BEAT.circle), 0.3);
  const bob = Math.sin(t * 2.3) * 13 * smooth(BEAT.hover - 0.4, BEAT.hover + 0.4, t);
  const loop = {
    x: perch[0] * (1 + 0.24 * Math.sin(round / 2) ** 2) * Math.cos(round),
    rise: perch[1] + bob - Math.sin(round / 2) ** 2 * ceiling * 0.1,
    depth: mix(0.5, 1.35 * Math.sin(round), Math.sin(round / 2) ** 2),
  };
  const glide = smooth(BEAT.circled - 0.5, BEAT.down, t);
  const deck = ON_CLOUD * 1.5;
  const drop = clamp((t - BEAT.hop) / (BEAT.landed - BEAT.hop));
  return {
    x: mix(loop.x, hero.landing.x, glide),
    rise: t < BEAT.hop ? mix(loop.rise, deck, glide) : deck * (1 - drop) + 4 * drop * (1 - drop) * 74,
    depth: mix(loop.depth, hero.landing.depth, glide),
  };
}

function flight(storm, flyer, t) {
  const { from, landing, caught, landed, seat, height } = flyer;
  const riding = clamp((t - caught) / (landed - caught));
  const angle = seat + FULL * 2.6 * cruise(riding, 0.3);
  const climb = smooth(caught, caught + 1.9, t) * (height + Math.sin(t * 1.4 + seat) * 0.05);
  const around = funnelAt(storm, climb, t);
  const reach = Math.min(around.radius * 1.2 + 250, storm.half - 110);
  const orbit = { x: clamp(around.x + Math.cos(angle) * reach, -storm.half + 90, storm.half - 90), rise: climb * storm.ceiling, depth: Math.sin(angle) };
  const slide = smooth(BEAT.storm - 0.15, caught + 0.35, t) * 95;
  const lifted = smooth(caught, caught + 1.25, t);
  const release = landed - 2.1;
  const falling = clamp((t - release) / (landed - release));
  const drifting = smooth(0, 0.62, falling);
  const sway = Math.sin(falling * 8.4 + seat) * (1 - falling) * 120;
  const blown = {
    x: mix(from.x - storm.exit * slide, orbit.x, lifted),
    rise: orbit.rise * smooth(caught, caught + 0.9, t),
    depth: mix(from.depth, orbit.depth, lifted),
  };
  return {
    x: mix(blown.x, landing.x + sway, drifting),
    rise: blown.rise * (1 - falling) ** 1.35,
    depth: mix(blown.depth, landing.depth, drifting),
    turn: mix(-Math.sin(angle), landing.facing, drifting),
    sway: Math.cos(falling * 8.4 + seat) * (1 - falling) * smooth(0, 0.3, falling),
    lifted, falling, riding,
  };
}

function flail(t, { seat, tumbles }, { sway, falling, riding }) {
  const beat = t * mix(9.5, 4.5, falling) + seat * 2;
  const wave = Math.sin(t * 4.6 + seat);
  const late = Math.sin(t * 4.6 + seat - 0.9);
  const flutter = Math.sin(t * 15 + seat);
  const rocking = tumbles ? 0 : Math.sin(t * 2.7 + seat) * 0.5 * (1 - falling);
  return {
    feet: STANDING.map((foot, i) => {
      const phase = beat + [0, 2.4, 1.1, 3.6][i];
      return { x: foot.x * 1.12 + Math.cos(phase) * 15, y: -20 + Math.sin(phase) * 10, roll: Math.sin(phase - 0.6) * 0.5 };
    }),
    lift: -4 + wave * 2,
    arch: wave * 6 - 2,
    stretch: 1 + late * 0.035,
    tilt: rocking + sway * 0.34,
    spin: (FULL * tumbles * cruise(riding * 1.5 - 0.08, 0.25)) % FULL,
    neck: -0.08 + wave * 0.2,
    bend: late * 0.4,
    head: -0.12 - late * 0.2,
    tail: 0.7 + flutter * 0.35,
    ear: 0.35 + flutter * 0.3,
    flop: late * 0.3 - 0.15,
    open: 0.55 + wave * 0.35,
  };
}

function brace(t, seat) {
  const shiver = Math.sin(t * 31 + seat);
  return {
    feet: STANDING.map(({ x, y }, i) => ({ x: x + (i % 2 ? -11 : 13), y })),
    lift: 10 + shiver * 0.7,
    tilt: 0.05,
    arch: 3,
    shift: 9 + shiver,
    neck: 0.62 + shiver * 0.02,
    bend: 0.34,
    head: -0.12,
    tail: 0.8 + shiver * 0.25,
    ear: -0.3,
    flop: -0.6 + shiver * 0.08,
    blink: 1,
  };
}

const lookingUp = (pose, amount) => ({ ...pose, neck: (pose.neck ?? 0) - 0.13 * amount, head: (pose.head ?? 0) - 0.34 * amount, ear: (pose.ear ?? 0) + 0.3 * amount });

function touchdown(t, { alpaca, landed, seat }) {
  const hop = bounce(t, [[landed - 1, landed + 0.1, 0]]);
  const dizzy = Math.sin(t * 8 + seat) * smooth(landed - 0.4, landed + 0.3, t) * (1 - smooth(landed + 0.3, landed + 1.3, t));
  const calm = idle(t, alpaca.mood);
  return {
    ...calm,
    lift: (calm.lift ?? 0) + hop.crouch * 13,
    stretch: (calm.stretch ?? 1) + hop.crouch * 0.05,
    neck: (calm.neck ?? 0) + dizzy * 0.12,
    bend: (calm.bend ?? 0) + dizzy * 0.2,
    head: (calm.head ?? 0) - dizzy * 0.12,
    ear: (calm.ear ?? 0) + hop.crouch * 0.6,
  };
}

function crowdPose(storm, flyer, t, path) {
  const { alpaca, caught, landed, seat } = flyer;
  const resting = storm.resting ? nap(t, alpaca.mood) : idle(t, alpaca.mood);
  const seeing = storm.resting ? 0 : smooth(BEAT.enter + 0.2, BEAT.enter + 0.8, t) * (1 - smooth(BEAT.storm - 0.2, BEAT.storm, t));
  if (t >= landed) return storm.resting ? blend(touchdown(t, flyer), resting, smooth(landed, landed + 0.6, t)) : touchdown(t, flyer);
  const braced = blend(lookingUp(resting, seeing), brace(t, seat), smooth(BEAT.storm - 0.3, BEAT.storm + 0.2, t));
  const flying = blend(braced, flail(t, flyer, path), smooth(caught, caught + 0.45, t));
  return blend(flying, touchdown(t, flyer), smooth(0.78, 0.99, path.falling));
}

function riderPose(t, alpaca) {
  if (t < BEAT.enter) {
    const gather = smooth(0, 0.26, t) * (1 - smooth(BEAT.crouch - 0.06, BEAT.crouch + 0.1, t));
    const run = blend(idle(t, alpaca.mood), gallop.at(t * 1.35), smooth(BEAT.crouch - 0.1, BEAT.crouch + 0.12, t));
    return {
      ...run,
      lift: (run.lift ?? 0) + gather * 15,
      shift: (run.shift ?? 0) - gather * 13,
      arch: (run.arch ?? 0) + gather * 6,
      neck: (run.neck ?? 0) + gather * 0.22,
      bend: (run.bend ?? 0) + gather * 0.3,
      ear: (run.ear ?? 0) + gather * 0.6,
    };
  }
  const turn = fanTurn(t);
  const drive = clamp((turn - fanTurn(t - 0.09)) / 1.1, -1, 1);
  const after = clamp((fanTurn(t - 0.09) - fanTurn(t - 0.2)) / 1.1, -1, 1);
  const surf = Math.sin(t * 2.3 + 0.8);
  const up = 1 - smooth(BEAT.shrink, BEAT.hop + 0.12, t);
  const hop = bounce(t, HOP);
  const standing = rear(up, {
    far: { x: 40 - turn * 9 + surf * 3, y: -92 - Math.abs(turn) * 13 - surf * 4 },
    near: fanPaw(turn),
    lift: -13 - Math.abs(drive) * 5 + surf * 1.5,
    tilt: -0.94 + drive * 0.2 + turn * 0.045 + surf * 0.025,
    shift: up * (drive * 12 + surf * 2),
    arch: up * (after * -6 + surf * 1.4 - 1),
    stretch: 1 + Math.abs(drive) * 0.04,
    neck: 0.8 + after * 0.18 - surf * 0.03,
    bend: up * (after * -0.25 - surf * 0.06),
    head: 0.12 - drive * 0.14 + surf * 0.03,
    tail: 0.35 + after * 0.5 + surf * 0.2,
    ear: Math.abs(drive) * 0.6,
    flop: -after * 0.3,
    open: up * Math.abs(drive) * 0.8,
  });
  if (t < BEAT.shrink) return standing;
  const down = clamp((t - BEAT.hop) / (BEAT.landed - BEAT.hop));
  const leap = 4 * down * (1 - down);
  return {
    ...standing,
    feet: standing.feet.map((foot, i) => ({ ...foot, y: foot.y - leap * (i % 2 ? 9 : 15) * (1 - up) })),
    lift: standing.lift + hop.lift,
    stretch: (standing.stretch ?? 1) + hop.crouch * 0.05,
    tail: 0.4 + leap * 0.5,
    ear: leap * 0.6 + hop.crouch * 0.6,
    blink: Number(t > BEAT.landed + 0.25 && t < BEAT.landed + 0.4),
  };
}

const fanPaw = (turn) => ({ x: 47 + 27 * Math.sin(turn * 0.8), y: -114 - 22 * Math.cos(turn * 0.9) });

function brush(ctx, points, width, color) {
  if (points.length < 3) return;
  const last = points.length - 1;
  const edges = points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(last, i + 1)];
    const size = Math.hypot(bx - ax, by - ay) || 1;
    const half = (width / 2) * Math.sin(Math.PI * (i / last) ** 0.8) ** 0.75;
    return [x, y, (-(by - ay) / size) * half, ((bx - ax) / size) * half];
  });
  ctx.beginPath();
  edges.forEach(([x, y, nx, ny]) => ctx.lineTo(x + nx, y + ny));
  edges.reverse().forEach(([x, y, nx, ny]) => ctx.lineTo(x - nx, y - ny));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function outlined(ctx, path, fill, weight = 2.4) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = paper;
  ctx.lineWidth = weight + 3;
  ctx.stroke(path);
  ctx.strokeStyle = ink;
  ctx.lineWidth = weight;
  ctx.stroke(path);
  ctx.fillStyle = fill;
  ctx.fill(path);
}

const LEAF = { length: 168, from: 0.12, ribs: 9 };

function drawFan(ctx, t) {
  const turn = fanTurn(t);
  const lag = turn - fanTurn(t - 0.075);
  const flex = clamp(-lag * 0.85 + Math.sin(t * 2.6) * 0.07, -1.05, 1.05);
  const size = 1 - smooth(BEAT.shrink, BEAT.shrink + 0.3, t);
  if (size <= 0.02) return;
  const spine = Array.from({ length: 25 }, () => [0, 0, 0]);
  for (let i = 1; i < spine.length; i += 1) {
    const s = i / (spine.length - 1);
    const lean = flex * s ** 1.4;
    const [x, y] = spine[i - 1];
    spine[i] = [x + Math.sin(lean) * (LEAF.length / 24), y - Math.cos(lean) * (LEAF.length / 24), lean];
  }
  const at = (s) => {
    const place = clamp(s) * 24;
    const low = Math.min(23, Math.floor(place));
    return spine[low].map((value, k) => mix(value, spine[low + 1][k], place - low));
  };
  const width = (s) => 57 * Math.sin(Math.PI * clamp((s - LEAF.from) / (1 - LEAF.from)) ** 0.78) ** 0.62;
  const edge = (s, side) => {
    const [x, y, lean] = at(s);
    const notch = 1 - 0.09 * Math.abs(Math.sin((s - LEAF.from) * Math.PI * LEAF.ribs)) ** 3;
    const reach = width(s) * side * notch;
    return [x + Math.cos(lean) * reach, y + Math.sin(lean) * reach];
  };
  const blade = (side) => {
    const path = new Path2D();
    path.moveTo(...at(LEAF.from));
    for (let i = 0; i <= 44; i += 1) path.lineTo(...edge(mix(LEAF.from, 1, i / 44), side));
    for (let i = 24; i >= 0; i -= 1) path.lineTo(...at(mix(LEAF.from, 1, i / 24)));
    path.closePath();
    return path;
  };
  ctx.save();
  ctx.scale(size, size);
  const sway = clamp(-lag * 26, -26, 26) + Math.sin(t * 3.4) * 3;
  const tassel = [[0, 26], [sway * 0.3, 38], [sway * 0.8, 50], [sway, 62]];
  brush(ctx, tassel, 14, ink);
  brush(ctx, tassel, 10, blush);
  outlined(ctx, new Path2D('M-3.6 30 L-3 -22 L3 -22 L3.6 30 Z'), butter);
  const [left, right] = [blade(-1), blade(1)];
  const whole = new Path2D();
  whole.addPath(left);
  whole.addPath(right);
  outlined(ctx, whole, sage, 3);
  ctx.fillStyle = '#b4cbb0';
  ctx.fill(right);
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  for (let i = 1; i < LEAF.ribs; i += 1) {
    const s = LEAF.from + (i / LEAF.ribs) * (1 - LEAF.from);
    [-1, 1].forEach((side) => {
      const [x, y] = at(s - 0.045);
      const [ex, ey] = edge(s, side);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(mix(x, ex, 0.5), mix(y, ey, 0.5) - 5, mix(x, ex, 0.93), mix(y, ey, 0.93));
      ctx.stroke();
      const [fx, fy] = at(s - 0.01);
      const [gx, gy] = edge(s + 0.04, side);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(mix(fx, gx, 0.2), mix(fy, gy, 0.2) - 2);
      ctx.quadraticCurveTo(mix(fx, gx, 0.5), mix(fy, gy, 0.5) - 4, mix(fx, gx, 0.78), mix(fy, gy, 0.78));
      ctx.stroke();
    });
  }
  brush(ctx, Array.from({ length: 14 }, (_, i) => at((i / 13) * 0.97).slice(0, 2)), 6, ink);
  outlined(ctx, new Path2D('M-4.6 -16 L4.6 -16 L4.2 -24 L-4.2 -24 Z'), blush, 1.8);
  ctx.restore();
}

function drawHeldFan(ctx, sprites, { feet, lift = 0, clock }) {
  const t = clock;
  ctx.save();
  ctx.translate(feet[2].x, feet[2].y - lift);
  ctx.rotate(fanTurn(t));
  drawFan(ctx, t);
  ctx.restore();
}

function drawCirclet(ctx, sprites, { clock: t }) {
  const size = 1 - smooth(BEAT.shrink, BEAT.shrink + 0.3, t);
  if (size <= 0.02) return;
  const drag = clamp(fanTurn(t) - fanTurn(t - 0.12), -1, 1);
  ctx.save();
  ctx.translate(4, -17);
  ctx.scale(size, size);
  ctx.translate(-4, 17);
  [[8.4, 0], [15, 0.5]].forEach(([x, late]) => {
    const wave = Math.sin(t * 4.2 - late * 2) * 8 - drag * 20;
    const plume = Array.from({ length: 28 }, (_, i) => {
      const s = i / 27;
      return [x - s * s * 84 + Math.sin(s * 3 - t * 4.2 + late) * 5 * s, -14 - late * 4 - Math.sin(s * 2.15) * (58 + late * 16) + wave * s * s];
    });
    brush(ctx, plume, 11, ink);
    brush(ctx, plume, 6, blush);
  });
  cloth(ctx, BROW.band, butter, sprites);
  strokes(ctx, 'M-11 -13.6 Q3.8 -14.6 19.6 -20.4 M-11.4 -17.6 Q3.8 -18.8 19.6 -23.8', ink, 0.9);
  tuckIntoWool(ctx, sprites, BROW.wool);
  tieKnot(ctx, { ...BROW.knot, turn: Math.sin(t * 4.2) * 0.18 - drag * 0.5, fill: blush }, sprites);
  ctx.translate(12, -20);
  ctx.rotate(-0.28);
  ctx.scale(0.74, 0.74);
  cloth(ctx, 'M0 0 C-4 -6 -10 -4 -8 1 C-6 4 -2 3 1 0 C4 3 9 4 10 1 C11 -4 5 -6 1 0 Z', butter, sprites);
  ctx.restore();
}

const COSTUME = { held: drawHeldFan, hat: null, crest: drawCirclet };

const PUFFS = {
  behind: [[-88, 6, 20], [-62, -6, 28], [-24, -12, 34], [18, -10, 33], [56, -4, 28], [84, 8, 19]],
  front: [[-104, 22, 13], [-74, 20, 22], [-38, 25, 27], [4, 28, 29], [44, 24, 25], [76, 20, 18], [100, 23, 10]],
};

function drawCloud(ctx, storm, t, layer) {
  const { speed } = storm.rider;
  const melt = smooth(BEAT.hop, BEAT.landed + 0.45, t);
  if (melt >= 1) return;
  const breathe = (i) => 1 + Math.sin(t * 3 + i * 1.7) * 0.055;
  const rush = clamp(speed / 900);
  const puffs = PUFFS[layer].map(([x, y, r], i) => [
    x * (1 + rush * 0.12) + Math.sin(t * 2.1 + i) * 2,
    y + Math.sin(t * 2.6 + i * 1.3) * 2.4,
    r * breathe(i) * (1 - rush * 0.05),
  ]);
  ctx.save();
  if (layer === 'behind') drawWake(ctx, t, rush, melt);
  else drawWisps(ctx, t, melt);
  ctx.globalAlpha *= 1 - smooth(0.12, 0.72, melt);
  ctx.translate(0, 46);
  ctx.scale(1 + melt * 0.5, 1 - melt * 0.8);
  ctx.translate(0, -46);
  ctx.beginPath();
  puffs.forEach(([x, y, r]) => {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, FULL);
  });
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.stroke();
  const wash = ctx.createLinearGradient(0, -44, 0, 60);
  wash.addColorStop(0, '#fbf8ee');
  wash.addColorStop(0.55, '#f1ebdb');
  wash.addColorStop(1, '#cfc7e2');
  ctx.fillStyle = wash;
  ctx.fill();
  ctx.lineCap = 'round';
  puffs.forEach(([x, y, r], i) => curl(ctx, x, y, r * 0.66, i % 2 ? 1 : -1, 2.1));
  ctx.restore();
}

function curl(ctx, x, y, radius, side, width) {
  ctx.beginPath();
  for (let i = 0; i <= 26; i += 1) {
    const s = i / 26;
    const angle = -Math.PI * 0.95 + s * Math.PI * 2.7;
    const reach = radius * (1 - s * 0.82);
    ctx.lineTo(x + Math.cos(angle) * reach * side, y + Math.sin(angle) * reach);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawWisps(ctx, t, melt) {
  if (melt <= 0) return;
  ctx.save();
  ctx.globalAlpha *= smooth(0, 0.3, melt) * (1 - smooth(0.55, 1, melt));
  [[1, 8, 1, ink], [-1, 14, 0.9, ink], [1, 26, 0.7, lilac], [-1, 30, 1.1, lilac], [1, 42, 1.15, ink], [-1, 46, 0.75, paper]].forEach(([side, y, reach, color], k) => {
    const start = 18 + melt * 105 * reach;
    const wisp = Array.from({ length: 24 }, (_, i) => {
      const s = i / 23;
      return [side * (start + s * (70 + melt * 60) * reach), y + Math.sin(s * 4.2 + k - t * 2.4) * (4 + 9 * s) - s * s * 16 * melt];
    });
    brush(ctx, wisp, 9 * (1 - melt * 0.5), color);
  });
  ctx.restore();
}

function drawWake(ctx, t, rush, melt) {
  ctx.save();
  ctx.globalAlpha *= 1 - smooth(0.05, 0.4, melt);
  [[-4, 1, ink], [12, 0.72, lilac], [24, 0.9, ink], [6, 0.5, blush]].forEach(([y, reach, color], k) => {
    const length = (46 + rush * 230) * reach;
    const points = Array.from({ length: 18 }, (_, i) => {
      const s = i / 17;
      return [-70 - s * length, y + Math.sin(s * 5 - t * 9 + k) * (3 + 10 * s)];
    });
    brush(ctx, points, 4 + rush * 6, color);
  });
  ctx.restore();
}

const RIBBONS = (() => {
  const rand = random(77);
  return Array.from({ length: 72 }, (_, i) => ({
    height: (i / 72) ** 0.9,
    start: rand() * FULL,
    sweep: rand.between(1.5, 3.9),
    climb: rand.between(0.03, 0.09),
    slant: rand.between(0.04, 0.13),
    pace: rand.between(5.2, 7.4),
    width: rand.between(5, 24) * rand.between(0.5, 1),
    offset: rand.between(0.9, 1.1),
    color: rand.pick([ink, ink, paper, paper, paper, aqua, lilac]),
  }));
})();

const LITTER = (() => {
  const rand = random(31);
  return Array.from({ length: 44 }, () => ({
    height: rand.between(0.02, 1), start: rand() * FULL, pace: rand.between(2.6, 4.6), wide: rand.between(1.15, 1.9),
    size: rand.between(1.1, 2.3), roll: rand.between(2, 6), color: rand.pick([sage, sage, butter, blush, apricot, aqua]),
  }));
})();
const LITTER_LEAF = new Path2D('M-13 0 C-6 -9 6 -9 14 0 C6 7 -6 7 -13 0 Z');
const LITTER_RIB = new Path2D('M-13 0 L9 0 M-4 0 L0 -4 M2 0 L5 -3 M-5 0 L-2 3');

function drawFunnel(ctx, storm, t) {
  const power = strength(t);
  if (power <= 0.004) return;
  const foot = smooth(BEAT.calm, BEAT.calm + 1.3, t) * 0.75;
  const top = smooth(BEAT.storm, BEAT.storm + 1.3, t);
  ctx.save();
  drawHaze(ctx, storm, t, power, foot, top);
  drawSkirt(ctx, storm, t, power * (1 - smooth(0, 0.4, foot)));
  [-1, 1].forEach((side) => {
    ctx.globalAlpha = power * (side < 0 ? 0.42 : 0.95);
    RIBBONS.forEach(({ height, start, sweep, climb, slant, pace, width, offset, color }) => {
      const base = foot + ((height + (t * climb)) % 1) * (1 - foot);
      if (base > top) return;
      const fade = smooth(0, 0.05, base) * (1 - smooth(0.93, 1, base)) * (1 - smooth(top - 0.12, top, base * 0.999));
      const spin = start + (t - BEAT.storm) * pace * (1.25 - base * 0.5);
      const run = [];
      const flush = () => {
        const breadth = width * (0.6 + base) * fade;
        if (color !== ink) brush(ctx, run, breadth + 4.5 * fade, ink);
        brush(ctx, run, breadth, color);
        run.length = 0;
      };
      for (let i = 0; i <= 26; i += 1) {
        const angle = spin - sweep + (i / 26) * sweep;
        if (Math.sign(Math.sin(angle)) === side) {
          const { x, y, radius } = funnelAt(storm, Math.min(1, base + (i / 26) * slant), t);
          run.push([x + Math.cos(angle) * radius * offset, y + Math.sin(angle) * radius * 0.2 * offset]);
        } else flush();
      }
      flush();
    });
  });
  ctx.restore();
}

const SKIRT = (() => {
  const rand = random(9);
  return Array.from({ length: 20 }, () => ({
    radius: rand.between(50, 330), start: rand() * FULL, sweep: rand.between(1.2, 2.6), width: rand.between(4, 13), color: rand.pick([ink, sand, paper, sand]),
  }));
})();

function drawSkirt(ctx, storm, t, power) {
  const { x, y } = funnelAt(storm, 0, t);
  ctx.globalAlpha = power * 0.85;
  SKIRT.forEach(({ radius, start, sweep, width, color }) => {
    const spin = start + (t - BEAT.storm) * mix(8.5, 4, radius / 330);
    const ring = Array.from({ length: 22 }, (_, i) => {
      const angle = spin + (i / 21) * sweep;
      const reach = radius * (1 - (i / 21) * 0.24);
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.2 - (330 - radius) * 0.05];
    });
    if (color === paper) brush(ctx, ring, width + 3, ink);
    brush(ctx, ring, width, color);
  });
}

function drawHaze(ctx, storm, t, power, foot, top) {
  const rings = Array.from({ length: 22 }, (_, i) => funnelAt(storm, mix(foot, top, i / 21), t));
  const body = new Path2D();
  rings.forEach(({ x, y, radius }) => body.lineTo(x - radius * 0.97, y));
  [...rings].reverse().forEach(({ x, y, radius }) => body.lineTo(x + radius * 0.97, y));
  body.closePath();
  const wash = ctx.createLinearGradient(0, rings.at(-1).y, 0, rings[0].y);
  wash.addColorStop(0, 'rgb(165 158 205 / 0)');
  wash.addColorStop(0.3, 'rgb(165 158 205 / 0.42)');
  wash.addColorStop(0.7, 'rgb(135 181 188 / 0.5)');
  wash.addColorStop(1, 'rgb(232 213 185 / 0.62)');
  ctx.globalAlpha = power;
  ctx.fillStyle = wash;
  ctx.fill(body);
}

function drawLitter(ctx, storm, t, side) {
  const power = strength(t);
  if (power <= 0.01) return;
  LITTER.forEach(({ height, start, pace, wide, size, roll, color }) => {
    const angle = start + (t - BEAT.storm) * pace;
    if (Math.sign(Math.sin(angle)) !== side) return;
    const level = height * smooth(BEAT.storm, BEAT.storm + 2.4, t);
    const { x, y, radius } = funnelAt(storm, level, t);
    ctx.save();
    ctx.globalAlpha = power * (side < 0 ? 0.7 : 1);
    ctx.translate(x + Math.cos(angle) * (radius + 36) * wide, y + Math.sin(angle) * radius * 0.26 + Math.sin(t * 2 + start) * 16);
    ctx.rotate(t * roll + start);
    ctx.scale(size, size * (0.35 + 0.65 * Math.abs(Math.cos(t * roll * 0.8))));
    ctx.fillStyle = color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.fill(LITTER_LEAF);
    ctx.stroke(LITTER_LEAF);
    ctx.lineWidth = 0.9;
    ctx.stroke(LITTER_RIB);
    ctx.restore();
  });
}

function drawGusts(ctx, storm, t) {
  SWINGS.forEach((swing, n) => {
    if (t < swing || t > swing + 1.7) return;
    const from = riderPath(storm, swing);
    const mouth = { x: from.x - storm.exit * 130, y: FLOOR - from.rise - 190 };
    for (let j = 0; j < 13; j += 1) {
      const head = (t - swing - j * 0.028) / 1.05;
      const tail = head - 0.42;
      const points = [];
      for (let i = 0; i <= 26; i += 1) {
        const u = mix(tail, head, i / 26);
        if (u < 0 || u > 1.25) continue;
        const spread = (j - 6) / 6;
        points.push([
          mouth.x - storm.exit * u * storm.half * 1.55,
          mouth.y + smooth(0, 0.75, u) * (330 + spread * 260) + Math.sin(u * 7.5 + j * 1.9 + n) * 30 * u - Math.sin(u * Math.PI) * 60 + spread * 46,
        ]);
      }
      ctx.save();
      ctx.globalAlpha = 0.9 * (1 - smooth(0.75, 1.5, head));
      brush(ctx, points, [13, 6, 9][j % 3], [ink, paper, aqua, ink, lilac][j % 5]);
      ctx.restore();
    }
  });
}

const depthOf = (y) => (y - FLOOR) / DEPTH;

export function castWhirlwind({ hero, crowd, camera, half, sceneTop, resting }) {
  const place = (alpaca) => ({ x: alpaca.x - camera, depth: depthOf(alpaca.y), facing: alpaca.facing });
  const exit = hero.x - camera > 0 ? 1 : -1;
  const near = [...crowd].sort((a, b) => (b.x - a.x) * exit);
  const free = near.filter(({ roped }) => !roped);
  const spots = free.map(({ x }) => x - camera);
  const swapped = free.map((_, i) => spots[(i * 3 + 1) % free.length]);
  const unique = new Set(swapped).size === free.length;
  const flyers = near.map((alpaca, i) => {
    const from = place(alpaca);
    const seatAmong = free.indexOf(alpaca);
    return {
      alpaca, from,
      landing: { ...from, depth: depthOf(alpaca.home), x: seatAmong < 0 || !unique ? from.x : swapped[seatAmong] },
      caught: BEAT.storm + 0.45 + (i / near.length) * 1.3,
      landed: BEAT.down + 0.05 + ((i * 5) % near.length) / near.length * 0.9,
      seat: (i / near.length) * FULL + 0.4,
      height: mix(0.24, 0.94, ((i * 3) % near.length) / Math.max(1, near.length - 1)),
      tumbles: [1, 0, -1, 0, 2][i % 5],
    };
  });
  const rider = { alpaca: hero, speed: 0 };
  return {
    time: 0, seconds: BEAT.end, exit, half, resting, cast: [hero, ...near],
    ceiling: clamp(1060 - sceneTop, 320, 860),
    hero: { from: place(hero), landing: { ...place(hero), depth: depthOf(hero.home) } },
    rider, flyers,
  };
}

function seat(alpaca, camera, { x, rise, depth }) {
  alpaca.x = camera + x;
  alpaca.y = FLOOR + depth * DEPTH;
  alpaca.rise = rise;
}

export function blowWhirlwind(storm, seconds, { camera, half, sceneTop }) {
  storm.time += seconds;
  Object.assign(storm, { half, ceiling: clamp(1060 - sceneTop, 320, 860) });
  const { time: t, rider, flyers, exit } = storm;
  const { alpaca } = rider;
  const here = riderPath(storm, t);
  const before = riderPath(storm, t - 0.05);
  const speed = (here.x - before.x) / 0.05;
  rider.speed = Math.hypot(speed, (here.rise - before.rise) / 0.05);
  seat(alpaca, camera, here);
  if (t < BEAT.gone) alpaca.facing = exit;
  else if (t < BEAT.enter) Object.assign(alpaca, { facing: -exit, gaze: -exit, turn: -exit });
  else if (t < BEAT.circle) alpaca.facing = -exit;
  else if (Math.abs(speed) > 150) alpaca.facing = Math.sign(speed);
  alpaca.clock = t;
  alpaca.shown = blend(alpaca.before, riderPose(t, alpaca), smooth(0, 1, alpaca.easing));
  flyers.forEach((flyer) => {
    const path = flight(storm, flyer, t);
    const { alpaca: other } = flyer;
    seat(other, camera, path);
    if (path.lifted > 0 && path.falling < 1) {
      const turn = mix(exit, path.turn, path.lifted);
      Object.assign(other, { turn, gaze: turn, facing: Math.sign(turn) || 1 });
    } else if (t > BEAT.enter && t < flyer.caught) other.facing = t > BEAT.storm - 0.3 ? exit : Math.sign(alpaca.x - other.x) || 1;
    else if (t < BEAT.gone) other.facing = exit;
    other.shown = blend(other.before, crowdPose(storm, flyer, t, path), smooth(0, 1, other.easing));
  });
  return t < storm.seconds;
}

export function restWhirlwind(storm, camera) {
  storm.flyers.filter(({ alpaca }) => alpaca.roped).forEach(({ alpaca, landing }) => {
    alpaca.x = camera + landing.x;
  });
  storm.cast.forEach((alpaca) => {
    alpaca.rise += alpaca.home - alpaca.y;
    alpaca.y = alpaca.home;
  });
}

export const whirlwindCostume = ({ time, rider }, alpaca) => (alpaca === rider.alpaca && time > BEAT.enter - 0.2 && time < BEAT.shrink + 0.3 ? COSTUME : null);

export function paintWhirlwind(ctx, storm, view, alpacas, paintAlpaca) {
  const { time: t, rider } = storm;
  const one = (alpaca) => {
    if (alpaca !== rider.alpaca || t < BEAT.enter - 0.2) {
      paintAlpaca(alpaca);
      return;
    }
    const cloud = (layer) => {
      const { scale } = alpaca;
      const hover = t < BEAT.hop ? alpaca.rise : ON_CLOUD * 1.5;
      ctx.save();
      ctx.translate(alpaca.x, alpaca.y - hover);
      ctx.scale(scale * (Math.sign(alpaca.turn) || 1), scale);
      ctx.translate(-8, 10);
      drawCloud(ctx, storm, t, layer);
      ctx.restore();
    };
    cloud('behind');
    paintAlpaca(alpaca);
    cloud('front');
  };
  const local = (work) => {
    ctx.save();
    ctx.translate(view.camera, 0);
    work();
    ctx.restore();
  };
  alpacas.filter(({ y }) => y < FLOOR).forEach(one);
  local(() => {
    drawLitter(ctx, storm, t, -1);
    drawFunnel(ctx, storm, t);
  });
  alpacas.filter(({ y }) => y >= FLOOR).forEach(one);
  local(() => {
    drawLitter(ctx, storm, t, 1);
    drawGusts(ctx, storm, t);
  });
}
