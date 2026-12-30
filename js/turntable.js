const SLOP = 6;
const ARROWS = {
  Previous: { way: 1, path: 'M14.5 5 8 12l6.5 7' },
  Next: { way: -1, path: 'M9.5 5 16 12l-6.5 7' },
};

const around = (value, size) => ((value % size) + size) % size;

export class Turntable {
  constructor(list, { say }) {
    const projects = [...list.querySelectorAll('article')];
    const plates = projects.map((project) => project.querySelector('.plate'));
    Object.assign(this, { list, say, projects, plates, step: 360 / projects.length, angle: 0 });
    list.style.setProperty('--n', projects.length);
    plates.forEach((plate, i) => plate.style.setProperty('--i', i));
    list.classList.add('turning');
    this.show();
    if (projects.length < 2) return;
    list.append(this.arrows());
    list.addEventListener('dragstart', (event) => event.preventDefault());
    list.addEventListener('pointerdown', (event) => this.grab(event));
    list.addEventListener('pointermove', (event) => this.pull(event));
    list.addEventListener('pointerup', () => this.release());
    list.addEventListener('pointercancel', () => this.release());
    list.addEventListener('click', (event) => this.press(event));
  }

  get front() {
    return around(Math.round(-this.angle / this.step), this.projects.length);
  }

  arrows() {
    const box = document.createElement('div');
    box.className = 'turners';
    box.innerHTML = Object.entries(ARROWS).map(([name, { path }]) => `<button type="button" class="icon" aria-label="${name} project" title="${name} project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`).join('');
    Object.values(ARROWS).forEach(({ way }, i) => box.children[i].addEventListener('click', () => this.rest(this.angle + way * this.step)));
    return box;
  }

  show() {
    this.list.style.setProperty('--wheel', `${this.angle}deg`);
    this.projects.forEach((project, i) => {
      const facing = i === this.front;
      project.classList.toggle('front', facing);
      this.plates[i].tabIndex = facing ? 0 : -1;
      this.plates[i].ariaHidden = String(!facing);
    });
  }

  rest(angle) {
    this.angle = Math.round(angle / this.step) * this.step;
    this.show();
    const title = this.projects[this.front].querySelector('h2 a').textContent;
    this.say(`${title}, project ${this.front + 1} of ${this.projects.length}`);
  }

  grab({ target, clientX, isPrimary, button }) {
    this.grip = isPrimary && !button && target.closest('.plate') ? { from: clientX, angle: this.angle } : undefined;
  }

  pull({ clientX, pointerId }) {
    if (!this.grip || this.grip.done) return;
    const distance = clientX - this.grip.from;
    if (!this.grip.moved) {
      if (Math.abs(distance) < SLOP) return;
      this.grip.moved = true;
      this.list.setPointerCapture(pointerId);
      this.list.classList.add('held');
    }
    this.angle = this.grip.angle + (distance / this.plates[0].offsetWidth) * this.step;
    this.show();
  }

  release() {
    if (!this.grip || this.grip.done) return;
    this.grip.done = true;
    if (!this.grip.moved) return;
    this.list.classList.remove('held');
    this.rest(this.angle);
  }

  press(event) {
    const dragged = event.detail && this.grip?.moved;
    const i = this.plates.indexOf(event.target.closest('.plate'));
    if (dragged) event.preventDefault();
    if (dragged || i < 0 || i === this.front) return;
    event.preventDefault();
    this.rest(this.angle - (around(i * this.step + this.angle + 180, 360) - 180));
  }
}
