"""CPU-only synthetic contour and trajectory checks."""
import time
import cv2 as cv
import numpy as np


def classify(mask):
    binary = cv.threshold(mask, 100, 255, cv.THRESH_BINARY)[1]
    contours, _ = cv.findContours(binary, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)
    if not contours:
        return "unknown"
    c = max(contours, key=cv.contourArea)
    p, a = cv.arcLength(c, True), cv.contourArea(c)
    if p < 20:
        return "unknown"
    _, _, w, h = cv.boundingRect(c)
    n = len(cv.approxPolyDP(c, .035*p, True))
    if n == 4 and a/(w*h) > .78:
        return "box"
    if n >= 6 and 4*np.pi*a/p**2 > .74:
        return "oval"
    return "unknown"


def fixtures():
    for i in range(10):
        frame = np.zeros((256, 256), np.uint8)
        yield "box", cv.rectangle(frame.copy(), (32+i, 60), (200, 206), 255, 4)
        yield "oval", cv.circle(frame.copy(), (128, 128), 68+i, 255, 4)
        yield "unknown", cv.line(frame.copy(), (30, 30), (200, 190), 255, 4)


def jitter():
    raw = np.random.default_rng(7).normal(0, 4, 600)
    filtered = [0.]
    for x in raw:
        filtered.append(.45*x + .55*filtered[-1])
    return np.std(raw), np.std(filtered[1:])


if __name__ == "__main__":
    cases = list(fixtures())
    samples = []
    errors = []
    for label, mask in cases:
        start = time.perf_counter_ns()
        result = classify(mask)
        samples.append((time.perf_counter_ns()-start)/1e6)
        if label != result:
            errors.append((label, result))
    print(f"OpenCV {cv.__version__}, {len(cases)} synthetic masks 256×256, mismatches {errors}")
    print("p95 classification ms", round(np.percentile(samples, 95), 3))
    print("stationary noise SD before / after EMA in pixels", *map(float, jitter()))
