onmessage = async ({ data }) => {
  try {
    importScripts("/opencv.js");
    const cv = await self.cv;
    const c = new OffscreenCanvas(256, 256),
      ctx = c.getContext("2d");
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "white";
    ctx.lineWidth = 4;
    for (const p of data) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.stroke();
    const src = cv.matFromImageData(ctx.getImageData(0, 0, 256, 256)),
      mask = new cv.Mat(),
      contours = new cv.MatVector(),
      hier = new cv.Mat(),
      poly = new cv.Mat();
    cv.cvtColor(src, mask, cv.COLOR_RGBA2GRAY);
    cv.threshold(mask, mask, 100, 255, cv.THRESH_BINARY);
    cv.findContours(
      mask,
      contours,
      hier,
      cv.RETR_EXTERNAL,
      cv.CHAIN_APPROX_SIMPLE,
    );
    const edge = contours.get(0),
      per = cv.arcLength(edge, true),
      area = cv.contourArea(edge),
      r = cv.boundingRect(edge);
    cv.approxPolyDP(edge, poly, 0.035 * per, true);
    const round = (4 * Math.PI * area) / per ** 2,
      fill = area / (r.width * r.height);
    const sides = poly.rows;
    for (const object of [edge, poly, hier, contours, mask, src])
      object.delete();
    postMessage(
      sides === 4 && fill > 0.78
        ? "Box"
        : round > 0.74 && sides >= 6
          ? "Oval"
          : "",
    );
  } catch {
    postMessage(null);
  }
};
