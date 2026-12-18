import { detector, infer } from "./local-model";
let model;
onmessage = async ({ data: { frame, time } }) => {
  try {
    if (!frame) {
      model = await detector();
      postMessage({ ready: true });
      return;
    }
    postMessage(infer(model, frame, time));
  } catch {
    postMessage({ error: true });
  } finally {
    frame?.close();
  }
};
