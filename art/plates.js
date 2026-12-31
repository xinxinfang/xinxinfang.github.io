import { alpacaSprites, drawNeckAndHead, neckUnderlay } from '../js/alpaca.js';
import { PALETTE, mix, random } from '../js/ink.js';
import { OUTFITS, PROPS } from '../js/outfits.js';
import { washShape, watercolor } from './watercolor.js';

const SIZE = 1200;
const MIDDLE = SIZE / 2;
const { ink, blush, butter, aqua, lilac, apricot, sage } = PALETTE;
const GLAZE = '#f8f3e6';

function porcelain(pen, { washes, seed }) {
  const { wash, dry } = watercolor({ width: SIZE, height: SIZE, paper: GLAZE, seed });
  washes.forEach((one) => wash(one));
  pen.save();
  disc(pen, 560);
  pen.clip();
  pen.drawImage(dry(), 0, 0, SIZE, SIZE);
  pen.restore();
}

function disc(pen, radius) {
  pen.beginPath();
  pen.arc(MIDDLE, MIDDLE, radius, 0, Math.PI * 2);
}

function ring(pen, radius, weight) {
  disc(pen, radius);
  pen.strokeStyle = ink;
  pen.lineWidth = weight;
  pen.stroke();
}

const annulus = (outer, inner) => washShape(SIZE, SIZE, (pen) => {
  pen.arc(MIDDLE, MIDDLE, outer, 0, Math.PI * 2);
  pen.arc(MIDDLE, MIDDLE, inner, 0, Math.PI * 2, true);
  pen.fill();
});

function rimFrame(pen) {
  ring(pen, 557, 7);
  ring(pen, 536, 2.4);
  ring(pen, 408, 2.4);
  ring(pen, 394, 7);
}

function around(pen, count, radius, draw) {
  for (let i = 0; i < count; i += 1) {
    pen.save();
    pen.translate(MIDDLE, MIDDLE);
    pen.rotate((i / count) * Math.PI * 2);
    pen.translate(0, -radius);
    draw(i);
    pen.restore();
  }
}

function bust(pen, { x, y, scale, sprites, wear, pose = {} }) {
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  neckUnderlay(pen, sprites);
  drawNeckAndHead(pen, sprites, pose, wear);
  pen.restore();
}

function checkers(pen, { squares, rows }) {
  const step = (Math.PI * 2) / squares;
  pen.fillStyle = ink;
  rows.forEach(([outer, inner], row) => {
    for (let i = 0; i < squares; i += 1) {
      if ((i + row) % 2) continue;
      pen.beginPath();
      pen.arc(MIDDLE, MIDDLE, outer, i * step, (i + 1) * step);
      pen.arc(MIDDLE, MIDDLE, inner, (i + 1) * step, i * step, true);
      pen.closePath();
      pen.fill();
    }
  });
}

export function drawChessPlate(canvas) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  porcelain(pen, {
    seed: 4,
    washes: [
      { mask: annulus(545, 400), blur: 16, wander: 16, tint: { colors: [aqua, lilac, blush], hue: (x, y, bloom) => x / SIZE + bloom, amount: (x, y, bloom, back) => 0.66 + back } },
      { mask: annulus(380, 0), blur: 50, wander: 50, tint: { colors: [butter, apricot, blush], hue: (x, y, bloom) => y / SIZE - 0.2 + bloom, amount: (x, y, bloom, back) => 0.44 + back * 1.2 } },
    ],
  });
  rimFrame(pen);
  checkers(pen, { squares: 44, rows: [[522, 472], [472, 422]] });
  chessGround(pen);
  const sprites = alpacaSprites({ fleece: 'cream', seed: 12, resolution: 13, grain: 1.7 });
  bust(pen, { x: MIDDLE - 14, y: 724, scale: 4.5, sprites, pose: { ear: 0.1 } });
  pedestal(pen, MIDDLE - 10, 900);
}

function chessGround(pen) {
  pen.save();
  disc(pen, 392);
  pen.clip();
  const horizon = 760;
  const rows = [760, 790, 828, 876, 936, 1012];
  const lane = (n, y) => MIDDLE + n * mix(62, 150, (y - horizon) / 250);
  for (let r = 0; r < rows.length - 1; r += 1) {
    for (let c = -7; c < 7; c += 1) {
      if ((r + c) % 2) continue;
      pen.beginPath();
      pen.moveTo(lane(c, rows[r]), rows[r]);
      pen.lineTo(lane(c + 1, rows[r]), rows[r]);
      pen.lineTo(lane(c + 1, rows[r + 1]), rows[r + 1]);
      pen.lineTo(lane(c, rows[r + 1]), rows[r + 1]);
      pen.closePath();
      pen.fillStyle = ink;
      pen.fill();
    }
  }
  pen.fillRect(0, horizon - 3, SIZE, 3);
  pen.restore();
}

