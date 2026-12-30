import { NIGHT, PALETTE, clamp, mix, noise, random, smooth } from '../js/ink.js';
import { PEAK, VALLEY } from '../js/valley.js';
import {
  BARE, engraveCloud, engraveLake, engraveMeadow, engraveReeds, engraveRelief, engraveTree, engraveTuft,
} from './scenery.js';
import { engraveTrail, layTrail, shadeWall, treadTrail } from './trail.js';
import { washShape, watercolor } from './watercolor.js';

const { ink, paper } = PALETTE;
const { height } = VALLEY;
const WHITE = '#ffffff';
const TILE = VALLEY.width / VALLEY.tiles;
const MARGIN = 240;
const GROUND = { left: -300, right: VALLEY.width + 300 };
const SUN = { x: 2540, y: 390, radius: 96 };

const DAYLIGHT = {
  paper,
  ink,
  sky: ['#a8b2d6', '#b9aed0', '#d9b0b3', '#dcb898', '#dcc692'],
  sun: ['#e3b866', '#d98f6c'],
  ranges: ['#b1a4cf', '#98a4ce', '#9cbbc6'],
  peak: ['#d7a899', '#bea1c7', '#96a0cf', '#94b5c7'],
  clouds: ['#d8a79e', '#b1a6d2'],
  lake: ['#86b4bb', '#93abcf', '#d3a4a9'],
  hills: ['#ccb77f', '#abb88a', '#92b296', '#8bb0aa'],
  dunes: ['#ceb487', '#d3a78f', '#cf9f9f', '#bda3bd'],
  meadow: ['#a3b88d', '#cebc84', '#d4ac8e', '#d09da5'],
  plains: ['#ccb682', '#d3a88b', '#cd98a4', '#d0b088'],
  trees: ['#8ab1a2', '#8caac8'],
  trail: ['#ecd3a2', '#ebcba6', '#e3bfae'],
  ledge: '#7f8fc9',
};

const MOONLIGHT = {
  paper: NIGHT.paper,
  ink: NIGHT.ink,
  stars: true,
  sky: ['#141f4a', '#24336f', '#3f427f', '#5f5088', '#7d5f8a'],
  sun: ['#f1ebdb', '#dccf9f'],
  ranges: ['#4d5794', '#3d4f8b', '#3b6088'],
  peak: ['#a7a9d2', '#7f86c2', '#5a70b0', '#437099'],
  clouds: ['#6d74a8', '#565f9c'],
  lake: ['#2f5d84', '#3c5194', '#6a5b93'],
  hills: ['#66708f', '#4f7285', '#3d6a78', '#315d76'],
  dunes: ['#7a6288', '#735f8d', '#665d95', '#565d99'],
  meadow: ['#4b6b80', '#586a90', '#635f90', '#75618c'],
  plains: ['#6a6590', '#75618c', '#7d5f86', '#5a5f92'],
  trees: ['#33647a', '#3a5a94'],
  trail: ['#b3aed2', '#a5a2cf', '#959bcd'],
  ledge: '#1c2a63',
};

const within = (from, to, ease, x) => smooth(from - ease, from, x) * (1 - smooth(to, to + ease, x));
const TEXT_SKIES = [[4440, 5900], [6400, 11200]];
const quiet = (x) => TEXT_SKIES.reduce((most, [from, to]) => Math.max(most, within(from, to, 260, x)), 0);
const STARLESS = [
  { left: 400, right: 1220, top: 0, bottom: 290 },
  { left: 4440, right: 5900, top: 220, bottom: 1130 },
  { left: 6400, right: 8800, top: 240, bottom: 900 },
  { left: 9400, right: 11200, top: 330, bottom: 900 },
];
const starless = (x, y, reach) => STARLESS.some(({ left, right, top, bottom }) => (
  x + reach > left && x - reach < right && y + reach > top && y - reach < bottom
));
const warmth = (x) => smooth(8700, 10300, x);

const PEAKS = [
  { x: 1560, apex: 128, base: 1085, reach: 1010, seed: 29 },
  { x: PEAK.x, apex: PEAK.summit, base: 1165, reach: 700, seed: 52 },
];
const VOLCANO = { x: 11500, apex: 760, base: 1180, reach: 620 };

