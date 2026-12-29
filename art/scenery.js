import { clamp, mix, noise, random, smooth } from '../js/ink.js';

export const BARE = -9999;

export function engraveRelief(ctx, options) {
  const { width, height, elevation, groundNear, groundFar, depthSteps, paper, ink, seed } = options;
  const { left = 0, density = 1, light = [-0.78, 0.5, 0.36], bias = 0, relief = 1, shadow = [0.3, 0.95], stipple = 0.02, reach = 22 } = options;
  const columns = width;
  const heights = new Float32Array(columns * depthSteps);
  for (let z = 0; z < depthSteps; z += 1) {
    for (let x = 0; x < columns; x += 1) {
      heights[z * columns + x] = elevation(left + x, z / depthSteps);
    }
  }
  const depthAt = new Int16Array(width * height).fill(-1);
  for (let x = 0; x < columns; x += 1) {
    let top = height;
    for (let z = 0; z < depthSteps; z += 1) {
      const ground = mix(groundNear, groundFar, z / depthSteps);
      if (heights[z * columns + x] === BARE) {
        top = Math.min(top, Math.round(ground));
        continue;
      }
      const y = Math.max(0, Math.round(ground - heights[z * columns + x]));
      for (let row = top - 1; row >= y; row -= 1) depthAt[row * width + x] = z;
      top = Math.min(top, y);
    }
  }

  const fill = ctx.createImageData(width, height);
  const [r, g, b] = hexToRgb(paper);
  for (let i = 0; i < depthAt.length; i += 1) {
    if (depthAt[i] < 0) continue;
    fill.data.set([r, g, b, 255], i * 4);
  }
  const layer = new OffscreenCanvas(width, height);
  const pen = layer.getContext('2d');
  pen.putImageData(fill, 0, 0);

  const zScale = (groundNear - groundFar) / depthSteps;
  const length = Math.hypot(...light);
  const sun = light.map((value) => value / length);
  const surface = (px, py) => {
    const x = Math.round(px);
    const y = Math.round(py);
    if (x < 2 || y < 0 || x >= width - 2 || y >= height) return null;
    const z = depthAt[y * width + x];
    if (z < 2 || z >= depthSteps - 2) return null;
    const at = z * columns + x;
    if ([at - 2, at + 2, at - 2 * columns, at + 2 * columns].some((near) => heights[near] === BARE)) return null;
    const slopeX = ((heights[at + 2] - heights[at - 2]) / 4) * relief;
    const slopeZ = ((heights[at + 2 * columns] - heights[at - 2 * columns]) / 4) * relief;
    const size = Math.hypot(slopeX, 1, slopeZ);
    const lit = (-slopeX * sun[0] + sun[1] + slopeZ * sun[2]) / size;
    const vx = -slopeX;
    const vz = -slopeZ;
    const fall = -(slopeX * vx + slopeZ * vz);
    const vy = -vz * zScale + fall;
    return { z, dark: clamp(1 - lit + bias), vx, vy };
  };

  const rand = random(seed);
  pen.strokeStyle = ink;
  pen.lineCap = 'round';
  const gap = 4.2 / density;
  for (let gy = 0; gy < height; gy += gap) {
    for (let gx = 0; gx < width; gx += gap) {
      let x = gx + rand() * gap;
      let y = gy + rand() * gap;
      const start = surface(x, y);
      if (!start) continue;
      const weight = smooth(shadow[0], shadow[1], start.dark);
      if (rand() > weight * 0.95 + stipple) continue;
      const steps = Math.round(mix(1, reach, smooth(0.05, 0.6, weight)) * rand.between(0.6, 1.3));
      pen.lineWidth = mix(0.9, 1.9, weight) * rand.between(0.8, 1.15);
      pen.beginPath();
      pen.moveTo(x, y);
      let previous = start;
      for (let i = 0; i < steps; i += 1) {
        const here = surface(x, y);
        if (!here || Math.abs(here.z - previous.z) > 14) break;
        const speed = Math.hypot(here.vx, here.vy) || 1;
        x += (here.vx / speed) * 1.6;
        y += (here.vy / speed) * 1.6;
        pen.lineTo(x, y);
        previous = here;
      }
      pen.stroke();
    }
  }

  pen.fillStyle = ink;
  for (let x = 1; x < width - 1; x += 1) {
    for (let y = 1; y < height - 1; y += 1) {
      const here = depthAt[y * width + x];
      const above = depthAt[(y - 1) * width + x];
      if (here < 3) continue;
      const edge = above < 0 || above - here > 26;
      if (edge) pen.fillRect(x - 0.6, y - 0.7, 1.6, 1.8);
    }
  }
  ctx.drawImage(layer, left, 0);
}