function pedestal(pen, x, base) {
  const tier = (y, half, tall, round) => {
    pen.beginPath();
    pen.roundRect(x - half, y - tall, half * 2, tall, round);
    pen.fillStyle = GLAZE;
    pen.strokeStyle = ink;
    pen.lineWidth = 7;
    pen.stroke();
    pen.fill();
    pen.save();
    pen.clip();
    pen.lineWidth = 2.6;
    for (let i = 0; i < half * 0.21; i += 1) {
      const t = i / (half * 0.21);
      const px = mix(x + half * 0.12, x + half, Math.sqrt(t));
      pen.beginPath();
      pen.moveTo(px, y - tall + 4);
      pen.lineTo(px, y - 4);
      pen.stroke();
    }
    pen.restore();
  };
  tier(base - 116, 104, 30, 15);
  pen.beginPath();
  pen.moveTo(x - 84, base - 118);
  pen.quadraticCurveTo(x - 88, base - 70, x - 132, base - 44);
  pen.lineTo(x + 132, base - 44);
  pen.quadraticCurveTo(x + 88, base - 70, x + 84, base - 118);
  pen.closePath();
  pen.fillStyle = GLAZE;
  pen.lineWidth = 7;
  pen.strokeStyle = ink;
  pen.stroke();
  pen.fill();
  pen.lineWidth = 2.6;
  for (let i = 0; i < 17; i += 1) {
    const t = i / 16;
    pen.beginPath();
    pen.moveTo(x + mix(16, 82, t), base - 114);
    pen.quadraticCurveTo(x + mix(16, 86, t), base - 72, x + mix(20, 126, t), base - 47);
    pen.stroke();
  }
  tier(base, 152, 48, 20);
}

const SUITS = {
  spade: 'M0 -20 C10 -8 20 -2 18 8 C16 16 6 16 2 9 C2 15 4 19 8 21 L-8 21 C-4 19 -2 15 -2 9 C-6 16 -16 16 -18 8 C-20 -2 -10 -8 0 -20 Z',
  heart: 'M0 20 C-8 9 -20 2 -19 -8 C-18 -18 -5 -19 0 -8 C5 -19 18 -18 19 -8 C20 2 8 9 0 20 Z',
  diamond: 'M0 -21 C5 -11 10 -5 16 0 C10 5 5 11 0 21 C-5 11 -10 5 -16 0 C-10 -5 -5 -11 0 -21 Z',
  club: 'M-2 5 C-5 13 -18 13 -19 3 C-19 -4 -12 -7 -7 -5 C-13 -12 -8 -21 0 -21 C8 -21 13 -12 7 -5 C12 -7 19 -4 19 3 C18 13 5 13 2 5 C2 13 4 18 8 21 L-8 21 C-4 18 -2 13 -2 5 Z',
};

export function drawPokerPlate(canvas) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  porcelain(pen, {
    seed: 15,
    washes: [
      { mask: annulus(380, 0), blur: 50, wander: 50, tint: { colors: [sage, aqua, lilac], hue: (x, y, bloom) => y / SIZE - 0.1 + bloom, amount: (x, y, bloom, back) => 0.5 + back * 1.2 } },
    ],
  });
  pen.beginPath();
  pen.arc(MIDDLE, MIDDLE, 530, 0, Math.PI * 2);
  pen.arc(MIDDLE, MIDDLE, 414, 0, Math.PI * 2, true);
  pen.fillStyle = ink;
  pen.fill();
  rimFrame(pen);
  const order = Object.values(SUITS);
  const tints = [GLAZE, blush, butter, aqua];
  around(pen, 24, 472, (i) => {
    pen.scale(1.55, 1.55);
    pen.fillStyle = tints[i % 4];
    pen.fill(new Path2D(order[i % 4]));
  });
  around(pen, 24, 472, () => {
    pen.rotate(Math.PI / 24);
    pen.fillStyle = GLAZE;
    [-26, 0, 26].forEach((y) => {
      pen.beginPath();
      pen.arc(62, y + 4, y ? 3.4 : 5.4, 0, Math.PI * 2);
      pen.fill();
    });
  });
  card(pen, { x: MIDDLE + 92, y: MIDDLE + 4, turn: 0.26, suit: 'heart', tint: blush, plain: true });
  card(pen, { x: MIDDLE - 52, y: MIDDLE + 2, turn: -0.09, suit: 'spade', tint: ink });
}

