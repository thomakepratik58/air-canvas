import "./style.css";
import { parseProject, MAX_BYTES } from "./secure";
import { simplify } from "./strokes";
import { lab } from "./lab";
import {
  createIcons,
  Video,
  CircleQuestionMark,
  Hand,
  Pencil,
  Eraser,
  MousePointer2,
  Highlighter,
  Type,
  MoveUpRight,
  Undo2,
  Redo2,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Trash2,
  FolderOpen,
  Download,
  Maximize,
  PenTool,
  Presentation,
  AudioLines,
  Scan,
  Square,
  Dot,
  GitBranch,
} from "lucide";
import { btn, el, input, note } from "./ui";
import { camera } from "./camera";
import { type P, dist } from "./gesture";
import {
  type Item,
  type Board,
  page,
  blank,
  sample,
  box,
  make,
  attach,
  svg,
  paint,
  path,
} from "./board";
import { get, set, del, keys } from "idb-keyval";
import { recognize } from "./structure";
const icons = () =>
  createIcons({
    icons: {
      Video,
      CircleQuestionMark,
      Hand,
      Pencil,
      Eraser,
      MousePointer2,
      Highlighter,
      Type,
      MoveUpRight,
      Undo2,
      Redo2,
      Plus,
      Minus,
      ChevronLeft,
      ChevronRight,
      Copy,
      Trash2,
      FolderOpen,
      Download,
      Maximize,
      PenTool,
      Presentation,
      AudioLines,
      Scan,
      Square,
      Dot,
      GitBranch,
    },
  });
const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!,
  dialog = document.querySelector("dialog")!;
let board = sample(),
  mode = "Studio",
  tool = "Pen",
  color = "#212d2a",
  width = 6,
  selected: Item | undefined,
  proposal: Item | undefined,
  source: Item | undefined;
let scale = 1,
  ox = 0,
  oy = 0,
  last: P | undefined,
  active: Item | undefined,
  laser: P | undefined,
  keyboard: P | undefined;
const current = () => board.pages[board.index],
  layer = () => (mode === "Present" ? current().marks : current().base);
const all = () => [...current().base, ...current().marks];
const past: Board[] = [],
  future: Board[] = [];
let timer = 0,
  ready = false;
async function save() {
  if (!ready) return;
  const b = board;
  b.name = input("name").value;
  b.updated = Date.now();
  try {
    if (new Blob([JSON.stringify(b)]).size > MAX_BYTES) throw Error();
    parseProject(b);
    await set(b.id, b);
    await set("last", b.id);
    el("saved").textContent = "Saved locally";
  } catch {
    el("saved").textContent = "Save failed";
    note("Storage full or blocked. Export JSON.");
  }
}
function dirty() {
  clearTimeout(timer);
  el("saved").textContent = "Saving…";
  timer = window.setTimeout(save, 450);
}
function remember() {
  past.push(structuredClone(board));
  const size = JSON.stringify(board).length;
  while (past.length > Math.max(1, Math.min(32, Math.floor(24000000 / size))))
    past.shift();
  future.length = 0;
  dirty();
}
function historyMove(a: Board[], b: Board[]) {
  if (!a.length) return;
  b.push(board);
  board = a.pop()!;
  refresh();
  dirty();
}
function refresh() {
  stopReplay();
  laser = keyboard = undefined;
  input("name").value = board.name;
  last = active = selected = source = proposal = undefined;
  el("suggest").replaceChildren();
  draw();
}
function load(b: Board) {
  clearTimeout(timer);
  board = b;
  past.length = future.length = 0;
  refresh();
  dialog.close();
  dirty();
}
window.addEventListener("offline", () =>
  note("Offline · continue drawing. Camera and shapes may need cached files."),
);
window.addEventListener("online", () => note("Back online"));
input("name").oninput = () => {
  board.name = input("name").value;
  dirty();
};
const loom = lab(draw);
let replay = -1,
  playTimer = 0;