function hexToRgb(hex) {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

function crownClumps(x, y, radius, rand) {
  const wide = radius > 60;
  const count = wide ? 9 : Math.round(mix(3, 5, smooth(18, 48, radius)));
  const ring = Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * (1 + (i + 0.5) / count) + rand.between(-0.12, 0.12);
    const reach = radius * rand.between(0.52, 0.66);
    return {
      x: x + Math.cos(angle) * reach * (wide ? 1.22 : 1.04),
      y: y + Math.sin(angle) * reach * 0.8,
      size: radius * (wide ? rand.between(0.34, 0.44) : rand.between(0.42, 0.54)),
    };
  });
  const skirt = wide ? 6 : 2;
  const lower = Array.from({ length: skirt }, (_, i) => ({
    x: x + mix(-0.86, 0.86, (i + 0.5) / skirt) * radius * (wide ? 1.2 : 0.8),
    y: y + radius * rand.between(0.12, 0.3),
    size: radius * rand.between(0.32, 0.42),
  }));
  const heart = Array.from({ length: wide ? 5 : 1 }, () => ({
    x: x + rand.between(-0.4, 0.4) * radius,
    y: y + rand.between(-0.24, 0.1) * radius,
    size: radius * rand.between(0.36, 0.5),
  }));
  return [...ring, ...heart, ...lower].sort((a, b) => a.y - b.y);
}

function scallopedDisc(pen, { x, y, size }, rand) {
  const bumps = Math.max(8, Math.round(size / 2.6));
  pen.beginPath();
  for (let i = 0; i <= bumps; i += 1) {
    const angle = (i / bumps) * Math.PI * 2;
    const reach = size * rand.between(0.92, 1.05);
    const px = x + Math.cos(angle) * reach;
    const py = y + Math.sin(angle) * reach * 0.92;
    const turn = angle - Math.PI / bumps;
    const bulge = size * 1.13;
    if (i === 0) pen.moveTo(px, py);
    else pen.quadraticCurveTo(x + Math.cos(turn) * bulge, y + Math.sin(turn) * bulge * 0.92, px, py);
  }
  pen.closePath();
}

export function engraveTree(pen, { x, y, radius, shade, rand, paper, ink, trunk = false }) {
  if (trunk) engraveTrunk(pen, x, y, radius, rand, paper, ink);
  const clumps = crownClumps(x, y, radius, rand);
  const detail = smooth(18, 110, radius);
  pen.lineCap = 'round';
  clumps.forEach((clump) => {
    scallopedDisc(pen, clump, rand);
    pen.lineWidth = mix(1.9, 2.3, detail);
    pen.strokeStyle = paper;
    pen.stroke();
    pen.fillStyle = ink;
    pen.fill();
    const height = (clump.y - y) / radius;
    const sunny = clamp(0.98 - (clump.x - x) / radius * 0.3 - height * 0.5 - shade, 0.12, 1.25);
    const marks = Math.round((clump.size * clump.size) / mix(3.7, 4, detail));
    for (let i = 0; i < marks; i += 1) {
      const angle = rand() * Math.PI * 2;
      const reach = Math.sqrt(rand()) * 0.94;
      const nx = Math.cos(angle) * reach;
      const ny = Math.sin(angle) * reach;
      const lit = clamp(mix(0.1, 0.27, detail) - nx * 0.46 - ny * 0.92);
      if (rand() > lit * sunny) continue;
      const leaf = rand.between(1.2, 2.3) * mix(0.9, 1.45, detail);
      const face = Math.atan2(ny - 0.35, nx - 0.2) + rand.between(-0.5, 0.5);
      pen.lineWidth = rand.between(0.9, 1.5) * mix(1, 1.2, detail);
      pen.beginPath();
      pen.arc(clump.x + nx * clump.size, clump.y + ny * clump.size * 0.92, leaf, face - 1.15, face + 1.15);
      pen.stroke();
    }
  });
}

