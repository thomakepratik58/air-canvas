import { z } from "zod";
import type { P } from "./gesture";
const coord = z.number().min(-20000).max(20000);
const item = z.object({
  taper: z.boolean().optional(),
  id: z.string().max(64),
  type: z.enum([
    "Pen",
    "Marker",
    "Line",
    "Arrow",
    "Box",
    "Oval",
    "Text",
    "Fill",
    "Image",
  ]),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  width: z.number().positive().max(200),
  pts: z
    .array(z.object({ x: coord, y: coord }))
    .min(1)
    .max(5000),
  text: z.string().max(200).optional(),
  src: z
    .string()
    .max(4000000)
    .regex(/^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/)
    .optional(),
  links: z.tuple([z.string(), z.string()]).optional(),
});
export type Item = z.infer<typeof item>;
export const page = () => ({ base: [] as Item[], marks: [] as Item[] });
export const schema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().uuid(),
    name: z.string().max(60),
    pages: z
      .array(
        z.object({
          base: z.array(item).max(2000),
          marks: z.array(item).max(2000),
        }),
      )
      .min(1)
      .max(32),
    index: z.number().int().nonnegative(),
    updated: z.number(),
    zoom: z.number().min(0.2).max(5),
    x: coord,
    y: coord,
  })
  .refine((b) => b.index < b.pages.length);
export type Board = z.infer<typeof schema>;
export const blank = (): Board => ({
  schemaVersion: 1,
  id: crypto.randomUUID(),
  name: "Untitled",
  pages: [page()],
  index: 0,
  updated: Date.now(),
  zoom: 1,
  x: 0,
  y: 0,
});
export function make(
  type: Item["type"],
  color: string,
  width: number,
  pts: P[],
): Item {
  return { type, color, width, pts, id: crypto.randomUUID() };
}
export function box({ pts }: Item) {
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y),
    x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}
