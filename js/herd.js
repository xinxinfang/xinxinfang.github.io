import { alpacaSprites, drawAlpaca } from './alpaca.js';
import { DUETS } from './duets.js';
import { Follow } from './follow.js';
import { amble, blend, gallop, graze, idle, nap, prance } from './gaits.js';
import { PALETTE, clamp, mix } from './ink.js';
import { OUTFITS, WARES } from './outfits.js';
import { paintParticle } from './particles.js';
import { TRICKS } from './tricks.js';
import { PLAINS, VALLEY } from './valley.js';
import { blowWhirlwind, castWhirlwind, paintWhirlwind, restWhirlwind, whirlwindCostume } from './whirlwind.js';

const GAITS = { prance: prance.at, amble: amble.at, gallop: gallop.at, graze, idle, nap };
const SPEED = { prance: prance.speed, amble: amble.speed };
const EASE_SECONDS = 0.4;
const BOW_SECONDS = 0.95;
const TURN = { look: 11, follow: 10, narrowest: 0.3, hop: 9 };
const PACE_CHANGE = 8;
const FALL = 7;
const SPRINT = 380;
const LIE_DOWN_SECONDS = 0.9;
const RUN_CLOCK = 1.35;
const TIES = { neck: { x: 18, y: -21 }, back: { x: -33, y: -12 } };
const GROUND = { line: 1294, far: 1306, audience: 1366, stage: 1436, near: 1452 };
const WHIRLWIND = 'whirlwind';
const REPERTOIRE = ['popper', WHIRLWIND, 'tennis', 'guitar', 'dressUp', 'capture', 'backflip', 'piano', 'serenade', 'maracas', 'pronk'];
const between = (low, high) => low + Math.random() * (high - low);
const ease = (value) => value * value * (3 - 2 * value);
const scaleAt = (y) => mix(1.06, 1.88, (y - GROUND.far) / (GROUND.near - GROUND.far));
const shuffled = (list) => list.map((item) => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);
const unwound = (pose) => ({ ...pose, spin: (pose.spin ?? 0) - Math.PI * 2 * Math.round((pose.spin ?? 0) / (Math.PI * 2)) });
const cardWidth = (turn) => (Math.sign(turn) || 1) * Math.max(TURN.narrowest, Math.abs(turn));
const kneel = (pose, progress) => ({ ...pose, tilt: (pose.tilt ?? 0) + Math.sin(progress * Math.PI) * 0.13 });

class Alpaca {
  constructor({ x, y, sprites, mode, facing, outfit = {}, gap = 0 }) {
    Object.assign(this, { x, y, sprites, mode, facing, outfit, gap, ties: {} });
    this.home = y;
    this.turn = facing;
    this.gaze = facing;
    this.pace = 0;
    this.follow = new Follow();
    this.size = 1;
    this.rise = 0;
    this.anchor = 122;
    this.mood = Math.random() * 6;
    this.clock = Math.random() * 4;
    this.until = this.clock + between(0.5, 4);
    this.trick = null;
    this.duet = null;
    this.storm = null;
    this.run = null;
    this.halted = false;
    this.cues = new Set();
    this.easing = 1;
    this.ease = EASE_SECONDS;
    this.shown = GAITS[mode](this.clock, this.mood);
    this.before = this.shown;
  }

  get scale() {
    return scaleAt(this.y);
  }

  get roped() {
    return this.gap > 0;
  }

  get free() {
    return !this.trick && !this.duet && !this.storm && !this.run;
  }

  point(x, y) {
    return { x: this.x + x * this.scale * this.facing, y: this.y + y * this.scale };
  }

  restart(seconds = EASE_SECONDS) {
    this.before = unwound(this.shown);
    this.easing = 0;
    this.ease = seconds;
  }

  shift(mode, seconds, easeSeconds) {
    this.restart(easeSeconds);
    this.mode = mode;
    this.until = this.clock + seconds;
  }

  start(name) {
    this.restart();
    this.trick = { ...TRICKS[name], name, time: 0 };
    this.cues.clear();
  }

  contains(x, y) {
    const dx = Math.abs(x - this.x) / this.scale;
    const dy = (y - this.y) / this.scale;
    return dx < 66 && dy > -186 && dy < 12;
  }
}

