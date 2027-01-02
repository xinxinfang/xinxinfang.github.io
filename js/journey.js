import { Turntable } from './turntable.js';
import { CAIRNS, skyline } from './valley.js';

export const STOPS = ['home', 'experience', 'projects', 'elsewhere'];
const LEAD_GAP = 12;
const FADE_OUT = 160;
const HEADINGS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export const stopAt = (url) => {
  const { origin, pathname } = new URL(url, window.location.href);
  if (origin !== window.location.origin) return undefined;
  const place = pathname.replace(/(index\.html)?$/, '').split('/').filter(Boolean);
  if (!place.length) return 'home';
  return place.length === 1 ? STOPS.slice(1).find((stop) => stop === place[0]) : undefined;
};

const addressOf = (stop) => (stop === 'home' ? '/' : `/${stop}/`);

export class Journey {
  constructor({ herd, guide, still, say }) {
    Object.assign(this, { herd, guide, still, say, pages: new Map(), trip: 0 });
    this.stop = document.body.dataset.stop;
    guide.place(this.stop);
    this.setTable(document.querySelector('main'));
    this.watchMarkers(document.querySelector('main'));
    document.addEventListener('click', (event) => this.follow(event));
    document.addEventListener('keydown', (event) => this.stroll(event));
    window.addEventListener('popstate', () => this.go(stopAt(window.location.href)));
    document.fonts.ready.then(() => this.placeMarkers());
  }

  prefetch() {
    STOPS.forEach((stop) => this.load(stop));
  }

  load(stop) {
    if (!this.pages.has(stop)) {
      const page = fetch(addressOf(stop), { cache: 'no-cache' }).then(async (reply) => {
        if (!reply.ok) throw new Error(`${reply.status}`);
        return new DOMParser().parseFromString(await reply.text(), 'text/html');
      });
      page.catch(() => this.pages.delete(stop));
      this.pages.set(stop, page);
    }
    return this.pages.get(stop);
  }

  follow(event) {
    const link = event.target.closest('a[href]');
    if (!link || link.target || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const stop = stopAt(link.href);
    if (!stop) return;
    event.preventDefault();
    this.visit(stop);
  }

  stroll(event) {
    const heading = HEADINGS[event.key];
    if (!heading || event.repeat || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.key === 'ArrowDown' && window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 2) return;
    if (event.key === 'ArrowUp' && window.scrollY > 2) return;
    const stop = STOPS[STOPS.indexOf(this.stop) + heading];
    if (!stop) return;
    event.preventDefault();
    this.visit(stop);
  }

  visit(stop) {
    if (stop === this.stop) return;
    window.history.pushState(null, '', addressOf(stop));
    this.go(stop);
  }

  async go(stop) {
    if (stop === this.stop) return;
    this.trip += 1;
    const { trip } = this;
    const legs = Math.abs(STOPS.indexOf(stop) - STOPS.indexOf(this.stop));
    const seconds = this.still ? 0 : 0.9 + legs * 0.35;
    this.stop = stop;
    this.markerWatch?.disconnect();
    const old = document.querySelector('main');
    const leaving = old.animate({ opacity: 0 }, { duration: this.still ? 0 : FADE_OUT, easing: 'ease-out', fill: 'forwards' });
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.dataset.stop = stop;
    this.herd.travel(seconds);
    this.guide.walk(stop, seconds);
    document.querySelectorAll('.trail a').forEach((link) => {
      if (stopAt(link.href) === stop) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    try {
      const [page] = await Promise.all([this.load(stop), leaving.finished]);
      if (trip === this.trip) this.arrive(page, seconds);
    } catch {
      if (trip === this.trip) window.location.assign(addressOf(stop));
    }
  }

  arrive(page, seconds) {
    const main = document.importNode(page.querySelector('main'), true);
    main.style.setProperty('--glide', `${Math.max(0, seconds - FADE_OUT / 1000)}s`);
    main.classList.add('arriving');
    this.setTable(main);
    document.querySelector('main').replaceWith(main);
    document.title = page.title;
    this.watchMarkers(main);
    const heading = main.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  setTable(main) {
    const plates = main.querySelector('.plates');
    if (plates) new Turntable(plates, this);
  }

  watchMarkers(main) {
    this.markerWatch?.disconnect();
    this.markerWatch = new ResizeObserver(() => this.placeMarkers());
    this.markerWatch.observe(main);
  }

  placeMarkers() {
    const list = document.querySelector('.climb');
    if (!list) return;
    const { unit, sceneTop, half, target, canvas } = this.herd;
    const stage = canvas.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    const before = (x) => box.left - stage.left - (x - target + half) * unit;
    list.querySelectorAll('li').forEach((row, i) => {
      const { x, y } = CAIRNS[i];
      const drop = (y - sceneTop) * unit - (box.top - stage.top + row.offsetTop + row.clientTop);
      const reach = Math.max(0, before(skyline(y) + LEAD_GAP));
      row.style.setProperty('--back', `${before(x)}px`);
      row.style.setProperty('--drop', `${drop}px`);
      row.querySelector('.lead path').setAttribute('d', `M0 0 C${-reach * 0.45} 0 ${-reach * 0.55} ${drop} ${-reach} ${drop}`);
    });
  }
}