export function attach(items: Item[]) {
  const nodes = new Map(items.filter((o) => !o.links).map((o) => [o.id, o]));
  for (const o of items)
    if (o.links)
      o.links.forEach((id, i) => {
        const n = nodes.get(id);
        if (n) {
          const b = box(n);
          o.pts[i] = { x: b.cx, y: b.cy };
        }
      });
}
export function path(o: Item) {
  const { x, y, w, h, cy } = box(o),
    [a, b] = o.pts;
  if (o.taper && o.type === "Pen" && o.pts.length > 2) return outline(o);
  switch (o.type) {
    case "Box":
      return "M" + x + " " + y + "h" + w + "v" + h + "h" + -w + "Z";
    case "Oval":
      return (
        "M" +
        x +
        " " +
        cy +
        "a" +
        w / 2 +
        " " +
        h / 2 +
        " 0 1 0 " +
        w +
        " 0a" +
        w / 2 +
        " " +
        h / 2 +
        " 0 1 0 " +
        -w +
        " 0"
      );
    case "Arrow":
      if (b) {
        const t = Math.atan2(b.y - a.y, b.x - a.x);
        return (
          "M" +
          a.x +
          " " +
          a.y +
          "L" +
          b.x +
          " " +
          b.y +
          [-0.5, 0.5]
            .map(
              (d) =>
                "M" +
                b.x +
                " " +
                b.y +
                "l" +
                -22 * Math.cos(t + d) +
                " " +
                -22 * Math.sin(t + d),
            )
            .join("")
        );
      }
  }
  return (
    "M" +
    o.pts.map((p) => p.x + " " + p.y).join("L") +
    (o.type === "Fill" ? "Z" : "")
  );
}
// Unequal spacing between samples approximates speed. Build a filled
// outline so canvas, SVG and reloaded projects share identical geometry.
function outline(o: Item) {
  const sides = [[] as string[], [] as string[]];
  const pts = o.pts;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(i - 1, 0)],
      b = pts[Math.min(i + 1, pts.length - 1)];
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy) || 1;
    const r = (o.width * (0.2 + 0.65 / (1 + d / 16))) / d;
    for (const side of [0, 1]) {
      const k = side === 0 ? 1 : -1;
      sides[side].push(pts[i].x + k * dy * r + " " + (pts[i].y - k * dx * r));
    }
  }
  return "M" + sides[0].concat(sides[1].reverse()).join("L") + "Z";
}
export function svg(items: Item[]) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" stroke-linecap="round" stroke-linejoin="round">' +
    items
      .map((o) => {
        const b = box(o);
        if (o.type === "Image")
          return (
            '<image href="' +
            o.src +
            '" x="' +
            b.x +
            '" y="' +
            b.y +
            '" width="' +
            b.w +
            '" height="' +
            b.h +
            '"/>'
          );
        if (o.type === "Text")
          return (
            '<text font-family="sans-serif" x="' +
            b.x +
            '" y="' +
            b.y +
            '" font-size="' +
            o.width +
            '" fill="' +
            o.color +
            '">' +
            (o.text || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
            "</text>"
          );
        if (o.taper && o.type === "Pen" && o.pts.length > 2)
          return '<path d="' + path(o) + '" fill="' + o.color + '"/>';
        return (
          '<path d="' +
          path(o) +
          '" fill="' +
          (o.type === "Fill" ? o.color : "none") +
          '" stroke="' +
          o.color +
          '" stroke-width="' +
          o.width +
          '" opacity="' +
          (o.type === "Marker" ? 0.35 : 1) +
          '"/>'
        );
      })
      .join("") +
    "</svg>"
  );
}
const images = new Map<string, HTMLImageElement>();
export function paint(
  c: CanvasRenderingContext2D,
  o: Item,
  refresh: () => void,
) {
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = o.width;
  c.fillStyle = c.strokeStyle = o.color;
  if (o.type === "Text") {
    c.font = o.width + "px sans-serif";
    c.fillText(o.text || "", o.pts[0].x, o.pts[0].y);
  } else if (o.type === "Image" && o.src) {
    let img = images.get(o.src);
    if (!img) {
      img = new Image();
      img.onload = refresh;
      img.src = o.src;
      if (images.size >= 32) images.delete(images.keys().next().value!);
      images.set(o.src, img);
    }
    const b = box(o);
    if (img.naturalWidth) c.drawImage(img, b.x, b.y, b.w, b.h);
  } else {
    const p = new Path2D(path(o));
    if (o.type === "Marker") c.globalAlpha = 0.35;
    if (o.taper && o.type === "Pen" && o.pts.length > 2) {
      c.fill(p);
      c.restore();
      return;
    }
    if (o.type === "Fill") c.fill(p);
    c.stroke(p);
  }
  c.restore();
}
export function sample() {
  const b = blank();
  b.name = "Sunset Ridge";
  const base = b.pages[0].base;
  function add(
    color: string,
    coords: number[],
    width = 1,
    type: Item["type"] = "Fill",
  ) {
    base.push(
      make(
        type,
        color,
        width,
        Array.from({ length: coords.length / 2 }, (_, i) => ({
          x: coords[2 * i],
          y: coords[2 * i + 1],
        })),
      ),
    );
  }
  const ink = "#202e2c",
    paper = "#fff6db",
    hot = "#ff6538",
    teal = "#458984";
  add(paper, [0, 0, 1200, 0, 1200, 800, 0, 800]);
  add(
    hot,
    Array.from({ length: 128 }, (_, i) => [
      755 + 182 * Math.cos((i * Math.PI) / 64),
      334 + 182 * Math.sin((i * Math.PI) / 64),
    ]).flat(),
  );
  for (let i = 0; i < 7; i++)
    add(paper, [540, 345 + i * 20, 950, 345 + i * 20], 2 + i, "Line");
  add(
    "#f7ae69",
    [
      0, 445, 180, 321, 300, 362, 466, 232, 655, 393, 740, 355, 825, 391, 1005,
      248, 1200, 345, 1200, 800, 0, 800,
    ],
  );
  add(
    teal,
    [
      0, 350, 133, 390, 345, 190, 418, 275, 470, 289, 583, 405, 668, 438, 790,
      411, 893, 335, 955, 371, 1124, 265, 1200, 306, 1200, 800, 0, 800,
    ],
  );
  add(
    paper,
    [
      195, 332, 345, 190, 418, 275, 470, 289, 520, 340, 410, 297, 367, 269, 386,
      316, 326, 252, 302, 296, 305, 262,
    ],
  );
  add(
    "#255855",
    [
      0, 385, 88, 364, 199, 411, 262, 379, 440, 457, 590, 492, 758, 456, 837,
      476, 1030, 380, 1200, 327, 1200, 800, 0, 800,
    ],
  );
  add("#9bcac0", [0, 519, 1200, 519, 1200, 800, 0, 800]);
  for (let i = 0; i < 26; i++) {
    const x = 320 + ((i * 179) % 600),
      y = 529 + i * 10;
    add(i % 3 ? paper : teal, [x, y, x + 30 + ((i * 47) % 170), y], 3, "Line");
  }
  add(
    ink,
    [
      0, 427, 154, 480, 245, 570, 440, 618, 326, 643, 618, 705, 813, 800, 0,
      800,
    ],
  );
  add(ink, [1200, 443, 910, 552, 795, 573, 1056, 610, 984, 632, 1200, 694]);
  for (const [x, y, h] of [
    [40, 520, 172],
    [103, 538, 244],
    [174, 558, 148],
    [226, 583, 104],
    [281, 600, 76],
    [945, 559, 75],
    [1010, 561, 110],
    [1090, 560, 195],
    [1160, 548, 143],
  ]) {
    for (let j = 0; j < 4; j++) {
      const t = y - h + j * h * 0.18,
        w = h * (0.075 + j * 0.03);
      add(ink, [x, t, x - w, t + h * 0.46, x + w, t + h * 0.46]);
    }
  }
  for (const [x, y] of [
    [463, 139],
    [529, 169],
    [554, 104],
  ])
    add(
      ink,
      [x - 20, y - 6, x - 10, y - 5, x, y + 3, x + 11, y - 6, x + 21, y - 9],
      5,
      "Pen",
    );
  const flow = page();
  b.pages.push(flow);
  for (const [i, text] of ["Capture", "Filter", "Render"].entries()) {
    const x = 80 + 380 * i;
    const node = make("Box", teal, 5, [
      { x, y: 305 },
      { x: x + 270, y: 460 },
    ]);
    flow.base.push(node, {
      ...make("Text", ink, 36, [{ x: x + 67, y: 395 }]),
      text,
    });
    if (i)
      flow.base.push(
        make("Arrow", hot, 6, [
          { x: x - 92, y: 380 },
          { x: x - 14, y: 380 },
        ]),
      );
  }
  return b;
}