function card(pen, { x, y, turn, suit, tint, plain = false }) {
  const w = 372;
  const h = 540;
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.beginPath();
  pen.roundRect(-w / 2, -h / 2, w, h, 30);
  pen.fillStyle = GLAZE;
  pen.strokeStyle = ink;
  pen.lineWidth = 7;
  pen.stroke();
  pen.fill();
  const corner = () => {
    pen.fillStyle = ink;
    pen.font = '500 74px "Newsreader", Georgia, serif';
    pen.textAlign = 'center';
    pen.fillText(plain ? 'K' : 'A', -w / 2 + 42, -h / 2 + 72);
    pen.save();
    pen.translate(-w / 2 + 42, -h / 2 + 108);
    pen.scale(1.15, 1.15);
    pen.fillStyle = plain ? tint : ink;
    pen.fill(new Path2D(SUITS[suit]));
    pen.strokeStyle = ink;
    pen.lineWidth = 2.6;
    pen.stroke(new Path2D(SUITS[suit]));
    pen.restore();
  };
  corner();
  pen.rotate(Math.PI);
  corner();
  pen.rotate(Math.PI);
  if (!plain) courtPortrait(pen);
  pen.restore();
}

function courtPortrait(pen) {
  const half = { w: 118, h: 214 };
  const box = new Path2D();
  box.rect(-half.w, -half.h, half.w * 2, half.h * 2);
  pen.save();
  pen.clip(box);
  const figure = (sprites, tint, seed) => {
    pen.save();
    pen.beginPath();
    pen.moveTo(-half.w, -half.h);
    pen.lineTo(half.w, -half.h);
    pen.lineTo(half.w, -46);
    pen.lineTo(-half.w, 46);
    pen.closePath();
    pen.clip();
    pen.fillStyle = tint;
    pen.fillRect(-half.w, -half.h, half.w * 2, half.h * 2);
    const rand = random(seed);
    pen.strokeStyle = GLAZE;
    pen.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const px = rand.between(-half.w, half.w);
      const py = rand.between(-half.h, 0);
      pen.beginPath();
      pen.moveTo(px - 5, py);
      pen.lineTo(px + 5, py);
      pen.moveTo(px, py - 5);
      pen.lineTo(px, py + 5);
      pen.stroke();
    }
    bust(pen, { x: -26, y: 24, scale: 2.12, sprites, wear: PROPS.crown });
    pen.restore();
  };
  const first = alpacaSprites({ fleece: 'cream', seed: 21, resolution: 7, grain: 1.35 });
  const second = alpacaSprites({ fleece: 'fawn', seed: 22, resolution: 7, grain: 1.35 });
  figure(first, blush, 3);
  pen.rotate(Math.PI);
  figure(second, aqua, 4);
  pen.rotate(Math.PI);
  pen.strokeStyle = GLAZE;
  pen.lineWidth = 17;
  pen.beginPath();
  pen.moveTo(half.w + 10, -50);
  pen.lineTo(-half.w - 10, 50);
  pen.stroke();
  pen.restore();
  pen.strokeStyle = ink;
  pen.lineWidth = 4;
  [-9, 9].forEach((offset) => {
    pen.beginPath();
    pen.moveTo(half.w, -46 + offset);
    pen.lineTo(-half.w, 46 + offset);
    pen.stroke();
  });
  pen.lineWidth = 4;
  pen.stroke(box);
}

const inked = (pen, shape, fill, weight = 7) => {
  pen.strokeStyle = ink;
  pen.lineWidth = weight;
  pen.stroke(shape);
  pen.fillStyle = fill;
  pen.fill(shape);
};

const letters = (size) => `italic 500 ${size}px "STIX Two Text", "Newsreader", Georgia, serif`;