function artwork(c: CanvasRenderingContext2D) {
  if (mode === "Motion Lab") {
    loom.paint(c);
    return;
  }
  c.save();
  c.beginPath();
  c.rect(0, 0, 1200, 800);
  c.clip();
  const items = all();
  attach(items);
  for (const o of replay < 0 ? items : items.slice(0, replay))
    paint(c, o, draw);
  c.restore();
}
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * d) ||
    canvas.height !== Math.round(h * d)
  ) {
    canvas.width = w * d;
    canvas.height = h * d;
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const mobile = innerWidth <= 900;
  scale =
    Math.min(
      (w - (mobile ? 20 : 146)) / 1200,
      (h - (mobile ? 154 : 132)) / 800,
    ) * board.zoom;
  ox = (w - 1200 * scale) / 2 + board.x + (mobile ? 0 : 22);
  oy = (h - 800 * scale) / 2 + board.y;
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  ctx.shadowColor = "#2222";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1200, 800);
  ctx.shadowBlur = 0;
  artwork(ctx);
  if (input("grid")?.checked) {
    ctx.fillStyle = "#6667";
    for (let i = 20; i < 1200; i += 20)
      for (let j = 20; j < 800; j += 20) ctx.fillRect(i, j, 2, 2);
  }
  if (
    selected &&
    (tool === "Select" || proposal) &&
    layer().includes(selected)
  ) {
    const { x, y, w, h } = box(selected);
    ctx.strokeStyle = "#1266e3";
    ctx.lineWidth = 2 / scale;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
    if (proposal) paint(ctx, { ...proposal, color: "#1266e3" }, draw);
  }
  if (laser || keyboard) {
    const p = (laser || keyboard)!;
    ctx.fillStyle = "#ff3212";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8 / scale, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  if (
    mode === "Studio" &&
    !current().base.length &&
    !current().marks.length &&
    !last &&
    !keyboard
  ) {
    ctx.fillStyle = "#666963";
    ctx.textAlign = "center";
    ctx.font = "15px sans-serif";
    ctx.fillText("Draw here or pinch to begin", w / 2, h / 2);
  }
  el("count").textContent = board.index + 1 + " / " + board.pages.length;
  el("fit").textContent = Math.round(board.zoom * 100) + "%";
}
const hitContext = document.createElement("canvas").getContext("2d")!;
function hit(p: P) {
  return [...layer()].reverse().find((o) => {
    const b = box(o);
    if (o.type === "Text")
      return (
        p.x >= b.x &&
        p.x < b.x + (o.text?.length || 0) * o.width * 0.6 &&
        Math.abs(p.y - b.y) < o.width
      );
    if (o.type === "Image")
      return p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;
    const line = new Path2D(path(o));
    hitContext.lineWidth = o.width + 14 / scale;
    return (
      hitContext.isPointInStroke(line, p.x, p.y) ||
      (o.type === "Fill" && hitContext.isPointInPath(line, p.x, p.y))
    );
  });
}
function choose(s: string) {
  select();
  tool = s;
  active = last = source = laser = undefined;
  for (const button of el("tools").querySelectorAll("button"))
    button.classList.toggle("on", button.title === s);
  el("tool").textContent = s;
  const detail = el("detail");
  if (detail)
    detail.textContent =
      (
        {
          Connect: "Pick two objects to link them.",
          Select: "Drag an object or use Shrink and Grow.",
          Pan: "Drag to move the paper.",
          Text: "Click the board to add a label.",
          Erase: "Touch a stroke to remove it.",
          Laser: "Point without leaving marks.",
        } as Record<string, string>
      )[s] || "";
  draw();
}
function select(o?: Item) {
  selected = o;
  proposal = undefined;
  el("suggest").replaceChildren();
}
function removeItem(o: Item) {
  const list = layer();
  for (let i = list.length - 1; i >= 0; i--)
    if (list[i] === o || list[i].links?.includes(o.id)) list.splice(i, 1);
  if (source === o) source = undefined;
  select();
}
function erase(p: P) {
  const o = hit(p);
  if (o) {
    removeItem(o);
  }
}
function action(k: string, pos: P) {
  if (dialog.open) return;
  const r = canvas.getBoundingClientRect();
  let p = { x: (pos.x - r.left - ox) / scale, y: (pos.y - r.top - oy) / scale };
  if (input("grid")?.checked && tool !== "Pan")
    p = { x: Math.round(p.x / 20) * 20, y: Math.round(p.y / 20) * 20 };
  if (mode === "Motion Lab") {
    if (k === "start") last = p;
    if (k === "end") last = undefined;
    loom.update(k, p);
    return;
  }
  if (tool === "Laser") {
    laser = k === "end" ? undefined : p;
    draw();
    return;
  }
  if (k === "end") {
    if (active && !active.taper && ["Pen", "Marker"].includes(active.type))
      active.pts = simplify(active.pts);
    if (last) dirty();
    last = active = undefined;
    draw();
    return;
  }
  if (k === "hover") return;
  if (k === "move" && !last && !keyboard) return;
  if (tool !== "Pan" && k === "move") {
    p.x = Math.min(1200, Math.max(0, p.x));
    p.y = Math.min(800, Math.max(0, p.y));
  }
  if (k === "start") {
    stopReplay();
    if (tool !== "Pan" && (p.x < 0 || p.y < 0 || p.x > 1200 || p.y > 800))
      return;
    last = p;
    select();
    if (tool === "Pan") return;
    if (tool === "Select") {
      select(hit(p));
      if (selected) remember();
      draw();
      return;
    }
    if (layer().length >= 2000 && tool !== "Erase") return note("Page full");
    if (tool === "Connect") {
      const target = hit(p);
      if (!target || target.links) return note("Choose a shape");
      if (!source) {
        source = target;
        select(target);
        draw();
        return note("Choose the other object");
      }
      if (source !== target) {
        remember();
        layer().push({
          ...make("Arrow", color, width, [p, p]),
          links: [source.id, target.id],
        });
      }
      source = undefined;
      draw();
      return;
    }
    remember();
    if (tool === "Erase") erase(p);
    else if (tool === "Text") {
      const text = prompt("Label")?.slice(0, 200);
      if (text) layer().push({ ...make("Text", color, 32, [p]), text });
    } else {
      active = make(
        tool as Item["type"],
        color,
        tool === "Marker" ? width * 4 : width,
        [p, { ...p }],
      );
      if (tool === "Pen" && input("speed").checked) active.taper = true;
      layer().push(active);
      selected = active;
    }
  } else if (last) {
    if (tool === "Pan") {
      board.x = Math.min(
        3000,
        Math.max(-3000, board.x + (p.x - last.x) * scale),
      );
      board.y = Math.min(
        3000,
        Math.max(-3000, board.y + (p.y - last.y) * scale),
      );
      draw();
      return;
    }
    if (tool === "Select" && selected && !selected.links)
      selected.pts = selected.pts.map((q) => ({
        x: Math.min(8000, Math.max(-8000, q.x + p.x - last!.x)),
        y: Math.min(8000, Math.max(-8000, q.y + p.y - last!.y)),
      }));
    if (tool === "Erase") erase(p);
    if (active) {
      if (["Box", "Arrow"].includes(tool)) active.pts[1] = p;
      else if (active.pts.length < 5000 && dist(active.pts.at(-1)!, p) > 1)
        active.pts.push(p);
    }
    last = p;
  }
  draw();
}
let pointer: number | undefined;
canvas.onpointerdown = (e) => {
  if (pointer !== undefined) return;
  if (last) suspend();
  keyboard = undefined;
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  action("start", e);
};
canvas.onpointermove = (e) => {
  if (e.pointerId === pointer || tool === "Laser" || mode === "Motion Lab")
    action("move", e);
};
canvas.onlostpointercapture = (e) => {
  pointer = undefined;
  action("end", e);
};
canvas.onpointerleave = () => {
  laser = undefined;
  draw();
};
canvas.ondblclick = () => {
  if (tool !== "Select" || selected?.type !== "Text") return;
  const text = prompt("Edit label", selected.text)?.slice(0, 200);
  if (text) {
    remember();
    selected.text = text;
    draw();
  }
};
const suspend = camera((k, p) => {
  if (pointer === undefined) action(k, p);
});
function show(title: string, html = "") {
  suspend();
  el("sheet").innerHTML = "<h2>" + title + "</h2>" + html;
  dialog.showModal();
}
function navigate(i: number) {
  if (i < 0 || i >= board.pages.length) return;
  board.index = i;
  refresh();
  dirty();
}
function addPage(copy = false) {
  if (board.pages.length >= 32) return note("32 page limit");
  remember();
  board.pages.splice(
    board.index + 1,
    0,
    copy ? structuredClone(current()) : page(),
  );
  navigate(board.index + 1);
}
function zoom(n: number) {
  board.zoom = n ? Math.max(0.2, Math.min(5, board.zoom * n)) : 1;
  if (!n) board.x = board.y = 0;
  draw();
  dirty();
}
function resize(n: number) {
  if (!selected || selected.links) return;
  const b = box(selected);
  if (n > 1 && (b.w > 4000 || b.h > 4000)) return note("Maximum size reached");
  remember();
  selected.pts = selected.pts.map((p) => ({
    x: b.cx + (p.x - b.cx) * n,
    y: b.cy + (p.y - b.cy) * n,
  }));
  if (selected.type === "Text")
    selected.width = Math.min(200, selected.width * n);
  draw();
}
async function convert() {
  const o = selected;
  if (!o || o.type !== "Pen") return note("Draw or select a pen stroke first");
  if (el<HTMLButtonElement>("convert").disabled) return;
  el<HTMLButtonElement>("convert").disabled = true;
  note("Checking geometry…");
  const type = await recognize(o).catch(() => "" as const);
  if (el("convert")) el<HTMLButtonElement>("convert").disabled = false;
  note("");
  if (selected !== o) return;
  if (!type) return note("No clear shape. Try a simpler stroke.");
  const { x, y, w, h } = box(o),
    a = o.pts[0];
  proposal = {
    ...o,
    type,
    pts:
      type === "Box" || type === "Oval"
        ? [
            { x, y },
            { x: x + w, y: y + h },
          ]
        : [a, o.pts.reduce((b, p) => (dist(p, a) > dist(b, a) ? p : b))],
  };
  el("suggest").replaceChildren();
  btn("suggest", "Apply " + type, () => {
    remember();
    Object.assign(o, proposal);
    select(o);
    draw();
  });
  btn("suggest", "Dismiss", () => {
    select(o);
    draw();
  });
  draw();
}
function download(blob: Blob, ext: string) {
  const a = document.createElement("a");
  a.download = (board.name || "Board") + "." + ext;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  dialog.close();
  note("Export prepared");
}
function png(opaque: boolean) {
  const out = document.createElement("canvas");
  out.width = 2400;
  out.height = 1600;
  const c = out.getContext("2d")!;
  c.scale(2, 2);
  if (opaque) {
    c.fillStyle = "white";
    c.fillRect(0, 0, 1200, 800);
  }
  artwork(c);
  out.toBlob((b) => b && download(b, "png"));
}
function printPage() {
  const out = document.createElement("canvas");
  out.width = 2400;
  out.height = 1600;
  const c = out.getContext("2d")!;
  c.scale(2, 2);
  artwork(c);
  out.id = "print";
  dialog.close();
  document.body.append(out);
  window.print();
  out.remove();
}
function exportsMenu() {
  stopReplay();
  draw();
  if (mode === "Motion Lab") return png(true);
  show(
    "Export board",
    "<p>Current page with annotations. JSON includes all pages. Camera and controls are excluded.</p>",
  );
  btn("sheet", "PNG", () => png(true));
  btn("sheet", "Transparent PNG", () => png(false));
  btn("sheet", "Print / PDF", printPage);
  btn("sheet", "SVG", () =>
    download(new Blob([svg(all())], { type: "image/svg+xml" }), "svg"),
  );
  btn("sheet", "Project JSON", () =>
    download(
      new Blob([JSON.stringify(board)], { type: "application/json" }),
      "json",
    ),
  );
}
async function library() {
  show(
    "Local boards",
    '<p>Sketch, diagram or explain with a pointer or camera. Video is processed here on your device.</p><div id="library"></div><hr><label>Import JSON, PNG or JPEG<input id="file" type="file" accept=".json,image/jpeg,image/png"></label>',
  );
  btn("library", "New board", () => load(blank()));
  btn("library", "Try sample", () => load(sample()));
  btn("library", "Save now", save);
  input("file").onchange = async () => {
    try {
      const f = input("file").files![0];
      if (f.size > MAX_BYTES) throw Error();
      if (f.name.endsWith(".json")) {
        const b = parseProject(JSON.parse(await f.text()));
        b.id = crypto.randomUUID();
        load(b);
        return;
      }
      if (!["image/jpeg", "image/png"].includes(f.type)) throw Error();
      const sig = new Uint8Array(await f.slice(0, 8).arrayBuffer());
      if (!(
        (sig[0] === 255 && sig[1] === 216) ||
        (sig[0] === 137 && sig[1] === 80)
      ))
        throw Error();
      const img = await createImageBitmap(f);
      if (img.width * img.height > 16000000 || board.pages.length >= 32) {
        img.close();
        throw Error();
      }
      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 800;
      const k = Math.min(1200 / img.width, 800 / img.height),
        w = img.width * k,
        h = img.height * k;
      c.getContext("2d")!.drawImage(img, (1200 - w) / 2, (800 - h) / 2, w, h);
      img.close();
      addPage();
      current().base.push({
        ...make("Image", color, 1, [
          { x: 0, y: 0 },
          { x: 1200, y: 800 },
        ]),
        src: c.toDataURL(),
      });
      draw();
      dialog.close();
    } catch {
      alert(
        "Invalid file. Use project JSON or PNG/JPEG up to 12 MB and 16 MP.",
      );
    }
  };
  try {
    await save();
    for (const key of await keys()) {
      if (key === "last") continue;
      const b = parseProject(await get(key));
      if (!el("library")) return;
      el("library").append(document.createElement("br"));
      btn("library", b.name || "Untitled", () => load(b));
      btn("library", "Delete", async () => {
        if (confirm("Delete local board?")) {
          await del(key);
          if (board.id === key) load(blank());
          dialog.close();
        }
      });
    }
  } catch {
    note("Local library unavailable");
  }
}
function stopReplay() {
  clearInterval(playTimer);
  replay = -1;
}
function setup(next: string) {
  document.body.classList.remove("clean");
  loom.stop();
  stopReplay();
  mode = next;
  document.body.dataset.mode = mode;
  for (const button of el("modes").querySelectorAll("button"))
    button.classList.toggle("on", button.title === mode);
  el("panel").innerHTML =
    '<article><h3 id="tool"></h3><p id="detail"></p><div id="brush"><svg viewBox="0 0 220 62"><path d="M18 40 Q75 -5 97 31 T201 21" fill="none" stroke-linecap="round"/></svg></div><label>Size <input id="size" type="range" min="1" max="28" value="' +
    width +
    '"><output id="px"></output></label><div id="palette"></div><label>Smoothing<select id="smooth"><option value=".8">Light</option><option selected value=".45">Balanced</option><option value=".22">Steady</option></select></label><label title="Width varies with sample spacing, not physical pressure">Speed brush<input type="checkbox" id="speed"></label><label>Snap to grid<input id="grid" type="checkbox"></label><div id="edit"></div></article>';
  el("tools").replaceChildren();
  el("extra").replaceChildren();
  const tools: Record<string, string> =
    mode === "Present"
      ? {
          Laser: "dot",
          Marker: "highlighter",
          Pen: "pencil",
          Erase: "eraser",
          Pan: "hand",
        }
      : {
          Select: "mouse-pointer-2",
          Pen: "pencil",
          Marker: "highlighter",
          Erase: "eraser",
          Box: "square",
          Arrow: "move-up-right",
          Connect: "git-branch",
          Text: "type",
          Pan: "hand",
        };
  for (const [name, icon] of Object.entries(tools))
    btn("tools", name, () => choose(name), icon);
  function brush() {
    const line = document.querySelector("#brush path")!;
    line.setAttribute("stroke", color);
    line.setAttribute("stroke-width", String(width));
    el("px").textContent = width + " px";
    for (const b of el("palette").children)
      b.classList.toggle("chosen", b.getAttribute("title") === color);
  }
  for (const c of [
    "#212d2a",
    "#ff6538",
    "#f4ba44",
    "#458984",
    "#476aba",
    "#c26492",
  ]) {
    const b = btn("palette", c, () => {
      color = c;
      brush();
    });
    b.textContent = "";
    b.style.background = c;
  }
  input("size").oninput = () => {
    width = +input("size").value;
    brush();
  };
  brush();
  input("grid").onchange = draw;
  if (mode === "Motion Lab") {
    el("tools").replaceChildren();
    refresh();
    loom.begin();
    el("extra").innerHTML =
      '<article><h3>Sketch challenge</h3><p>Draw a bicycle using two circles and five lines.</p><div id="challenge"></div></article>';
    btn("challenge", "Start on a new page", () => {
      setup("Studio");
      addPage();
      note("Bicycle · two circles and five lines");
      btn("edit", "Review sketch", () =>
        show(
          "Check your bike",
          "<p>Are the wheels aligned? Does the frame connect both hubs? Can someone else recognize it?</p>",
        ),
      );
    });
    icons();
    return;
  }
  if (mode === "Studio") {
    btn("edit", "Sketch to Structure", convert, "", "convert");
    btn("edit", "Shrink", () => resize(0.85));
    btn("edit", "Grow", () => resize(1.15));
    btn("edit", "Delete", () => {
      if (selected && layer().includes(selected)) {
        remember();
        removeItem(selected);
        draw();
      }
    });
  } else {
    btn("edit", "Full screen", () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen(),
    );
    btn("edit", "Clean view", () => document.body.classList.toggle("clean"));
    btn("edit", "Clear remarks", () => {
      if (confirm("Clear page annotations?")) {
        remember();
        current().marks = [];
        draw();
      }
    });
    document.querySelector("video")!.hidden = true;
  }
  el("extra").innerHTML =
    '<article><h3>Quick guide</h3><p>Point to hover. Pinch to draw. Open your palm to pause.</p><button id="new">New board</button><div id="quick"></div></article>';
  btn("quick", "Replay page", () => {
    stopReplay();
    select();
    replay = 0;
    playTimer = window.setInterval(
      () => {
        if (++replay >= all().length) stopReplay();
        draw();
      },
      Math.max(20, Math.min(350, 7000 / Math.max(1, all().length))),
    );
  });
  el("new").onclick = async () => {
    await save();
    load(blank());
  };
  btn("quick", "Try sample", async () => {
    await save();
    load(sample());
  });
  refresh();
  choose(Object.keys(tools)[mode === "Studio" ? 1 : 0]);
  icons();
}
for (const [name, icon] of [
  ["Studio", "pen-tool"],
  ["Present", "presentation"],
  ["Motion Lab", "audio-lines"],
]) {
  const b = btn(
    "modes",
    name,
    () => {
      suspend();
      setup(name);
    },
    icon,
  );
  b.append(name);
}
btn("commands", "Boards", library, "folder-open");
btn("commands", "Undo", () => historyMove(past, future), "undo-2");
btn("commands", "Redo", () => historyMove(future, past), "redo-2");
btn("commands", "Export", exportsMenu, "download", "export").append("Export");
btn("zoom", "Zoom out", () => zoom(0.8), "minus");
btn("zoom", "Fit", () => zoom(0), "", "fit");
btn("zoom", "Zoom in", () => zoom(1.25), "plus");
btn("pages", "Previous", () => navigate(board.index - 1), "chevron-left");
const count = document.createElement("span");
count.id = "count";
el("pages").append(count);
btn("pages", "Next", () => navigate(board.index + 1), "chevron-right");
btn("pages", "Add page", () => addPage(), "plus");
btn("pages", "Duplicate", () => addPage(true), "copy");
btn(
  "pages",
  "Delete page",
  () => {
    if (board.pages.length > 1 && confirm("Delete page?")) {
      remember();
      board.pages.splice(board.index, 1);
      navigate(Math.max(0, board.index - 1));
    }
  },
  "trash-2",
);
el("help").onclick = () =>
  show(
    "AirCanvas Motion Lab",
    "<p>Work in even light with one full hand visible. Keep the camera off to use a mouse, touch or keyboard.</p><p>Point to hover · Pinch to draw or choose a tool · Release to finish · Open palm or Esc to pause.</p><p>Use the folder to load a sample or import an image. Select a pen stroke and choose Sketch to Structure to preview a shape. Connect two objects by clicking each in turn.</p><p>Focus the board. Arrows move the cursor, Enter toggles drawing. Ctrl/⌘ Z undoes, Shift redoes. Page Up / Down changes pages. Escape exits clean view.</p>",
  );
