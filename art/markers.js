import { NIGHT, PALETTE, clamp, mix, random } from '../js/ink.js';

const { ink, paper, sand, blush, apricot, butter, sage, aqua, lilac } = PALETTE;
const BOX = { width: 170, height: 170, sharpness: 2.5 };
const FOOT = { x: 84, y: 124 };

const blend = (from, to, share) => `#${[1, 3, 5].map((at) => (
  Math.round(mix(parseInt(from.slice(at, at + 2), 16), parseInt(to.slice(at, at + 2), 16), share)).toString(16).padStart(2, '0')
)).join('')}`;

const DAYLIGHT = { ink, stones: [paper, '#e4dbe0', '#cfd3e4', '#ead9bd', '#c4d2d6'], hollow: '#8d9ccf', shade: '#7f8fc9', wood: sand, dyed: (dye) => dye };
const MOONLIGHT = {
  ink: NIGHT.ink, stones: ['#a9a9d3', '#8f95c9', '#7b8bc0', '#9a93bd', '#7f9dbd'], hollow: '#33427c', shade: NIGHT.paper, wood: '#a6a0c2',
  dyed: (dye) => blend(dye, '#3f4a8c', 0.34),
};

const tread = (...bends) => (x) => {
  const next = clamp(bends.findIndex(([at]) => at > x), 1, bends.length - 1);
  const [[from, high], [to, low]] = [bends[next - 1], bends[next]];
  return mix(high, low, clamp((x - from) / (to - from))) + 2;
};
const SUMMIT = (x) => (x > 0 ? x * 1.2 : x * -1.7);

const MARKERS = [
  {
    seed: 12, ground: SUMMIT, middle: 1.5, size: 11, courses: [2, 2, 1, 1], drift: -0.3, chips: 0,
    poles: [{ x: 1, tall: 35, lean: 3, bend: 1.5, cloths: [{ kind: 'swallow', dye: butter, trim: blush, reach: 30, drop: 11, at: 1, sway: 0.4 }, { kind: 'strip', dye: aqua, reach: 24, drop: 4, at: 15, sway: 2.6 }] }],
  },
  {
    seed: 35, ground: tread([-45, 21], [-25, 18], [-16, 5], [0, 0], [9, -4]), middle: 0, size: 12.5, courses: [2, 1, 1, 1], drift: -0.8, chips: 2,
    poles: [{ x: -1, tall: 23, lean: -4, bend: -1.5, cloths: [{ kind: 'strip', dye: blush, reach: 25, drop: 4.4, at: 0, sway: 1.2 }, { kind: 'strip', dye: butter, reach: 17, drop: 3.6, at: 3, sway: 3.4 }, { kind: 'strip', dye: lilac, reach: 21, drop: 3.6, at: 6, sway: 5.1 }] }],
  },
  {
    seed: 71, ground: tread([-50, 26], [-28, 13], [0, 0], [16, -13], [24, -22]), middle: 0, size: 12, courses: [4, 3, 2, 1], drift: 1.4, chips: 3,
    poles: [{ x: -3, tall: 38, lean: 8, bend: 3, cloths: [{ kind: 'woven', dye: aqua, trim: blush, reach: 35, drop: 15, at: 1, sway: 5.4 }] }],
  },
  {
    seed: 96, ground: tread([-58, 21], [-40, 13], [-20, 10], [0, 0], [20, -10]), middle: 0, size: 16, courses: [3, 2, 2, 1, 1], drift: -1.6, chips: 1,
    poles: [{ x: -4, tall: 31, lean: -6, bend: 2.5, cloths: [{ kind: 'point', dye: lilac, trim: butter, reach: 46, drop: 17, at: 1, sway: 2 }] }],
  },
  {
    seed: 143, ground: tread([-90, 19], [-38, 11], [-21, 8], [0, 0], [32, -7], [43, -14]), middle: 0, size: 15, courses: [5, 4, 3, 2, 1], drift: 1.2, chips: 5,
    poles: [
      { x: -29, tall: 41, lean: -5, bend: -2, cloths: [] },
      { x: 5, tall: 44, lean: 6, bend: -3, cloths: [{ kind: 'woven', dye: sage, trim: apricot, reach: 44, drop: 20, at: 1, sway: 0.9 }] },
    ],
    cord: [blush, butter, aqua, apricot],
  },
];

