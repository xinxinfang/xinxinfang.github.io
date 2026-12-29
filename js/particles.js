import { PALETTE, clamp } from './ink.js';

const PARTICLES = {
  confetti(ctx, { size, age, color }) {
    ctx.scale(1, Math.cos(age * 11 + size));
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.fillRect(-size / 2, -size / 3, size, size * 0.66);
    ctx.strokeRect(-size / 2, -size / 3, size, size * 0.66);
  },
  streamer(ctx, { size, age, color }) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.34;
    ctx.beginPath();
    for (let i = 0; i <= 22; i += 1) ctx.lineTo((i - 11) * size * 0.3, Math.sin(i * 0.9 + age * 6) * size * 0.6);
    ctx.stroke();
  },
  puff(ctx, { size, age, life, color }) {
    const radius = size * (0.6 + (age / life) * 0.7);
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.6, Math.PI * 1.1, Math.PI * 1.7);
    ctx.stroke();
  },
  bolt(ctx, { size, color }) {
    const shape = new Path2D(`M${size * 0.2} ${-size} L${-size * 0.45} ${size * 0.12} L${-size * 0.02} ${size * 0.12} L${-size * 0.2} ${size} L${size * 0.5} ${-size * 0.2} L${size * 0.06} ${-size * 0.2} Z`);
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke(shape);
    ctx.fill(shape);
  },
  dust(ctx, { size, age, life, color }) {
    ctx.globalAlpha *= 0.7;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, size * (0.5 + age / life), 0, Math.PI * 2);
    ctx.fill();
  },
  heart(ctx, { size, color, age }) {
    ctx.translate(Math.sin(age * 3) * size * 0.3, 0);
    const shape = new Path2D(`M0 ${size * 0.8} C${-size * 1.3} ${-size * 0.1} ${-size * 0.7} ${-size} 0 ${-size * 0.35} C${size * 0.7} ${-size} ${size * 1.3} ${-size * 0.1} 0 ${size * 0.8} Z`);
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.fill(shape);
    ctx.stroke(shape);
  },
  star(ctx, { size, color, age }) {
    const glow = size * (0.8 + Math.sin(age * 9) * 0.2);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const reach = i % 2 ? glow * 0.3 : glow;
      ctx.lineTo(Math.cos((i * Math.PI) / 4) * reach, Math.sin((i * Math.PI) / 4) * reach);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();
  },
  note(ctx, { size, color, double, age }) {
    ctx.translate(Math.sin(age * 4) * size * 0.4, 0);
    ctx.fillStyle = color;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    const heads = double ? [0, size * 1.1] : [0];
    heads.forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.36, 0);
      ctx.lineTo(x + size * 0.36, -size * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, 0, size * 0.42, size * 0.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.lineWidth = size * 0.2;
    ctx.beginPath();
    ctx.moveTo(size * 0.33, -size * 1.5);
    if (double) ctx.lineTo(size * 1.5, -size * 1.5);
    else ctx.quadraticCurveTo(size * 0.8, -size * 1.2, size * 0.8, -size * 0.8);
    ctx.stroke();
  },
};

export function paintParticle(ctx, bit) {
  ctx.save();
  ctx.globalAlpha = clamp((bit.life - bit.age) / (bit.life * 0.35));
  ctx.translate(bit.x, bit.y);
  ctx.rotate(bit.turn);
  ctx.lineCap = 'round';
  PARTICLES[bit.kind](ctx, bit);
  ctx.restore();
}
