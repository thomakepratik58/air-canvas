import type { HandLandmarker as Detector } from "@mediapipe/tasks-vision";

export async function detector(): Promise<Detector> {
  const { FilesetResolver, HandLandmarker } = await import(
    /* @vite-ignore */ location.origin + "/vision_bundle.mjs"
  );
  return HandLandmarker.createFromOptions(
    await FilesetResolver.forVisionTasks("/wasm"),
    {
      baseOptions: { modelAssetPath: "/model.task", delegate: "CPU" },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.55,
    },
  );
}
export function infer(
  model: Detector,
  frame: ImageBitmap | HTMLVideoElement,
  time: number,
) {
  const start = performance.now();
  const r = model.detectForVideo(frame, time);
  const tag = r.handedness[0]?.[0];
  // Unmirrored input. Correct the selfie label before applying user preference.
  const side = tag?.categoryName === "Left" ? "Right" : "Left";
  return {
    time,
    h: (tag?.score ?? 0) >= 0.55 ? r.landmarks[0] || [] : [],
    side,
    ms: performance.now() - start,
  };
}
