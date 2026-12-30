import { Guide } from './guide.js';
import { Herd } from './herd.js';
import { Journey, STOPS } from './journey.js';

const find = (id) => document.getElementById(id);
const say = (news) => { find('news').textContent = news; };
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const herd = new Herd(find('herd'), {
  world: find('valley'),
  still,
  onAct: say,
});

const guide = new Guide(find('guide'), find('path'), { stops: STOPS, still });
const journey = new Journey({ herd, guide, still, say });

find('night').addEventListener('click', ({ currentTarget }) => {
  const night = currentTarget.getAttribute('aria-pressed') !== 'true';
  currentTarget.setAttribute('aria-pressed', String(night));
  document.documentElement.dataset.theme = night ? 'night' : 'day';
  document.querySelector('meta[name="theme-color"]').content = night ? '#141f4a' : '#f1ebdb';
  herd.rest(night);
  guide.rest(night);
});

const lookAhead = () => {
  journey.prefetch();
  document.documentElement.classList.add('settled');
  find('valley').querySelectorAll('img').forEach((tile) => { tile.loading = 'eager'; });
};

if (document.readyState === 'complete') lookAhead();
else window.addEventListener('load', lookAhead, { once: true });

window.alpacas = { herd, guide, journey };