function snowPeak({ x: center, apex, base, reach, seed }) {
  const rock = noise(seed);
  const crest = rock.layered(center / 62, 6.5, 5);
  return {
    left: center - reach, width: reach * 2, paper, seed, depthSteps: 420, density: 1.2,
    cone: { x: center, reach, rise: base - apex, depth: 2.1 },
    groundNear: base + 120, groundFar: base - 120, bias: -0.02, shadow: [0.42, 1.02], stipple: 0.006,
    elevation: (x, z) => {
      const dx = (x - center) / reach;
      const dz = (z - 0.5) * 2.1;
      const radius = Math.hypot(dx, dz);
      if (radius > 0.98) return BARE;
      const cone = Math.pow(clamp(1 - radius), 1.42);
      const spurs = rock.ridged(Math.atan2(dz, dx) * 3.1 + 9, radius * 2.4, 5) - 0.62;
      const crags = rock.layered(x / 62, z * 13, 5) - crest;
      return cone * (base - apex) + spurs * 0.32 * (base - apex) * smooth(0, 0.16, radius) * Math.sqrt(cone)
        + crags * 54 * smooth(0, 0.3, cone);
    },
  };
}

function snowVolcano({ x: center, apex, base, reach }) {
  const rock = noise(83);
  const cone = (radius) => Math.pow(clamp(1 - radius), 1.6);
  const lip = cone(0.07);
  return {
    left: center - reach, width: reach * 2, paper, seed: 84, depthSteps: 300, density: 1.25,
    groundNear: base + 70, groundFar: base - 70, bias: -0.04, shadow: [0.4, 1.02], stipple: 0.008,
    elevation: (x, z) => {
      const dx = (x - center) / reach;
      const dz = (z - 0.5) * 2.1;
      const radius = Math.hypot(dx, dz);
      if (radius > 0.98) return BARE;
      const gullies = rock.ridged(Math.atan2(dz, dx) * 2.6 + 4, radius * 1.6, 4) - 0.62;
      const rise = Math.min(cone(radius), lip + rock.layered(x / 26, 3, 2) * 0.03) / lip;
      return (rise + gullies * 0.2 * smooth(0.08, 0.3, radius) * Math.sqrt(rise)) * (base - apex);
    },
  };
}

const terrace = (rise, step) => {
  const level = Math.floor(rise / step);
  return step * (level + smooth(0.7, 0.96, rise / step - level));
};

function terracedHills({ left, right, mounds, seed, step = 29, groundNear = 1330, groundFar = 1030 }) {
  const slope = noise(48);
  const mound = (x, z, { center, depth, wide, lee = wide, deep, tall }) => {
    const dx = (x - center) / (x > center ? lee : wide);
    const dz = (z - depth) / deep;
    return tall * Math.exp(-(dx * dx + dz * dz));
  };
  return {
    left, width: right - left, seed, depthSteps: 620,
    groundNear, groundFar, density: 1.15, shadow: [0.3, 0.98], stipple: 0.014, reach: 10,
    light: [-0.5, 0.84, 0.2],
    elevation: (x, z) => {
      const rise = mounds.reduce((sum, one) => sum + mound(x, z, one), slope.layered(x / 420, z * 3.2, 4) * 64);
      return rise < 58 ? BARE : terrace(rise - 58, step);
    },
  };
}

function homeRanges() {
  const ranges = noise(5);
  const right = 3560;
  return {
    left: GROUND.left, width: right - GROUND.left, seed: 3, depthSteps: 260,
    groundNear: 1240, groundFar: 960, density: 0.92, bias: -0.06, relief: 1.35, stipple: 0.012,
    elevation: (x, z) => {
      const side = Math.abs(x - 1600) / 1600;
      const swell = ranges.ridged(x / 520, z * 2.2, 5) - 0.42;
      const ebb = smooth(3080, right, x);
      return Math.sin(z * Math.PI) * (150 + swell * 560) * smooth(0.02, 0.5, side) * (1 - ebb) - ebb * 340;
    },
  };
}

function farRanges({ left, right, seed, tall, ease = 420 }) {
  const ranges = noise(seed);
  return {
    left, width: right - left, seed, depthSteps: 260,
    groundNear: 1240, groundFar: 1090, density: 0.9, bias: -0.06, relief: 1.35, stipple: 0.012,
    elevation: (x, z) => {
      const swell = ranges.ridged(x / 460, z * 2.2, 5) - 0.42;
      const body = within(left + ease, right - ease, ease, x);
      return Math.sin(z * Math.PI) * tall * (0.5 + swell * 1.9) * body - (1 - body) * 220;
    },
  };
}