const CLAIMS = {
  scholar: { x: 600, y: 377, r: 146, tint: blush, needs: ['sum', 'limit'] },
  sum: { x: 462, y: 646, r: 60, sign: 'Σ', size: 74, tint: aqua, needs: ['least', 'near'] },
  limit: { x: 738, y: 646, r: 60, sign: 'lim', size: 50, tint: aqua, needs: ['near', 'line'] },
  least: { x: 424, y: 838, r: 50, sign: 'sup', size: 40, tint: butter, needs: [], square: true },
  near: { x: 600, y: 872, r: 50, sign: 'ε', size: 70, tint: butter, needs: [], square: true },
  line: { x: 776, y: 838, r: 50, sign: 'ℝ', size: 62, tint: lilac, needs: [], square: true },
};
const BYSTANDERS = {
  high: { x: 846, y: 440, r: 28 },
  far: { x: 898, y: 560, r: 32 },
};

function claimShape({ x, y, r, square }, grow = 0) {
  const shape = new Path2D();
  if (square) shape.roundRect(x - r - grow, y - r - grow, (r + grow) * 2, (r + grow) * 2, 20 + grow);
  else shape.arc(x, y, r + grow, 0, Math.PI * 2);
  return shape;
}

function edgeOf({ r, square }, dx, dy) {
  return square ? Math.min(r / Math.max(Math.abs(dx), Math.abs(dy)), r * 1.26) : r;
}

function thread(pen, from, to) {
  const span = Math.hypot(to.x - from.x, to.y - from.y);
  const [dx, dy] = [(to.x - from.x) / span, (to.y - from.y) / span];
  const leave = edgeOf(from, dx, dy);
  const reach = span - edgeOf(to, dx, dy) - 9;
  const start = [from.x + dx * leave, from.y + dy * leave];
  const end = [from.x + dx * reach, from.y + dy * reach];
  const bow = Math.sign(dx) * -0.12 * (reach - leave);
  const bend = [(start[0] + end[0]) / 2 - dy * bow, (start[1] + end[1]) / 2 + dx * bow];
  const turn = Math.atan2(end[1] - bend[1], end[0] - bend[0]);
  const neck = [end[0] - Math.cos(turn) * 20, end[1] - Math.sin(turn) * 20];
  [[GLAZE, 19], [ink, 7]].forEach(([tint, weight]) => {
    pen.beginPath();
    pen.moveTo(...start);
    pen.quadraticCurveTo(...bend, ...neck);
    pen.strokeStyle = tint;
    pen.lineWidth = weight;
    pen.stroke();
  });
  const head = new Path2D('M0 0 Q-20 -6 -34 -18 Q-25 0 -34 18 Q-20 6 0 0 Z');
  pen.save();
  pen.translate(...end);
  pen.rotate(turn);
  pen.strokeStyle = GLAZE;
  pen.lineWidth = 11;
  pen.lineJoin = 'round';
  pen.stroke(head);
  pen.fillStyle = ink;
  pen.fill(head);
  pen.restore();
}

function claim(pen, one) {
  inked(pen, claimShape(one), one.tint);
  pen.save();
  pen.clip(claimShape(one));
  pen.strokeStyle = ink;
  pen.lineWidth = 2.6;
  for (let i = 0; i < 5; i += 1) {
    const x = one.x + one.r * mix(one.square ? 0.8 : 0.68, 0.95, Math.sqrt(i / 4));
    pen.beginPath();
    pen.moveTo(x, one.y - one.r);
    pen.quadraticCurveTo(x + 5, one.y, x, one.y + one.r);
    pen.stroke();
  }
  pen.restore();
  inked(pen, claimShape(one, -12), GLAZE, 2.6);
  pen.fillStyle = ink;
  pen.font = letters(one.size);
  pen.textAlign = 'center';
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(one.sign);
  pen.fillText(one.sign, one.x, one.y + (up - down) / 2);
}

function bystander(pen, one, target) {
  pen.setLineDash([3, 12]);
  pen.lineCap = 'round';
  pen.strokeStyle = ink;
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(one.x, one.y);
  pen.lineTo(target.x, target.y);
  pen.stroke();
  pen.setLineDash([]);
  inked(pen, claimShape(one), GLAZE, 4);
}

function lattice(pen, { count, outer, inner, dots, weight }) {
  const step = (Math.PI * 2) / count;
  const at = (i) => {
    const radius = i % 2 ? inner : outer;
    return [MIDDLE + Math.sin(i * step) * radius, MIDDLE - Math.cos(i * step) * radius];
  };
  pen.strokeStyle = ink;
  pen.lineWidth = weight;
  for (let i = 0; i < count; i += 1) {
    [1, 2].forEach((reach) => {
      pen.beginPath();
      pen.moveTo(...at(i));
      pen.lineTo(...at(i + reach));
      pen.stroke();
    });
  }
  const tints = [blush, butter, aqua, GLAZE];
  for (let i = 0; i < count; i += 1) {
    const shape = new Path2D();
    shape.arc(...at(i), dots, 0, Math.PI * 2);
    inked(pen, shape, i % 2 ? ink : tints[(i / 2) % 4], weight);
  }
}