function engraveTrunk(pen, x, y, radius, rand, paper, ink) {
  const base = y + radius * 1.12;
  const thick = radius * 0.1;
  pen.lineJoin = 'round';
  [-0.62, -0.25, 0.3, 0.66].forEach((lean) => {
    const tipX = x + lean * radius;
    const tipY = y + radius * 0.18;
    pen.beginPath();
    pen.moveTo(x, base - radius * 0.36);
    pen.quadraticCurveTo(x + lean * radius * 0.3, y + radius * 0.5, tipX, tipY);
    pen.lineWidth = radius * 0.085;
    pen.strokeStyle = ink;
    pen.stroke();
  });
  pen.beginPath();
  pen.moveTo(x - thick * 2.1, base);
  pen.quadraticCurveTo(x - thick * 0.7, base - radius * 0.16, x - thick * 0.9, y + radius * 0.3);
  pen.lineTo(x + thick * 0.9, y + radius * 0.3);
  pen.quadraticCurveTo(x + thick * 0.8, base - radius * 0.16, x + thick * 2.3, base);
  pen.closePath();
  pen.fillStyle = paper;
  pen.strokeStyle = ink;
  pen.lineWidth = 2;
  pen.fill();
  pen.stroke();
  for (let i = 0; i < 34; i += 1) {
    const at = rand.between(-0.25, 0.85);
    const py = rand.between(y + radius * 0.42, base - 6);
    pen.lineWidth = rand.between(1.2, 2.4);
    line(pen, x + thick * at, py, x + thick * at + rand.between(-1, 1.6), py + rand.between(5, 14));
  }
  for (let i = 0; i < radius * 1.5; i += 1) {
    const spread = rand.between(-0.5, 1.5);
    const py = base + rand.between(-2, radius * 0.16) * (1 - Math.abs(spread - 0.5) * 0.7);
    pen.lineWidth = rand.between(1, 1.9);
    line(pen, x + spread * radius, py, x + spread * radius + rand.between(8, 26), py + rand.between(-0.8, 0.8));
  }
}

export function engraveCloud(pen, { x, y, size, seed, paper, ink }) {
  const rand = random(seed);
  const puffs = [[-1.5, 0.02, 0.36], [-0.95, -0.2, 0.5], [-0.25, -0.46, 0.68], [0.5, -0.26, 0.55], [1.1, -0.08, 0.42], [1.62, 0.06, 0.28]]
    .map(([px, py, r]) => [x + px * size, y + py * size, r * size * rand.between(0.92, 1.08)]);
  pen.save();
  pen.beginPath();
  pen.rect(x - size * 3, y - size * 2, size * 6, size * 2.12);
  pen.clip();
  pen.lineCap = 'round';
  puffs.forEach(([px, py, r]) => {
    pen.beginPath();
    pen.arc(px, py, r, 0, Math.PI * 2);
    pen.strokeStyle = ink;
    pen.lineWidth = 5;
    pen.stroke();
  });
  puffs.forEach(([px, py, r]) => {
    pen.beginPath();
    pen.arc(px, py, r, 0, Math.PI * 2);
    pen.fillStyle = paper;
    pen.fill();
  });
  pen.strokeStyle = ink;
  puffs.forEach(([px, py, r], i) => {
    [0.8, 0.62, 0.44].forEach((ring, k) => {
      pen.lineWidth = 2 - k * 0.45;
      pen.beginPath();
      pen.arc(px, py, r * ring, Math.PI * (1.08 + k * 0.08), Math.PI * (i % 2 ? 1.72 : 1.86) - k * 0.2);
      pen.stroke();
    });
  });
  pen.restore();
  pen.strokeStyle = ink;
  for (let i = 0; i < 17; i += 1) {
    const reach = size * rand.between(0.3, 1.5);
    const px = x + rand.between(-1.7, 1.1) * size;
    pen.lineWidth = rand.between(1.2, 2.2);
    line(pen, px, y + size * 0.12 + i * 0.3, px + reach * 0.5, y + size * 0.12 + i * 0.3);
  }
}

export function engraveLake(pen, { left, right, top, bottom, seed, paper, ink }) {
  const rand = random(seed);
  pen.fillStyle = paper;
  pen.fillRect(left, top, right - left, bottom - top);
  pen.strokeStyle = ink;
  pen.lineCap = 'round';
  pen.lineWidth = 2;
  line(pen, left, top, right, top);
  let y = top + 5;
  while (y < bottom) {
    const depth = (y - top) / (bottom - top);
    let x = left + rand() * 40;
    while (x < right) {
      const center = Math.abs((x - (left + right) / 2) / (right - left));
      const reach = mix(30, 120, depth) * rand.between(0.4, 1.6);
      pen.lineWidth = mix(1.4, 2.4, depth) * rand.between(0.8, 1.2);
      if (rand() > mix(0.62, 0.05, center * 2)) line(pen, x, y, Math.min(right, x + reach), y);
      x += reach + mix(8, 40, depth) * rand.between(0.5, 1.8);
    }
    y += mix(5, 9, depth);
  }
}

function line(pen, x1, y1, x2, y2) {
  pen.beginPath();
  pen.moveTo(x1, y1);
  pen.lineTo(x2, y2);
  pen.stroke();
}

