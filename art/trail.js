import { clamp, mix, noise, random, smooth } from '../js/ink.js';
import { drawLine } from './scenery.js';

const STRIDE = 2;
const RADIANS = Math.PI / 180;

function soften(values, reach) {
  const last = values.length - 1;
  return values.map((_, i) => {
    let [sum, load] = [0, 0];
    for (let k = -reach * 2; k <= reach * 2; k += 1) {
      const weight = Math.exp(-(k * k) / (reach * reach));
      sum += values[clamp(i + k, 0, last)] * weight;
      load += weight;
    }
    return sum / load;
  });
}

function between(stops, count) {
  const steps = stops.slice(1).flatMap((to, i) => {
    const from = stops[i];
    const parts = count(from, to);
    return Array.from({ length: parts }, (_, k) => from.map((value, n) => mix(value, to[n], k / parts)));
  });
  return [...steps, stops.at(-1)];
}

function circleMountain({ cone, elevation, groundNear, groundFar }, route) {
  const steps = between(route, ([turn, up], [turned, higher]) => (
    Math.max(2, Math.round(Math.abs(turned - turn) / 0.6) + Math.round(Math.abs(higher - up) * 200))
  ));
  const turns = soften(steps.map(([turn]) => turn * RADIANS), 7);
  const ups = soften(steps.map(([, up]) => up), 7);
  const place = (turn, radius) => [cone.x + Math.cos(turn) * radius * cone.reach, 0.5 - Math.sin(turn) * radius / cone.depth];
  const ground = (z) => mix(groundNear, groundFar, z);
  const slope = turns.map((turn, i) => {
    let radius = 0.975;
    while (radius > 0 && elevation(...place(turn, radius)) < ups[i] * cone.rise) radius -= 0.004;
    return radius;
  });
  const [close, loose, smoothest] = [3, 16, 26].map((reach) => soften(slope, reach));
  const covered = (x, y, z) => {
    for (let near = 0; near < z - 0.012; near += 1 / 420) {
      if (ground(near) - elevation(x, near) < y - 7) return true;
    }
    return false;
  };
  return turns.map((turn, i) => {
    const up = ups[i];
    const radius = mix(close[i], loose[i], smooth(0.62, 0.76, up));
    const [x, z] = place(turn, radius);
    const y = ground(z) - up * cone.rise;
    const facing = Math.sin(turn);
    const sway = (radius - smoothest[i]) * mix(1.3, -0.8, smooth(0.45, 0.85, up)) * Math.abs(facing) * smooth(0.02, 0.14, up);
    return {
      x: x + Math.cos(turn) * sway * 260,
      y: y + facing * sway * 240,
      wide: mix(27, 8, Math.pow(up, 0.8)) * mix(1.12, 0.62, smooth(0, 0.62, z)),
      hidden: facing < 0.1 || covered(x, y, z),
    };
  });
}

function pace(spots) {
  return spots.slice(1).reduce((paced, to) => {
    const from = paced.at(-1);
    const size = Math.hypot(to.x - from.x, to.y - from.y);
    for (let gone = STRIDE; gone <= size; gone += STRIDE) {
      const share = gone / size;
      paced.push({ x: mix(from.x, to.x, share), y: mix(from.y, to.y, share), wide: mix(from.wide, to.wide, share), hidden: to.hidden });
    }
    return paced;
  }, [spots[0]]);
}

function stretches(spots) {
  const split = (list, same) => list.reduce((groups, one) => {
    if (groups.length && same(groups.at(-1).at(-1), one)) groups.at(-1).push(one);
    else groups.push([one]);
    return groups;
  }, []);
  const alike = (one, other) => one.hidden === other.hidden;
  const steady = split(spots, alike).flatMap((group, i, all) => {
    const flicker = i > 0 && i < all.length - 1 && group.length < (group[0].hidden ? 5 : 9);
    return flicker ? group.map((spot) => ({ ...spot, hidden: !spot.hidden })) : group;
  });
  return split(steady, alike).filter((group) => !group[0].hidden && group.length > 24);
}