export function drawTexgraphPlate(canvas) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  porcelain(pen, {
    seed: 27,
    washes: [
      { mask: annulus(545, 400), blur: 16, wander: 16, tint: { colors: [lilac, aqua, sage], hue: (x, y, bloom) => y / SIZE + bloom, amount: (x, y, bloom, back) => 0.62 + back } },
      { mask: annulus(380, 0), blur: 50, wander: 50, tint: { colors: [blush, apricot, butter], hue: (x, y, bloom) => y / SIZE - 0.1 + bloom, amount: (x, y, bloom, back) => 0.42 + back * 1.2 } },
    ],
  });
  rimFrame(pen);
  lattice(pen, { count: 40, outer: 502, inner: 442, dots: 13, weight: 5 });
  bystander(pen, BYSTANDERS.high, CLAIMS.scholar);
  bystander(pen, BYSTANDERS.far, CLAIMS.limit);
  Object.values(CLAIMS).forEach((one) => one.needs.forEach((name) => thread(pen, CLAIMS[name], one)));
  const { scholar, ...rest } = CLAIMS;
  Object.values(rest).forEach((one) => claim(pen, one));
  portrait(pen, scholar);
}

function spectacles(ctx) {
  const lens = (x, y, wide, tall) => {
    ctx.beginPath();
    ctx.ellipse(x, y, wide, tall, 0.06, 0, Math.PI * 2);
    ctx.strokeStyle = GLAZE;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  ctx.stroke(new Path2D('M6.4 -11 C2 -12.4 -2 -13 -6.4 -12.6 M18.8 -11.4 C19.6 -12.6 20.6 -12.8 21.4 -12'));
  lens(23.2, -10.4, 2.6, 4.6);
  lens(12.8, -10.4, 6.4, 6.2);
}

function portrait(pen, one) {
  inked(pen, claimShape(one), one.tint);
  const frame = claimShape(one, -15);
  inked(pen, frame, aqua, 4);
  pen.save();
  pen.clip(frame);
  const rand = random(8);
  pen.strokeStyle = GLAZE;
  pen.lineWidth = 2.4;
  for (let i = 0; i < 30; i += 1) {
    const x = one.x + rand.between(-one.r, one.r);
    const y = one.y + rand.between(-one.r, one.r);
    pen.beginPath();
    pen.moveTo(x - 5, y);
    pen.lineTo(x + 5, y);
    pen.moveTo(x, y - 5);
    pen.lineTo(x, y + 5);
    pen.stroke();
  }
  const sprites = alpacaSprites({ fleece: 'cream', seed: 12, resolution: 9, grain: 1.4 });
  bust(pen, { x: one.x - 30, y: one.y + 184, scale: 3, sprites, wear: { face: spectacles } });
  pen.restore();
  pen.strokeStyle = ink;
  pen.lineWidth = 4;
  pen.stroke(frame);
}

function sheet(pen, { x, y, turn, tint = GLAZE, w = 292, h = 400 }, draw) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  const fold = 54;
  const page = new Path2D();
  page.moveTo(-w / 2 + 14, -h / 2);
  page.lineTo(w / 2 - fold, -h / 2);
  page.lineTo(w / 2, -h / 2 + fold);
  page.lineTo(w / 2, h / 2);
  page.lineTo(-w / 2, h / 2);
  page.lineTo(-w / 2, -h / 2 + 14);
  page.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 14, -h / 2);
  inked(pen, page, tint);
  const corner = new Path2D();
  corner.moveTo(w / 2 - fold, -h / 2);
  corner.quadraticCurveTo(w / 2 - fold + 8, -h / 2 + fold - 14, w / 2 - fold - 4, -h / 2 + fold + 4);
  corner.quadraticCurveTo(w / 2 - 16, -h / 2 + fold - 8, w / 2, -h / 2 + fold);
  corner.closePath();
  inked(pen, corner, GLAZE, 5);
  draw(-w / 2, -h / 2, w);
  pen.restore();
}