document.onkeydown = (e) => {
  if (
    dialog.open ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement
  )
    return;
  if (e.key === "Escape") {
    stopReplay();
    document.body.classList.remove("clean");
    suspend();
    keyboard = undefined;
    action("end", ePoint());
    draw();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    if (e.shiftKey) historyMove(future, past);
    else historyMove(past, future);
  }
  if (e.key === "PageDown" || e.key === "PageUp")
    navigate(board.index + (e.key === "PageDown" ? 1 : -1));
  function ePoint() {
    const r = canvas.getBoundingClientRect();
    return {
      x: r.left + ox + (keyboard?.x || 0) * scale,
      y: r.top + oy + (keyboard?.y || 0) * scale,
    };
  }
  if (e.target === canvas && (e.key.startsWith("Arrow") || e.key === "Enter")) {
    e.preventDefault();
    keyboard ??= { x: 600, y: 400 };
    keyboard.x +=
      10 * (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"));
    keyboard.y +=
      10 * (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"));
    action(e.key === "Enter" ? (last ? "end" : "start") : "move", ePoint());
  }
};
el("fold").onclick = () => {
  const hidden = document.body.classList.toggle("fold");
  el("fold").setAttribute("aria-expanded", String(!hidden));
};
el("leave").onclick = () => document.body.classList.remove("clean");
el("hold").onclick = () => {
  if (el("cam").classList.contains("live")) el("pause").click();
  else document.body.classList.remove("clean");
};
setup("Studio");
new ResizeObserver(draw).observe(canvas);
document.querySelector("main")!.inert = true;
get("last")
  .then((id) => (id ? get(id) : null))
  .then((b) => {
    if (b) {
      board = parseProject(b);
      refresh();
    }
  })
  .catch(() => note("Storage unavailable. Export JSON."))
  .finally(() => {
    ready = true;
    document.querySelector("main")!.inert = false;
  });
addEventListener("pagehide", save);