export class Herd {
  constructor(canvas, { world, still = false, onAct }) {
    Object.assign(this, { canvas, world, still, onAct });
    this.ctx = canvas.getContext('2d');
    this.resting = false;
    this.particles = [];
    this.repertoire = REPERTOIRE.filter((name) => !still || name !== WHIRLWIND);
    this.bag = [...this.repertoire];
    this.wardrobe = shuffled(OUTFITS);
    this.danceUntil = 0;
    this.time = 0;
    this.nextMeeting = between(9, 14);
    this.visible = false;
    this.frame = 0;
    this.glide = null;
    this.duet = null;
    this.storm = null;
    this.alpacas = [];
    this.measure();
    this.alpacas = [...meadowHerd(this.view()), ...caravanHerd(this.view())];
    if (still) this.alpacas.forEach((alpaca) => alpaca.shift('idle', Infinity));
    this.listen();
  }

  listen() {
    new ResizeObserver(() => {
      this.measure();
      this.paint();
    }).observe(this.canvas);
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.wake();
    }).observe(this.canvas);
    document.addEventListener('visibilitychange', () => this.wake());
    const stage = this.canvas.parentElement;
    stage.addEventListener('pointermove', (event) => {
      stage.style.cursor = this.find(event) ? 'pointer' : '';
    });
    stage.addEventListener('click', (event) => {
      const alpaca = this.find(event);
      if (alpaca) this.perform(alpaca);
    });
  }

  get wanderers() {
    return this.alpacas.filter(({ roped }) => !roped);
  }

  get target() {
    return Number(getComputedStyle(this.world).getPropertyValue('--camera'));
  }

  measure() {
    const box = this.canvas.getBoundingClientRect();
    this.density = Math.min(window.devicePixelRatio || 1, 2);
    this.unit = Math.max(box.width / VALLEY.span, box.height / VALLEY.height);
    this.sceneTop = VALLEY.height - box.height / this.unit;
    this.half = box.width / this.unit / 2;
    this.canvas.width = Math.round(box.width * this.density);
    this.canvas.height = Math.round(box.height * this.density);
    this.lookAt(this.glide ? this.camera : this.target);
  }

  lookAt(camera) {
    if (!this.glide && this.camera !== undefined) this.wanderers.forEach((alpaca) => { alpaca.x += camera - this.camera; });
    this.camera = camera;
    this.left = camera - this.half;
    this.right = camera + this.half;
    this.world.style.transform = this.glide ? `translateX(${(this.half - camera) * this.unit}px)` : '';
  }

  view() {
    return { left: this.left, right: this.right, unit: this.unit, half: this.half, camera: this.camera, sceneTop: this.sceneTop };
  }

  travel(seconds) {
    this.dropEverything();
    const to = this.target;
    const heading = this.glide ? this.glide.to : this.camera;
    if (this.still || !this.visible || !seconds) {
      this.wanderers.filter(({ run }) => run).forEach((alpaca) => {
        alpaca.x = this.camera + alpaca.run.to - heading;
        alpaca.run = null;
        this.settle(alpaca);
      });
      this.glide = null;
      this.lookAt(to);
      this.paint();
      return;
    }
    const room = Math.max(0, this.half - 130);
    this.wanderers.forEach((alpaca) => {
      const spot = clamp((alpaca.run ? alpaca.run.to : alpaca.x) - heading, -room, room);
      alpaca.run = { from: alpaca.x, to: to + spot, lag: Math.random() };
      alpaca.facing = Math.sign(alpaca.run.to - alpaca.x) || 1;
      alpaca.shift('gallop', Infinity, 0.18);
    });
    this.glide = { from: this.camera, to, time: 0, seconds };
    this.lookAt(this.camera);
    this.wake();
  }

  find(event) {
    const box = this.canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / this.unit + this.left;
    const y = (event.clientY - box.top) / this.unit + this.sceneTop;
    return [...this.alpacas].sort((a, b) => b.y - a.y).find((alpaca) => alpaca.contains(x, y));
  }

  perform(alpaca) {
    if (!alpaca.free) return;
    const name = this.nextAct(alpaca);
    if (name === WHIRLWIND) this.whirl(alpaca);
    else if (DUETS[name]) this.pair(name, alpaca, this.partnerFor(alpaca));
    else this.solo(name, alpaca);
    this.wake();
  }

  nextAct(alpaca) {
    const fits = (name) => {
      if (name === WHIRLWIND) return !alpaca.roped && this.alpacas.every(({ free }) => free);
      return TRICKS[name] || (!alpaca.roped && !this.duet && this.partnerFor(alpaca));
    };
    if (!this.bag.some(fits)) this.bag.push(...shuffled(this.repertoire));
    return this.bag.splice(this.bag.findIndex(fits), 1)[0];
  }

  partnerFor(alpaca) {
    const apart = (other) => Math.abs(other.x - alpaca.x);
    return this.wanderers.filter((other) => other !== alpaca && other.free).sort((a, b) => apart(a) - apart(b))[0];
  }

  solo(name, alpaca) {
    alpaca.start(name);
    this.onAct?.(`An alpaca ${TRICKS[name].label}.`);
  }

  pair(name, lead, partner) {
    const act = DUETS[name];
    const scale = scaleAt(GROUND.stage);
    const side = Math.sign(partner.x - lead.x) || 1;
    const reach = (act.gap * scale) / 2;
    const room = Math.max(0, this.half - reach - 80 * scale);
    const center = clamp((lead.x + partner.x) / 2, this.camera - room, this.camera + room);
    const marks = [center - side * reach, center + side * reach];
    const cast = [lead, partner];
    const longest = Math.max(...cast.map((alpaca, i) => Math.abs(marks[i] - alpaca.x)));
    this.duet = {
      act, lead, partner, cast, center, side, scale, marks,
      from: cast.map(({ x, y }) => ({ x, y })),
      walk: clamp(longest / 780, 0.4, 1.5),
      seconds: act.seconds,
      time: 0,
      ready: false,
    };
    cast.forEach((alpaca, i) => {
      alpaca.duet = this.duet;
      alpaca.facing = Math.sign(marks[i] - alpaca.x) || alpaca.facing;
      alpaca.restart(0.2);
      alpaca.cues.clear();
    });
    if (name === 'nuzzle') return;
    this.onAct?.(act.label);
  }

  whirl(hero) {
    this.storm = castWhirlwind({ ...this.view(), hero, crowd: this.alpacas.filter((alpaca) => alpaca !== hero && Math.abs(alpaca.x - this.camera) < this.half + 120), resting: this.resting });
    this.storm.cast.forEach((alpaca) => {
      alpaca.storm = this.storm;
      alpaca.restart(alpaca === hero ? 0.3 : 0.7);
    });
    this.onAct?.('An alpaca rides in on a cloud and fans up a whirlwind.');
  }

  endWhirl() {
    const { cast } = this.storm;
    restWhirlwind(this.storm, this.camera);
    this.storm = null;
    this.nextMeeting = this.time + between(20, 36);
    cast.forEach((alpaca) => {
      alpaca.storm = null;
      this.settle(alpaca, this.resting ? LIE_DOWN_SECONDS : EASE_SECONDS);
    });
  }

  dropEverything() {
    if (this.duet) this.endDuet();
    if (this.storm) this.endWhirl();
    this.alpacas.forEach((alpaca) => { alpaca.trick = null; });
  }

  endDuet() {
    const { cast } = this.duet;
    this.duet = null;
    this.nextMeeting = this.time + between(20, 36);
    cast.forEach((alpaca) => {
      alpaca.duet = null;
      alpaca.size = 1;
      this.settle(alpaca, this.resting ? LIE_DOWN_SECONDS : EASE_SECONDS);
    });
  }

  nextOutfit(alpaca) {
    const next = this.wardrobe.shift();
    this.wardrobe.push(next);
    if (next === alpaca.outfit) return this.nextOutfit(alpaca);
    const { back, neck } = alpaca.outfit;
    return alpaca.roped ? { ...next, back: next.back ?? back, neck } : next;
  }

  dance(beat) {
    this.danceUntil = this.time + 0.2;
    this.danceBeat = beat;
  }

  spawn(particle) {
    this.particles.push({ age: 0, ...particle });
  }

  rest(value) {
    this.resting = value;
    this.dropEverything();
    this.alpacas.filter(({ run }) => !run).forEach((alpaca) => this.settle(alpaca, value ? LIE_DOWN_SECONDS : 0.6));
    if (!this.visible) {
      this.update(LIE_DOWN_SECONDS);
      this.paint();
    }
    this.wake();
  }

  settle(alpaca, seconds) {
    if (this.resting) alpaca.shift('nap', Infinity, seconds);
    else if (this.still) alpaca.shift('idle', Infinity, seconds);
    else alpaca.shift(alpaca.roped ? 'amble' : 'idle', between(0.8, 2.4), seconds);
  }

  get paused() {
    return this.resting || this.still;
  }

  get busy() {
    return this.glide || this.duet || this.storm || this.particles.length > 0 || this.alpacas.some(({ trick, easing }) => trick || easing < 1);
  }

  wake() {
    if (this.frame || !this.visible || document.hidden) return;
    this.last = performance.now();
    const tick = (now) => {
      const seconds = clamp((now - this.last) / 1000, 0, 0.05);
      this.last = now;
      this.update(seconds);
      this.paint();
      const carryOn = this.visible && !document.hidden && (!this.paused || this.busy);
      this.frame = carryOn ? requestAnimationFrame(tick) : 0;
    };
    this.frame = requestAnimationFrame(tick);
  }

  update(seconds) {
    this.time += seconds;
    if (this.glide) this.advanceGlide(seconds);
    const halted = this.alpacas.some(({ roped, trick }) => roped && trick);
    this.alpacas.forEach((alpaca) => this.advance(alpaca, seconds, halted && alpaca.roped));
    if (this.duet) this.advanceDuet(seconds);
    if (this.storm && !blowWhirlwind(this.storm, seconds, this.view())) this.endWhirl();
    this.alpacas.forEach(({ follow, x, scale, shown, rise }) => follow.step(x / scale, (shown.lift ?? 0) - rise / scale, seconds));
    if (!this.duet && !this.storm && !this.paused && !this.glide && this.time > this.nextMeeting) this.meet();
    this.particles = this.particles.filter((bit) => {
      bit.age += seconds;
      const slow = Math.exp(-bit.drag * seconds);
      bit.vx *= slow;
      bit.vy = bit.vy * slow + bit.gravity * seconds;
      bit.x += bit.vx * seconds;
      bit.y += bit.vy * seconds;
      bit.turn += bit.spin * seconds;
      return bit.age < bit.life;
    });
  }

  meet() {
    this.nextMeeting = this.time + between(20, 36);
    const lead = shuffled(this.wanderers.filter(({ free }) => free))[0];
    const partner = lead && this.partnerFor(lead);
    if (partner) this.pair('nuzzle', lead, partner);
  }

  advanceGlide(seconds) {
    const { glide } = this;
    glide.time = Math.min(glide.seconds, glide.time + seconds);
    const camera = mix(glide.from, glide.to, ease(glide.time / glide.seconds));
    if (glide.time < glide.seconds) {
      this.lookAt(camera);
      return;
    }
    this.lookAt(glide.to);
    this.glide = null;
    this.world.style.transform = '';
  }

  advance(alpaca, seconds, halted) {
    alpaca.clock += seconds * (alpaca.run ? RUN_CLOCK : 1);
    alpaca.easing = Math.min(1, alpaca.easing + seconds / alpaca.ease);
    alpaca.gaze = mix(alpaca.facing, alpaca.gaze, Math.exp(-seconds * TURN.look));
    alpaca.turn = mix(alpaca.gaze, alpaca.turn, Math.exp(-seconds * TURN.follow));
    if (alpaca.duet || alpaca.storm) return;
    alpaca.rise *= Math.exp(-seconds * FALL);
    if (alpaca.trick) {
      this.advanceTrick(alpaca, seconds);
      return;
    }
    if (halted !== alpaca.halted) {
      alpaca.halted = halted;
      alpaca.restart();
    }
    const stepping = this.keepDepth(alpaca, seconds);
    if (alpaca.run) this.advanceRun(alpaca, seconds);
    const watching = !alpaca.roped && !alpaca.run && !this.paused && this.watch(alpaca);
    const moving = halted || watching ? 'idle' : alpaca.mode;
    alpaca.pace = alpaca.run ? 0 : mix(SPEED[moving] ?? 0, alpaca.pace, Math.exp(-seconds * PACE_CHANGE));
    alpaca.x += alpaca.turn * alpaca.pace * alpaca.scale * seconds;
    if (alpaca.roped) this.loopCaravan(alpaca);
    else if (!this.paused && !alpaca.run && !watching) this.wander(alpaca);
    let pose = GAITS[stepping && moving === 'idle' ? 'amble' : moving](alpaca.clock, alpaca.mood);
    if (this.time < this.danceUntil && !this.resting) pose = this.sway(pose, alpaca);
    alpaca.shown = blend(alpaca.before, pose, ease(alpaca.easing));
    if (alpaca.mode === 'nap') alpaca.shown = kneel(alpaca.shown, alpaca.easing);
  }

  keepDepth(alpaca, seconds) {
    if (alpaca.roped || this.paused) return false;
    const goal = this.duet ? Math.min(alpaca.home, GROUND.audience) : alpaca.home;
    const step = clamp(goal - alpaca.y, -70 * seconds, 70 * seconds);
    alpaca.y += step;
    return Math.abs(step) > 0.01;
  }

  watch(alpaca) {
    if (!this.duet?.ready) {
      if (alpaca.watching) this.settle(alpaca);
      alpaca.watching = false;
      return false;
    }
    if (!alpaca.watching) alpaca.shift('idle', Infinity);
    alpaca.watching = true;
    const { act, time, center, side, scale } = this.duet;
    const focus = center + (act.focus?.(time) ?? 0) * side * scale;
    if (Math.abs(focus - alpaca.x) > 40) alpaca.facing = Math.sign(focus - alpaca.x);
    return true;
  }

  advanceRun(alpaca, seconds) {
    const { run } = alpaca;
    const progress = this.glide ? clamp((this.glide.time / this.glide.seconds) * 1.16 - run.lag * 0.16) : 1;
    alpaca.x = mix(run.from, run.to, ease(progress));
    if (progress > 0.08 && progress < 0.86 && Math.random() < seconds * 9) this.kickDust(alpaca);
    if (progress < 1) return;
    alpaca.run = null;
    this.settle(alpaca, this.resting ? LIE_DOWN_SECONDS : EASE_SECONDS);
  }

  kickDust(alpaca) {
    const from = alpaca.point(-34, -4);
    this.spawn({
      kind: 'dust', x: from.x, y: from.y, vx: alpaca.facing * between(300, 700), vy: -between(20, 70), drag: 2.6, gravity: -10,
      life: between(0.35, 0.6), size: between(8, 17) * alpaca.scale, color: PALETTE.sand, turn: 0, spin: 0,
    });
  }

  advanceTrick(alpaca, seconds) {
    const { trick } = alpaca;
    trick.time += seconds;
    if (trick.travel) alpaca.x += alpaca.facing * trick.travel(trick.time) * alpaca.scale * seconds;
    trick.during?.(trick.time, alpaca, this);
    alpaca.shown = blend(alpaca.before, trick.pose(trick.time, { left: trick.seconds - trick.time }), alpaca.easing);
    if (trick.time < trick.seconds) return;
    alpaca.trick = null;
    this.settle(alpaca, this.resting ? LIE_DOWN_SECONDS : EASE_SECONDS);
  }

  advanceDuet(seconds) {
    const { duet } = this;
    const { act, cast, from, marks, side } = duet;
    duet.time += seconds;
    if (!duet.ready) {
      const progress = ease(clamp(duet.time / duet.walk));
      cast.forEach((alpaca, i) => {
        alpaca.x = mix(from[i].x, marks[i], progress);
        alpaca.y = mix(from[i].y, GROUND.stage, progress);
        const swift = Math.abs(marks[i] - from[i].x) / duet.walk > SPRINT;
        alpaca.shown = blend(alpaca.before, (swift ? gallop : prance).at(alpaca.clock), alpaca.easing);
      });
      if (progress < 1) return;
      Object.assign(duet, { ready: true, time: 0 });
      cast.forEach((alpaca, i) => {
        alpaca.facing = i ? -side : side;
        alpaca.restart(0.25);
      });
      return;
    }
    act.during(duet.time, duet, this);
    const mood = { left: duet.seconds - duet.time };
    duet.lead.shown = blend(duet.lead.before, act.lead(duet.time, mood), duet.lead.easing);
    duet.partner.shown = blend(duet.partner.before, act.partner(duet.time, mood), duet.partner.easing);
    duet.partner.size = act.size?.(duet.time) ?? 1;
    duet.partner.anchor = act.anchor?.(duet.time) ?? 122;
    if (duet.time >= duet.seconds) this.endDuet();
  }

  sway(pose, alpaca) {
    const beat = Math.sin((this.danceBeat * Math.PI) / 0.4 + (alpaca.mood > 3 ? Math.PI : 0));
    return { ...pose, neck: (pose.neck ?? 0) + beat * 0.13, head: (pose.head ?? 0) - beat * 0.1, lift: (pose.lift ?? 0) + Math.abs(beat) * 5 };
  }

  loopCaravan(alpaca) {
    if (alpaca.x > PLAINS + this.half + 160) alpaca.x -= Math.max(this.half * 2 + 340, 5 * alpaca.gap);
  }

  wander(alpaca) {
    if (alpaca.x < this.left + 90 && alpaca.facing < 0) alpaca.facing = 1;
    if (alpaca.x > this.right - 90 && alpaca.facing > 0) alpaca.facing = -1;
    if (alpaca.clock < alpaca.until) return;
    if (alpaca.mode === 'prance') {
      if (this.crowded(alpaca)) {
        alpaca.until += 0.5;
        return;
      }
      alpaca.shift('idle', between(1.2, 4));
      return;
    }
    if (alpaca.mode === 'graze') {
      alpaca.shift('idle', between(1.1, 2.6), BOW_SECONDS);
      return;
    }
    if (Math.random() < 0.5) {
      alpaca.shift('graze', between(3.5, 8), BOW_SECONDS);
      return;
    }
    if (Math.random() < 0.45) alpaca.facing *= -1;
    alpaca.shift('prance', between(2.4, 6));
  }

  crowded(alpaca) {
    return this.wanderers.some((other) => other !== alpaca && Math.abs(other.x - alpaca.x) < 105 * alpaca.scale);
  }

  paint() {
    const { ctx, unit, density, duet } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(unit * density, 0, 0, unit * density, -this.left * unit * density, -this.sceneTop * unit * density);
    if (duet?.act.dusk && duet.ready) this.paintDusk(ctx, duet);
    const seen = this.alpacas.filter(({ x }) => x > this.left - 220 && x < this.right + 220).sort((a, b) => a.y - b.y);
    if (this.storm) paintWhirlwind(ctx, this.storm, this.view(), seen, (alpaca) => this.paintAlpaca(ctx, alpaca));
    else {
      const caravan = seen.filter(({ roped }) => roped).sort((a, b) => a.x - b.x);
      caravan.forEach((alpaca) => this.paintAlpaca(ctx, alpaca));
      this.paintRope(ctx, caravan);
      seen.filter(({ roped, duet: busy }) => !roped && !busy).forEach((alpaca) => this.paintAlpaca(ctx, alpaca));
    }
    if (duet) {
      this.paintProps(ctx, duet, 'behind');
      duet.cast.forEach((alpaca) => this.paintAlpaca(ctx, alpaca));
      this.paintProps(ctx, duet, 'front');
    }
    this.particles.forEach((bit) => paintParticle(ctx, bit));
  }

  paintProps(ctx, { act, time, seconds, center, side, scale, ready }, layer) {
    if (!ready || !act[layer]) return;
    const grown = ease(clamp(time / 0.3)) * ease(clamp((seconds - time) / 0.3));
    if (grown <= 0) return;
    ctx.save();
    ctx.translate(center, GROUND.stage);
    ctx.scale(side * scale * grown, scale * grown);
    act[layer](ctx, time);
    ctx.restore();
  }

  paintDusk(ctx, { time, seconds }) {
    const shade = ctx.createLinearGradient(0, 900, 0, VALLEY.height);
    shade.addColorStop(0, 'rgb(18 30 84 / 0)');
    shade.addColorStop(0.45, 'rgb(18 30 84 / 0.5)');
    shade.addColorStop(1, 'rgb(18 30 84 / 0.66)');
    ctx.save();
    ctx.globalAlpha = clamp(time / 1.4) * clamp((seconds - time) / 0.6);
    ctx.fillStyle = shade;
    ctx.fillRect(this.left, 900, this.right - this.left, VALLEY.height - 900);
    ctx.restore();
  }

  paintAlpaca(ctx, alpaca) {
    const { shown, scale, trick, duet, storm, rise, size, anchor } = alpaca;
    if (size <= 0.02) return;
    const height = clamp((rise / scale - (shown.lift ?? 0)) / 130);
    ctx.save();
    ctx.translate(alpaca.x, alpaca.y);
    ctx.globalAlpha = 0.34 * (1 - height * 0.6) * (1 - clamp(rise / 420)) * Math.min(1, size);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.7 * scale;
    for (let i = 0; i < 6; i += 1) {
      const reach = (58 - Math.abs(i - 2) * 11) * scale * (1 - height * 0.4);
      ctx.beginPath();
      ctx.moveTo(-reach + i * 3 * scale, (i * 2.5 - 4) * scale);
      ctx.lineTo(reach + i * 5 * scale, (i * 2.5 - 4) * scale);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.translate(0, -rise);
    const width = cardWidth(alpaca.turn);
    const hop = shown.folded ? 0 : (1 - Math.abs(alpaca.turn)) * TURN.hop;
    ctx.scale(width * scale, scale);
    ctx.translate(0, -anchor * (1 - size) - hop);
    ctx.scale(size, size);
    const costume = trick?.wear?.(trick.time, alpaca) ?? (duet?.ready ? duet.act.wear?.[duet.cast.indexOf(alpaca)] : null) ?? (storm && whirlwindCostume(storm, alpaca));
    const pose = { ...alpaca.follow.dress(shown, Math.sign(width)), glance: cardWidth(alpaca.gaze) / width, clock: alpaca.clock };
    const wear = { ...alpaca.outfit, ...costume };
    drawAlpaca(ctx, alpaca.sprites, pose, alpaca.roped ? { ...wear, ...this.tiesOf(alpaca, wear) } : wear);
    ctx.restore();
  }

  tiesOf(alpaca, wear) {
    const { unit, density } = this;
    return Object.fromEntries(Object.entries(TIES).map(([slot, spot]) => [slot, wear[slot] && ((ctx, ...rest) => {
      wear[slot](ctx, ...rest);
      const { x, y } = ctx.getTransform().transformPoint(spot);
      alpaca.ties[slot] = { x: x / (unit * density) + this.left, y: y / (unit * density) + this.sceneTop };
    })]));
  }

  paintRope(ctx, line) {
    ctx.strokeStyle = PALETTE.field;
    ctx.fillStyle = PALETTE.field;
    ctx.lineWidth = 2.2;
    line.slice(1).forEach((ahead, i) => {
      const behind = line[i];
      if (ahead.x - behind.x > behind.gap * 1.3 || behind.trick || ahead.trick || this.resting) return;
      const from = behind.ties.neck;
      const to = ahead.ties.back;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo((from.x + to.x) / 2, Math.max(from.y, to.y) + 24, to.x, to.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(to.x, to.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function meadowHerd({ left, right, half, unit }) {
  const fleeces = ['cream', 'cobalt', 'fawn', 'cream', 'lilac', 'rose', 'cobalt', 'fawn'];
  const flock = Object.fromEntries([...new Set(fleeces)].map((fleece, i) => [fleece, alpacaSprites({ fleece, seed: 4 + i * 5, resolution: 3 })]));
  const count = clamp(Math.round((half * 2 * unit) / 195), 4, 8);
  return Array.from({ length: count }, (_, i) => new Alpaca({
    x: mix(left + 170, right - 170, (i + 0.5) / count) + between(-40, 40),
    y: mix(GROUND.far, GROUND.near, ((i * 5) % count) / (count - 1)),
    sprites: flock[fleeces[i]],
    mode: ['idle', 'graze', 'prance', 'graze'][i % 4],
    facing: i % 4 === 2 && i < 4 ? -1 : 1,
  }));
}

function caravanHerd({ half }) {
  const flock = ['cobalt', 'cream', 'fawn'].map((fleece, i) => alpacaSprites({ fleece, seed: 40 + i * 3, resolution: 3 }));
  const wares = [WARES.andean, WARES.checker, WARES.suits];
  const gap = 215;
  const count = clamp(Math.round((half * 2) / 430), 3, 5);
  return Array.from({ length: count }, (_, i) => new Alpaca({
    x: PLAINS + (i - (count - 1) / 2) * gap,
    y: GROUND.line,
    sprites: flock[i % 3],
    mode: 'amble',
    facing: 1,
    outfit: wares[i % 3],
    gap,
  }));
}