const strand = (points, closed = false) => {
  const path = new Path2D();
  points.forEach((point) => path.lineTo(...point));
  if (closed) path.closePath();
  return path;
};

function settle({ courses, size, ground, middle, drift }, rand) {
  const floor = new Map();
  const heightAt = (x) => floor.get(Math.round(x)) ?? ground(x);
  const slots = courses.flatMap((count, level) => (
    Array.from({ length: count }, (_, i) => ({ order: level + rand() * 0.9, x: middle + drift * level + (i - (count - 1) / 2) * size * 0.84, level }))
  )).sort((one, other) => one.order - other.order);
  return slots.map(({ x: slot, level }) => {
    const wide = size * rand.between(0.74, 1.42) * (1 - level * 0.07);
    const tall = wide * rand.between(0.42, 0.74);
    const x = slot + rand.between(-0.22, 0.22) * size;
    const [left, under, right] = [-0.28, 0, 0.28].map((share) => heightAt(x + share * wide));
    const rest = Math.max(Math.min(left, right), under * 0.5 + (left + right) * 0.25);
    const tilt = clamp(((right - left) / (wide * 0.56)) * 0.6, -0.42, 0.42) + rand.between(-0.12, 0.12);
    const y = rest - tall * 0.36;
    for (let spot = Math.round(x - wide / 2); spot <= x + wide / 2; spot += 1) {
      const across = (spot - x) / (wide / 2);
      const crown = y - (tall / 2) * Math.sqrt(Math.max(0, 1 - across ** 4)) + across * (wide / 2) * Math.sin(tilt);
      floor.set(spot, Math.min(heightAt(spot), crown));
    }
    return { x, y, wide, tall, tilt };
  });
}

function hew({ x, y, wide, tall, tilt }, rand) {
  const sides = 6 + Math.floor(rand() * 4);
  const turn = rand() * Math.PI;
  const corners = Array.from({ length: sides }, (_, i) => {
    const angle = turn + ((i + rand.between(-0.28, 0.28)) / sides) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const reach = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (-1 / 3.4) * rand.between(0.45, 0.55);
    const [across, down] = [c * reach * wide, s * reach * tall];
    return [x + across * Math.cos(tilt) - down * Math.sin(tilt), y + across * Math.sin(tilt) + down * Math.cos(tilt)];
  });
  const path = new Path2D();
  corners.forEach(([cx, cy], i) => {
    const [px, py] = corners.at(i - 1);
    const [nx, ny] = corners[(i + 1) % sides];
    path.lineTo(mix(cx, px, 0.2), mix(cy, py, 0.2));
    path.quadraticCurveTo(cx, cy, mix(cx, nx, 0.2), mix(cy, ny, 0.2));
  });
  path.closePath();
  return path;
}

function drawStone(pen, stone, look, rand) {
  const { x, y, wide, tall } = stone;
  const shape = hew(stone, rand);
  const tint = pen.createLinearGradient(x - wide * 0.4, y - tall * 0.5, x + wide * 0.5, y + tall * 0.6);
  tint.addColorStop(0, rand.pick(look.stones));
  tint.addColorStop(0.55, rand.pick(look.stones));
  tint.addColorStop(1, look.hollow);
  pen.fillStyle = tint;
  pen.fill(shape);
  pen.save();
  pen.clip(shape);
  for (let i = 0; i < wide * 0.95; i += 1) {
    const across = rand() ** 0.5;
    const from = x + (across - 0.5) * wide * 1.04;
    pen.lineWidth = rand.between(0.7, 1.4);
    pen.stroke(strand([[from, y + tall * 0.62], [from + rand.between(-0.6, 1), y + tall * (0.56 - across ** 2.4 * rand.between(0.35, 1.15))]]));
  }
  pen.restore();
  pen.lineWidth = rand.between(1.1, 1.6);
  pen.stroke(shape);
}

