import { cpSync, mkdirSync, readdirSync, existsSync } from "node:fs";
const root = "generated/";
const vision = "node_modules/@mediapipe/tasks-vision/";
mkdirSync(root + "wasm", { recursive: true });
for (const f of readdirSync(vision + "wasm")) {
  if (f.startsWith("vision_wasm_"))
    cpSync(vision + "wasm/" + f, root + "wasm/" + f);
}
for (const f of ["vision_bundle.mjs", "LICENSE", "NOTICE"])
  cpSync(vision + f, root + f);
cpSync("../hand_landmarker.task", root + "model.task");
cpSync("node_modules/@techstark/opencv-js/dist/opencv.js", root + "opencv.js");
cpSync("shape.js", root + "shape.js");
for (const name of [
  "@fontsource-variable/dm-sans",
  "@fontsource-variable/space-grotesk",
  "lucide",
  "zod",
  "idb-keyval",
  "@techstark/opencv-js",
]) {
  const path =
    "node_modules/" + name + (name === "idb-keyval" ? "/LICENCE" : "/LICENSE");
  if (existsSync(path))
    cpSync(path, root + name.split("/").at(-1) + "-LICENSE.txt");
}
