# Local measurements

All browser runs used headless Chromium 156.0.8078.79 on a shared x86-64 Linux cloud machine, CPU inference, one hand configured, a 1280 × 720 viewport and the Sunset Ridge sample. Concurrent build and test activity may affect timing. These results do not establish performance on a physical webcam or an older laptop.

## Final local build

Run the production preview on port 4181. The scripts below use system Chromium at /usr/bin/chromium.

- `python docs/latency.py` replayed the bundled demo GIF through a 640 × 480 canvas stream requested at 24 FPS for 60 seconds. The worker delivered 988 results (16.47/s), with hand landmarks in all 988. The p95 synchronous inference duration was 63.4 ms. There were 3,547 animation callbacks. These callbacks measure input scheduling, not board painting. No pinch stroke occurred in this clip.
- `CHROMIUM=/usr/bin/chromium python docs/ink.py` injected normalized synthetic pinch positions on a circular path for 60 seconds. The p95 time from dispatch of a synthetic result to the Canvas stroke call returning was 2.9 ms across 1,169 observations. This excludes inference, compositing and display scanout. It is not an end-to-end camera latency figure.
- `python cv-lab/evaluate.py` used OpenCV 5.1.0 and 30 synthetic 256 × 256 masks with no mismatches. Single-run p95 classification was 0.229 ms. Stationary synthetic noise standard deviation went from 3.685 px to 1.961 px with EMA weight 0.45. This test does not measure moving-hand lag. A rotated box or a very narrow ellipse may fail the axis-aligned fill or circularity tests.

## Intermediate soak

The soak started at cf396db before the MediaPipe 1.5.0 upgrade and adaptive scheduling changes. The loaded page stayed open throughout. To repeat, serve a production preview on port 4173 and run `python docs/soak.py`. Chromium supplied a 640 × 480 artificial camera with no real hand, so tracking loss was expected. The first 60 seconds delivered 1,119 results (18.65/s), with 52.7 ms p95 inference and 65.4 ms p95 from frame scheduling to worker reply.

The full 600 seconds delivered 10,944 worker replies (18.24/s). The p95 inference time was 57.3 ms and scheduling-to-reply p95 was 70.0 ms. The last displayed telemetry reported two stale frames. No physical hand was present. Repeat on target devices before release.
