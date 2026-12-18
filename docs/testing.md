Test gestures with synthetic landmarks, exercise Chromium with simulated camera, compare desktop and mobile, benchmark OpenCV independently. Physical camera checks require a separate device.
Phase 1 — strict build and 2 gesture tests passed. Fake camera Chromium worker loaded CPU model and reported missing hand as expected.
Phase 2 — Playwright drew and accepted a Box, captured phone layout. Python 2 tests passed. See benchmarks.md.
Phase 3 — production build passed. Chromium completed five target confirmations and reached trace stage.