function groundPile(pen, { ground, middle, size, courses }, look, rand) {
  const reach = size * (courses[0] * 0.42 + 0.7);
  const rock = strand([[-90, 60], [-90, ground(-90)], ...Array.from({ length: 91 }, (_, i) => [i * 2 - 90, ground(i * 2 - 90)]), [90, 60]], true);
  pen.save();
  pen.clip(rock);
  const shade = pen.createRadialGradient(middle, 0, 0, middle, 0, reach);
  shade.addColorStop(0, look.shade);
  shade.addColorStop(1, `${look.shade}00`);
  pen.save();
  pen.translate(0, ground(middle) + 2);
  pen.scale(1, 0.55);
  pen.fillStyle = shade;
  pen.fillRect(-90, -60, 180, 160);
  pen.restore();
  for (let i = 0; i < reach * 1.9; i += 1) {
    const across = rand.between(-1, 1);
    const x = middle + across * reach * 0.9;
    const y = ground(x) + rand.between(0, 3);
    pen.lineWidth = rand.between(0.8, 1.7);
    pen.stroke(strand([[x, y], [x + rand.between(-0.6, 1.2), y + (1 - across ** 2) * rand.between(3, 13)]]));
  }
  pen.restore();
}

function scatterChips(pen, { ground, middle, size, courses, chips }, look, rand) {
  for (let i = 0; i < chips; i += 1) {
    const wide = size * rand.between(0.28, 0.62);
    const x = middle - size * (courses[0] * 0.42 + rand.between(0.1, 1.5));
    drawStone(pen, { x, y: ground(x) + rand.between(-1, 6), wide, tall: wide * rand.between(0.5, 0.85), tilt: rand.between(-0.4, 0.4) }, look, rand);
  }
}

function hang({ reach, drop, sway }, [x, y], taper) {
  const wave = (t) => (Math.sin(t * 5 + sway) - Math.sin(sway)) * reach * 0.075 * Math.sqrt(t) + t * t * reach * 0.06;
  const at = (t, v) => [x + t * reach, y + wave(t) + v * drop * mix(1, taper, t) + (1 - taper) * drop * 0.3 * t];
  const along = (from, to, v) => Array.from({ length: 17 }, (_, i) => at(mix(from, to, i / 16), v));
  return { at, along, band: (from, to) => strand([...along(from, to, 0), ...along(to, from, 1)], true) };
}

const CLOTHS = {
  woven(pen, cloth, tip, paint) {
    const { at, band } = hang(cloth, tip, 0.76);
    paint(band(0, 1), cloth.dye, 1.4);
    [[0.12, 0.23], [0.76, 0.88]].forEach(([from, to]) => paint(band(from, to), cloth.trim, 0.9));
    [0.39, 0.6].forEach((t) => pen.fill(strand([at(t, 0.18), at(t + 0.075, 0.5), at(t, 0.82), at(t - 0.075, 0.5)], true)));
    for (let i = 0; i <= 5; i += 1) pen.stroke(strand([at(1, i / 5), at(1.1 + (i % 3) * 0.025, i / 5 + 0.05)]));
  },
  swallow(pen, cloth, tip, paint) {
    const { at, along, band } = hang(cloth, tip, 0.9);
    paint(strand([...along(0, 1, 0), at(0.72, 0.5), ...along(1, 0, 1)], true), cloth.dye, 1.2);
    paint(band(0.2, 0.38), cloth.trim, 0.8);
  },
  point(pen, cloth, tip, paint) {
    const { band } = hang(cloth, tip, 0.06);
    paint(band(0, 1), cloth.dye, 1.3);
    [[0.14, 0.24], [0.36, 0.42]].forEach(([from, to]) => paint(band(from, to), cloth.trim, 0.8));
  },
  strip(pen, cloth, tip, paint) {
    paint(hang(cloth, tip, 0.5).band(0, 1), cloth.dye, 1);
  },
};

