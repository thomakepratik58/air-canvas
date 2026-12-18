import { schema, type Board } from "./board";
export const MAX_BYTES = 12000000;
export function parseProject(raw: unknown): Board {
  // Draft version zero predates annotations and viewport persistence.
  if (
    raw &&
    typeof raw === "object" &&
    "schemaVersion" in raw &&
    raw.schemaVersion === 0
  ) {
    const old = raw as Record<string, unknown>;
    if (!Array.isArray(old.pages)) throw Error("Missing pages");
    raw = {
      ...old,
      schemaVersion: 1,
      pages: old.pages.map((base) => ({ base, marks: [] })),
      index: 0,
      zoom: 1,
      x: 0,
      y: 0,
      updated: Date.now(),
    };
  }
  const board = schema.parse(raw);
  let points = 0;
  for (const page of board.pages) {
    const ids = new Set<string>();
    for (const o of [...page.base, ...page.marks]) {
      points += o.pts.length;
      if (points > 120000 || ids.has(o.id)) throw Error("Board limits");
      ids.add(o.id);
      if (o.links && (o.type !== "Arrow" || o.pts.length !== 2))
        throw Error("Invalid connector");
      if (o.type === "Image") {
        if (!o.src || !o.src.startsWith("data:image/png;base64,iVBORw0KGgo"))
          throw Error("Invalid PNG");
        const bytes = Uint8Array.from(atob(o.src.slice(22, 54)), (c) =>
          c.charCodeAt(0),
        );
        const view = new DataView(bytes.buffer);
        if (
          view.getUint32(12) !== 0x49484452 ||
          view.getUint32(16) > 1200 ||
          view.getUint32(20) > 800
        )
          throw Error("Oversize image");
      } else if (o.src) throw Error("Unexpected image");
    }
  }
  return board;
}
