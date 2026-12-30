import { PALETTE, clamp, mix, random } from './ink.js';

const THIGH = 30;
const SHIN = 26;
const HOOF = 6.6;
const TOE = 7;
const HIPS = { front: { x: 25, y: -63 }, hind: { x: -28, y: -63 } };
const BODY_CENTER = { x: 0, y: -76 };
const NECK_BASE = { x: 33, y: -86 };
const HEAD_SEAT = { x: 3, y: -57 };
const NECK_LENGTH = -HEAD_SEAT.y;
const NECK_SLICES = { most: 8, turnEach: 0.13 };
const BODY_SLICES = { most: 18, turnEach: 0.045 };
const BODY_REACH = 46;
const SEAM = 3;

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

const EAR_TUFT_EDGE = 'M-7 -16.6 C-9 -20 -5.6 -22.8 -3.4 -20.4 C-2.4 -23.4 1.8 -23.2 2.4 -20.2 C4.8 -22 7.6 -19.4 5.8 -16.6';
const EAR_TUFT = new Path2D(EAR_TUFT_EDGE);
const LOOSE_TUFT = new Path2D(`${EAR_TUFT_EDGE} C6 -13.8 2.4 -13 0.8 -14.8 C-1.4 -12.4 -6.4 -13 -7 -16.6 Z`);