function raisePole(pen, { x, tall, lean, bend }, base, look) {
  const top = [x + lean, base - tall];
  const pole = new Path2D();
  pole.moveTo(x, base + 7);
  pole.quadraticCurveTo(x + lean * 0.4 + bend, base - tall * 0.5, ...top);
  [[look.ink, 2.9], [look.wood, 1]].forEach(([color, weight]) => {
    pen.strokeStyle = color;
    pen.lineWidth = weight;
    pen.stroke(pole);
  });
  pen.strokeStyle = look.ink;
  return { top, on: (down) => [mix(top[0], x, (down / tall) * 0.8), top[1] + down] };
}

function hangCord(pen, [from, to], dyes, look) {
  const at = (t) => [mix(from[0], to[0], t), mix(from[1], to[1], t) + Math.sin(Math.PI * t) * 9];
  pen.lineWidth = 1.1;
  pen.stroke(strand(Array.from({ length: 15 }, (_, i) => at(i / 14))));
  dyes.forEach((dye, i) => {
    const [x, y] = at((i + 0.8) / (dyes.length + 0.6));
    const tuft = strand([[x, y], [x + 3.4, y + 8 + (i % 2) * 2.5], [x - 1.4, y + 9 - (i % 2)]], true);
    pen.fillStyle = look.dyed(dye);
    pen.fill(tuft);
    pen.stroke(tuft);
  });
}

function drawMarker(canvas, marker, look) {
  canvas.width = BOX.width * BOX.sharpness;
  canvas.height = BOX.height * BOX.sharpness;
  const pen = canvas.getContext('2d');
  const rand = random(marker.seed);
  const paint = (shape, dye, weight) => {
    pen.fillStyle = look.dyed(dye);
    pen.fill(shape);
    pen.lineWidth = weight;
    pen.stroke(shape);
    pen.fillStyle = look.ink;
  };
  pen.scale(BOX.sharpness, BOX.sharpness);
  pen.translate(FOOT.x, FOOT.y);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.strokeStyle = look.ink;
  groundPile(pen, marker, look, rand);
  const pile = settle(marker, rand);
  const crest = (x) => Math.min(marker.ground(x), ...pile.filter((one) => Math.abs(one.x - x) < one.wide * 0.4).map((one) => one.y - one.tall * 0.4));
  const poles = marker.poles.map((pole) => ({ ...pole, ...raisePole(pen, pole, crest(pole.x), look) }));
  if (marker.cord) hangCord(pen, poles.map(({ top }) => [top[0], top[1] + 3]).map((point, i) => (i ? [point[0] - 1, point[1] + 24] : point)), marker.cord, look);
  poles.forEach(({ cloths, on }) => cloths.forEach((cloth) => CLOTHS[cloth.kind](pen, cloth, on(cloth.at), paint)));
  scatterChips(pen, marker, look, rand);
  pile.forEach((stone) => drawStone(pen, stone, look, rand));
}

export const drawMarker1 = (canvas) => drawMarker(canvas, MARKERS[0], DAYLIGHT);
export const drawMarker2 = (canvas) => drawMarker(canvas, MARKERS[1], DAYLIGHT);
export const drawMarker3 = (canvas) => drawMarker(canvas, MARKERS[2], DAYLIGHT);
export const drawMarker4 = (canvas) => drawMarker(canvas, MARKERS[3], DAYLIGHT);
export const drawMarker5 = (canvas) => drawMarker(canvas, MARKERS[4], DAYLIGHT);
export const drawMarker1Night = (canvas) => drawMarker(canvas, MARKERS[0], MOONLIGHT);
export const drawMarker2Night = (canvas) => drawMarker(canvas, MARKERS[1], MOONLIGHT);
export const drawMarker3Night = (canvas) => drawMarker(canvas, MARKERS[2], MOONLIGHT);
export const drawMarker4Night = (canvas) => drawMarker(canvas, MARKERS[3], MOONLIGHT);
export const drawMarker5Night = (canvas) => drawMarker(canvas, MARKERS[4], MOONLIGHT);
