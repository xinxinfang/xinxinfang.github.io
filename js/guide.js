import { ALPACA_HEIGHT, alpacaSprites, drawAlpaca } from './alpaca.js';
import { blend, idle, nap, prance } from './gaits.js';
import { mix } from './ink.js';

const TALL = 42;
const ease = (value) => value * value * (3 - 2 * value);

export class Guide {
  constructor(canvas, path, { stops, still }) {
    Object.assign(this, { canvas, path, stops, still, facing: 1, resting: false, walking: false, frame: 0, clock: 0 });
    this.box = path.ownerSVGElement.viewBox.baseVal;
    this.sprites = alpacaSprites({ fleece: 'cream', seed: 9, resolution: 1 });
    this.pose = idle(0);
    this.x = 0;
    new ResizeObserver(() => this.paint()).observe(canvas);
  }

  spot(stop) {
    return (this.stops.indexOf(stop) + 0.5) / this.stops.length;
  }

  place(stop) {
    cancelAnimationFrame(this.frame);
    this.walking = false;
    this.x = this.spot(stop);
    this.paint();
  }

  walk(stop, seconds) {
    const from = this.x;
    const to = this.spot(stop);
    if (this.still || !seconds || from === to) {
      this.place(stop);
      return;
    }
    this.facing = Math.sign(to - from);
    this.walking = true;
    this.animate(seconds, (progress) => {
      this.x = mix(from, to, ease(progress));
      return prance.at(this.clock * 1.2);
    });
  }

  rest(value) {
    this.resting = value;
    if (this.walking) return;
    this.animate(0.9, () => (value ? nap(0) : idle(0)));
  }

  animate(seconds, step) {
    cancelAnimationFrame(this.frame);
    const before = this.pose;
    const start = performance.now();
    const tick = (now) => {
      const time = Math.max(0, now - start) / 1000;
      const progress = Math.min(1, time / seconds);
      this.clock = time;
      const settled = this.resting ? nap(0) : idle(0);
      const arrival = blend(step(progress), settled, (progress - 0.88) / 0.12);
      this.pose = blend(before, arrival, ease(Math.min(1, time / Math.min(0.9, seconds * 0.4))));
      this.paint();
      if (progress < 1) this.frame = requestAnimationFrame(tick);
      else this.walking = false;
    };
    this.frame = requestAnimationFrame(tick);
  }

  groundAt(fraction) {
    const goal = fraction * this.box.width;
    let low = 0;
    let high = this.path.getTotalLength();
    for (let i = 0; i < 14; i += 1) {
      const middle = (low + high) / 2;
      if (this.path.getPointAtLength(middle).x < goal) low = middle;
      else high = middle;
    }
    return this.path.getPointAtLength(low).y / this.box.height;
  }

  paint() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const density = Math.min(window.devicePixelRatio || 1, 3);
    const ctx = this.canvas.getContext('2d');
    this.canvas.width = Math.round(width * density);
    this.canvas.height = Math.round(height * density);
    ctx.scale(density, density);
    ctx.translate(this.x * width, this.groundAt(this.x) * height + 1);
    ctx.scale((this.facing * TALL) / ALPACA_HEIGHT, TALL / ALPACA_HEIGHT);
    drawAlpaca(ctx, this.sprites, this.pose);
  }
}
