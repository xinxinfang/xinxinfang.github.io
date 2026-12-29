import { clamp, mix, noise, smooth } from '../js/ink.js';

const toRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

export function watercolor({ left = 0, width, height, paper, seed, scale = 2 }) {
  const w = Math.round(width / scale);
  const h = Math.round(height / scale);
  const base = toRgb(paper);
  const sheet = new Float32Array(w * h * 3);
  for (let i = 0; i < sheet.length; i += 1) sheet[i] = base[i % 3];
  const flow = noise(seed);
  const grit = noise(seed + 7);

  const softened = (mask, blur) => {
    const canvas = new OffscreenCanvas(w, h);
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.filter = `blur(${blur / scale}px)`;
    pen.drawImage(mask, 0, 0, w, h);
    return pen.getImageData(0, 0, w, h).data;
  };

  const wash = ({ mask, tint, blur = 26, wander = 22, strength = 1, shift = [8, -8], pool = 0.5, replace = true }) => {
    const alpha = mask ? softened(mask, blur) : null;
    const pigments = tint.colors.map(toRgb);
    const turned = (tint.toward ?? tint.colors).map(toRgb);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const fx = left + x * scale;
        const fy = y * scale;
        const driftX = flow.layered(fx / 130, fy / 130, 3);
        const driftY = flow.layered(fx / 130 + 90, fy / 130 + 40, 3);
        let cover = 1;
        let rim = 0;
        if (alpha) {
          const sx = clamp(Math.round((fx - shift[0] + driftX * wander) / scale) - left / scale, 0, w - 1);
          const sy = clamp(Math.round((fy - shift[1] + driftY * wander) / scale), 0, h - 1);
          const value = alpha[(sy * w + sx) * 4 + 3] / 255;
          cover = smooth(0.4, 0.58, value);
          rim = smooth(0.42, 0.58, value) * (1 - smooth(0.6, 0.96, value));
        }
        if (cover <= 0) continue;
        const bloom = flow.layered(fx / 380 + 20, fy / 300 + 70, 5);
        const back = flow.layered(fx / 170 + 300, fy / 150 + 10, 5);
        const vein = 1 - smooth(0, 0.05, Math.abs(back - 0.09));
        const grain = grit.layered(fx / 5, fy / 5, 2);
        const amount = clamp(tint.amount(fx, fy, bloom, back)) * strength;
        const mottle = tint.mottle ? tint.mottle(fx) : 1;
        const load = clamp(amount * (0.86 + bloom * 0.9 * mottle + grain * 0.24) + rim * pool * amount + vein * 0.13 * mottle * amount, 0, 1.25);
        const hue = clamp(tint.hue(fx, fy, bloom, back)) * (pigments.length - 1);
        const low = Math.min(pigments.length - 2, Math.floor(hue));
        const turn = tint.turn ? tint.turn(fx) : 0;
        const at = (y * w + x) * 3;
        for (let c = 0; c < 3; c += 1) {
          const early = mix(pigments[low][c], pigments[low + 1][c], hue - low);
          const late = mix(turned[low][c], turned[low + 1][c], hue - low);
          const pigment = mix(early, late, turn);
          const under = replace ? mix(sheet[at + c], base[c], cover) : sheet[at + c];
          sheet[at + c] = clamp(under * mix(1, pigment / base[c], load * cover));
        }
      }
    }
  };

  const dry = () => {
    const small = new OffscreenCanvas(w, h);
    const pen = small.getContext('2d');
    const image = pen.createImageData(w, h);
    for (let i = 0; i < w * h; i += 1) {
      for (let c = 0; c < 3; c += 1) image.data[i * 4 + c] = Math.round(sheet[i * 3 + c] * 255);
      image.data[i * 4 + 3] = 255;
    }
    pen.putImageData(image, 0, 0);
    return small;
  };

  return { wash, dry };
}

export function washShape(width, height, draw) {
  const canvas = new OffscreenCanvas(width, height);
  draw(canvas.getContext('2d'));
  return canvas;
}
