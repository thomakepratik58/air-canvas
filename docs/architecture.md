# Data flow

The original Python demo opens camera 0 in main.py and composites raster strokes onto the webcam image. It remains independent. The web client uses strict TypeScript and native controls to keep pointer processing and the Canvas 2D loop independent of UI reconciliation.

```text
camera → ImageBitmap → vision.js → local-model.ts → gesture.ts
                                                      ↓
pointer / keyboard → main.ts ← mirrored pointer and capture state
                      ├─ board.ts → Canvas 2D → PNG / SVG / print
                      ├─ secure.ts → IndexedDB / JSON
                      ├─ structure.ts → shape.js → preview → accept / dismiss
                      └─ lab.ts → transient ribbon and trace
```

## Input

A click starts the camera with a 640 × 480 preference and no microphone. Stop terminates the worker, cancels animation and stops tracks. Hidden tabs stop capture. Blur pauses. The worker uses the pretrained MediaPipe model in VIDEO mode with CPU inference. One frame can be outstanding at once. Results older than 350 ms are discarded. If worker setup fails the main thread tries a throttled local detector. If both fail the board remains usable.

A valid observation has 21 landmarks and adequate palm span. Distance between thumb and index tips is divided by palm width. A release arms input. Below 0.32 for 65 ms starts contact. Release requires 0.17 above the configured threshold. Calibration averages 14 open and 14 pinched observations. Values stay in memory. Three EMA profiles trade stability against lag. Coordinates mirror once and map the central 80% to the viewport. Recenter adjusts the origin. A missing hand, handedness change or stale timestamp disarms input. Tool contact consumes the pinch until release. Open palm pauses.

## Document

World coordinates use a 1200 × 800 page. Each page has an ordered base and an annotation layer. Connectors resolve node IDs before paint. Image objects contain scaled PNG data for portable backups. Repeated images increase project size. History stores up to 32 board snapshots and reduces the count for large boards. The current project and last ID persist via idb-keyval after a 450 ms debounce. Version 1 imports validate shape, bounds, asset headers, page and point limits. A draft version 0 migration wraps page arrays in layers. Exports omit the view transform, camera and cursor. Replay reconstructs object order, not the timing of a recorded session.

Closed strokes are normalized to a 256 px mask. OpenCV thresholds the mask, extracts the outer contour, approximates a polygon, and evaluates area fill and circularity. Poor matches yield no suggestion. Worker failure falls back to normalized radial or edge error. Open paths use length and tip geometry. These heuristics can misclassify irregular outlines. Review before applying. The Python evaluator uses synthetic inputs and is independent of the web app.

## Security

The static build bundles fonts, model, WASM and OpenCV locally. No remote board service, telemetry or AI provider is configured. Model requests are same-origin. Vercel response headers restrict camera to self, block microphones and prevent embedding. Only the isolated shape worker allows JavaScript evaluation required by OpenCV bindings. Serve the page in its own tab. The development server is for trusted networks only. For deployment verify the effective headers on both the page and /shape.js.
