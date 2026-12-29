import { PALETTE, clamp, mix, random } from './ink.js';

const THIGH = 30;
const SHIN = 32;
const HIPS = { front: { x: 25, y: -63 }, hind: { x: -28, y: -63 } };
const BODY_CENTER = { x: 0, y: -76 };
const NECK_BASE = { x: 33, y: -86 };
const HEAD_SEAT = { x: 3, y: -57 };

const SHAPES = {
  body: [[-46, -4], [-42, -19], [-24, -27], [2, -24], [24, -27], [41, -21], [47, -2], [40, 16], [20, 23], [-6, 25], [-30, 23], [-44, 12]],
  neck: [[-19, 10], [-14, -16], [-9, -42], [-8, -58], [5, -64], [14, -55], [14, -34], [17, -12], [21, 8], [3, 19]],
  thighFront: [[-11, -12], [7, -13], [13, -1], [10, 14], [6, 31], [-5, 31], [-9, 14], [-14, 0]],
  thighHind: [[-15, -15], [7, -17], [17, -3], [12, 13], [5, 31], [-6, 31], [-12, 13], [-19, -3]],
  tail: [[-3, -6], [5, -4], [4, 10], [-3, 21], [-10, 18], [-10, 4]],
  topknot: [[-8, -13], [-6, -24], [4, -29], [14, -26], [18, -17], [12, -12], [2, -10]],
  cheek: [[-9, 4], [-10, -8], [-6, -19], [4, -22], [12, -16], [13, -5], [9, 4], [0, 8]],
};

export const FLEECES = { cream: '#f8f3e6', fawn: '#dfbf9d', rose: '#ddb4b8', lilac: '#bdb7dc', cobalt: PALETTE.ink };

export function alpacaSprites({ fleece = 'cream', seed = 1, resolution = 3, grain = 1 }) {
  const { ink, paper } = PALETTE;
  const dark = fleece === 'cobalt';
  const tones = { wool: FLEECES[fleece], mark: dark ? paper : ink, line: ink, halo: paper, dark };
  const rand = random(seed);
  const part = (box, draw) => stamp(box, resolution, draw);
  const woolly = (points, curl, shadeFrom) => {
    const outline = fluffy(points, curl, random(seed + points.length));
    const box = bounds(points, 9);
    return {
      under: part(box, (pen) => underlay(pen, outline, tones)),
      over: part(box, (pen) => fleeceFill(pen, outline, points, tones, rand, grain, shadeFrom)),
    };
  };
  return {
    tones,
    body: woolly(SHAPES.body, 8.4, { x: -0.1, y: 0.95 }),
    neck: woolly(SHAPES.neck, 7, { x: 0.5, y: 0.35 }),
    thighFront: woolly(SHAPES.thighFront, 6, { x: 0.35, y: 0.5 }),
    thighHind: woolly(SHAPES.thighHind, 6.4, { x: 0.35, y: 0.5 }),
    tail: woolly(SHAPES.tail, 5.6, { x: 0.2, y: 0.6 }),
    topknot: woolly(SHAPES.topknot, 5.2, { x: 0.4, y: 0.4 }),
    cheek: woolly(SHAPES.cheek, 5.6, { x: 0.2, y: 0.7 }),
    shin: part([-9, -5, 22, 46], (pen) => drawShin(pen, tones)),
      };
}

function stamp([x, y, w, h], resolution, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * resolution);
  canvas.height = Math.ceil(h * resolution);
  const pen = canvas.getContext('2d');
  pen.scale(resolution, resolution);
  pen.translate(-x, -y);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  draw(pen);
  return { canvas, x, y, w, h };
}

const place = (ctx, sprite) => ctx.drawImage(sprite.canvas, sprite.x, sprite.y, sprite.w, sprite.h);

function bounds(points, pad) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return [x, y, Math.max(...xs) + pad - x, Math.max(...ys) + pad - y];
}

