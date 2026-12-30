import { PALETTE, clamp, mix, smooth } from './ink.js';

const { ink, paper, blush, apricot, butter, sage, aqua, lilac } = PALETTE;

export function strokes(ctx, path, color = ink, width = 1.2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
}

function downhill(ctx) {
  const { a, b, c, d } = ctx.getTransform();
  const side = Math.sign(a * d - b * c) || 1;
  const down = Math.atan2(-c * side, a * side);
  return down * (1 - smooth(2, Math.PI, Math.abs(down)));
}

function around([px, py], [x, y], turn) {
  const [dx, dy] = [x - px, y - py];
  return [px + dx * Math.cos(turn) - dy * Math.sin(turn), py + dx * Math.sin(turn) + dy * Math.cos(turn)];
}

export function cloth(ctx, path, fill, sprites, weight = 2) {
  const outline = typeof path === 'string' ? new Path2D(path) : path;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (!sprites || sprites.tones.dark) {
    ctx.strokeStyle = paper;
    ctx.lineWidth = weight + 1.8;
    ctx.stroke(outline);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = weight;
  ctx.stroke(outline);
  ctx.fillStyle = fill;
  ctx.fill(outline);
}

function shadow(ctx, path, sprites) {
  if (!sprites || sprites.tones.dark) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha *= 0.24;
  ctx.translate(-1, 2.6);
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(path));
  ctx.restore();
}

export function tuckIntoWool(ctx, sprites, { dips, cover }) {
  if (!sprites) return;
  const { wool, line, halo, dark } = sprites.tones;
  const curls = dips.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = dips[i];
    const [dx, dy] = [x - fromX, y - fromY];
    const plump = i % 2 ? 0.86 : 0.7;
    return `C${fromX - dy * plump - dx * 0.12} ${fromY + dx * plump} ${x - dy * plump + dx * 0.12} ${y + dx * plump} ${x} ${y}`;
  }).join(' ');
  ctx.fillStyle = wool;
  ctx.fill(new Path2D(`M${dips[0]} ${curls} ${cover} Z`));
  strokes(ctx, `M${dips[0]} ${curls}`, dark ? halo : line, dark ? 1 : 1.6);
}

export function tieKnot(ctx, { at, size, turn, fill }, sprites) {
  const loose = (x, y) => around([0, 0], [x, y], turn);
  ctx.save();
  ctx.translate(...at);
  ctx.scale(size, size);
  [[loose(-12.6, 5.6), loose(-8.6, 14.6)], [loose(-5.6, 14.6), loose(1.4, 17.6)]].forEach(([wide, end]) => {
    cloth(ctx, `M0 0 Q${wide} ${end} Q${around(end, wide, -0.7)} 0 0 Z`, fill, sprites);
  });
  cloth(ctx, 'M-3 -1.8 C-1.6 -4.6 2.4 -4 3.2 -1 C3.6 1.8 0.8 4 -1.8 2.8 C-3.8 1.8 -4 -0.2 -3 -1.8 Z', fill, sprites);
  strokes(ctx, 'M1.8 -2.4 C-0.2 -1.4 -1.4 0 -1.8 1.8 M2.6 0.2 C1.4 0.6 0.6 1.4 0.4 2.6', ink, 1);
  ctx.restore();
}

const inside = (ctx, path, draw) => {
  ctx.save();
  ctx.clip(new Path2D(path));
  draw();
  ctx.restore();
};

export const BROW = {
  band: 'M-12.4 -19.6 Q3.8 -20.6 18.8 -25.4 C20.4 -24 20.6 -20.6 19.4 -18.6 Q3.8 -12.6 -12.2 -11.4 C-13.8 -13.6 -13.8 -17.4 -12.4 -19.6 Z',
  wool: { dips: [[-11.2, -21.6], [-7.4, -19.9], [-3.4, -20.3], [1, -21], [5.4, -21.8], [9.2, -22.6], [13.6, -23.8], [17.6, -26]], cover: 'L13.6 -26.2 L4 -24 L-9 -22.4' },
  knot: { at: [-13, -15.4], size: 0.8 },
};

const COLLAR = {
  band: 'M-14.4 -27.4 C-8 -23.4 6 -21.6 16.8 -25.8 C18.8 -24.8 18.8 -22 17.4 -20.6 C6 -15.6 -8 -17.4 -14.8 -22.4 C-16.6 -24 -16.2 -26.8 -14.4 -27.4 Z',
  wool: { dips: [[-13.4, -30], [-8.6, -26.4], [-2, -24.8], [3.2, -24.4], [9.8, -25.2], [14, -26.4], [18, -30]], cover: 'L15 -32 Q2 -29 -11 -33' },
  trim: { dips: [[-15.6, -30.4], [-11.4, -27.6], [-6, -25.8], [-0.4, -25.2], [4.6, -25.2], [9.6, -26.2], [14, -27.4], [18, -30.6]], cover: 'L15 -33 Q2 -30 -13 -33' },
};

const CAP = 'M-12.6 -13.6 C-15.4 -24 -10 -37.6 3.6 -39.4 C16.6 -40.4 23.4 -30.6 20.6 -20.4 Q4 -13 -12.6 -13.6 Z';
const FRINGE = [[6, -17.8], [9.6, -17], [13, -18.4], [16.6, -18.4], [20, -21]];

const HAT_SEAT = { x: 5, y: -21.8 };
const HAT_SHADE = 'M-13.6 0 C-6 5.4 6 5.8 14.6 0.6 L13.6 3.4 C6 7.6 -6 8.6 -13 4.8 Z';

