import { box, type Item } from "./board";
import { dist } from "./gesture";
export async function recognize(o: Item): Promise<Item["type"] | ""> {
  const { x, y, w, h } = box(o),
    p = o.pts,
    a = p[0],
    b = p.at(-1)!,
    span = Math.hypot(w, h);
  if (p.length < 3 || span < 20) return "";
  const length = p.slice(1).reduce((s, q, i) => s + dist(q, p[i]), 0);
  if (dist(a, b) > 0.24 * span) {
    if (length < 1.09 * dist(a, b)) return "Line";
    const tip = p.reduce((r, q) => (dist(a, r) > dist(a, q) ? r : q));
    return dist(tip, b) < span * 0.32 &&
      length > 1.24 * span &&
      length < 2.2 * span &&
      p.indexOf(tip) > 0
      ? "Arrow"
      : "";
  }
  if (Math.min(w, h) < 12 || length > 4 * span) return "";
  const k = 230 / Math.max(w, h);
  const result = await new Promise<string | null>((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker("/shape.js");
    } catch {
      return resolve(null);
    }
    const done = (s: string | null) => {
      worker.terminate();
      clearTimeout(timer);
      resolve(s);
    };
    const timer = setTimeout(() => done(null), 8000);
    worker.onerror = () => done(null);
    worker.onmessage = (e) => done(e.data);
    worker.postMessage(
      p.map((q) => ({ x: 12 + (q.x - x) * k, y: 12 + (q.y - y) * k })),
    );
  });
  if (result !== null)
    return result === "Box" || result === "Oval" ? result : "";
  const u = p.map((q) => [(2 * (q.x - x)) / w - 1, (2 * (q.y - y)) / h - 1]);
  const err = (circle: boolean) =>
    u.reduce(
      (s, [x, y]) =>
        s +
        Math.abs(
          1 - (circle ? Math.hypot(x, y) : Math.max(Math.abs(x), Math.abs(y))),
        ),
      0,
    ) / u.length;
  return err(false) < 0.07 ? "Box" : err(true) < 0.11 ? "Oval" : "";
}
