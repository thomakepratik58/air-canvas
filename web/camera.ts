import { Grip, type P } from "./gesture";
import { el, input, note } from "./ui";
import { detector, infer } from "./local-model";
export function camera(action: (kind: string, p: P) => void) {
  const video = document.querySelector("video")!,
    cam = el("cam"),
    status = el("status"),
    cursor = el("cursor"),
    grip = new Grip();
  let local: Awaited<ReturnType<typeof detector>> | undefined;
  let offset = { x: 0, y: 0 },
    lastPoint: P | undefined,
    timeout = 0,
    period = 45;
  let worker: Worker | undefined,
    session = 0,
    raf = 0,
    paused = false,
    busy = false,
    active = false,
    owned = false,
    last = 0,
    count = 0,
    start = 0,
    lost = 0,
    dropped = 0,
    cal = 0;
  let samples: number[] = [],
    open = 0;
  function release() {
    if (owned) action("end", { x: 0, y: 0 });
    owned = false;
    grip.reset();
    cursor.hidden = true;
    document.querySelector(".air")?.classList.remove("air");
  }
  function stop(msg = "Camera off") {
    clearTimeout(timeout);
    local?.close();
    local = undefined;
    session++;
    release();
    cancelAnimationFrame(raf);
    worker?.terminate();
    worker = undefined;
    (video.srcObject as MediaStream | null)
      ?.getTracks()
      .forEach((t) => t.stop());
    video.srcObject = null;
    video.hidden = true;
    el("settings").hidden = true;
    cam.classList.remove("live");
    cam.querySelector("span")!.textContent = "Start camera";
    status.textContent = msg;
    active = busy = paused = false;
    cal = 0;
    el("pause").textContent = "Pause";
    el("stats").textContent = "Video stays on this device.";
  }
  function pause() {
    release();
    paused = !paused;
    el("pause").textContent = paused ? "Resume" : "Pause";
    status.textContent = paused ? "Paused" : "Show hand";
  }
  el("pause").onclick = pause;
  el("preview").onclick = () => (video.hidden = !video.hidden);
  el("reset").onclick = () => {
    input("threshold").value = ".32";
    offset = { x: 0, y: 0 };
    cal = 0;
    release();
  };
  el("center").onclick = () => {
    if (!lastPoint) return note("Show hand first");
    offset = { x: 0.5 - lastPoint.x, y: 0.5 - lastPoint.y };
    release();
    note("Current fingertip set as center");
  };
  el("cal").onclick = () => {
    release();
    cal = 1;
    samples = [];
    status.textContent = "Hold thumb and index apart";
  };
  function result(h: P[], side: string, time: number, ms: number) {
    const now = performance.now();
    if (paused) return;
    period = local ? 130 : Math.max(45, Math.min(125, ms * 1.2));
    if (now - time > 350) {
      dropped++;
      release();
      return;
    }
    count++;
    if (now - start >= 1000) {
      el("stats").textContent =
        (local ? "CPU fallback · " : "Worker · ") +
        Math.round((count * 1000) / (now - start)) +
        " fps · " +
        Math.round(ms) +
        " ms inference · " +
        lost +
        " lost frames · " +
        dropped +
        " stale";
      count = 0;
      start = now;
    }
    const choice = input("hand").value;
    if (choice !== "Either" && choice !== side) h = [];
    if (side !== grip.side || time - grip.last > 350) release();
    const mode = grip.step(
      h,
      side,
      time,
      +input("threshold").value,
      +(input("smooth")?.value || 0.45),
    );
    lastPoint = grip.cursor;
    if (!grip.cursor) {
      lost++;
      release();
      if (!status.textContent?.startsWith("Tracking lost"))
        status.textContent = "Tracking lost · open pinch to resume";
      return;
    }
    if (cal) {
      status.textContent =
        cal === 1 ? "Hold thumb and index apart" : "Hold a pinch";
      const d = (i: number, j: number) =>
        Math.hypot(h[i].x - h[j].x, h[i].y - h[j].y);
      const ratio = d(4, 8) / d(5, 17);
      if (cal === 1 ? ratio > 0.6 : ratio < 0.35) samples.push(ratio);
      if (samples.length >= 14) {
        const avg = samples.reduce((a, b) => a + b) / samples.length;
        samples = [];
        if (cal === 1) {
          open = avg;
          cal = 2;
        } else {
          input("threshold").value = String(avg + (open - avg) * 0.23);
          cal = 0;
          note("Calibration complete");
          release();
        }
      }
      return;
    }
    if (mode === "Palm") {
      pause();
      return;
    }
    const p = {
      x: Math.max(
        1,
        Math.min(
          innerWidth - 1,
          ((grip.cursor.x + offset.x - 0.1) * innerWidth) / 0.8,
        ),
      ),
      y: Math.max(
        1,
        Math.min(
          innerHeight - 1,
          ((grip.cursor.y + offset.y - 0.1) * innerHeight) / 0.8,
        ),
      ),
    };
    cursor.hidden = false;
    cursor.style.left = p.x + "px";
    cursor.style.top = p.y + "px";
    const hit = document.elementFromPoint(p.x, p.y);
    const tool = hit?.closest<HTMLButtonElement>("#tools button");
    document.querySelector(".air")?.classList.remove("air");
    tool?.classList.add("air");
    if (status.textContent !== mode) status.textContent = mode;
    if (!grip.down) {
      if (owned) action("end", p);
      owned = false;
      action("hover", p);
    } else if (!owned && tool) {
      tool.click();
      release();
    } else if (hit instanceof HTMLCanvasElement) {
      action(owned ? "move" : "start", p);
      owned = true;
    } else release();
  }
  cam.onclick = async () => {
    if (active) return stop();
    if (!navigator.mediaDevices?.getUserMedia)
      return stop("Use HTTPS or localhost");
    active = true;
    const id = ++session;
    cam.classList.add("live");
    cam.querySelector("span")!.textContent = "Stop camera";
    status.textContent = "Allow video access";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false,
      });
      if (session !== id) return stream.getTracks().forEach((t) => t.stop());
      video.srcObject = stream;
      stream.getTracks()[0].onended = () => {
        if (session === id) stop("Camera disconnected");
      };
      await video.play();
      if (session !== id) return;
      status.textContent = "Loading local model…";
      period = 45;
      let fallbackStarted = false;
      async function fallback() {
        if (id !== session || fallbackStarted) return;
        fallbackStarted = true;
        worker?.terminate();
        worker = undefined;
        clearTimeout(timeout);
        cancelAnimationFrame(raf);
        busy = false;
        release();
        status.textContent = "Trying local CPU fallback…";
        try {
          const model = await detector();
          if (id !== session) {
            model.close();
            return;
          }
          local = model;
          period = 130;
          el("settings").hidden = false;
          raf = requestAnimationFrame(loop);
        } catch {
          if (id === session) stop("Model unavailable · use pointer");
        }
      }

      lost = dropped = count = 0;
      start = performance.now();
      async function loop(t: number) {
        if (id !== session) return;
        raf = requestAnimationFrame(loop);
        if (paused || busy || video.readyState < 2 || t - last < period) return;
        busy = true;
        last = t;
        try {
          if (local) {
            const r = infer(local, video, t);
            busy = false;
            result(r.h, r.side, r.time, r.ms);
            return;
          }
          const frame = await createImageBitmap(video);
          if (id !== session || !worker) {
            frame.close();
            return;
          }
          worker.postMessage({ frame, time: t }, [frame]);
        } catch {
          if (local && id === session) stop("Tracking failed · use pointer");
          else void fallback();
        }
      }
      if (
        !window.Worker ||
        !window.createImageBitmap ||
        !window.OffscreenCanvas
      )
        return fallback();
      try {
        const w = (worker = new Worker(
          new URL("./vision.js", import.meta.url),
        ));
        timeout = window.setTimeout(fallback, 15000);
        w.onerror = fallback;
        w.onmessage = ({ data }) => {
          if (id !== session) return;
          if (data.error) return fallback();
          if (data.ready) {
            clearTimeout(timeout);
            el("settings").hidden = false;
            raf = requestAnimationFrame(loop);
            return;
          }
          busy = false;
          result(data.h, data.side, data.time, data.ms);
        };
        w.postMessage({});
      } catch {
        void fallback();
      }
    } catch (e) {
      if (id === session)
        stop(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "Camera denied · check site settings"
            : "Camera unavailable · use pointer",
        );
    }
  };
  addEventListener("pagehide", () => stop());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  function suspend() {
    if (active && !paused) pause();
  }
  addEventListener("blur", suspend);
  return suspend;
}