function closedCurve(points, perSegment = 14) {
  const count = points.length;
  return points.flatMap((_, i) => {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((step) => points[(i + step + count) % count]);
    return Array.from({ length: perSegment }, (__, k) => {
      const t = k / perSegment;
      return [0, 1].map((axis) => 0.5 * (
        2 * p1[axis] + (p2[axis] - p0[axis]) * t
        + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t
        + (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t));
    });
  });
}

function fluffy(points, curl, rand) {
  const curve = closedCurve(points);
  const path = new Path2D();
  let last = curve[0];
  path.moveTo(...last);
  let travelled = 0;
  let target = curl * rand.between(0.75, 1.2);
  for (let i = 1; i <= curve.length; i += 1) {
    const here = curve[i % curve.length];
    const before = curve[i - 1];
    travelled += Math.hypot(here[0] - before[0], here[1] - before[1]);
    if (travelled < target && i !== curve.length) continue;
    const dx = here[0] - last[0];
    const dy = here[1] - last[1];
    const size = Math.hypot(dx, dy) || 1;
    const bulge = size * rand.between(0.5, 0.72);
    path.quadraticCurveTo((last[0] + here[0]) / 2 + (dy / size) * bulge, (last[1] + here[1]) / 2 - (dx / size) * bulge, ...here);
    last = here;
    travelled = 0;
    target = curl * rand.between(0.75, 1.2);
  }
  path.closePath();
  return path;
}

function underlay(pen, outline, { wool, line, halo, dark }) {
  if (dark) {
    pen.strokeStyle = halo;
    pen.lineWidth = 4.4;
    pen.stroke(outline);
  }
  pen.strokeStyle = line;
  pen.lineWidth = dark ? 1.4 : 3;
  pen.stroke(outline);
  pen.fillStyle = wool;
  pen.fill(outline);
}

function fleeceFill(pen, outline, points, { wool, mark, dark }, rand, grain, shadeFrom) {
  pen.fillStyle = wool;
  pen.fill(outline);
  const [x, y, w, h] = bounds(points, 0);
  pen.save();
  pen.clip(outline);
  pen.strokeStyle = mark;
  const curls = Math.round((w * h) / 7.5) * grain * grain;
  for (let i = 0; i < curls; i += 1) {
    const u = rand();
    const v = rand();
    const shadow = clamp((u - 0.5) * shadeFrom.x * 1.7 + (v - 0.5) * shadeFrom.y * 1.9 + 0.36);
    const want = dark ? mix(0.62, 0.05, shadow) : mix(0.05, 0.94, shadow * shadow);
    if (rand() > want) continue;
    const size = rand.between(1.1, 2.3) / Math.sqrt(grain);
    const turn = rand.between(-0.7, 0.7) + (dark ? -Math.PI / 2 : Math.PI / 2);
    pen.lineWidth = rand.between(0.55, dark ? 0.85 : 1.05) / Math.sqrt(grain);
    pen.beginPath();
    pen.arc(x + u * w, y + v * h, size, turn - 1.25, turn + 1.25);
    pen.stroke();
  }
  pen.restore();
}

function drawShin(pen, { wool, mark, line, halo, dark }) {
  const leg = new Path2D('M-5 -3 C-6 8 -3.8 16 -3.6 27 L-4 33 L9 33 C9 30 6 28.5 4.2 27 C4 16 6 8 5 -3 Z');
  if (dark) {
    pen.strokeStyle = halo;
    pen.lineWidth = 3.6;
    pen.stroke(leg);
  }
  pen.strokeStyle = line;
  pen.lineWidth = dark ? 1 : 2.4;
  pen.stroke(leg);
  pen.fillStyle = wool;
  pen.fill(leg);
  pen.strokeStyle = mark;
  pen.lineWidth = 0.8;
  for (let i = 0; i < 11; i += 1) {
    const y = 1 + i * 2.4;
    pen.beginPath();
    pen.moveTo(4.4, y);
    pen.lineTo(1.2 - (i % 3), y + 1.4);
    pen.stroke();
  }
  pen.fillStyle = dark ? halo : line;
  pen.fill(new Path2D('M-4 30 L-4 33.4 L9.4 33.4 C9 31 7 30.2 5 29.4 Z'));
}

export function drawHead(ctx, sprites, { ear = 0, blink = 0, open = 0 } = {}) {
  const { wool, mark, line, halo, dark } = sprites.tones;
  const rim = dark ? halo : line;
  const earShape = (lean, near) => {
    ctx.save();
    ctx.translate(near ? 0 : 7, -20);
    ctx.rotate(lean);
    const shape = new Path2D('M-4 2 C-7 -8 -5 -17 1 -23 C5 -15 5.5 -7 4 2 Z');
    ctx.lineWidth = dark ? 2.6 : 2.4;
    ctx.strokeStyle = rim;
    ctx.stroke(shape);
    ctx.fillStyle = wool;
    ctx.fill(shape);
    ctx.fillStyle = mark;
    ctx.globalAlpha = near ? 1 : 0.8;
    ctx.fill(new Path2D('M-1 0 C-3 -7 -2 -13 1 -18 C2.6 -12 3 -6 2 0 Z'));
    ctx.restore();
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  earShape(0.24 - ear * 0.5, false);
  place(ctx, sprites.cheek.under);
  place(ctx, sprites.topknot.under);

  ctx.save();
  ctx.translate(12, 1);
  ctx.rotate(open * 0.34);
  const jaw = new Path2D('M-6 -2 C2 1 8 0.4 13 0.4 C14 3 11 5.4 6 5.6 C0 6 -6 5 -8 2 Z');
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = rim;
  ctx.stroke(jaw);
  ctx.fillStyle = wool;
  ctx.fill(jaw);
  ctx.restore();
  const muzzle = new Path2D('M4 -17 C13 -17 17 -13 22 -11 C27.5 -10 30 -7 29.4 -3.4 C28.8 0.4 24 1.6 18 2 C11 2.6 4 3 1 0 Z');
  ctx.lineWidth = dark ? 2.8 : 2.4;
  ctx.strokeStyle = rim;
  ctx.stroke(muzzle);
  ctx.fillStyle = wool;
  ctx.fill(muzzle);

  place(ctx, sprites.cheek.over);
  place(ctx, sprites.topknot.over);
  ctx.fillStyle = wool;
  ctx.beginPath();
  ctx.ellipse(13, -8, 9, 7.4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  earShape(-0.2 + ear * 0.6, true);

  ctx.fillStyle = PALETTE.blush;
  ctx.globalAlpha = dark ? 0.75 : 0.9;
  ctx.beginPath();
  ctx.ellipse(9.4, -3.4, 3.5, 2.1, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = mark;
  ctx.fillStyle = mark;
  ctx.lineWidth = 1.2;
  ctx.stroke(new Path2D('M27 -1.4 C23 0.4 19 0.2 16.4 -2.4'));
  ctx.beginPath();
  ctx.ellipse(26.4, -7, 1.9, 1.1, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (blink > 0.5) {
    ctx.lineWidth = 1.5;
    ctx.stroke(new Path2D('M9.6 -10 C11.4 -8 14.4 -8 16 -10.2'));
    return;
  }
  ctx.beginPath();
  ctx.ellipse(12.8, -10.4, 3, 3.5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.stroke(new Path2D('M10.4 -13 L8.4 -14.6 M12.6 -14 L11.8 -16.2 M14.8 -13.4 L15.6 -15.4'));
  ctx.fillStyle = wool;
  ctx.beginPath();
  ctx.arc(13.8, -11.8, 1.1, 0, Math.PI * 2);
  ctx.fill();
}

export function drawNeckAndHead(ctx, sprites, pose, wear = {}) {
  place(ctx, sprites.neck.over);
  wear.neck?.(ctx, sprites);
  ctx.save();
  ctx.translate(HEAD_SEAT.x, HEAD_SEAT.y);
  ctx.rotate(pose.head ?? 0);
  drawHead(ctx, sprites, pose);
  wear.face?.(ctx, sprites, pose);
  wear.hat?.(ctx, sprites, pose);
  ctx.restore();
}

export const neckUnderlay = (ctx, sprites) => place(ctx, sprites.neck.under);

function solveLeg(hip, foot, bend) {
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const reach = clamp(Math.hypot(dx, dy), 8, THIGH + SHIN - 0.05);
  const heading = Math.atan2(dx, dy);
  const thighTurn = Math.acos(clamp((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach), -1, 1));
  const upper = heading + thighTurn * bend;
  const knee = { x: hip.x + Math.sin(upper) * THIGH, y: hip.y + Math.cos(upper) * THIGH };
  return { upper, knee, lower: Math.atan2(foot.x - knee.x, foot.y - knee.y) };
}

function drawLeg(ctx, sprites, hip, foot, kind, layer, bend) {
  const { upper, knee, lower } = solveLeg(hip, foot, bend);
  const thigh = kind === 'front' ? sprites.thighFront : sprites.thighHind;
  if (layer !== 'over') {
    ctx.save();
    ctx.translate(knee.x, knee.y);
    ctx.rotate(-lower);
    place(ctx, sprites.shin);
    ctx.restore();
  }
  if (layer === 'shin') return;
  ctx.save();
  ctx.translate(hip.x, hip.y);
  ctx.rotate(-upper);
  if (layer !== 'over') place(ctx, thigh.under);
  if (layer !== 'under') place(ctx, thigh.over);
  ctx.restore();
}

const LEGS = [
  { kind: 'front', far: true }, { kind: 'hind', far: true },
  { kind: 'front', far: false }, { kind: 'hind', far: false },
];

export function drawAlpaca(ctx, sprites, pose, wear = {}) {
  const { lift = 0, tilt = 0, spin = 0, neck = 0, tail = 0, feet, folded = 0 } = pose;
  const inBody = (work) => {
    ctx.save();
    ctx.translate(BODY_CENTER.x, BODY_CENTER.y);
    ctx.rotate(tilt);
    ctx.translate(-BODY_CENTER.x, -BODY_CENTER.y);
    work();
    ctx.restore();
  };
  const hipAt = ({ kind, far }) => {
    const hip = HIPS[kind];
    const x = hip.x + (far ? 6 : -1) - BODY_CENTER.x;
    const y = hip.y - BODY_CENTER.y;
    return {
      x: BODY_CENTER.x + x * Math.cos(tilt) - y * Math.sin(tilt),
      y: BODY_CENTER.y + x * Math.sin(tilt) + y * Math.cos(tilt),
    };
  };
  const bendOf = (index) => (LEGS[index].kind === 'front' && !(wear.held && index === 2) ? 1 : -1);
  const leg = (index, layer) => {
    const foot = feet[index];
    drawLeg(ctx, sprites, hipAt(LEGS[index]), { x: foot.x, y: foot.y - lift }, LEGS[index].kind, layer, bendOf(index));
  };

  ctx.save();
  ctx.translate(0, lift);
  if (spin) {
    ctx.translate(BODY_CENTER.x, BODY_CENTER.y);
    ctx.rotate(spin);
    ctx.translate(-BODY_CENTER.x, -BODY_CENTER.y);
  }
  if (folded < 0.72) {
    leg(0, 'both');
    leg(1, 'both');
  }
  inBody(() => {
    ctx.save();
    ctx.translate(-43, -84);
    ctx.rotate(0.25 + tail);
    place(ctx, sprites.tail.under);
    place(ctx, sprites.tail.over);
    ctx.restore();
  });
  if (folded < 0.72) {
    leg(2, 'under');
    leg(3, 'under');
  }
  inBody(() => {
    ctx.translate(BODY_CENTER.x, BODY_CENTER.y);
    place(ctx, sprites.body.under);
    ctx.translate(-BODY_CENTER.x + NECK_BASE.x, -BODY_CENTER.y + NECK_BASE.y);
    ctx.rotate(neck);
    place(ctx, sprites.neck.under);
  });
  inBody(() => {
    ctx.translate(BODY_CENTER.x, BODY_CENTER.y);
    place(ctx, sprites.body.over);
  });
  if (folded < 0.72) {
    leg(2, 'over');
    leg(3, 'over');
  }
  inBody(() => {
    ctx.save();
    ctx.translate(BODY_CENTER.x, BODY_CENTER.y);
    wear.back?.(ctx, sprites, pose);
    ctx.restore();
    ctx.translate(NECK_BASE.x, NECK_BASE.y);
    ctx.rotate(neck);
    drawNeckAndHead(ctx, sprites, pose, wear);
  });
  if (wear.held) {
    wear.held(ctx, sprites, pose);
    leg(2, 'shin');
  }
  ctx.restore();
}

export const STANDING = [{ x: 31, y: 0 }, { x: -20, y: 0 }, { x: 23, y: 0 }, { x: -31, y: 0 }];
export const ALPACA_HEIGHT = 178;
