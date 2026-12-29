export const PALETTE = {
  ink: '#1f419f',
  field: '#123696',
  paper: '#f1ebdb',
  sand: '#e8d5b9',
  blush: '#d79ca7',
  apricot: '#dcab87',
  butter: '#dcc182',
  sage: '#98b795',
  aqua: '#87b5bc',
  lilac: '#a59ecd',
};

export const NIGHT = {
  ink: '#0a1338',
  field: '#0c1536',
  paper: '#141f4a',
  land: '#33427c',
};

export const PASTELS = ['blush', 'apricot', 'butter', 'sage', 'aqua', 'lilac'].map((name) => PALETTE[name]);

export function random(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.between = (low, high) => low + next() * (high - low);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

export function noise(seed) {
  const rand = random(seed);
  const table = Array.from({ length: 512 }, () => rand() * 2 - 1);
  const cell = (x, y) => table[(((x * 73) ^ (y * 179)) & 511)];
  const ease = (t) => t * t * (3 - 2 * t);
  const single = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = ease(x - xi);
    const v = ease(y - yi);
    const top = cell(xi, yi) * (1 - u) + cell(xi + 1, yi) * u;
    const bottom = cell(xi, yi + 1) * (1 - u) + cell(xi + 1, yi + 1) * u;
    return top * (1 - v) + bottom * v;
  };
  const layered = (x, y, octaves = 5) => {
    let sum = 0;
    let gain = 0.5;
    let scale = 1;
    for (let i = 0; i < octaves; i += 1) {
      sum += single(x * scale + i * 17, y * scale - i * 31) * gain;
      gain *= 0.5;
      scale *= 2.03;
    }
    return sum;
  };
  const ridged = (x, y, octaves = 5) => {
    let sum = 0;
    let gain = 0.5;
    let scale = 1;
    for (let i = 0; i < octaves; i += 1) {
      sum += (1 - Math.abs(single(x * scale + i * 13, y * scale + i * 7))) * gain;
      gain *= 0.5;
      scale *= 2.07;
    }
    return sum;
  };
  return { layered, ridged };
}

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from, to, amount) => from + (to - from) * amount;
export const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
