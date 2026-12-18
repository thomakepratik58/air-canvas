import { expect, test } from "vitest";
import { make, svg, sample, attach, blank } from "./board";
import { parseProject } from "./secure";
import { recognize } from "./structure";
import { simplify } from "./strokes";
const a = { x: 0, y: 0 },
  b = { x: 100, y: 50 };
test("JSON round trip and migration", () => {
  const board = sample();
  expect(parseProject(JSON.parse(JSON.stringify(board)))).toEqual(board);
  expect(
    parseProject({ ...board, schemaVersion: 0, pages: [[]] }).pages[0].marks,
  ).toEqual([]);
});
test("reject future and malformed projects", () => {
  for (const patch of [
    { index: 3 },
    { schemaVersion: 12 },
    { zoom: NaN },
    { pages: [] },
    {
      pages: [
        {
          base: [
            {
              ...make("Image", "#224422", 1, [a, b]),
              src: "https://example.org",
            },
          ],
          marks: [],
        },
      ],
    },
  ])
    expect(() => parseProject({ ...blank(), ...patch })).toThrow();
});
test("escape markup in SVG", () => {
  expect(
    svg([{ ...make("Text", "#888888", 32, [a]), text: "<script>&" }]),
  ).toContain("&lt;script>&amp;");
});
test("connector follows object", () => {
  const n = make("Box", "#222222", 4, [a, b]),
    arrow = make("Arrow", "#111111", 4, [a, b]);
  arrow.links = [n.id, "absent"];
  attach([n, arrow]);
  expect(arrow.pts[0]).toEqual({ x: 50, y: 25 });
  n.pts = [b];
  attach([n, arrow]);
  expect(arrow.pts[0]).toEqual(b);
});
test("line, box, oval and tiny stroke", async () => {
  const shape = (pts: (typeof a)[]) =>
    recognize(make("Pen", "#222222", 6, pts));
  expect(await shape([a, { x: 40, y: 20 }, b])).toBe("Line");
  expect(await shape([a, { x: 100, y: 0 }, b, { x: 0, y: 50 }, a])).toBe("Box");
  expect(
    await shape(
      Array.from({ length: 64 }, (_, i) => ({
        x: 60 * Math.cos(i / 10),
        y: 60 * Math.sin(i / 10),
      })),
    ),
  ).toBe("Oval");
  expect(await shape([a, a, a])).toBe("");
});
test("simplification preserves turns", () => {
  expect(simplify([a, { x: 10, y: 0 }, { x: 20, y: 0 }, b])).toEqual([
    a,
    { x: 20, y: 0 },
    b,
  ]);
});
