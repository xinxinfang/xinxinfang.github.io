import { alpacaSprites, drawNeckAndHead, neckUnderlay } from '../js/alpaca.js';
import { PALETTE, mix, random } from '../js/ink.js';
import { PROPS } from '../js/outfits.js';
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