function rules(pen, x, y, widths, gap = 26) {
  pen.strokeStyle = ink;
  pen.lineWidth = 4;
  pen.lineCap = 'round';
  widths.forEach((wide, i) => {
    pen.beginPath();
    pen.moveTo(x, y + i * gap);
    pen.lineTo(x + wide, y + i * gap);
    pen.stroke();
  });
}

function lecture(pen, left, top, w) {
  const screen = new Path2D();
  screen.roundRect(left + 32, top + 70, w - 64, 128, 12);
  inked(pen, screen, aqua, 5);
  const play = new Path2D(`M ${left + w - 104} ${top + 104} L ${left + w - 56} ${top + 134} L ${left + w - 104} ${top + 164} Z`);
  pen.lineJoin = 'round';
  inked(pen, play, GLAZE, 5);
  rules(pen, left + 34, top + 226, [170, 214]);
}

function homework(pen, left, top) {
  [0, 1, 2].forEach((i) => {
    const y = top + 82 + i * 56;
    const box = new Path2D();
    box.roundRect(left + 34, y - 17, 34, 34, 6);
    inked(pen, box, i < 2 ? butter : GLAZE, 4.5);
    rules(pen, left + 90, y, [i === 1 ? 118 : 150]);
    if (i === 2) return;
    pen.beginPath();
    pen.moveTo(left + 41, y - 2);
    pen.lineTo(left + 50, y + 9);
    pen.quadraticCurveTo(left + 60, y - 14, left + 78, y - 26);
    pen.lineWidth = 6;
    pen.stroke();
  });
}

function folder(pen) {
  const { x, y, w, h } = { x: MIDDLE - 256, y: 640, w: 512, h: 244 };
  const front = new Path2D();
  front.moveTo(x, y + 26);
  front.quadraticCurveTo(x, y, x + 26, y);
  front.lineTo(x + 176, y);
  front.quadraticCurveTo(x + 196, y, x + 206, y + 18);
  front.quadraticCurveTo(x + 216, y + 38, x + 238, y + 38);
  front.lineTo(x + w - 24, y + 38);
  front.quadraticCurveTo(x + w, y + 38, x + w - 2, y + 64);
  front.lineTo(x + w - 22, y + h - 24);
  front.quadraticCurveTo(x + w - 24, y + h, x + w - 48, y + h);
  front.lineTo(x + 48, y + h);
  front.quadraticCurveTo(x + 24, y + h, x + 22, y + h - 24);
  front.closePath();
  inked(pen, front, apricot);
  pen.save();
  pen.clip(front);
  pen.strokeStyle = ink;
  pen.lineWidth = 2.6;
  for (let i = 0; i < 20; i += 1) {
    const px = x + w * mix(0.8, 1, Math.sqrt(i / 19));
    pen.beginPath();
    pen.moveTo(px, y + 30);
    pen.lineTo(px - 20, y + h);
    pen.stroke();
  }
  pen.restore();
  return { x, y, w, h };
}

function cord(pen, { x, y, w, h }) {
  const along = new Path2D(`M ${x + 12} ${y + 138} C ${x + 150} ${y + 154} ${x + w - 150} ${y + 154} ${x + w - 12} ${y + 138}`);
  const down = new Path2D(`M ${MIDDLE} ${y + 41} C ${MIDDLE - 5} ${y + 90} ${MIDDLE + 5} ${y + 190} ${MIDDLE} ${y + h - 3}`);
  const tails = [
    `M ${MIDDLE} ${y + 150} C ${MIDDLE - 24} ${y + 180} ${MIDDLE - 40} ${y + 196} ${MIDDLE - 66} ${y + 218}`,
    `M ${MIDDLE} ${y + 150} C ${MIDDLE + 22} ${y + 184} ${MIDDLE + 44} ${y + 194} ${MIDDLE + 60} ${y + 222}`,
  ].map((path) => new Path2D(path));
  const loops = [
    `M ${MIDDLE} ${y + 150} C ${MIDDLE - 40} ${y + 84} ${MIDDLE - 118} ${y + 82} ${MIDDLE - 112} ${y + 130} C ${MIDDLE - 108} ${y + 170} ${MIDDLE - 44} ${y + 166} ${MIDDLE} ${y + 150} Z`,
    `M ${MIDDLE} ${y + 150} C ${MIDDLE + 40} ${y + 84} ${MIDDLE + 118} ${y + 82} ${MIDDLE + 112} ${y + 130} C ${MIDDLE + 108} ${y + 170} ${MIDDLE + 44} ${y + 166} ${MIDDLE} ${y + 150} Z`,
  ].map((path) => new Path2D(path));
  [[ink, 21], [blush, 10]].forEach(([tint, weight]) => {
    pen.strokeStyle = tint;
    pen.lineWidth = weight;
    pen.lineCap = 'butt';
    [along, down].forEach((path) => pen.stroke(path));
    pen.lineCap = 'round';
    [...tails, ...loops].forEach((path) => pen.stroke(path));
  });
  const knot = new Path2D();
  knot.roundRect(MIDDLE - 21, y + 130, 42, 40, 15);
  inked(pen, knot, blush, 11);
}