export function layTrail({ peak, approach, route, seed, meadow }) {
  const rock = noise(seed);
  const climb = circleMountain(peak, route);
  const walk = between([...approach, [climb[0].x, climb[0].y, climb[0].wide]], () => 40).map(([x, y, wide]) => ({ x, y, wide, hidden: false }));
  return stretches(pace([...walk, ...climb])).map((stretch) => stretch.map((spot, i) => {
    const from = stretch[Math.max(0, i - 4)];
    const to = stretch[Math.min(stretch.length - 1, i + 4)];
    const size = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const [across, down] = [(to.x - from.x) / size, (to.y - from.y) / size];
    const { x, y, wide } = spot;
    const half = (wide / 2) * mix(0.55, 1, Math.abs(down)) * (1 + rock.layered(x / 30, y / 24, 3) * 0.7);
    const edge = [Math.abs(down) * -Math.sign(across * down) * half, Math.abs(across) * half];
    const wild = 1 - smooth(meadow - 55, meadow - 20, y);
    const drop = mix(0.5, 1.5, clamp(0.5 + rock.layered(x / 60, y / 28, 3) * 1.4));
    return {
      x, y, wide, half, wild,
      wall: wide * drop * smooth(0.2, 0.7, Math.abs(across)) * wild,
      low: [x + edge[0], y + edge[1]],
      high: [x - edge[0], y - edge[1]],
    };
  }));
}

export function treadTrail(pen, trail, color) {
  pen.strokeStyle = color;
  pen.fillStyle = color;
  pen.lineCap = 'round';
  trail.forEach((stretch) => stretch.slice(1).forEach((here, i) => {
    const last = stretch[i];
    pen.lineWidth = here.half * 1.9;
    drawLine(pen, last.x, last.y, here.x, here.y);
    pen.beginPath();
    [last.low, here.low, here.high, last.high].forEach((point) => pen.lineTo(...point));
    pen.fill();
  }));
}

export function shadeWall(pen, trail, color) {
  pen.fillStyle = color;
  trail.forEach((stretch) => stretch.forEach(({ low: [x, y], wall }) => {
    if (wall > 1) pen.fillRect(x - STRIDE, y, STRIDE * 2, wall * 1.1 + 2);
  }));
}

export function engraveTrail(pen, trail, { seed, paper, ink }) {
  const rock = noise(seed);
  const rand = random(seed);
  pen.lineCap = 'round';
  shadeWall(pen, trail, paper);
  pen.strokeStyle = ink;
  trail.flat().forEach(({ low: [x, y], wall, wide }) => {
    if (wall < 2 || rand() > 0.8 || rock.layered(x / 44, y / 60 + 9, 2) < -0.2) return;
    const from = x + rand.between(-1, 1);
    pen.lineWidth = rand.between(1, 2) * mix(0.75, 1.15, clamp(wide / 24));
    drawLine(pen, from, y, from + rand.between(-0.8, 1.2), y + wall * rand.between(0.4, 1.15));
  });
  treadTrail(pen, trail, paper);
  pen.strokeStyle = ink;
  [{ side: 'low', weight: 2.1, bare: -0.45 }, { side: 'high', weight: 1.5, bare: -0.12 }].forEach(({ side, weight, bare }, i) => {
    trail.forEach((stretch) => stretch.slice(1).forEach((here, k) => {
      const [from, to] = [stretch[k][side], here[side]];
      const ragged = rock.layered(here.x / 34 + i * 40, here.y / 60, 3);
      const turning = Math.hypot(to[0] - from[0], to[1] - from[1]) > STRIDE * 3;
      if (turning || ragged < bare + (1 - here.wild) * 0.4) return;
      pen.lineWidth = weight * mix(0.7, 1.1, clamp(here.wide / 26)) * (1 + ragged * 0.5);
      drawLine(pen, ...from, ...to);
    }));
  });
}