function onHead(ctx, sprites, turn, draw) {
  ctx.save();
  ctx.translate(HAT_SEAT.x, HAT_SEAT.y);
  ctx.rotate(turn);
  shadow(ctx, HAT_SHADE, sprites);
  draw();
  ctx.restore();
}

const sheen = (ctx, path) => strokes(ctx, path, paper, 1.1);

const hats = {
  topHat(ctx, sprites) {
    const crown = 'M-12.8 0.4 C-11.8 -10 -12.2 -20 -14.2 -28 C-8 -31.4 8 -31.4 14.2 -28 C12.2 -20 11.8 -10 12.8 0.4 C6 3.8 -6 3.8 -12.8 0.4 Z';
    onHead(ctx, sprites, 0.03, () => {
      cloth(ctx, 'M-23 -3.6 C-19 -5.6 19 -5.6 23 -3.6 C24.4 1.4 13 6.6 0 6.6 C-13 6.6 -24.4 1.4 -23 -3.6 Z', ink, sprites);
      sheen(ctx, 'M-22 -2.4 C-18 2.4 -9 4.6 0 4.6 C9 4.6 18 2.4 22 -2.4');
      cloth(ctx, crown, ink, sprites);
      inside(ctx, crown, () => {
        ctx.fillStyle = blush;
        ctx.fill(new Path2D('M-14 -6.6 C-6 -3 6 -3 14 -6.6 L14 0.4 C6 3.8 -6 3.8 -14 0.4 Z'));
        sheen(ctx, 'M-14 -6.6 C-6 -3 6 -3 14 -6.6 M-14 0 C-6 3.4 6 3.4 14 0 M-14 -27.4 C-8 -24.2 8 -24.2 14 -27.4 M-8.6 -21 L-7.8 -10 M-5.8 -20 L-5.4 -13');
      });
    });
  },
  cowboy(ctx, sprites) {
    const crown = 'M-13.2 0.6 C-14 -10 -13 -20 -7 -20.8 C-3 -21.2 -1.4 -17.8 0.6 -17.8 C2.8 -17.8 4.4 -21.6 8.4 -20.8 C13.4 -19.6 14 -10 13.2 0.6 C6 4 -6 4 -13.2 0.6 Z';
    onHead(ctx, sprites, 0.02, () => {
      cloth(ctx, 'M-27 -9 C-21 -2.6 -12 -3.4 0 -3.4 C12 -3.4 21 -2.6 27 -9 C29 -7.6 25 0.4 17 4 C8 7.4 -8 7.4 -17 4 C-25 0.4 -29 -7.6 -27 -9 Z', apricot, sprites);
      strokes(ctx, 'M-25.4 -5.6 L-23.6 -3.4 M-21.8 -2 L-19.6 -0.2 M-17 1.4 L-14.4 2.6 M-11 3.8 L-8.2 4.4 M-4.4 5 L-1.4 5.1 M2.4 5.1 L5.4 4.9 M9 4.2 L11.8 3.6 M15 2.4 L17.6 1.2 M20.2 -0.6 L22.2 -2.4', ink, 0.8);
      cloth(ctx, crown, apricot, sprites);
      strokes(ctx, 'M0.6 -17.4 C-1 -13.6 -0.6 -11 1 -8.6 M9.6 -18 C11 -14 11.2 -11 10.8 -8 M7.4 -17 C8.4 -14 8.6 -12 8.2 -10', ink, 0.9);
      inside(ctx, crown, () => {
        ctx.fillStyle = ink;
        ctx.fill(new Path2D('M-14 -4.6 C-6 -1.2 6 -1.2 14 -4.6 L14 0.4 C6 3.8 -6 3.8 -14 0.4 Z'));
      });
    });
  },
  wizard(ctx, sprites) {
    const cone = 'M-13 0.6 C-8.6 -12 -8 -24 -13 -33 C-15 -37 -19.6 -38.6 -23 -36.6 C-22 -42 -15 -45.4 -9 -42.4 C2 -36 11 -18 13 0.6 C6 4 -6 4 -13 0.6 Z';
    onHead(ctx, sprites, 0.03, () => {
      cloth(ctx, 'M-25 -2.4 C-20 -6.4 -12 -4.4 0 -4.4 C12 -4.4 21 -6.6 25.4 -2 C26 2.6 19 4 13 5.4 C6 7.6 -6 7.4 -13 5.6 C-19 4.4 -26 2.4 -25 -2.4 Z', lilac, sprites);
      cloth(ctx, cone, lilac, sprites);
      inside(ctx, cone, () => {
        ctx.fillStyle = butter;
        ctx.fill(new Path2D('M-14 -5 C-6 -1.4 6 -1.4 14 -5 L14 0.4 C6 3.8 -6 3.8 -14 0.4 Z'));
        strokes(ctx, 'M-14 -5 C-6 -1.4 6 -1.4 14 -5', ink, 1.2);
        strokes(ctx, 'M-10.4 -30 C-7 -30 -3.4 -31.6 -1.6 -34 M-9.4 -25 C-6 -24.4 -3 -25.4 -1 -27 M8 -20 C6.4 -18 4 -17 2 -17', ink, 0.9);
        ctx.fillStyle = butter;
        [[-2.6, -13, 3.2], [5.4, -10.6, 2.2], [1.2, -22, 2.2]].forEach(([x, y, r]) => ctx.fill(star(x, y, r)));
      });
    });
  },
  fedora(ctx, sprites) {
    const crown = 'M-13 0.6 C-14.4 -9 -11.4 -15.6 -5.4 -15.8 C-1.4 -15.8 0.6 -13.2 3.6 -14.6 C9 -17 13.6 -10 13 0.6 C6 4 -6 4 -13 0.6 Z';
    onHead(ctx, sprites, 0.06, () => {
      cloth(ctx, 'M-22 -6 C-15 -3.4 -8 -4 0 -4 C10 -4 18 -3.4 25 0.6 C22 6 11 7 0 6.6 C-11 6.4 -22 1 -22 -6 Z', ink, sprites);
      sheen(ctx, 'M-20.6 -4 C-17 1.6 -9 4.6 0 4.8 C9 5 18 4 22.6 1.4');
      cloth(ctx, crown, ink, sprites);
      inside(ctx, crown, () => {
        ctx.fillStyle = blush;
        ctx.fill(new Path2D('M-14 -5 C-6 -1.4 6 -1.4 14 -5 L14 0.4 C6 3.8 -6 3.8 -14 0.4 Z'));
        sheen(ctx, 'M-14 -5 C-6 -1.4 6 -1.4 14 -5 M-14 0 C-6 3.4 6 3.4 14 0 M-1 -13.4 C-2 -11 -1.6 -9 -0.4 -7.4 M-8.4 -12 C-9.4 -10.4 -9.8 -9 -9.8 -7.4');
      });
    });
  },
};