function pencil(pen, tint, size = 1) {
  pen.save();
  pen.scale(size, size);
  const part = (path, fill) => {
    pen.fillStyle = fill;
    pen.fill(new Path2D(path));
  };
  part('M-44 -11 L26 -11 L26 11 L-44 11 Z', tint);
  part('M-60 -11 Q-66 -11 -66 -4 L-66 4 Q-66 11 -60 11 L-52 11 L-52 -11 Z', GLAZE);
  part('M-49 -11 L-47 -11 L-47 11 L-49 11 Z', GLAZE);
  part('M29 -11 L56 -3.4 L56 3.4 L29 11 Z', GLAZE);
  part('M59 -2.6 L67 0 L59 2.6 Z', GLAZE);
  pen.strokeStyle = ink;
  pen.lineWidth = 2.4;
  pen.beginPath();
  pen.moveTo(-44, -3.6);
  pen.lineTo(26, -3.6);
  pen.moveTo(-44, 3.6);
  pen.lineTo(26, 3.6);
  pen.stroke();
  pen.restore();
}

export function drawSyllabundlePlate(canvas) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const pen = canvas.getContext('2d');
  porcelain(pen, {
    seed: 33,
    washes: [
      { mask: annulus(380, 0), blur: 50, wander: 50, tint: { colors: [aqua, sage, butter], hue: (x, y, bloom) => y / SIZE - 0.1 + bloom, amount: (x, y, bloom, back) => 0.48 + back * 1.2 } },
    ],
  });
  pen.fillStyle = ink;
  pen.beginPath();
  pen.arc(MIDDLE, MIDDLE, 530, 0, Math.PI * 2);
  pen.arc(MIDDLE, MIDDLE, 414, 0, Math.PI * 2, true);
  pen.fill();
  rimFrame(pen);
  const tints = [blush, butter, aqua];
  around(pen, 15, 472, (i) => pencil(pen, tints[i % 3], 1.08));
  around(pen, 15, 472, () => {
    pen.rotate(Math.PI / 15);
    pen.fillStyle = GLAZE;
    [-20, 0, 20].forEach((y) => {
      pen.beginPath();
      pen.arc(98 - Math.abs(y) * 0.06, y + 10, y ? 3.4 : 5.4, 0, Math.PI * 2);
      pen.fill();
    });
  });
  sheet(pen, { x: MIDDLE - 166, y: 566, turn: -0.26 }, (left, top) => homework(pen, left, top));
  sheet(pen, { x: MIDDLE + 166, y: 566, turn: 0.26 }, (left, top, w) => lecture(pen, left, top, w));
  const sprites = alpacaSprites({ fleece: 'cream', seed: 12, resolution: 13, grain: 1.7 });
  const butler = OUTFITS.find(({ face }) => face);
  bust(pen, { x: MIDDLE - 30, y: 704, scale: 4.4, sprites, wear: { neck: butler.neck, face: butler.face } });
  cord(pen, folder(pen));
}

const ICON = { size: 256, outer: 592, inner: 436 };

function iconPlate(canvas, { seed, tint, rim, sprites, place, wear }) {
  canvas.width = ICON.size;
  canvas.height = ICON.size;
  const pen = canvas.getContext('2d');
  pen.scale(ICON.size / SIZE, ICON.size / SIZE);
  const { wash, dry } = watercolor({ width: SIZE, height: SIZE, paper: GLAZE, seed });
  wash({ mask: annulus(ICON.inner + 40, 0), blur: 40, wander: 40, tint });
  pen.save();
  disc(pen, ICON.outer);
  pen.clip();
  pen.drawImage(dry(), 0, 0, SIZE, SIZE);
  pen.restore();
  pen.save();
  disc(pen, ICON.inner);
  pen.clip();
  bust(pen, { ...place, sprites, wear });
  pen.restore();
  rim(pen);
}