function sandDunes({ left, right }) {
  const dunes = noise(63);
  return {
    left, width: right - left, seed: 14, depthSteps: 420,
    groundNear: 1320, groundFar: 1160, density: 1.1, bias: -0.04, relief: 1.25, shadow: [0.44, 1.12], stipple: 0.05, reach: 12,
    elevation: (x, z) => {
      const swell = dunes.ridged(x / 560 + 3, z * 2.6, 5) - 0.46;
      const roll = dunes.layered(x / 900 + 8, z * 1.4, 3);
      const grain = dunes.layered(x / 70, z * 15, 4);
      const ebb = 1 - smooth(left, left + 1500, x);
      return smooth(0, 0.32, z) * Math.max(-30, 6 + swell * 170 + roll * 80 + grain * 14) - ebb * 190;
    },
  };
}

const RELIEFS = {
  ranges: [
    homeRanges(),
    snowPeak({ x: 2130, apex: 430, base: 1060, reach: 700, seed: 21 }),
    snowPeak({ x: 1010, apex: 500, base: 1060, reach: 640, seed: 34 }),
    farRanges({ left: 5960, right: 9460, seed: 8, tall: 190 }),
    snowPeak({ x: 3330, apex: 700, base: 1130, reach: 470, seed: 38 }),
  ],
  peaks: PEAKS.map(snowPeak),
  volcano: [snowVolcano(VOLCANO)],
  hills: [
    terracedHills({
      left: GROUND.left, right: 3860, seed: 71,
      mounds: [
        { center: 210, depth: 0.7, wide: 700, deep: 0.46, tall: 560 },
        { center: 3010, depth: 0.72, wide: 760, lee: 430, deep: 0.46, tall: 620 },
        { center: 860, depth: 0.3, wide: 330, deep: 0.3, tall: 130 },
        { center: 2370, depth: 0.3, wide: 330, deep: 0.3, tall: 140 },
        { center: 3520, depth: 0.3, wide: 260, deep: 0.3, tall: 110 },
      ],
    }),
    terracedHills({
      left: 5300, right: 6720, seed: 72, step: 24,
      mounds: [
        { center: 6090, depth: 0.55, wide: 330, lee: 300, deep: 0.42, tall: 300 },
        { center: 5760, depth: 0.28, wide: 260, deep: 0.3, tall: 130 },
      ],
    }),
    terracedHills({
      left: 4060, right: 6100, seed: 73, step: 17, groundNear: 1340, groundFar: 1190,
      mounds: [
        { center: 4430, depth: 0.2, wide: 170, lee: 380, deep: 0.5, tall: 212 },
        { center: 5080, depth: 0.6, wide: 380, deep: 0.5, tall: 112 },
        { center: 5620, depth: 0.45, wide: 330, deep: 0.5, tall: 116 },
      ],
    }),
    terracedHills({
      left: 8300, right: 9700, seed: 74, step: 20,
      mounds: [{ center: 9000, depth: 0.5, wide: 330, lee: 360, deep: 0.42, tall: 230 }],
    }),
  ],
  dunes: [sandDunes({ left: 8500, right: GROUND.right })],
};

const TRAIL = layTrail({
  peak: RELIEFS.peaks[1],
  approach: [[3870, 1400, 60], [3925, 1335, 44], [3985, 1296, 32]],
  route: [
    [72, 0], [52, 0.05], [56, 0.1], [105, 0.175], [140, 0.23], [150, 0.255], [125, 0.29], [95, 0.315], [45, 0.38], [22, 0.415], [0, 0.418],
    [-90, 0.45], [-180, 0.485], [-230, 0.51], [-290, 0.545], [-342, 0.585], [-347, 0.6], [-315, 0.635], [-262, 0.67], [-250, 0.688],
    [-262, 0.705], [-310, 0.738], [-338, 0.757], [-360, 0.758], [-450, 0.78], [-540, 0.805], [-600, 0.825], [-660, 0.85], [-706, 0.875],
    [-706, 0.888], [-670, 0.91], [-625, 0.94], [-600, 0.965], [-620, 1],
  ],
  seed: 77,
  meadow: 1260,
});