export function drawHead(ctx, sprites, pose = {}, wear = {}) {
  const { ear = 0, flop = 0, blink = 0, open = 0 } = pose;
  const tuck = wear.tuck ?? Number(Boolean(wear.hat));
  const { wool, mark, line, halo, dark } = sprites.tones;
  const rim = dark ? halo : line;
  const earShape = (lean, near) => {
    ctx.save();
    ctx.translate(near ? -4 * tuck : 7 - 9 * tuck, -20 + tuck);
    ctx.rotate(mix(lean, -1.92 + flop * 0.6 + ear * 0.25, tuck));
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
  const topknot = (layer) => {
    ctx.save();
    ctx.translate(4, -10);
    ctx.scale(1 + tuck * 0.06, 1 - tuck * 0.46);
    ctx.translate(-4, 10);
    place(ctx, layer);
    ctx.restore();
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  earShape(0.24 - ear * 0.5 + flop, false);
  place(ctx, sprites.cheek.under);
  topknot(sprites.topknot.under);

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
  topknot(sprites.topknot.over);
  ctx.fillStyle = wool;
  ctx.beginPath();
  ctx.ellipse(13, -8, 9, 7.4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  wear.crest?.(ctx, sprites, pose);
  earShape(-0.2 + ear * 0.6 + flop * 0.8, true);
  if (tuck < 0.5) {
    ctx.save();
    if (wear.crest) {
      ctx.translate(-0.2, -5.6);
      ctx.scale(0.7, 0.7);
    }
    ctx.lineWidth = dark ? 2 : 2.4;
    ctx.strokeStyle = rim;
    ctx.stroke(wear.crest ? LOOSE_TUFT : EAR_TUFT);
    ctx.fillStyle = wool;
    ctx.fill(LOOSE_TUFT);
    ctx.restore();
  }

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

function drawSlice(ctx, { canvas, x, y, w, h }, axis, from, to) {
  const grain = canvas.width / w;
  if (axis === 'x') {
    const start = Math.max(x, from);
    const end = Math.min(x + w, to);
    if (end > start) ctx.drawImage(canvas, (start - x) * grain, 0, (end - start) * grain, canvas.height, start, y, end - start, h);
    return;
  }
  const start = Math.max(y, from);
  const end = Math.min(y + h, to);
  if (end > start) ctx.drawImage(canvas, 0, (start - y) * grain, canvas.width, (end - start) * grain, x, start, w, end - start);
}

const slicesFor = (turn, { most, turnEach }) => clamp(Math.ceil(Math.abs(turn) / turnEach), 1, most);
const neckTurn = (along, { neck = 0, bend = 0 }) => neck * (0.62 + 0.76 * along) + bend * along;

function neckJoints(pose) {
  const joints = [{ x: 0, y: 0, turn: neckTurn(0, pose) }];
  const count = slicesFor(neckTurn(1, pose) - neckTurn(0, pose), NECK_SLICES);
  const length = NECK_LENGTH / count;
  for (let i = 0; i < count; i += 1) {
    const { x, y } = joints[i];
    const turn = neckTurn((i + 0.5) / count, pose);
    joints.push({ x: x + Math.sin(turn) * length, y: y - Math.cos(turn) * length, turn });
  }
  return joints;
}

function onNeck(ctx, joints, height, work) {
  const length = NECK_LENGTH / (joints.length - 1);
  const slice = Math.floor(height / length);
  ctx.save();
  ctx.translate(joints[slice].x, joints[slice].y);
  ctx.rotate(joints[slice + 1].turn);
  ctx.translate(0, slice * length);
  work();
  ctx.restore();
}

function drawNeck(ctx, sprite, joints) {
  const count = joints.length - 1;
  const length = NECK_LENGTH / count;
  joints.slice(1).forEach(({ turn }, i) => {
    const foot = joints[i];
    const bottom = -i * length;
    ctx.save();
    ctx.translate(foot.x, foot.y);
    ctx.rotate(turn);
    ctx.translate(0, -bottom);
    drawSlice(ctx, sprite, 'y', i === count - 1 ? -Infinity : bottom - length - SEAM, i ? bottom + SEAM : Infinity);
    ctx.restore();
  });
}

export function drawNeckAndHead(ctx, sprites, pose, wear = {}) {
  const joints = neckJoints(pose);
  drawNeck(ctx, sprites.neck.over, joints);
  if (wear.neck) onNeck(ctx, joints, 24, () => wear.neck(ctx, sprites, pose));
  const top = joints.at(-1);
  ctx.save();
  ctx.translate(top.x, top.y);
  ctx.rotate(top.turn);
  ctx.translate(HEAD_SEAT.x, 0);
  ctx.rotate((pose.neck ?? 0) + (pose.head ?? 0) - top.turn);
  drawHead(ctx, sprites, pose, wear);
  wear.face?.(ctx, sprites, pose);
  wear.hat?.(ctx, sprites, pose);
  ctx.restore();
}

export const neckUnderlay = (ctx, sprites, pose = {}) => drawNeck(ctx, sprites.neck.under, neckJoints(pose));

function spine(x, { arch = 0, stretch = 1 }) {
  const along = x / BODY_REACH;
  return { x: x * stretch, y: arch * (along * along - 0.5), turn: Math.atan((2 * arch * along) / BODY_REACH) };
}

function onSpine({ x, y }, pose) {
  const bone = spine(x, pose);
  const height = y / (pose.stretch ?? 1);
  return { x: bone.x - Math.sin(bone.turn) * height, y: bone.y + Math.cos(bone.turn) * height, turn: bone.turn };
}

function drawBody(ctx, sprite, pose) {
  const { stretch = 1, arch = 0 } = pose;
  const count = slicesFor((4 * arch) / BODY_REACH, BODY_SLICES);
  const width = sprite.w / count;
  for (let i = 0; i < count; i += 1) {
    const middle = sprite.x + (i + 0.5) * width;
    const bone = spine(middle, pose);
    ctx.save();
    ctx.translate(bone.x, bone.y);
    ctx.rotate(bone.turn);
    ctx.scale(stretch, 1 / stretch);
    ctx.translate(-middle, 0);
    drawSlice(ctx, sprite, 'x', middle - width / 2 - SEAM / 2, middle + width / 2 + SEAM / 2);
    ctx.restore();
  }
}

function solveLeg(hip, ankle, bend) {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const reach = clamp(Math.hypot(dx, dy), 8, THIGH + SHIN - 0.05);
  const heading = Math.atan2(dx, dy);
  const thighTurn = Math.acos(clamp((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach), -1, 1));
  const upper = heading + thighTurn * bend;
  const knee = { x: hip.x + Math.sin(upper) * THIGH, y: hip.y + Math.cos(upper) * THIGH };
  const lower = Math.atan2(hip.x + Math.sin(heading) * reach - knee.x, hip.y + Math.cos(heading) * reach - knee.y);
  return { upper, knee, lower, ankle: { x: knee.x + Math.sin(lower) * SHIN, y: knee.y + Math.cos(lower) * SHIN } };
}

function plantLeg(hip, foot, height, bend) {
  const airborne = clamp(height / 12);
  const pivot = TOE * (1 - airborne);
  const ankleFor = (turn) => ({
    x: foot.x + pivot - Math.cos(turn) * pivot + Math.sin(turn) * HOOF,
    y: foot.y - Math.sin(turn) * pivot - Math.cos(turn) * HOOF,
  });
  const roll = foot.roll ?? 0;
  const guess = solveLeg(hip, ankleFor(roll), bend);
  const hoof = -guess.lower * airborne + roll;
  return { ...solveLeg(hip, ankleFor(hoof), bend), hoof };
}

function limb(hip, knee, ankle) {
  const start = { x: mix(hip.x, knee.x, 0.45), y: mix(hip.y, knee.y, 0.45) };
  const pull = (axis) => knee[axis] + (knee[axis] - (start[axis] + ankle[axis]) / 2) * 0.55;
  const control = { x: pull('x'), y: pull('y') };
  return (t) => {
    const at = (axis) => (1 - t) ** 2 * start[axis] + 2 * t * (1 - t) * control[axis] + t * t * ankle[axis];
    const slope = (axis) => 2 * (1 - t) * (control[axis] - start[axis]) + 2 * t * (ankle[axis] - control[axis]);
    const dx = slope('x');
    const dy = slope('y');
    const size = Math.hypot(dx, dy) || 1;
    return { x: at('x'), y: at('y'), across: { x: dy / size, y: -dx / size } };
  };
}

const LIMB_WIDTHS = [6, 5.6, 5, 4.4, 4, 3.8];
const FOOT = new Path2D('M4 -4 C6 1.4 8.8 3.8 8.8 6.6 L-4.4 6.6 C-4.3 3 -4.2 0 -4 -4 Z');
const HOOF_TIP = new Path2D('M-4.4 3.4 L-4.4 7 L9.2 7 C9 4.4 7 3.4 4.8 2.6 Z');

function drawShin(ctx, { wool, mark, line, halo, dark }, hip, { knee, ankle, hoof }) {
  const at = limb(hip, knee, ankle);
  const last = LIMB_WIDTHS.length - 1;
  const edge = (side) => LIMB_WIDTHS.map((width, i) => {
    const { x, y, across } = at(i / last);
    return { x: x + across.x * width * side, y: y + across.y * width * side };
  });
  const outline = new Path2D();
  const trace = (points) => points.slice(1).forEach((point, i) => {
    const from = points[i];
    outline.quadraticCurveTo(from.x, from.y, (from.x + point.x) / 2, (from.y + point.y) / 2);
  });
  const front = edge(1);
  const back = edge(-1).reverse();
  outline.moveTo(front[0].x, front[0].y);
  trace(front);
  outline.lineTo(front[last].x, front[last].y);
  outline.lineTo(back[0].x, back[0].y);
  trace(back);
  outline.lineTo(back[last].x, back[last].y);
  outline.closePath();
  outline.addPath(FOOT, new DOMMatrix([Math.cos(hoof), Math.sin(hoof), -Math.sin(hoof), Math.cos(hoof), ankle.x, ankle.y]));
  const contour = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(outline);
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (dark) contour(halo, 3.6);
  contour(line, dark ? 1 : 2.4);
  ctx.fillStyle = wool;
  ctx.fill(outline);
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.rotate(hoof);
  ctx.fillStyle = dark ? halo : line;
  ctx.fill(HOOF_TIP);
  ctx.restore();
  ctx.strokeStyle = mark;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    const { x, y, across } = at(0.4 + i * 0.066);
    const inner = 1 - (i % 3);
    ctx.moveTo(x + across.x * 4, y + across.y * 4);
    ctx.lineTo(x + across.x * inner - across.y * 1.2, y + across.y * inner + across.x * 1.2);
  }
  ctx.stroke();
}

function drawLeg(ctx, sprites, { hip, leg, kind }, layer) {
  const thigh = kind === 'front' ? sprites.thighFront : sprites.thighHind;
  if (layer !== 'over') drawShin(ctx, sprites.tones, hip, leg);
  if (layer === 'shin') return;
  ctx.save();
  ctx.translate(hip.x, hip.y);
  ctx.rotate(-leg.upper);
  if (layer !== 'over') place(ctx, thigh.under);
  if (layer !== 'under') place(ctx, thigh.over);
  ctx.restore();
}

const LEGS = [
  { kind: 'front', far: true }, { kind: 'hind', far: true },
  { kind: 'front', far: false }, { kind: 'hind', far: false },
];
const fromCenter = ({ x, y }) => ({ x: x - BODY_CENTER.x, y: y - BODY_CENTER.y });

export function drawAlpaca(ctx, sprites, pose, wear = {}) {
  const { lift = 0, tilt = 0, spin = 0, tail = 0, shift = 0, glance = 1, feet, folded = 0 } = pose;
  const inBody = (work) => {
    ctx.save();
    ctx.translate(BODY_CENTER.x + shift, BODY_CENTER.y);
    ctx.rotate(tilt);
    work();
    ctx.restore();
  };
  const attach = (joint, turn, work) => {
    const seat = onSpine(fromCenter(joint), pose);
    ctx.save();
    ctx.translate(seat.x, seat.y);
    ctx.rotate(seat.turn * 0.6 + turn);
    work();
    ctx.restore();
  };
  const legs = LEGS.map(({ kind, far }, index) => {
    const seat = onSpine(fromCenter({ x: HIPS[kind].x + (far ? 6 : -1), y: HIPS[kind].y }), pose);
    const hip = {
      x: BODY_CENTER.x + shift + seat.x * Math.cos(tilt) - seat.y * Math.sin(tilt),
      y: BODY_CENTER.y + seat.x * Math.sin(tilt) + seat.y * Math.cos(tilt),
    };
    const bend = kind === 'front' && !(wear.held && index === 2) ? 1 : -1;
    const foot = feet[index];
    return { hip, kind, leg: plantLeg(hip, { ...foot, y: foot.y - lift }, -foot.y, bend) };
  });
  const leg = (index, layer) => drawLeg(ctx, sprites, legs[index], layer);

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
  inBody(() => attach({ x: -43, y: -84 }, 0.25 + tail, () => {
    place(ctx, sprites.tail.under);
    place(ctx, sprites.tail.over);
  }));
  if (folded < 0.72) {
    leg(2, 'under');
    leg(3, 'under');
  }
  inBody(() => {
    drawBody(ctx, sprites.body.under, pose);
    attach(NECK_BASE, 0, () => {
      ctx.scale(glance, 1);
      neckUnderlay(ctx, sprites, pose);
    });
    drawBody(ctx, sprites.body.over, pose);
  });
  if (folded < 0.72) {
    leg(2, 'over');
    leg(3, 'over');
  }
  inBody(() => {
    if (wear.back) {
      const saddle = spine(-3, pose);
      ctx.save();
      ctx.translate(0, saddle.y);
      ctx.scale(pose.stretch ?? 1, 1 / (pose.stretch ?? 1));
      wear.back(ctx, sprites, pose);
      ctx.restore();
    }
    attach(NECK_BASE, 0, () => {
      ctx.scale(glance, 1);
      drawNeckAndHead(ctx, sprites, pose, wear);
    });
  });
  if (wear.held) {
    wear.held(ctx, sprites, pose);
    leg(2, 'shin');
  }
  ctx.restore();
}

export const STANDING = [{ x: 31, y: 0 }, { x: -20, y: 0 }, { x: 23, y: 0 }, { x: -31, y: 0 }];
export const ALPACA_HEIGHT = 178;