export function drawPokerIcon(canvas) {
  iconPlate(canvas, {
    seed: 15,
    tint: { colors: [blush, blush, lilac], hue: (x, y, bloom) => y / SIZE - 0.2 + bloom, amount: (x, y, bloom, back) => 0.9 + back },
    sprites: alpacaSprites({ fleece: 'cream', seed: 21, resolution: 9, grain: 0.7 }),
    place: { x: MIDDLE - 70, y: 1040, scale: 7.2 },
    wear: PROPS.crown,
    rim: (pen) => {
      ring(pen, (ICON.outer + ICON.inner) / 2, ICON.outer - ICON.inner);
      const tints = [GLAZE, blush, butter, aqua];
      around(pen, 8, (ICON.outer + ICON.inner) / 2, (i) => {
        pen.scale(2.9, 2.9);
        pen.fillStyle = tints[i % 4];
        pen.fill(new Path2D(Object.values(SUITS)[i % 4]));
      });
    },
  });
}

export function drawChessIcon(canvas) {
  iconPlate(canvas, {
    seed: 4,
    tint: { colors: [butter, apricot, butter], hue: (x, y, bloom) => y / SIZE - 0.2 + bloom, amount: (x, y, bloom, back) => 0.9 + back },
    sprites: alpacaSprites({ fleece: 'cream', seed: 12, resolution: 9, grain: 0.7 }),
    place: { x: MIDDLE - 70, y: 1080, scale: 8.2 },
    rim: (pen) => {
      pen.beginPath();
      pen.arc(MIDDLE, MIDDLE, 560, 0, Math.PI * 2);
      pen.arc(MIDDLE, MIDDLE, ICON.inner, 0, Math.PI * 2, true);
      pen.fillStyle = GLAZE;
      pen.fill();
      checkers(pen, { squares: 20, rows: [[560, 498], [498, ICON.inner]] });
      ring(pen, 573, 38);
      ring(pen, ICON.inner, 20);
    },
  });
}

export function drawTexgraphIcon(canvas) {
  iconPlate(canvas, {
    seed: 27,
    tint: { colors: [aqua, lilac, aqua], hue: (x, y, bloom) => y / SIZE - 0.2 + bloom, amount: (x, y, bloom, back) => 0.9 + back },
    sprites: alpacaSprites({ fleece: 'cream', seed: 12, resolution: 9, grain: 0.7 }),
    place: { x: MIDDLE - 90, y: 1090, scale: 8.2 },
    wear: { face: spectacles },
    rim: (pen) => {
      ring(pen, (ICON.outer + ICON.inner) / 2, ICON.outer - ICON.inner);
      const tints = [GLAZE, blush, butter, aqua];
      pen.strokeStyle = GLAZE;
      pen.lineWidth = 16;
      disc(pen, (ICON.outer + ICON.inner) / 2);
      pen.stroke();
      around(pen, 12, (ICON.outer + ICON.inner) / 2, (i) => {
        const dot = new Path2D();
        dot.arc(0, 0, 38, 0, Math.PI * 2);
        inked(pen, dot, tints[i % 4], 34);
      });
    },
  });
}

export function drawSyllabundleIcon(canvas) {
  const { neck, face } = OUTFITS.find((outfit) => outfit.face);
  iconPlate(canvas, {
    seed: 33,
    tint: { colors: [apricot, butter, apricot], hue: (x, y, bloom) => y / SIZE - 0.2 + bloom, amount: (x, y, bloom, back) => 0.8 + back },
    sprites: alpacaSprites({ fleece: 'cream', seed: 12, resolution: 9, grain: 0.7 }),
    place: { x: MIDDLE - 80, y: 1010, scale: 7.2 },
    wear: { neck, face },
    rim: (pen) => {
      ring(pen, (ICON.outer + ICON.inner) / 2, ICON.outer - ICON.inner);
      const tints = [blush, butter, aqua];
      around(pen, 6, (ICON.outer + ICON.inner) / 2, (i) => pencil(pen, tints[i % 3], 2.9));
    },
  });
}

export function drawMark(canvas) {
  canvas.width = 256;
  canvas.height = 256;
  const pen = canvas.getContext('2d');
  pen.beginPath();
  pen.roundRect(0, 0, 256, 256, 56);
  pen.fillStyle = PALETTE.field;
  pen.fill();
  pen.clip();
  const sprites = alpacaSprites({ fleece: 'cream', seed: 12, resolution: 9, grain: 0.7 });
  bust(pen, { x: 92, y: 300, scale: 2.75, sprites });
}
