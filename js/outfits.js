import { PALETTE, smooth } from './ink.js';

const { ink, paper, blush, apricot, butter, sage, aqua, lilac } = PALETTE;

function shape(ctx, path, fill = paper, weight = 1.7) {
  const outline = typeof path === 'string' ? new Path2D(path) : path;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = paper;
  ctx.lineWidth = weight + 3;
  ctx.stroke(outline);
  ctx.strokeStyle = ink;
  ctx.lineWidth = weight * 1.5;
  ctx.stroke(outline);
  ctx.fillStyle = fill;
  ctx.fill(outline);
}

function strokes(ctx, path, color = ink, width = 1.2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
}

function atCrown(ctx, draw, turn = 0.1) {
  ctx.save();
  ctx.translate(6, -25);
  ctx.rotate(turn);
  draw();
  ctx.restore();
}

const hats = {
  chullo(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-13 8 C-14 -8 -8 -19 0 -27 C8 -19 14 -8 13 6 C5 3 -5 4 -13 8 Z', blush);
      strokes(ctx, 'M-12.4 0 C-5 -4 5 -5 12.6 -1.6 M-10.6 -7 C-4 -10 4 -11 10.6 -8', ink, 1.4);
      strokes(ctx, 'M-11 -2 L-8 -6 L-5 -4 L-2 -8 L1 -5 L4 -9 L7 -5 L10 -7', ink, 1.1);
      shape(ctx, 'M-13 6 C-17 14 -17 21 -12 26 C-7 21 -6 13 -7 6 Z', blush);
      strokes(ctx, 'M-12 26 L-13 38 M-12 26 L-10 38', ink, 1.6);
      shape(ctx, 'M-3.6 -28 A3.8 3.8 0 1 0 4 -28 A3.8 3.8 0 1 0 -3.6 -28 Z', butter);
    }, 0.06);
  },
  topHat(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-10 0 L-11.5 -25 C-4 -28 5 -28 11.5 -25 L10 0 Z', ink);
      strokes(ctx, 'M-10.2 -5 C-4 -3 4 -3 10.2 -5 M-10.4 -7.6 C-4 -5.6 4 -5.6 10.4 -7.6', paper, 1.3);
      shape(ctx, 'M-18 0 C-10 5 10 5 18 0 C12 -3 -12 -3 -18 0 Z', ink);
    }, 0.16);
  },
  cowboy(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-11 0 C-11 -12 -9 -20 -4 -19 C-1 -18 1 -18 4 -19 C9 -20 11 -12 11 0 Z', apricot);
      strokes(ctx, 'M-11 -4 C-4 -2 4 -2 11 -4', ink, 2.6);
      shape(ctx, 'M-23 -6 C-18 5 18 5 23 -6 C16 0 8 0 0 0 C-8 0 -16 0 -23 -6 Z', apricot);
      strokes(ctx, 'M-15 0 L-13 2 M-10 1.4 L-8 3.2 M6 2.4 L8 1 M12 1.6 L14 0', ink, 1);
    }, 0.06);
  },
  wizard(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-12 0 C-6 -14 -6 -30 -14 -44 C2 -38 10 -18 12 0 Z', lilac);
      strokes(ctx, 'M-2 -10 L-2 -16 M-5 -13 L1 -13 M3 -22 L3 -26 M1 -24 L5 -24 M-5 -30 L-5 -34 M-7 -32 L-3 -32', ink, 1.3);
      shape(ctx, 'M-19 0 C-10 5 10 5 19 0 C12 -3 -12 -3 -19 0 Z', lilac);
    }, 0.1);
  },
  party(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-10 1 L1 -28 L11 1 C4 4 -4 4 -10 1 Z', aqua);
      strokes(ctx, 'M-7.6 -5 L6 1.6 M-4.6 -13 L9.4 -5 M-1.8 -20 L6 -13', ink, 2.4);
      shape(ctx, 'M-3.4 -29 A4.2 4.2 0 1 0 5 -29 A4.2 4.2 0 1 0 -3.4 -29 Z', blush);
    }, 0.12);
  },
  crown(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-12 1 L-14 -16 L-6 -8 L0 -20 L6 -8 L14 -16 L12 1 C5 3.6 -5 3.6 -12 1 Z', butter);
      strokes(ctx, 'M-12 -3 C-5 -0.6 5 -0.6 12 -3', ink, 1.3);
      ctx.fillStyle = ink;
      [[-14, -17], [0, -21], [14, -17]].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
    }, 0.08);
  },
  fedora(ctx) {
    atCrown(ctx, () => {
      shape(ctx, 'M-11 0 C-12 -10 -8 -16 -2 -13 C3 -17 10 -14 11 0 Z', ink);
      strokes(ctx, 'M-11 -3.4 C-4 -1.4 4 -1.4 11 -3.4', paper, 2);
      shape(ctx, 'M-17 -1 C-9 4 12 5 22 3 C15 -2 -10 -4 -17 -1 Z', ink);
    }, 0.22);
  },
  propeller(ctx, sprites, pose) {
    atCrown(ctx, () => {
      shape(ctx, 'M-12 3 C-13 -10 -6 -14 0 -14 C6 -14 13 -10 12 3 C5 0.6 -5 0.6 -12 3 Z', butter);
      ctx.fillStyle = blush;
      ctx.fill(new Path2D('M-5 0.8 C-6 -8 -3 -13.6 0 -14 C3 -13.6 6 -8 5 0.8 C2 0.4 -2 0.4 -5 0.8 Z'));
      strokes(ctx, 'M0 -14 L0 -20', ink, 1.8);
      ctx.fillStyle = ink;
      const reach = 13 * Math.cos((pose.clock ?? 0) * 14);
      ctx.beginPath();
      ctx.ellipse(reach / 2, -20.5, Math.abs(reach / 2) + 0.6, 2, 0, 0, Math.PI * 2);
      ctx.ellipse(-reach / 2, -20.5, Math.abs(reach / 2) + 0.6, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  },
};

const faces = {
  shades(ctx) {
    shape(ctx, 'M7 -14.4 L19.6 -13 C20.4 -7.4 17 -5.2 13.4 -5.8 C9 -6.4 6.6 -9 7 -14.4 Z', ink, 1);
    strokes(ctx, 'M7 -13.6 L-7 -15.6', ink, 1.8);
    strokes(ctx, 'M10 -12 L12.4 -8.6 M13 -11.8 L14.8 -9.2', paper, 1.1);
  },
  monocle(ctx) {
    ctx.strokeStyle = paper;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(13, -10.4, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    strokes(ctx, 'M9 -6 C6 2 4 8 -4 14', ink, 1);
    shape(ctx, 'M17 -0.6 C20 -4 24 -4 25 -1.6 C27 -3.6 31 -2.6 33 1 C29 2.6 26 2.6 24.6 1.2 C22.6 3 19 2 17 -0.6 Z', ink, 0.8);
  },
  popper(ctx) {
    ctx.save();
    ctx.translate(26, -1);
    ctx.rotate(-0.72);
    shape(ctx, 'M-2 -2 L20 -9 C24 -4 24 4 20 9 L-2 2 Z', butter);
    strokes(ctx, 'M5 -4 L5 4 M10 -5.6 L10 5.6 M15 -7 L15 7', blush, 2.6);
    ctx.restore();
  },
  panflute(ctx) {
    ctx.save();
    ctx.translate(29, -8);
    ctx.rotate(0.12);
    for (let i = 0; i < 6; i += 1) {
      const pipe = new Path2D();
      pipe.roundRect(i * 3.7 - 5, 0, 3.6, 26 - i * 3.1, 1.4);
      shape(ctx, pipe, i % 2 ? butter : apricot, 0.9);
    }
    strokes(ctx, 'M-5 7 L17 5.4', ink, 2.4);
    ctx.restore();
  },
};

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

export function cloth(ctx, path, fill, sprites) {
  const outline = new Path2D(path);
  if (!sprites || sprites.tones.dark) {
    ctx.strokeStyle = paper;
    ctx.lineWidth = 3.8;
    ctx.stroke(outline);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke(outline);
  ctx.fillStyle = fill;
  ctx.fill(outline);
}

function shadow(ctx, path) {
  ctx.save();
  ctx.globalAlpha *= 0.24;
  ctx.translate(-1.4, 2.8);
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(path));
  ctx.restore();
}

export function tuckIntoWool(ctx, { wool, line, halo, dark }, dips, cover) {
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

function tieKnot(ctx, { at, size, turn, fill }, sprites) {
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

const necks = {
  bowtie(ctx) {
    shape(ctx, 'M8 -26 L-4 -33 L-4 -18 Z M8 -26 L20 -33 L20 -18 Z', blush);
    shape(ctx, 'M5 -29 L11 -29 L11 -23 L5 -23 Z', paper);
  },
  bandana(ctx, sprites, { drape = 0 } = {}) {
    const lean = downhill(ctx);
    const swing = lean * (lean > 0 ? 0.94 : 0.45) + drape;
    const hung = (x, y, share = 1) => around([9, -20], [x, y], -swing * share);
    const tip = hung(16, 14);
    const bib = `M-15 -27 C-8 -21 6 -18 17.4 -23 C${hung(25, -16, 0.4)} ${hung(25.4, -2, 0.8)} ${tip} C${hung(6, 6, 0.9)} ${hung(-5, -9, 0.4)} -15 -23 Z`;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (sprites && !sprites.tones.dark) shadow(ctx, bib);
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
    if (sprites) tuckIntoWool(ctx, sprites.tones, [[-13.4, -30], [-8.6, -26.4], [-2, -24.8], [3.2, -24.4], [9.8, -25.2], [14, -26.4], [18, -30]], 'L15 -32 Q2 -29 -11 -33');
    tieKnot(ctx, { at: [-16.4, -26.6], size: 1, turn: -lean - drape * 1.5, fill: aqua }, sprites);
  },
  lei(ctx) {
    for (let i = 0; i < 8; i += 1) {
      const t = i / 7;
      const x = -15 + t * 34;
      const y = -26 + Math.sin(t * Math.PI) * 13;
      ctx.fillStyle = [blush, butter, aqua, lilac][i % 4];
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2 + i;
        ctx.moveTo(x + Math.cos(a) * 3.4 + 2, y + Math.sin(a) * 3.4);
        ctx.arc(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 2.2, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};

const CLOTH = new Path2D('M-27 -30 C-16 -25 6 -25 20 -30 C24 -14 24 4 22 15 C8 19 -14 19 -28 15 C-31 0 -31 -16 -27 -30 Z');

function blanket(pattern, cloth = paper) {
  return (ctx) => {
    shape(ctx, CLOTH, cloth);
    ctx.save();
    ctx.clip(CLOTH);
    pattern(ctx);
    ctx.restore();
    strokes(ctx, Array.from({ length: 13 }, (_, i) => `M${-27 + i * 4.1} 16 l-0.6 6`).join(' '), ink, 1.7);
  };
}

const patterns = {
  checker(ctx) {
    ctx.fillStyle = ink;
    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        if ((row + col) % 2) ctx.fillRect(-30 + col * 8, -32 + row * 8, 8, 8);
      }
    }
  },
  suits(ctx) {
    ctx.fillStyle = ink;
    ctx.font = '15px serif';
    ctx.textAlign = 'center';
    ['♠', '♥', '♦', '♣', '♥', '♠', '♣', '♦', '♠'].forEach((suit, i) => {
      ctx.fillText(suit, -19 + (i % 3) * 16, -12 + Math.floor(i / 3) * 13);
    });
  },
  andean(ctx) {
    ctx.fillStyle = ink;
    ctx.fillRect(-34, -24, 64, 7);
    ctx.fillRect(-34, 7, 64, 6);
    ctx.fillStyle = blush;
    ctx.fillRect(-34, -17, 64, 4);
    ctx.fillStyle = sage;
    ctx.fillRect(-34, 3, 64, 4);
    ctx.fillStyle = ink;
    for (let x = -30; x < 28; x += 9) ctx.fill(new Path2D(`M${x} -5 l4.5 -5.4 l4.5 5.4 l-4.5 5.4 Z`));
  },
  cape(ctx) {
    strokes(ctx, 'M-20 -14 L-20 -8 M-23 -11 L-17 -11 M-2 0 L-2 6 M-5 3 L1 3 M12 -14 L12 -8 M9 -11 L15 -11 M-14 6 L-14 10 M-16 8 L-12 8', ink, 1.5);
  },
};

export const OUTFITS = [
  { hat: hats.chullo, back: blanket(patterns.andean, butter) },
  { hat: hats.topHat, face: faces.monocle, neck: necks.bowtie },
  { hat: hats.cowboy, neck: necks.bandana },
  { hat: hats.wizard, back: blanket(patterns.cape, lilac) },
  { hat: hats.propeller, face: faces.shades, neck: necks.lei },
  { hat: hats.crown, back: blanket(patterns.checker) },
  { hat: hats.fedora, back: blanket(patterns.suits, blush), neck: necks.bowtie },
];

export const WARES = {
  andean: { back: blanket(patterns.andean, butter) },
  checker: { back: blanket(patterns.checker) },
  suits: { back: blanket(patterns.suits, blush) },
};

function guitar(ctx, sprites, { tilt = 0 }) {
  const raised = Math.min(1, Math.abs(tilt) / 0.8);
  ctx.save();
  ctx.translate(40, -82);
  ctx.scale(raised * 1.28, raised * 1.28);
  ctx.rotate(-0.5);
  strokes(ctx, 'M-24 -9 C-38 -22 -32 -40 -12 -46', paper, 5);
  strokes(ctx, 'M-24 -9 C-38 -22 -32 -40 -12 -46', ink, 2.6);
  shape(ctx, 'M12 -3.4 L68 -2.8 L68 2.8 L12 3.4 Z', apricot);
  strokes(ctx, 'M22 -3 L22 3 M30 -3 L30 3 M37 -3 L37 3 M44 -3 L44 3 M50 -3 L50 3 M56 -3 L56 3 M61 -3 L61 3', ink, 1);
  shape(ctx, 'M67 -4 L84 -9 C88 -8 88 -3 85 0 L83 4 L67 4 Z', ink);
  strokes(ctx, 'M72 -7 L71 -11 M77 -8.6 L76 -12.6 M82 -10 L81 -14', ink, 2);
  shape(ctx, 'M18 -5 C12 -9 16 -17 8 -18 C0 -18 0 -11 -7 -12 C-18 -19 -31 -14 -31 0 C-31 15 -18 20 -7 13 C0 11 3 15 9 15 C17 14 13 7 18 5 Z', blush);
  shape(ctx, 'M-15 -4 C-9 -9 4 -9 12 -5 L12 5 C6 9 -4 9 -12 8 Z', paper, 0.9);
  strokes(ctx, 'M-4 -6 L-4 6 M4 -5.4 L4 5.4', ink, 3);
  strokes(ctx, 'M-17 -1.6 L68 -1.4 M-17 0.2 L68 0.2 M-17 2 L68 1.8', ink, 0.6);
  shape(ctx, 'M-19 -5 L-15 -5 L-15 5 L-19 5 Z', butter, 0.8);
  ctx.restore();
}

function racket(ctx, sprites, { feet, lift = 0, grip = 0 }) {
  ctx.save();
  ctx.translate(feet[2].x, feet[2].y - lift);
  ctx.rotate(grip);
  shape(ctx, 'M-3 8 L-3 -20 L3 -20 L3 8 Z', apricot);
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

export const BROW = {
  band: 'M-12.4 -19.6 Q3.8 -20.6 18.8 -25.4 C20.4 -24 20.6 -20.6 19.4 -18.6 Q3.8 -12.6 -12.2 -11.4 C-13.8 -13.6 -13.8 -17.4 -12.4 -19.6 Z',
  wool: [[-11.2, -21.6], [-7.4, -19.9], [-3.4, -20.3], [1, -21], [5.4, -21.8], [9.2, -22.6], [13.6, -23.8], [17.6, -26]],
  cover: 'L13.6 -26.2 L4 -24 L-9 -22.4',
};

const headband = (tint) => (ctx, sprites, { drape = 0 }) => {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (!sprites.tones.dark) shadow(ctx, BROW.band);
  cloth(ctx, BROW.band, tint, sprites);
  ctx.save();
  ctx.clip(new Path2D(BROW.band));
  strokes(ctx, 'M-13 -13.8 Q3.8 -15 21.4 -21.6', paper, 1.3);
  strokes(ctx, 'M-12 -17.6 L-6.2 -17.4 M-12 -15.6 L-8 -15.5 M16.8 -25 L17.6 -18.4 M14.2 -23 L14.8 -20.4', ink, 0.9);
  ctx.restore();
  tuckIntoWool(ctx, sprites.tones, BROW.wool, BROW.cover);
  tieKnot(ctx, { at: [-13, -15.4], size: 0.8, turn: -downhill(ctx) - drape * 1.5, fill: tint }, sprites);
};

export const PROPS = {
  tennis: { hat: null, band: headband(blush), held: racket },
  rival: { hat: null, band: headband(aqua), held: racket },
  popper: { face: faces.popper },
  partyHat: { hat: hats.party },
  panflute: { face: faces.panflute },
  guitar: { face: faces.shades, held: guitar },
  crown: { hat: hats.crown },
};
