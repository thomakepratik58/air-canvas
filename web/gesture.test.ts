import { expect, test } from "vitest";
import { Grip, mirror } from "./gesture";
test("mirror", () => expect(mirror({ x: 0.25, y: 0.3 }).x).toBe(0.75));
test("release, stable pinch, hysteresis, swap and loss", () => {
  const g = new Grip();
  const step = (x: number, t: number, s = "R") =>
    g.step(
      Array.from({ length: 21 }, (_, i) => ({
        x: i === 4 ? x : i === 17 ? 0.5 : 0,
        y: 0,
      })),
      s,
      t,
    );
  expect(step(0.1, 1)).toBe("Hover");
  step(0.4, 10);
  step(0.1, 20);
  expect(step(0.1, 100)).toBe("Drawing");
  expect(step(0.2, 120)).toBe("Drawing");
  expect(step(0.1, 150, "L")).toBe("Hover");
  expect(g.step([], "L", 200)).toBe("Lost");
  expect(step(0.1, 300, "L")).toBe("Hover");
});
test("degenerate hands and stale timestamps release without connecting gaps", () => {
  const g = new Grip();
  const step = (x: number, t: number) =>
    g.step(
      Array.from({ length: 21 }, (_, i) => ({
        x: i === 4 ? x : i === 17 ? 0.4 : 0,
        y: 0,
      })),
      "R",
      t,
    );
  step(0.3, 10);
  step(0.05, 30);
  step(0.05, 110);
  expect(g.down).toBe(true);
  expect(step(0.05, 700)).toBe("Hover");
  expect(g.armed).toBe(false);
  expect(g.step(Array(21).fill({ x: 0.2, y: 0.2 }), "R", 710)).toBe("Lost");
});
