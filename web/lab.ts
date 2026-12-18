import { dist, type P } from "./gesture";
import { btn, el, note } from "./ui";

export function lab(render: () => void) {
  const targets = [
    { x: 240, y: 220 },
    { x: 590, y: 130 },
    { x: 950, y: 290 },
    { x: 740, y: 565 },
    { x: 320, y: 600 },
  ];
  const trail: P[] = [],
    errors: number[] = [],
    trace: number[] = [];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pos = { x: 600, y: 400 },
    down = false,
    raf = 0,
    phase = 0,
    paused = reduced,
    index = -1,
    done = false;
  function tick() {
    if (paused) return;
    phase += 0.025;
    render();
    raf = requestAnimationFrame(tick);
  }
  function begin() {
    stop();
    index = -1;
    done = false;
    trail.length = 0;
    el("panel").innerHTML =
      '<article><h3 id="tool">Contour loom</h3><p>Move to bend the strands. Pinch or drag to weave a trail.</p><div id="controls"></div><p id="score" role="status"></p></article>';
    const pause = btn("controls", paused ? "Animate" : "Pause motion", () => {
      paused = !paused;
      pause.textContent = paused ? "Animate" : "Pause motion";
      if (!paused) tick();
    });
    btn("controls", "Five targets", () => {
      errors.length = trace.length = trail.length = 0;
      index = 0;
      done = false;
      el("score").textContent = "Tap or pinch inside each ring.";
      render();
    });
    btn("controls", "Reset loom", begin);
    tick();
    render();
  }
  function stop() {
    cancelAnimationFrame(raf);
    down = false;
  }
  function update(k: string, p: P) {
    if (k === "end") {
      down = false;
      return;
    }
    pos = p;
    if (k === "start") down = true;
    if (index < 0) {
      if (down) {
        trail.push(p);
        if (trail.length > 220) trail.shift();
      }
    } else if (index < 5) {
      if (k === "start" && dist(p, targets[index]) <= 54) {
        errors.push(dist(p, targets[index++]));
        el("score").textContent =
          index === 5
            ? "Trace the wave from left to right."
            : index + " / 5 targets";
      }
    } else if (down && !done) {
      const x = 150 + trace.length * 15,
        y = 400 + 115 * Math.sin((x - 150) / 130);
      if (Math.abs(x - p.x) < 32) {
        trace.push(dist({ x, y }, p));
        trail.push(p);
        if (trace.length === 61) {
          done = true;
          const avg = (a: number[]) =>
            a.reduce((sum, v) => sum + v, 0) / a.length;
          el("score").textContent =
            "Mean target error " +
            avg(errors).toFixed(1) +
            " board px · trace error " +
            avg(trace).toFixed(1) +
            " px · deviation " +
            Math.sqrt(avg(trace.map((t) => (t - avg(trace)) ** 2))).toFixed(1) +
            " px";
          note("Trace complete");
        }
      }
    }
    render();
  }
  function paint(c: CanvasRenderingContext2D) {
    c.save();
    c.beginPath();
    c.rect(0, 0, 1200, 800);
    c.clip();
    c.fillStyle = "#172827";
    c.fillRect(0, 0, 1200, 800);
    if (index < 0) {
      for (let j = 0; j < 48; j++) {
        c.strokeStyle = j < 16 ? "#ff7042" : j < 32 ? "#ffcc73" : "#79d0bb";
        c.lineWidth = 2;
        c.beginPath();
        for (let x = 0; x <= 1200; x += 6) {
          const a = j * 0.082 + phase + x * 0.006;
          const y =
            400 +
            (j - 24) * 7 +
            135 * Math.sin(a) +
            85 * Math.cos(a * 1.6 + j * 0.03) +
            (pos.y - 400) * Math.exp(-(((x - pos.x) / 240) ** 2));
          c.lineTo(x, y);
        }
        c.stroke();
      }
    } else if (index < 5) {
      targets.forEach(({ x, y }, i) => {
        c.strokeStyle = i === index ? "#ff7844" : "#78948f";
        c.lineWidth = i === index ? 8 : 2;
        c.beginPath();
        c.arc(x, y, 54, 0, 7);
        c.stroke();
        c.fillStyle = "white";
        c.font = "32px sans-serif";
        c.fillText(i < index ? "✓" : String(i + 1), x - 10, y + 10);
      });
    } else {
      c.lineWidth = 12;
      c.strokeStyle = "#608e83";
      c.beginPath();
      for (let x = 150; x <= 1050; x += 5)
        c.lineTo(x, 400 + 115 * Math.sin((x - 150) / 130));
      c.stroke();
      if (!done) {
        const x = 150 + trace.length * 15;
        c.fillStyle = "#ff6539";
        c.beginPath();
        c.arc(x, 400 + 115 * Math.sin((x - 150) / 130), 20, 0, 7);
        c.fill();
      }
    }
    c.beginPath();
    for (const p of trail) c.lineTo(p.x, p.y);
    c.strokeStyle = "#fff6d8";
    c.lineWidth = 7;
    c.stroke();
    c.fillStyle = down ? "#ff6539" : "white";
    c.beginPath();
    c.arc(pos.x, pos.y, down ? 17 : 9, 0, 7);
    c.fill();
    c.restore();
  }
  return { begin, stop, update, paint };
}