const CLOUDS = [
  { x: 1090, y: 690, size: 104, seed: 2 },
  { x: 2010, y: 442, size: 82, seed: 6 },
  { x: 3290, y: 520, size: 88, seed: 9 },
  { x: 6150, y: 560, size: 80, seed: 13 },
  { x: 9130, y: 520, size: 78, seed: 17 },
  { x: 11770, y: 600, size: 92, seed: 24 },
];

const LAKES = [
  { left: 760, right: 2460, top: 1052, bottom: 1290, seed: 12 },
  { left: 6220, right: 8980, top: 1052, bottom: 1290, seed: 15 },
];

const TREES = [
  { x: 330, y: 1268, radius: 78 },
  { x: 96, y: 1218, radius: 150 },
  { x: 2900, y: 1274, radius: 74 },
  { x: 3104, y: 1212, radius: 152 },
  { x: 6060, y: 1262, radius: 72 },
  { x: 6236, y: 1216, radius: 128 },
  { x: 9040, y: 1254, radius: 84 },
];

const land = noise(11);
const meadowTop = (x) => 1262 + land.layered(x / 640, 9, 3) * 40 - Math.pow(Math.sin(Math.PI * (x - 1600) / 3000), 2) * 20;

function engraveShore(pen) {
  const shore = random(5);
  for (let x = GROUND.left; x < GROUND.right; x += shore.between(14, 60)) {
    engraveTuft(pen, { x, y: meadowTop(x) + 6, size: shore.between(18, 42), rand: shore, ink, blades: 9 });
  }
  [[6480, 7080, 17], [8200, 8760, 16]].forEach(([from, to, count]) => {
    for (let i = 0; i < count; i += 1) {
      const x = shore.between(from, to);
      engraveReeds(pen, { x, y: meadowTop(x) + shore.between(2, 26), size: shore.between(56, 116), rand: shore, ink });
    }
  });
}

function alongTrail(left, width, { peaks, hills, meadow }, draw) {
  const strokes = washShape(width, height, (pen) => {
    pen.translate(-left, 0);
    draw(pen);
  });
  return washShape(width, height, (pen) => {
    pen.drawImage(peaks, -3, 0);
    pen.globalCompositeOperation = 'destination-out';
    pen.drawImage(hills, 0, 0);
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(meadow, 0, 0);
    const grass = pen.createLinearGradient(0, 1310, 0, 1400);
    grass.addColorStop(0, `${WHITE}00`);
    grass.addColorStop(1, WHITE);
    pen.globalCompositeOperation = 'destination-out';
    pen.fillStyle = grass;
    pen.fillRect(0, 1310, width, height);
    pen.globalCompositeOperation = 'source-in';
    pen.drawImage(strokes, 0, 0);
  });
}

function engraveValley(left, width) {
  const layer = (draw) => washShape(width, height, (pen) => {
    pen.translate(-left, 0);
    draw(pen);
  });
  const reliefs = (name) => layer((pen) => RELIEFS[name]
    .filter((one) => one.left < left + width && one.left + one.width > left)
    .forEach((one) => engraveRelief(pen, { height, paper: WHITE, ink, ...one })));
  const layers = {
    ranges: reliefs('ranges'),
    peaks: reliefs('peaks'),
    volcano: reliefs('volcano'),
    clouds: layer((pen) => CLOUDS.forEach((one) => engraveCloud(pen, { ...one, paper: WHITE, ink }))),
    lake: layer((pen) => LAKES.forEach((one) => engraveLake(pen, { ...one, paper: WHITE, ink }))),
    hills: reliefs('hills'),
    dunes: reliefs('dunes'),
    meadow: layer((pen) => {
      engraveMeadow(pen, {
        left: GROUND.left, width: GROUND.right - GROUND.left, top: meadowTop, bottom: height,
        seed: 41, paper: WHITE, ink, tufts: 1320, dashes: 20800,
      });
      engraveShore(pen);
    }),
  };
  return {
    ...layers,
    trail: alongTrail(left, width, layers, (pen) => engraveTrail(pen, TRAIL, { seed: 78, paper: WHITE, ink })),
    trees: layer((pen) => TREES.forEach((one) => {
      engraveTree(pen, { ...one, shade: -0.02, rand: random(one.x), paper: WHITE, ink, trunk: true });
    })),
  };
}