export function engraveTuft(pen, { x, y, size, rand, ink, blades = 13 }) {
  pen.strokeStyle = ink;
  pen.lineCap = 'round';
  for (let i = 0; i < blades; i += 1) {
    const lean = (i / (blades - 1)) * 2 - 1 + rand.between(-0.14, 0.14);
    const reach = size * rand.between(0.6, 1.08) * (1 - Math.abs(lean) * 0.36);
    const root = x + lean * size * 0.2;
    pen.lineWidth = clamp(size * 0.052, 0.9, 3.2) * rand.between(0.75, 1.2);
    pen.beginPath();
    pen.moveTo(root, y);
    pen.quadraticCurveTo(root + lean * size * 0.22, y - reach * 0.7, x + lean * size * 0.88, y - reach);
    pen.stroke();
  }
  pen.lineWidth = 1.2;
  for (let i = 0; i < 4; i += 1) {
    const px = x + rand.between(-0.4, 0.4) * size;
    line(pen, px, y + rand.between(1, 5), px + size * rand.between(0.3, 0.8), y + rand.between(1, 5));
  }
}

export function engraveReeds(pen, { x, y, size, rand, ink, stems = 11 }) {
  pen.strokeStyle = ink;
  pen.fillStyle = ink;
  pen.lineCap = 'round';
  for (let i = 0; i < stems; i += 1) {
    const lean = (i / (stems - 1)) * 2 - 1 + rand.between(-0.16, 0.16);
    const reach = size * rand.between(0.5, 1.05) * (1 - Math.abs(lean) * 0.3);
    const root = x + lean * size * 0.36;
    const tip = root + lean * size * rand.between(0.1, 0.3);
    pen.lineWidth = rand.between(1.2, 2.3);
    pen.beginPath();
    pen.moveTo(root, y + rand.between(-2, 5));
    pen.quadraticCurveTo(root + lean * size * 0.03, y - reach * 0.6, tip, y - reach);
    pen.stroke();
    if (rand() > 0.32) continue;
    pen.beginPath();
    pen.ellipse(tip, y - reach, size * 0.026 + 1, size * 0.09 + 2, lean * 0.2, 0, Math.PI * 2);
    pen.fill();
  }
}

function trailPoints({ at, from, to }) {
  return Array.from({ length: to - from + 1 }, (_, i) => ({ x: at(from + i), y: from + i, down: i / (to - from) }));
}

export function engraveTrail(pen, { at, from, to, casing, dash }) {
  const points = trailPoints({ at, from, to });
  pen.lineCap = 'round';
  pen.strokeStyle = casing;
  points.slice(1).forEach((point, i) => {
    pen.lineWidth = mix(8, 19, point.down);
    line(pen, points[i].x, points[i].y, point.x, point.y);
  });
  if (!dash) return;
  pen.strokeStyle = dash;
  let walked = 0;
  points.slice(1).forEach((point, i) => {
    const step = Math.hypot(point.x - points[i].x, point.y - points[i].y);
    const pace = mix(11, 25, point.down);
    pen.lineWidth = mix(2.6, 6.2, point.down);
    if (walked % pace < pace * 0.42) line(pen, points[i].x, points[i].y, point.x, point.y);
    walked += step;
  });
}

export function engraveMeadow(pen, { left = 0, width, top, bottom, seed, paper, ink, tufts, dashes, minTuft = 9, maxTuft = 46 }) {
  const rand = random(seed);
  const shape = noise(seed + 1);
  pen.beginPath();
  pen.moveTo(left, bottom);
  for (let x = left; x <= left + width; x += 6) pen.lineTo(x, top(x));
  pen.lineTo(left + width, bottom);
  pen.closePath();
  pen.fillStyle = paper;
  pen.fill();
  pen.strokeStyle = ink;
  pen.lineCap = 'round';
  for (let i = 0; i < dashes; i += 1) {
    const x = left + rand() * width;
    const start = top(x);
    const depth = Math.pow(rand(), 0.85);
    const y = mix(start + 3, bottom, depth);
    if (shape.layered(x / 210, y / 44, 3) < 0.02 - rand() * 0.16) continue;
    pen.lineWidth = mix(0.8, 1.9, depth) * rand.between(0.75, 1.2);
    const reach = mix(6, 26, depth) * rand.between(0.5, 1.4);
    line(pen, x, y, x + reach, y + rand.between(-1.2, 1.2));
  }
  const plants = Array.from({ length: tufts }, () => {
    const x = left + rand() * width;
    const depth = Math.pow(rand(), 0.9);
    return { x, depth, y: mix(top(x) + 8, bottom + 12, depth) };
  }).filter(({ x, y }) => shape.layered(x / 260 + 40, y / 90, 3) > -0.09)
    .sort((a, b) => a.y - b.y);
  plants.forEach(({ x, y, depth }) => {
    const size = mix(minTuft, maxTuft, depth) * rand.between(0.65, 1.25);
    engraveTuft(pen, { x, y, size, rand, ink, blades: Math.round(mix(7, 17, depth)) });
  });
}