const crests = {
  chullo(ctx, sprites, { flop = 0, drape = 0 } = {}) {
    const swing = -downhill(ctx) - drape - flop * 0.5;
    const hung = (x, y, share = 1) => around([-4, -14], [x, y], swing * share);
    shadow(ctx, 'M-12.6 -14 Q4 -13 20.6 -20.4 L20 -17 Q4 -9.6 -12 -10.6 Z', sprites);
    strokes(ctx, `M${hung(-6, 2, 0.7)} C${hung(-7, 8, 0.8)} ${hung(-4.4, 12)} ${hung(-6, 18)}`, ink, 3.4);
    strokes(ctx, `M${hung(-6, 2, 0.7)} C${hung(-7, 8, 0.8)} ${hung(-4.4, 12)} ${hung(-6, 18)}`, butter, 1.5);
    strokes(ctx, `M${hung(-6, 17)} L${hung(-8.6, 23.6)} M${hung(-6, 17)} L${hung(-5.8, 24.4)} M${hung(-6, 17)} L${hung(-3, 23.4)}`, ink, 1.4);
    cloth(ctx, `M-12.4 -15 C-13.4 -8 ${hung(-13, -2, 0.5)} ${hung(-6.4, 4.4, 0.7)} C${hung(-0.4, -1, 0.5)} 1.4 -8 1.6 -15 Z`, blush, sprites);
    strokes(ctx, `M-9.6 -12 C-10 -7 ${hung(-9.6, -3.4, 0.5)} ${hung(-6.2, 0.6, 0.6)} C${hung(-3, -3.4, 0.5)} -1.4 -7 -1.2 -12`, paper, 1.1);
    cloth(ctx, CAP, blush, sprites);
    inside(ctx, CAP, () => {
      ctx.fillStyle = butter;
      ctx.fill(new Path2D('M-16 -21.4 Q4 -20.6 24 -29 L24 -23.6 Q4 -15.8 -16 -16.4 Z'));
      ctx.fillStyle = aqua;
      ctx.fill(new Path2D('M-16 -30.4 Q4 -29 24 -36 L24 -32.6 Q4 -25.4 -16 -26.6 Z'));
      strokes(ctx, 'M-16 -21.4 Q4 -20.6 24 -29 M-16 -16.4 Q4 -15.8 24 -23.6 M-16 -30.4 Q4 -29 24 -36 M-16 -26.6 Q4 -25.4 24 -32.6', ink, 1);
      strokes(ctx, 'M-13 -17.4 L-10.6 -20 L-8.4 -17.4 L-6 -20 L-3.8 -17.6 L-1.4 -20 L1 -17.8 L3.4 -20.6 L6 -18.4 L8.2 -21.6 L11 -19.6 L13 -23 L15.8 -21.2 L17.8 -24.6 L20.4 -22.8', ink, 1.1);
      strokes(ctx, 'M-4 -38 C-7 -35 -9 -33 -10 -31 M3 -39 L3 -31 M10 -38.6 C12 -36 13.4 -34.6 14 -33', ink, 0.9);
    });
    tuckIntoWool(ctx, sprites, { dips: FRINGE, cover: 'L19 -22.6 Q12 -19.6 6 -19' });
    strokes(ctx, 'M3.4 -39 L-0.4 -46 M3.4 -39 L3 -47.4 M3.4 -39 L6.8 -46.4 M3.4 -39 L9.8 -43.4 M3.4 -39 L-3.4 -43', ink, 3.4);
    strokes(ctx, 'M3.4 -39 L-0.4 -46 M3.4 -39 L3 -47.4 M3.4 -39 L6.8 -46.4 M3.4 -39 L9.8 -43.4 M3.4 -39 L-3.4 -43', butter, 1.5);
  },
  propeller(ctx, sprites, { clock = 0 } = {}) {
    shadow(ctx, 'M-12.6 -14 Q4 -13 24 -19 L22 -16 Q4 -9.6 -12 -10.6 Z', sprites);
    cloth(ctx, CAP, butter, sprites);
    inside(ctx, CAP, () => {
      ctx.fillStyle = blush;
      ctx.fill(new Path2D('M3.6 -39.4 C-3 -34 -5.6 -24 -5 -12 L6.6 -14 C8 -24 7 -33 3.6 -39.4 Z'));
      ctx.fillStyle = aqua;
      ctx.fill(new Path2D('M3.6 -39.4 C12 -36 16 -28 15.6 -16 L26 -20 L22 -40 Z'));
      strokes(ctx, 'M3.6 -39.4 C-3 -34 -5.6 -24 -5 -12 M3.6 -39.4 C7 -33 8 -24 6.6 -14 M3.6 -39.4 C12 -36 16 -28 15.6 -16', ink, 1);
    });
    cloth(ctx, 'M8.6 -18 C14 -19.4 19 -21.6 21 -23.4 C26 -23 30.4 -20.6 31 -18 C25 -17.8 16 -15.4 9.4 -14.4 C8 -15.4 7.8 -17 8.6 -18 Z', blush, sprites);
    strokes(ctx, 'M3.6 -39 L3.6 -45', ink, 2);
    ctx.fillStyle = ink;
    const reach = 14 * Math.cos(clock * 14);
    ctx.beginPath();
    ctx.ellipse(3.6 + reach / 2, -45.6, Math.abs(reach / 2) + 0.6, 2.1, 0, 0, Math.PI * 2);
    ctx.ellipse(3.6 - reach / 2, -45.6, Math.abs(reach / 2) + 0.6, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  party(ctx, sprites) {
    const cone = 'M-7.4 -25.4 C-3 -34 4 -46 8.6 -55 C12 -46 16.4 -36 18.6 -28.6 C12 -22.4 -1 -21 -7.4 -25.4 Z';
    strokes(ctx, 'M-6.6 -25 C-11.6 -15 -9.6 1 3.4 7.6', ink, 1.5);
    shadow(ctx, 'M-7.4 -25.4 C-1 -21 12 -22.4 18.6 -28.6 L18 -24.6 C12 -19 -1 -17.8 -7 -21.8 Z', sprites);
    cloth(ctx, cone, aqua, sprites);
    inside(ctx, cone, () => strokes(ctx, 'M-8 -30 C0 -25 10 -26 20 -34 M-5 -37 C1 -33 8 -34 16 -41 M1 -45 C4 -42.4 8 -43 13 -47.6', ink, 2.4));
    tuckIntoWool(ctx, sprites, { dips: [[-8.4, -27.4], [-4.6, -23.8], [-0.4, -23], [4.4, -22.8], [9.4, -23.6], [13.8, -25.2], [19, -29.4]].map(([x, y]) => [x, y + 1.6]), cover: 'L18.6 -24 Q6 -17.4 -7.6 -22' });
    [[8.6, -58.6], [5.2, -55.6], [12, -55.4], [6.6, -52.8], [10.8, -52.6]].forEach(([x, y]) => strokes(ctx, `M8.6 -55.4 L${x} ${y}`, ink, 3.6));
    [[8.6, -58.6], [5.2, -55.6], [12, -55.4], [6.6, -52.8], [10.8, -52.6]].forEach(([x, y]) => strokes(ctx, `M8.6 -55.4 L${x} ${y}`, blush, 1.7));
  },
  crown(ctx, sprites) {
    const gold = 'M-12.8 -13 C-14.6 -18 -15.4 -24 -15.8 -31 L-8.4 -24.4 L-3.4 -36 L3.8 -25.8 L11.6 -38.6 L15.4 -28.4 L23 -36.6 C22.8 -30 21.6 -24.6 20 -19 Q4 -12 -12.8 -13 Z';
    shadow(ctx, 'M-12.8 -13 Q4 -12 20 -19 L19.4 -16 Q4 -9 -12 -10 Z', sprites);
    cloth(ctx, gold, butter, sprites);
    strokes(ctx, 'M-14 -19 Q4 -17.6 21.4 -24.8', ink, 1.1);
    [[-8.6, -15.8, blush], [8.4, -17.4, aqua], [15.8, -19.6, blush]].forEach(([x, y, gem]) => cloth(ctx, `M${x - 2} ${y} L${x} ${y - 2} L${x + 2} ${y} L${x} ${y + 2} Z`, gem, sprites, 0.9));
    ctx.fillStyle = ink;
    [[-15.8, -32], [-3.4, -37], [11.6, -39.6], [23, -37.6]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
  },
};

const star = (x, y, r) => new Path2D(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`);

function overLips(ctx, sprites) {
  if (!sprites) return;
  const { wool, mark, line, halo, dark } = sprites.tones;
  ctx.fillStyle = wool;
  ctx.fill(new Path2D('M17 -8 C22 -10 28 -8 29 -4.6 C28.8 -2.4 26 -0.8 22 -0.6 C19 -0.6 17.4 -1.6 16.6 -2.6 Z'));
  strokes(ctx, 'M26 -8.8 C28.6 -7.6 29.8 -5.6 29.4 -3.6 C28.8 -1.2 25.6 -0.2 22 -0.2 C19.4 -0.2 17.4 -1 16.4 -2.4', dark ? halo : line, 1.3);
  ctx.fillStyle = mark;
  ctx.beginPath();
  ctx.ellipse(26.4, -7, 1.9, 1.1, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

const faces = {
  shades(ctx, sprites) {
    const dark = sprites?.tones.dark;
    if (dark) strokes(ctx, 'M8 -13.2 L5.6 -14.6', paper, 3.8);
    strokes(ctx, 'M8 -13.2 L5.6 -14.6', ink, 2);
    cloth(ctx, 'M17.6 -14.4 C20.4 -14.8 22.4 -14 22.8 -12.6 C22.4 -10 20.6 -9 18.6 -9.4 Z', ink, sprites, 1.4);
    cloth(ctx, 'M6.6 -14.6 C10 -15.4 16 -15 19.4 -13.6 C20 -8 17 -5.4 13.4 -5.8 C9 -6.2 6.4 -9 6.6 -14.6 Z', ink, sprites, 1.6);
    sheen(ctx, 'M9.6 -12.4 L12 -8.8 M12.8 -12.2 L14.6 -9.4');
  },
  monocle(ctx, sprites) {
    const cord = 'M8 -7 C4.6 3 -4 6.4 -8.6 -1 C-10.6 -5 -10 -11 -8.4 -17';
    if (sprites?.tones.dark) strokes(ctx, cord, paper, 1);
    else strokes(ctx, cord, ink, 1);
    ctx.strokeStyle = sprites?.tones.dark ? paper : ink;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(12.8, -10.4, 5.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = butter;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    sheen(ctx, 'M9.4 -13.2 C9 -12 8.8 -11 9 -9.8');
    cloth(ctx, 'M28.4 -5 C30.6 -5.4 32.4 -4 34.4 -5.4 C34.4 -2.4 31.4 -1.4 28.6 -2.6 Z', ink, sprites, 0.8);
    cloth(ctx, 'M29 -5.4 C25.6 -6.8 21.6 -4.6 19 -2.4 C17 -0.8 14.6 -1 13.4 -3.4 C12.4 0.6 16.4 2.8 20.4 1.8 C24.6 0.8 27.8 -0.8 29.4 -2.6 Z', ink, sprites, 0.8);
    sheen(ctx, 'M26.6 -4 C23.4 -3.6 21 -1.4 18.4 0');
  },
  popper(ctx, sprites) {
    ctx.save();
    ctx.translate(23, -2);
    ctx.rotate(-0.5);
    cloth(ctx, 'M-1 -2.4 L22 -9 C25.6 -4 25.6 4 22 9 L-1 2.4 Z', butter, sprites);
    strokes(ctx, 'M8 -4.6 C9.4 -2 9.4 2 8 4.6 M13 -6 C14.8 -3 14.8 3 13 6 M18 -7.6 C20.2 -4 20.2 4 18 7.6', blush, 2.6);
    strokes(ctx, 'M22 -9 C19.4 -4 19.4 4 22 9', ink, 1.2);
    ctx.restore();
    overLips(ctx, sprites);
  },
  panflute(ctx, sprites) {
    const lace = 'M33 6 C22 14 4 15 -9.4 5.6';
    strokes(ctx, lace, sprites?.tones.dark ? paper : ink, 3.2);
    strokes(ctx, lace, blush, 1.4);
    ctx.save();
    ctx.translate(27.4, -4.4);
    ctx.rotate(0.12);
    for (let i = 5; i >= 0; i -= 1) {
      const pipe = new Path2D();
      pipe.roundRect(i * 3.7 - 5, 0, 3.6, 25 - i * 3.1, 1.4);
      cloth(ctx, pipe, i % 2 ? butter : apricot, sprites, 1.3);
    }
    cloth(ctx, 'M-6.2 6.4 L18.4 5 L18.4 8 L-6.2 9.8 Z', blush, sprites, 1.2);
    strokes(ctx, 'M-3 6.8 L-1.6 9 M1 6.6 L2.4 8.8 M5 6.4 L6.4 8.4 M9 6 L10.4 8.2 M13 5.8 L14.4 8', ink, 0.8);
    ctx.restore();
    tuckIntoWool(ctx, sprites, { dips: [[-12, 3.4], [-9.6, 6.4], [-6, 7.6], [-3, 6.6]], cover: 'L-4 1 L-9 0' });
  },
};

function collar(ctx, sprites, fill, trim) {
  shadow(ctx, COLLAR.band, sprites);
  cloth(ctx, COLLAR.band, fill, sprites);
  if (trim) inside(ctx, COLLAR.band, () => strokes(ctx, 'M-15 -24.6 L-12 -21.4 L-9 -23 L-6 -19.6 L-3 -21.6 L0 -18.4 L3 -21 L6 -18.4 L9 -21.2 L12 -19.6 L15 -22.8 L18 -21.4', trim, 1.3));
  tuckIntoWool(ctx, sprites, COLLAR.trim);
}

const necks = {
  bowtie(ctx, sprites) {
    collar(ctx, sprites, paper);
    cloth(ctx, 'M13 -23.4 C16 -29.6 20.4 -31.4 23 -30 C24.8 -26 24.6 -20.6 23.2 -17 C19.4 -16 15.4 -18.4 13 -21 Z', blush, sprites);
    cloth(ctx, 'M10.6 -23 C5 -30 -2.4 -31.4 -5.6 -28.6 C-7.2 -24.6 -6.6 -18.6 -4.4 -15.2 C0 -14 6 -17.6 10.6 -20.6 Z', blush, sprites);
    strokes(ctx, 'M8 -22.8 C4 -25.6 0.6 -26.4 -2 -26 M7.6 -21.2 C4 -20.6 1 -19.4 -1 -18 M15.4 -23.2 C17.4 -25.4 19.4 -26.4 21 -26.2 M15.4 -21.2 C17.4 -20.6 19 -19.8 20.4 -19', ink, 1);
    cloth(ctx, 'M9 -25 C10.8 -26 13.4 -25.8 14.6 -24.6 C15.4 -22.6 15.2 -20.4 14.2 -19 C12.4 -18 10 -18.2 8.8 -19.6 C8 -21.2 8.2 -23.6 9 -25 Z', blush, sprites);
    strokes(ctx, 'M10.8 -23.8 C10.4 -22.4 10.4 -21.4 10.8 -20.4 M12.8 -23.6 C12.6 -22.4 12.6 -21.6 12.8 -20.8', ink, 0.8);
  },
  bandana(ctx, sprites, { drape = 0 } = {}) {
    const lean = downhill(ctx);
    const swing = lean * (lean > 0 ? 0.94 : 0.45) + drape;
    const hung = (x, y, share = 1) => around([9, -20], [x, y], -swing * share);
    const tip = hung(16, 14);
    const bib = `M-15 -27 C-8 -21 6 -18 17.4 -23 C${hung(25, -16, 0.4)} ${hung(25.4, -2, 0.8)} ${tip} C${hung(6, 6, 0.9)} ${hung(-5, -9, 0.4)} -15 -23 Z`;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    shadow(ctx, bib, sprites);
    cloth(ctx, bib, aqua, sprites);
    ctx.save();
    ctx.clip(new Path2D(bib));
    strokes(ctx, `M${hung(24, 0, 0.8)} L${hung(14, 8)} C${hung(5, 2, 0.9)} ${hung(-5, -12, 0.4)} -16 -26`, paper, 1.3);
    ctx.fillStyle = ink;
    [[-3, -14, 0.4], [4.5, -9, 0.7], [12, -11, 0.6], [10, -2, 0.9], [17.4, -5, 0.8]].forEach(([x, y, share]) => {
      ctx.beginPath();
      ctx.arc(...hung(x, y, share), 1.45, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    strokes(ctx, `M7 -17 Q${hung(11, -12, 0.6)} ${hung(12.6, -6, 0.8)} M14 -18.6 Q${hung(17, -14, 0.5)} ${hung(17, -10, 0.7)}`, ink, 1);
    cloth(ctx, 'M-16 -30 C-8 -24 6 -22 17.4 -27 C19.4 -25.4 19.4 -22.4 17.8 -20.6 C6 -15.4 -8 -17.6 -16.4 -24 Z', aqua, sprites);
    strokes(ctx, 'M-11 -25.4 L-7.6 -21.6 M-4 -22.8 L-0.6 -19.4 M4 -22.4 L6.6 -19.2 M11.6 -23.6 L13.2 -20.6', ink, 1);
    tuckIntoWool(ctx, sprites, COLLAR.wool);
    tieKnot(ctx, { at: [-16.4, -26.6], size: 1, turn: -lean - drape * 1.5, fill: aqua }, sprites);
  },
  lei(ctx, sprites, { drape = 0 } = {}) {
    const swing = -downhill(ctx) * 0.8 - drape * 0.7;
    const [back, front] = [[-14.6, -27], [16.6, -26]];
    const [low, lower] = [[-9, 1], [17, 5]].map((point) => around([4, -24], point, swing));
    const at = (t) => [0, 1].map((axis) => (1 - t) ** 3 * back[axis] + 3 * (1 - t) ** 2 * t * low[axis] + 3 * (1 - t) * t * t * lower[axis] + t ** 3 * front[axis]);
    const string = `M${back} C${low} ${lower} ${front}`;
    if (sprites && !sprites.tones.dark) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha *= 0.22;
      ctx.translate(-1, 3.4);
      strokes(ctx, string, ink, 8);
      ctx.restore();
    }
    strokes(ctx, string, ink, 1.6);
    const count = 15;
    const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => (a % 2) - (b % 2));
    order.forEach((i) => {
      const [x, y] = at((i + 0.2) / (count - 0.6));
      const lean = i * 2.4;
      cloth(ctx, `M${x} ${y} Q${x + Math.cos(lean) * 6 - Math.sin(lean) * 2.4} ${y + Math.sin(lean) * 6 + Math.cos(lean) * 2.4} ${x + Math.cos(lean) * 6.8} ${y + Math.sin(lean) * 6.8} Q${x + Math.cos(lean) * 3 + Math.sin(lean) * 2.4} ${y + Math.sin(lean) * 3 - Math.cos(lean) * 2.4} ${x} ${y} Z`, sage, sprites, 1.1);
    });
    order.forEach((i) => {
      const [x, y] = at((i + 0.2) / (count - 0.6));
      const round = 1 - (Math.abs(i - (count - 1) / 2) / (count / 2)) ** 3 * 0.4;
      blossom(ctx, x, y, (2 + ((i * 7) % 5) * 0.13) * round, i * 1.3, [blush, butter, aqua, lilac][i % 4], sprites);
    });
  },
};

function blossom(ctx, x, y, size, turn, color, sprites) {
  const petals = new Path2D();
  for (let p = 0; p < 5; p += 1) {
    const a = (p / 5) * Math.PI * 2 + turn;
    petals.moveTo(x + Math.cos(a) * size * 1.36 + size, y + Math.sin(a) * size * 1.36);
    petals.arc(x + Math.cos(a) * size * 1.36, y + Math.sin(a) * size * 1.36, size, 0, Math.PI * 2);
  }
  cloth(ctx, petals, color, sprites, 1.7);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

const hem = (x) => 16.4 + Math.sin((x + 34) / 6.4) * 1.5 + ((x + 12.6) / 23) ** 2 * -1.6;
const HEM = Array.from({ length: 24 }, (_, i) => mix(9.8, -35, i / 23));
const CLOTH = `M-34.4 -25 C-28 -33.4 -2 -34.2 9 -30.8 C11.6 -16 11.8 2 ${HEM[0]} ${hem(HEM[0])} ${HEM.map((x) => `L${x} ${hem(x)}`).join(' ')} C-37.4 2 -37.2 -13 -34.4 -25 Z`;
const GIRTH = 'M-0.4 12 C0.2 20 0.2 26 -0.6 34 L7.8 34 C7.2 26 7.2 20 7.8 12 Z';

function blanket(pattern, fill = paper) {
  return (ctx, sprites, { drape = 0 } = {}) => {
    const swing = clamp(-downhill(ctx), -0.7, 0.7) - drape * 0.8;
    if (sprites) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      cloth(ctx, GIRTH, ink, sprites, 0.8);
      strokes(ctx, 'M1.6 14 C2 20 2 26 1.4 34 M5.8 14 C5.4 20 5.4 26 6 34', paper, 0.9);
      ctx.restore();
    }
    strokes(ctx, HEM.filter((_, i) => i % 2 === 0).map((x, i) => {
      const [dx, dy] = around([0, 0], [((i * 5) % 3) * 0.5 - 0.5, 6.4], swing);
      return `M${x} ${hem(x)} l${dx} ${dy}`;
    }).join(' '), sprites?.tones.dark ? paper : ink, 1.7);
    shadow(ctx, CLOTH, sprites);
    cloth(ctx, CLOTH, fill, sprites, 2.2);
    inside(ctx, CLOTH, () => {
      pattern(ctx);
      ctx.globalAlpha *= 0.2;
      ctx.fillStyle = ink;
      ctx.fill(new Path2D('M-40 -40 L12 -40 L12 -27 C-2 -31 -26 -31 -36.6 -21.4 Z'));
      ctx.globalAlpha *= 2.2;
      strokes(ctx, 'M-27.4 17 C-28.4 11 -27 6 -28 1 M-17 18 C-16.4 12 -17.8 8 -17 4 M-2.6 17 C-3.6 10 -2 5 -3 -1 M5 16 C5.6 12 4.6 9 5.2 6', ink, 0.9);
      ctx.globalAlpha /= 0.44;
      strokes(ctx, 'M-37 -21.4 C-26 -31.4 -2 -31.2 12 -27.4', ink, 1);
    });
  };
}

const over = (y) => `M-41 ${y + 3.4} C-27 ${y - 2.4} 0 ${y - 2} 16 ${y + 2}`;
const stripe = (ctx, y, tall, color) => strokes(ctx, over(y), color, tall);

const patterns = {
  checker(ctx) {
    ctx.fillStyle = ink;
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        if ((row + col) % 2) {
          const x = -39 + col * 7.6;
          const [left, right] = [x, x + 7.6].map((at) => -33 + row * 7.8 + ((at + 12.6) / 23) ** 2 * 3);
          ctx.fill(new Path2D(`M${x} ${left} L${x + 7.6} ${right} L${x + 7.6} ${right + 7.8} L${x} ${left + 7.8} Z`));
        }
      }
    }
  },
  suits(ctx) {
    ctx.fillStyle = ink;
    ctx.font = '14px serif';
    ctx.textAlign = 'center';
    ['♠', '♥', '♦', '♣', '♥', '♠', '♣', '♦', '♠'].forEach((suit, i) => {
      const x = -27 + (i % 3) * 14.2;
      ctx.fillText(suit, x, -13.6 + Math.floor(i / 3) * 12.6 + ((x + 12.6) / 23) ** 2 * 1.6);
    });
  },
  andean(ctx) {
    stripe(ctx, -20, 6.4, ink);
    stripe(ctx, -14.6, 3.6, blush);
    stripe(ctx, 5, 3.6, sage);
    stripe(ctx, 10, 5.6, ink);
    ctx.fillStyle = ink;
    for (let x = -38.6; x < 12; x += 8.6) {
      const y = -4.6 + ((x + 16.6) / 23) ** 2 * 1.8;
      ctx.fill(new Path2D(`M${x} ${y} l4.3 -5.2 l4.3 5.2 l-4.3 5.2 Z`));
    }
  },
  cape(ctx) {
    ctx.fillStyle = butter;
    [[-28, -11, 4], [-12, -17, 3], [2, -10, 4], [-20, 0, 3], [-5, 5, 4], [-30, 8, 3], [6, 7, 2.6]].forEach(([x, y, r]) => ctx.fill(star(x, y, r)));
    stripe(ctx, 13.6, 1.6, butter);
  },
};

const halter = (dye, trim) => (ctx, sprites) => {
  collar(ctx, sprites, dye, trim);
  cloth(ctx, 'M15 -21.4 A3 3 0 1 0 21 -21.4 A3 3 0 1 0 15 -21.4 Z M16.8 -21.4 A1.2 1.2 0 1 1 19.2 -21.4 A1.2 1.2 0 1 1 16.8 -21.4 Z', butter, sprites, 1.2);
};

export const OUTFITS = [
  { crest: crests.chullo, back: blanket(patterns.andean, butter) },
  { hat: hats.topHat, face: faces.monocle, neck: necks.bowtie },
  { hat: hats.cowboy, neck: necks.bandana },
  { hat: hats.wizard, back: blanket(patterns.cape, lilac) },
  { crest: crests.propeller, face: faces.shades, neck: necks.lei },
  { crest: crests.crown, back: blanket(patterns.checker) },
  { hat: hats.fedora, back: blanket(patterns.suits, blush), neck: necks.bowtie },
];

export const WARES = {
  andean: { back: blanket(patterns.andean, butter), neck: halter(blush, ink) },
  checker: { back: blanket(patterns.checker), neck: halter(aqua, ink) },
  suits: { back: blanket(patterns.suits, blush), neck: halter(butter, ink) },
};

function guitar(ctx, sprites, { tilt = 0, shift = 0 }) {
  const raised = Math.min(1, Math.abs(tilt) / 0.8);
  const nape = around([0, 0], [18, -28.5], tilt).map((at, axis) => at + [shift, -76][axis]);
  const strap = [[ink, 5.6], [aqua, 3]];
  if (sprites.tones.dark) strap.unshift([paper, 7.4]);
  ctx.save();
  ctx.globalAlpha *= raised;
  ctx.lineCap = 'round';
  strap.forEach(([color, width]) => strokes(ctx, `M5 -64 C-9 -72 -17 -90 ${nape}`, color, width));
  ctx.globalCompositeOperation = 'destination-over';
  strap.reverse().forEach(([color, width]) => strokes(ctx, `M${nape} C${nape[0] + 5} ${nape[1] - 16} 30 -142 43 -107`, color, width));
  ctx.restore();
  ctx.save();
  ctx.translate(40, -82);
  ctx.scale(raised * 1.28, raised * 1.28);
  ctx.rotate(-0.5);
  cloth(ctx, 'M12 -3.4 L68 -2.8 L68 2.8 L12 3.4 Z', apricot, sprites, 2.4);
  strokes(ctx, 'M22 -3 L22 3 M30 -3 L30 3 M37 -3 L37 3 M44 -3 L44 3 M50 -3 L50 3 M56 -3 L56 3 M61 -3 L61 3', ink, 1);
  cloth(ctx, 'M67 -4 L84 -9 C88 -8 88 -3 85 0 L83 4 L67 4 Z', ink, sprites, 2.4);
  strokes(ctx, 'M72 -7 L71 -11 M77 -8.6 L76 -12.6 M82 -10 L81 -14', ink, 2);
  cloth(ctx, 'M18 -5 C12 -9 16 -17 8 -18 C0 -18 0 -11 -7 -12 C-18 -19 -31 -14 -31 0 C-31 15 -18 20 -7 13 C0 11 3 15 9 15 C17 14 13 7 18 5 Z', blush, sprites, 2.4);
  cloth(ctx, 'M-15 -4 C-9 -9 4 -9 12 -5 L12 5 C6 9 -4 9 -12 8 Z', paper, sprites, 1.4);
  strokes(ctx, 'M-4 -6 L-4 6 M4 -5.4 L4 5.4', ink, 3);
  strokes(ctx, 'M-17 -1.6 L68 -1.4 M-17 0.2 L68 0.2 M-17 2 L68 1.8', ink, 0.6);
  cloth(ctx, 'M-19 -5 L-15 -5 L-15 5 L-19 5 Z', butter, sprites, 1.2);
  ctx.restore();
}

function racket(ctx, sprites, { feet, lift = 0, grip = 0 }) {
  ctx.save();
  ctx.translate(feet[2].x, feet[2].y - lift);
  ctx.rotate(grip);
  cloth(ctx, 'M-3 8 L-3 -20 L3 -20 L3 8 Z', apricot, sprites, 2.4);
  const head = new Path2D('M0 -20 C-18 -26 -21 -56 0 -60 C21 -56 18 -26 0 -20 Z');
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = paper;
  ctx.fill(head);
  ctx.globalAlpha = 1;
  strokes(ctx, 'M-11 -52 L-11 -28 M-4 -58 L-4 -22 M4 -58 L4 -22 M11 -52 L11 -28 M-14 -48 L14 -48 M-16 -40 L16 -40 M-14 -32 L14 -32', ink, 0.9);
  strokes(ctx, 'M0 -20 C-18 -26 -21 -56 0 -60 C21 -56 18 -26 0 -20 Z', ink, 6);
  strokes(ctx, 'M0 -20 C-18 -26 -21 -56 0 -60 C21 -56 18 -26 0 -20 Z', blush, 3);
  ctx.restore();
}

const headband = (tint) => (ctx, sprites, { drape = 0 }) => {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  shadow(ctx, BROW.band, sprites);
  cloth(ctx, BROW.band, tint, sprites);
  ctx.save();
  ctx.clip(new Path2D(BROW.band));
  strokes(ctx, 'M-13 -13.8 Q3.8 -15 21.4 -21.6', paper, 1.3);
  strokes(ctx, 'M-12 -17.6 L-6.2 -17.4 M-12 -15.6 L-8 -15.5 M16.8 -25 L17.6 -18.4 M14.2 -23 L14.8 -20.4', ink, 0.9);
  ctx.restore();
  tuckIntoWool(ctx, sprites, BROW.wool);
  tieKnot(ctx, { ...BROW.knot, turn: -downhill(ctx) - drape * 1.5, fill: tint }, sprites);
};

export const PROPS = {
  tennis: { hat: null, crest: headband(blush), held: racket },
  rival: { hat: null, crest: headband(aqua), held: racket },
  popper: { face: faces.popper },
  partyHat: { hat: null, crest: crests.party },
  panflute: { face: faces.panflute },
  guitar: { face: faces.shades, held: guitar },
  crown: { crest: crests.crown },
};
