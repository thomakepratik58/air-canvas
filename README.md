# AirCanvas Motion Lab

Draw with a pointer, touch, keyboard or a pinch. Turn rough geometry into editable shapes, annotate pages, then try the Contour Loom. The browser processes camera frames locally. No account or API key is needed.

![Studio with the editable Sunset Ridge sample](docs/studio.png)

## Run the browser project

Use Node 24 and npm from a full checkout. Keep the bundled hand_landmarker.task in the repository root.

```sh
cd web
npm ci
npm start
```

Open http://localhost:5173 in a separate tab. The sample works immediately without a camera. Start camera asks for video permission. Point to hover, pinch to draw and release to finish. An open palm pauses. If camera access fails, check site permissions and use HTTPS or localhost. Stop camera releases all tracks. The original Python application below uses different gestures.

- [60–90 second demo](docs/product.md) · [Architecture](docs/architecture.md) · [Design](docs/design.md)
- [Test commands and manual checks](docs/testing.md) · [Measured performance](docs/benchmarks.md) · [Phase log](docs/phases.md)
- [Motion Lab](docs/lab.png) · [Tablet](docs/layout-768.png) · [Phone](docs/layout-390.png)

### Controls and limits

The folder opens saved boards and imports PNG, JPEG or project JSON. Use the page controls to create, copy or remove pages. The pen supports a variable width derived from point spacing. This is a speed effect. Select an object to drag, grow, shrink or delete it. Double-click selected text to edit. Draw an outline in one pen stroke before choosing Sketch to Structure. Review the ghost outline before applying. Grids snap to 20 board units. Use Ctrl or Command Z to undo and add Shift to redo. Focus the canvas, use arrows to move and Enter to start or finish. Page Up and Page Down switch pages. Escape pauses air input and exits clean view.

Local data is scoped to one browser origin. Clearing site data removes it. Save a JSON backup before moving devices or changing preview URLs. Projects support 32 pages, 2,000 items per layer, 5,000 points per stroke and 120,000 points per validated project. The import and autosave limit is 12 MB. Images up to 16 MP become embedded page-sized PNGs. If saving fails, undo the last large edit or export individual pages. PNG and SVG include the current page and annotations. Only empty pixels can remain transparent. Print / PDF uses the browser's current-page print dialog. PDF import is unavailable.

## Static deployment

In Vercel select the branch containing these files. Set Root Directory to `web` and enable including source files outside the root directory so the build can read the parent model. Choose Node 24, install with `npm ci`, build with `npm run build` and serve `dist` at the site root. The three modes share one URL. No route fallback or environment keys are needed. Preserve the response headers from web/vercel.json. Verify /model.task, /wasm/vision_wasm_internal.wasm and /shape.js return their actual files over HTTPS. Open the deployment directly, check camera consent and Stop, and verify conversion with the OpenCV test before sharing. No public deployment is included here.

## References and attribution

