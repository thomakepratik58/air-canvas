# Verification

Run from the repository root with Python 3.12, Node 24 and an isolated Python environment.

```sh
python -m pip install -r cv-lab/requirements.txt -r tests/requirements.txt
python -m pytest -q cv-lab
python cv-lab/evaluate.py
python -m playwright install chromium
cd web
npm ci
npm run lint
npm test
npm audit
npm run build
npx vite preview --port 4181 --strictPort
```

Leave the preview running. In a second terminal at the repository root run the following. To use installed system Chromium instead, set CHROMIUM to its executable path.

```sh
python tests/browser.py
python tests/traces.py
```

## Local outcomes

- Phase 1 passed two initial gesture tests and loaded a CPU model worker with fake video.
- Phase 2 converted a drawn rectangle and passed two Python tests. The initial browser assertion accepted the geometry fallback. The final suite explicitly requires an OpenCV worker result.
- Phase 3 completed five target confirmations in Chromium and reached the wave. Lab visual captured in lab.png.
- Phase 4 passed clean npm install, ESLint and Prettier, strict TypeScript, Vite production build, nine Vitest tests and two pytest tests. npm audit reported zero known vulnerabilities. Rollup removed misplaced purity annotations in Zod during bundling.
- Playwright checked no camera on entry, fake video, preview worker, CPU fallback, denial, disconnect, blur, failure, local requests, annotation layers, JSON recovery, invalid input, quota failure, image import, exports, print canvas construction, keyboard ink, undo and redo, page controls and touch widths 320, 390 and 768. A second test injects synthetic landmarks and checks toolbar ownership and stroke termination on loss. The print test intercepts the native dialog. Confirm physical paper or saved PDF output separately.

## Remaining manual checks

Try left and right hands in good and poor light at several distances. Test re-entry after occlusion and session fatigue. Check Safari, Firefox, screen readers, slow devices, native full-screen behavior and real webcam latency. Check the hosted response headers and CI result before publishing. No physical camera or public deployment was used in the local checks.
