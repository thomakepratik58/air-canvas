export type P = { x: number; y: number };
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export const mirror = (p: P) => ({ x: 1 - p.x, y: p.y });
export class Grip {
  down = false;
  armed = false;
  since = -1;
  side = "";
  last = 0;
  cursor?: P;
  reset() {
    this.down = this.armed = false;
    this.since = -1;
    this.cursor = undefined;
  }
  step(h: P[], side: string, time: number, threshold = 0.32, alpha = 0.45) {
    if (side !== this.side || time - this.last > 350) this.reset();
    this.last = time;
    this.side = side;
    if (h.length !== 21 || dist(h[5], h[17]) < 0.025) {
      this.reset();
      return "Lost";
    }
    const ratio = dist(h[4], h[8]) / dist(h[5], h[17]);
    const p = mirror(h[8]),
      q = this.cursor ?? p;
    this.cursor = {
      x: q.x + (p.x - q.x) * alpha,
      y: q.y + (p.y - q.y) * alpha,
    };
    if (ratio > threshold + 0.17) {
      this.down = false;
      this.armed = true;
    }
    if (ratio < threshold && this.armed) {
      if (this.since < 0) this.since = time;
      if (time - this.since >= 65) this.down = true;
    } else this.since = -1;
    if (ratio > 0.9 && [8, 12, 16, 20].every((i) => h[i].y < h[i - 2].y))
      return "Palm";
    return this.down ? "Drawing" : "Hover";
  }
}