function linework(layers, width, color) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return washShape(width, height, (pen) => {
    pen.fillStyle = WHITE;
    pen.fillRect(0, 0, width, height);
    Object.values(layers).forEach((one) => pen.drawImage(one, 0, 0));
    const image = pen.getImageData(0, 0, width, height);
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      const cover = clamp((255 - data[i]) / (255 - r));
      data.set([r, g, b, Math.round(cover * 255)], i);
    }
    pen.putImageData(image, 0, 0);
  });
}

function sunDisc(left, width, look) {
  return washShape(width, height, (pen) => {
    pen.translate(-left, 0);
    pen.arc(SUN.x, SUN.y, SUN.radius, 0, Math.PI * 2);
    pen.fill();
    if (!look.stars) return;
    pen.globalCompositeOperation = 'destination-out';
    pen.beginPath();
    pen.arc(SUN.x + 48, SUN.y - 28, SUN.radius - 8, 0, Math.PI * 2);
    pen.fill();
  });
}

function starfield(left, width, layers) {
  const rand = random(404);
  return washShape(width, height, (pen) => {
    pen.fillStyle = PALETTE.paper;
    pen.strokeStyle = PALETTE.paper;
    pen.lineCap = 'round';
    pen.translate(-left, 0);
    for (let i = 0; i < 990; i += 1) {
      const x = rand() * VALLEY.width;
      const y = Math.pow(rand(), 1.2) * 820;
      const size = rand.between(1.4, 3.6);
      const glow = rand.between(0.45, 1);
      const [spare, sparkle] = [rand(), rand()];
      const hush = quiet(x);
      if (spare < hush * 0.6 || starless(x, y, size * 4)) continue;
      pen.globalAlpha = glow * smooth(76, 140, y) * mix(1, 0.4, hush);
      pen.beginPath();
      pen.arc(x, y, size * mix(1, 0.75, hush), 0, Math.PI * 2);
      pen.fill();
      if (sparkle > 0.14 * (1 - hush)) continue;
      pen.lineWidth = 2;
      pen.beginPath();
      pen.moveTo(x - size * 4, y);
      pen.lineTo(x + size * 4, y);
      pen.moveTo(x, y - size * 4);
      pen.lineTo(x, y + size * 4);
      pen.stroke();
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'destination-out';
    pen.beginPath();
    pen.arc(SUN.x, SUN.y, SUN.radius + 26, 0, Math.PI * 2);
    pen.fill();
    pen.translate(left, 0);
    Object.values(layers).forEach((one) => pen.drawImage(one, 0, 0));
  });
}

function peakTint(colors, peakAt) {
  const facing = (x, y) => {
    const { x: center, apex, base, reach } = peakAt(x);
    return [(x - center) / reach, (y - apex) / (base - apex)];
  };
  return {
    colors,
    hue: (x, y, bloom) => {
      const [across, down] = facing(x, y);
      return down * 1.06 + across * 0.67 - 0.02 + bloom * 0.8;
    },
    amount: (x, y, bloom, back) => {
      const [across, down] = facing(x, y);
      return mix(0.3, 0.82, smooth(-0.09, 0.37, across + down * 0.19)) * smooth(-0.02, 0.41, down) + 0.16 + back * 0.9;
    },
  };
}

function paintValley(left, width, look, layers) {
  const { wash, dry } = watercolor({ left, width, height, paper: look.paper, seed: 23 });
  wash({
    replace: false,
    tint: {
      colors: look.sky,
      mottle: (x) => mix(1, 0.3, quiet(x)),
      hue: (x, y, bloom) => (y - 60) / mix(780, 1080, quiet(x)) + bloom * mix(0.7, 0.2, quiet(x)),
      amount: (x, y, bloom, back) => smooth(70, 460, y) * (0.46 + (bloom * 1.2 + back * 0.6) * mix(1, 0.12, quiet(x))),
    },
  });
  wash({
    mask: sunDisc(left, width, look), blur: 16, wander: 14, pool: 0.7,
    tint: { colors: look.sun, hue: (x, y) => (y - 380) / 170, amount: () => 0.85 },
  });
  wash({
    mask: layers.ranges, strength: 0.85,
    tint: { colors: look.ranges, hue: (x, y, bloom) => (y - 420) / 640 + bloom, amount: (x, y, bloom, back) => 0.66 + back * 1.2 },
  });
  wash({ mask: layers.peaks, shift: [14, -6], tint: peakTint(look.peak, (x) => PEAKS[x < 2850 ? 0 : 1]) });
  wash({ mask: layers.volcano, tint: peakTint(look.peak, () => VOLCANO) });
  wash({
    mask: layers.clouds, blur: 12, wander: 10,
    tint: { colors: look.clouds, hue: (x, y, bloom) => 0.5 + bloom, amount: (x, y, bloom) => Math.min(0.32, 0.28 + bloom * 0.6) },
  });
  wash({
    mask: layers.lake,
    tint: { colors: look.lake, hue: (x, y, bloom) => 0.25 + bloom * 1.3, amount: (x, y, bloom, back) => 0.82 + back * 0.9 },
  });
  wash({
    mask: layers.hills, shift: [-10, 8],
    tint: {
      colors: look.hills,
      hue: (x, y, bloom) => (y - 560) / 900 + bloom * 1.2 + 0.16,
      amount: (x, y, bloom, back) => 0.72 + back * 1.1,
    },
  });
  wash({
    mask: layers.dunes, shift: [-6, 6],
    tint: { colors: look.dunes, hue: (x, y, bloom) => 0.36 + bloom * 1.5, amount: (x, y, bloom, back) => 0.62 + back * 1.2 },
  });
  wash({
    mask: layers.meadow, shift: [0, 14],
    tint: {
      colors: look.meadow,
      toward: look.plains,
      turn: warmth,
      hue: (x, y, bloom) => (y - 1230) / 420 + bloom * 1.6 + 0.1,
      amount: (x, y, bloom, back) => 0.6 + warmth(x) * 0.12 + back * 1.1 - smooth(1430, 1500, y) * 0.1,
    },
  });
  wash({ mask: layers.trees, blur: 14, tint: { colors: look.trees, hue: (x, y, bloom) => 0.4 + bloom, amount: () => 0.85 } });
  return dry();
}

function paintTrail(pen, left, width, look, layers) {
  const { wash, dry } = watercolor({ left, width, height, paper: look.paper, seed: 31 });
  wash({
    replace: false,
    tint: { colors: look.trail, hue: (x, y, bloom) => 0.35 + bloom * 1.6, amount: (x, y, bloom, back) => 0.92 + back * 0.5 },
  });
  const tread = alongTrail(left, width, layers, (sheet) => treadTrail(sheet, TRAIL, WHITE));
  const surface = tread.getContext('2d');
  surface.globalCompositeOperation = 'source-in';
  surface.drawImage(dry(), 0, 0, width, height);
  pen.save();
  pen.globalAlpha = 0.55;
  pen.globalCompositeOperation = 'multiply';
  pen.filter = 'blur(1.5px)';
  pen.drawImage(alongTrail(left, width, layers, (sheet) => shadeWall(sheet, TRAIL, look.ledge)), 0, 0);
  pen.restore();
  pen.drawImage(tread, 0, 0);
}

function valleyWindow(tile, look) {
  const left = tile * TILE - MARGIN;
  const width = TILE + 2 * MARGIN;
  const layers = engraveValley(left, width);
  const paint = paintValley(left, width, look, layers);
  return washShape(width, height, (pen) => {
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(paint, 0, 0, width, height);
    if (look.stars) pen.drawImage(starfield(left, width, layers), 0, 0);
    paintTrail(pen, left, width, look, layers);
    pen.drawImage(linework(layers, width, look.ink), 0, 0);
  });
}

function paintTile(canvas, tile, look) {
  canvas.width = TILE;
  canvas.height = height;
  canvas.getContext('2d').drawImage(valleyWindow(tile, look), -MARGIN, 0);
}

export const drawValley1 = (canvas) => paintTile(canvas, 0, DAYLIGHT);
export const drawValley2 = (canvas) => paintTile(canvas, 1, DAYLIGHT);
export const drawValley3 = (canvas) => paintTile(canvas, 2, DAYLIGHT);
export const drawValley4 = (canvas) => paintTile(canvas, 3, DAYLIGHT);
export const drawValley1Night = (canvas) => paintTile(canvas, 0, MOONLIGHT);
export const drawValley2Night = (canvas) => paintTile(canvas, 1, MOONLIGHT);
export const drawValley3Night = (canvas) => paintTile(canvas, 2, MOONLIGHT);
export const drawValley4Night = (canvas) => paintTile(canvas, 3, MOONLIGHT);