Study references from the design brief include PinchPop (pinch reliability), Airborne (worker isolation), Statheros (pause and calibration) and MotionStudio (review before applying). [21st.dev](https://21st.dev/) informed the component direction. No third-party project art or implementation was imported from those examples.

- [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) and [OpenCV contour features](https://docs.opencv.org/4.x/dd/d49/tutorial_py_contour_features.html). MediaPipe Tasks and OpenCV.js use Apache 2.0. This project uses pretrained landmarks and deterministic geometry. No model was trained here.
- The existing [model source from setup.py](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) has a local SHA-256 of `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`. Confirm separate model redistribution terms before public release.
- Space Grotesk and DM Sans use SIL OFL. Lucide icons use ISC and include Feather notices. Zod uses MIT and idb-keyval uses Apache 2.0. The build copies library notices to dist.

## Legacy Python demo

### Air Canvas Pro

Air Canvas Pro is a real-time gesture-controlled drawing application that enables users
to draw, erase, and interact with a digital canvas using natural hand movements captured
through a standard webcam. The project demonstrates touchless human–computer interaction
using computer vision and real-time gesture recognition.

---

## Overview

Traditional drawing applications rely on physical input devices such as a mouse or stylus.
Air Canvas Pro removes this dependency by allowing users to control a canvas entirely
through hand gestures.

The system captures live video input, detects hand landmarks using MediaPipe, interprets
gestures through geometric analysis, and renders smooth drawing strokes on a virtual
canvas in real time. The project emphasizes performance, stability, and modular software
design.

---

## Demo

<p align="center">
  <img src="assets/demo.gif" width="800" alt="Air Canvas Pro demo"/>
</p>

---
---
## Screenshots

<p align="center">
  <img src="assets/demo - frame at 1m22s.jpg" width="45%" />
  <img src="assets/clideo_editor_ffc1b6550d374f5cb00b5d0a448d136c - frame at 0m18s.jpg" width="45%" />
</p>

---
## System Architecture

The application follows a real-time processing pipeline with clearly separated modules:

### Hand Tracking
- MediaPipe Hand Landmarker for real-time landmark detection  
- Single-hand tracking optimized for performance  
- Exponential Moving Average (EMA) smoothing for stability  
- Detection confidence and frame consistency tracking  

### Gesture Recognition
- Finger-state detection using landmark geometry  
- Distance-based pinch detection  
- Gesture cooldown and debounce logic  
- Support for compound gestures (undo, clear, color change)  

### Canvas Engine
- Weighted stroke smoothing for natural drawing  
- Dynamic brush size based on finger distance  
- Anti-aliased rendering using OpenCV  
- Memory-efficient undo stack  

### User Interface
- OpenCV-rendered interactive buttons  
- Real-time cursor and tool feedback  
- FPS and performance monitoring overlays  

---

## Features

- Gesture-based drawing and erasing  
- Dynamic brush size control  
- Multi-color selection via gestures  
- Undo and clear canvas actions  
- Smooth, jitter-free stroke rendering  
- Modular and extensible architecture  

---

## Performance

- Real-time execution at approximately **30 FPS**  
- Gesture-to-render latency under **50 ms**  
- Stable tracking under normal lighting conditions  
- Optimized for consumer-grade hardware  

---

## Tech Stack

- **Language:** Python  
- **Computer Vision:** OpenCV  
- **Hand Tracking:** MediaPipe  
- **Numerical Computing:** NumPy  
- **Architecture:** Modular real-time pipeline  

---

## Installation

### Prerequisites
- Python 3.8 or higher  
- Webcam  

### Setup
```bash
git clone https://github.com/thomakepratik58/air-canvas.git
cd air-canvas
python setup.py
````

### Run

```bash
python main.py
```

---

## Project Structure

```
air-canvas/
├── main.py                 # Application entry point
├── hand_tracking.py        # Hand landmark detection & stabilization
├── gesture_controller.py  # Gesture recognition logic
├── canvas.py               # Drawing engine and canvas state
├── setup.py                # Automated setup and dependency checks
├── requirements.txt        # Dependencies
├── hand_landmarker.task    # MediaPipe model
├── assets/
│   └── demo.gif
└── README.md
```

---

## Design Considerations

* **Stability vs Responsiveness:** EMA smoothing balances jitter reduction with responsiveness
* **Separation of Concerns:** Each module has a single responsibility
* **Performance Constraints:** Frame rate capped for consistent rendering
* **Extensibility:** New gestures and tools can be added with minimal changes

---

## Future Enhancements

* Multi-hand collaborative drawing
* Shape recognition and auto-completion
* Export canvas to SVG/PDF formats
* Web-based deployment using WebRTC
* AR/VR and smart-board integration

---

## Acknowledgements

* MediaPipe for real-time hand tracking
* OpenCV for computer vision utilities
* NumPy for efficient numerical computation

---

**Built with a focus on real-time performance, modular design, and touchless interaction.**

````


