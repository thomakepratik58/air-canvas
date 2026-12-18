import { type P, dist } from "./gesture";
export function simplify(points: P[], epsilon = 1.2) {
  if (points.length < 3) return points;
  const result = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = result.at(-1)!,
      b = points[i],
      c = points[i + 1];
    const d = dist(a, c);
    if (
      d < 1 ||
      dist(a, b) > 30 ||
      dist(a, b) + dist(b, c) > d + epsilon ||
      Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) >
        epsilon * d
    )
      result.push(b);
  }
  result.push(points.at(-1)!);
  return result;
}
