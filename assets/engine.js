/* Facet analysis engine. Everything runs in this browser tab. */

const MODEL_DIR = new URL("vendor/models/", document.baseURI).href;
let enginePromise = null;

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const avg = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function band(value, lo, hi, tolerance) {
  if (value >= lo && value <= hi) return 100;
  const gap = value < lo ? lo - value : value - hi;
  return clamp(100 - (gap / tolerance) * 45, 38, 100);
}

export function loadEngine() {
  if (!enginePromise) {
    enginePromise = (async () => {
      if (!window.faceapi) throw new Error("Landmark engine did not load");
      const api = window.faceapi;
      await api.nets.tinyFaceDetector.loadFromUri(MODEL_DIR);
      let landmarkNet = "full";
      try {
        await api.nets.faceLandmark68Net.loadFromUri(MODEL_DIR);
      } catch (error) {
        await api.nets.faceLandmark68TinyNet.loadFromUri(MODEL_DIR);
        landmarkNet = "tiny";
      }
      return { api, landmarkNet };
    })().catch((error) => {
      enginePromise = null;
      throw error;
    });
  }
  return enginePromise;
}

function drawToCanvas(source, maxSide = 1100) {
  const width = source.naturalWidth || source.videoWidth || source.width;
  const height = source.naturalHeight || source.videoHeight || source.height;
  if (!width || !height) throw new Error("The image has no size");
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

function isPlausibleFace(face, canvas) {
  const box = face.detection.box;
  const points = face.landmarks.positions;
  const width = canvas.width;
  const height = canvas.height;
  if (box.width < width * 0.06 || box.height < height * 0.06) return false;
  if (box.width > width * 0.96 || box.height > height * 0.98) return false;
  const aspect = box.height / box.width;
  if (aspect < 0.7 || aspect > 2.4) return false;
  const interocular = distance(points[39], points[42]);
  const jaw = distance(points[0], points[16]);
  if (interocular < box.width * 0.08 || interocular > box.width * 0.6) return false;
  if (jaw < box.width * 0.45 || jaw > box.width * 1.15) return false;
  const eyeY = (points[36].y + points[45].y) / 2;
  const noseY = points[33].y;
  const mouthY = (points[48].y + points[54].y) / 2;
  if (!(eyeY < noseY && noseY < mouthY)) return false;
  const mouthWidth = distance(points[48], points[54]);
  if (mouthWidth < box.width * 0.15 || mouthWidth > box.width * 0.8) return false;
  return true;
}

async function detectFace(api, canvas, landmarkNet = "full") {
  const attempts = [
    { inputSize: 608, scoreThreshold: 0.45 },
    { inputSize: 512, scoreThreshold: 0.35 },
    { inputSize: 640, scoreThreshold: 0.25 },
    { inputSize: 416, scoreThreshold: 0.18 },
  ];
  for (const attempt of attempts) {
    const options = new api.TinyFaceDetectorOptions(attempt);
    const faces = await api.detectAllFaces(canvas, options).withFaceLandmarks(landmarkNet === "tiny");
    const plausible = faces.filter((face) => isPlausibleFace(face, canvas));
    if (plausible.length) {
      plausible.sort(
        (a, b) =>
          b.detection.box.width * b.detection.box.height -
          a.detection.box.width * a.detection.box.height
      );
      return plausible[0];
    }
  }
  return null;
}

function rotateToLevel(points) {
  const left = points[36];
  const right = points[45];
  const angle = Math.atan2(right.y - left.y, right.x - left.x);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  return points.map((p) => ({
    x: (p.x - cx) * cos - (p.y - cy) * sin + cx,
    y: (p.x - cx) * sin + (p.y - cy) * cos + cy,
  }));
}

function angleAt(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const denom = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 1;
  const cos = clamp((v1.x * v2.x + v1.y * v2.y) / denom, -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

const SYMMETRY_PAIRS = [
  [0, 16], [1, 15], [2, 14], [3, 13], [4, 12], [5, 11], [6, 10], [7, 9],
  [17, 26], [18, 25], [19, 24], [20, 23], [21, 22],
  [36, 45], [37, 44], [38, 43], [39, 42], [40, 47], [41, 46],
  [48, 54], [49, 53], [50, 52], [59, 55], [58, 56], [60, 64], [61, 63], [67, 65],
];

function landmarkMetrics(points, box) {
  const p = rotateToLevel(points);
  const interocular = distance(p[39], p[42]) || 1;
  const faceWidth = distance(p[0], p[16]) || 1;
  const midX = (p[0].x + p[16].x) / 2;

  let symmetryPenalty = 0;
  const pairPenalties = [];
  for (const [a, b] of SYMMETRY_PAIRS) {
    pairPenalties.push(
      (Math.abs(Math.abs(midX - p[a].x) - Math.abs(p[b].x - midX)) +
        Math.abs(p[a].y - p[b].y) * 0.25) /
        faceWidth
    );
  }
  pairPenalties.sort((a, b) => a - b);
  const trim = Math.max(0, Math.floor(pairPenalties.length * 0.12));
  const robustPairs = pairPenalties.slice(trim, pairPenalties.length - trim || pairPenalties.length);
  symmetryPenalty = robustPairs.reduce((sum, value) => sum + value, 0) / Math.max(1, robustPairs.length);
  const symmetry = clamp(100 - symmetryPenalty * 320, 35, 99);

  const brow = (p[19].y + p[24].y) / 2;
  const noseBase = p[33].y;
  const chin = p[8].y;
  const middle = Math.max(1, noseBase - brow);
  // Hairline is not a landmark. Estimate the upper third from the mid-face
  // instead of trusting the detector box, which often includes hair.
  const upper = middle * 0.92;
  const lower = Math.max(1, chin - noseBase);
  const thirdMean = (upper + middle + lower) / 3;
  const thirdDeviation = (Math.abs(upper - thirdMean) + Math.abs(middle - thirdMean) + Math.abs(lower - thirdMean)) / Math.max(1, thirdMean);
  const thirdsScore = clamp(100 - Math.max(0, thirdDeviation - 0.12) * 250, 35, 99);

  const eyeWidth = (distance(p[36], p[39]) + distance(p[42], p[45])) / 2;
  const intercanthal = distance(p[39], p[42]);
  const fifth = faceWidth / 5;
  const fifthPenalty =
    (Math.abs(eyeWidth - fifth) + Math.abs(intercanthal - fifth)) / faceWidth;
  const fifthsScore = clamp(100 - fifthPenalty * 300, 40, 98);

  const gonial = (angleAt(p[2], p[4], p[6]) + angleAt(p[10], p[12], p[14])) / 2;
  const gonialScore = band(gonial, 140, 158, 22);
  const jawWidth = distance(p[4], p[12]);
  const jawRatio = jawWidth / faceWidth;
  const jawWidthScore = band(jawRatio, 0.74, 0.86, 0.12);
  const chinOffset = Math.abs(p[8].x - midX) / faceWidth;
  const chinScore = clamp(100 - chinOffset * 700, 35, 99);
  const jaw = Math.round(gonialScore * 0.45 + jawWidthScore * 0.30 + chinScore * 0.25);

  const cheekWidth = distance(p[1], p[15]) / faceWidth;
  const cheekWidthScore = band(cheekWidth, 0.78, 0.92, 0.18);
  const cheekbones = Math.round(cheekWidthScore * 0.62 + symmetry * 0.24 + jawWidthScore * 0.14);

  const noseWidthRatio = distance(p[31], p[35]) / faceWidth;
  const noseLength = (noseBase - brow) / faceWidth;
  const noseTip = Math.abs((p[30].x + p[33].x) / 2 - midX) / faceWidth;
  const noseWidthScore = band(noseWidthRatio, 0.19, 0.27, 0.11);
  const noseLengthScore = band(noseLength, 0.25, 0.35, 0.13);
  const noseTipScore = clamp(100 - noseTip * 600, 35, 99);
  const nose = Math.round(noseWidthScore * 0.45 + noseLengthScore * 0.35 + noseTipScore * 0.20);

  const tilt = (outer, inner) =>
    (Math.atan2(inner.y - outer.y, Math.abs(inner.x - outer.x)) * 180) / Math.PI;
  const canthal = (tilt(p[36], p[39]) + tilt(p[45], p[42])) / 2;
  const tiltScore = band(canthal, 2, 8, 7);
  const spacing = intercanthal / (eyeWidth || 1);
  const spacingScore = band(spacing, 0.9, 1.1, 0.22);
  const aperture =
    (distance(p[37], p[41]) / distance(p[36], p[39]) +
      distance(p[44], p[46]) / distance(p[42], p[45])) /
    2;
  const apertureScore = band(aperture, 0.28, 0.42, 0.16);
  const eyes = Math.round(tiltScore * 0.4 + spacingScore * 0.35 + apertureScore * 0.25);

  const mouthWidth = distance(p[48], p[54]);
  const noseWidth = distance(p[31], p[35]) || 1;
  const mouthRatio = mouthWidth / noseWidth;
  const mouthScore = band(mouthRatio, 1.30, 1.85, 0.50);
  const upperLip = Math.abs(p[51].y - p[62].y);
  const lowerLip = Math.abs(p[66].y - p[57].y);
  const lipRatio = upperLip / Math.max(1, lowerLip);
  const lipScore = band(lipRatio, 0.50, 0.75, 0.28);
  const mouth = Math.round(mouthScore * 0.6 + lipScore * 0.4);

  const proportions = Math.round(
    thirdsScore * 0.45 + fifthsScore * 0.30 + mouthScore * 0.15 + jawWidthScore * 0.10
  );

  const length = (chin - brow) * 1.45;
  const lengthRatio = length / faceWidth;
  const foreheadWidth = distance(p[17], p[26]);
  let shape = "oval";
  if (lengthRatio > 1.72) shape = "oblong";
  else if (lengthRatio < 1.34) shape = "round";
  else if (jawRatio > 0.88 && foreheadWidth / faceWidth > 0.78) shape = "square";
  else if (foreheadWidth > jawWidth * 1.12) shape = "heart";
  else if (jawWidth > foreheadWidth * 1.12) shape = "triangle";
  else if (jawRatio < 0.68) shape = "diamond";

  return {
    symmetry,
    symmetryPenalty,
    proportions,
    jaw,
    eyes,
    mouth,
    nose,
    cheekbones,
    shape,
    metrics: {
      balance: [upper / (upper + middle + lower), middle / (upper + middle + lower), lower / (upper + middle + lower)],
      thirdsScore,
      fifthsScore,
      cheekWidth,
      cheekWidthScore,
      eyeWidth: eyeWidth / faceWidth,
      intercanthal: intercanthal / faceWidth,
      canthalTilt: canthal,
      eyeSpacing: spacing,
      jawAngle: gonial,
      jawRatio,
      noseWidth: noseWidthRatio,
      noseLength,
      noseTip,
      mouthRatio,
      lipRatio,
      lengthRatio,
      foreheadRatio: foreheadWidth / faceWidth,
      debug: { top, brow, noseBase, chin, faceWidth, length },
    },
  };
}

function regionStats(context, canvas, cx, cy, radius) {
  const x0 = clamp(Math.floor(cx - radius), 0, canvas.width - 1);
  const y0 = clamp(Math.floor(cy - radius), 0, canvas.height - 1);
  const x1 = clamp(Math.ceil(cx + radius), x0 + 1, canvas.width);
  const y1 = clamp(Math.ceil(cy + radius), y0 + 1, canvas.height);
  const width = x1 - x0;
  const height = y1 - y0;
  let data;
  try {
    data = context.getImageData(x0, y0, width, height).data;
  } catch (error) {
    return null;
  }
  const localX = cx - x0;
  const localY = cy - y0;
  const limit = radius * radius;
  const lumAt = (x, y) => {
    const i = (y * width + x) * 4;
    return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  };
  let count = 0, sumR = 0, sumG = 0, sumB = 0, sumL = 0, sumL2 = 0;
  let sumRedness = 0, shine = 0, gradient = 0, gradientCount = 0;
  const lums = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = x - localX;
      const dy = y - localY;
      if (dx * dx + dy * dy > limit) continue;
      const i = (y * width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r < 12 && g < 12 && b < 12) continue;
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      count += 1;
      sumR += r; sumG += g; sumB += b;
      sumL += l; sumL2 += l * l;
      sumRedness += r - (g + b) / 2;
      if (l > 206) shine += 1;
      lums.push(l);
      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
        gradient += Math.abs(l - lumAt(x + 1, y)) + Math.abs(l - lumAt(x, y + 1));
        gradientCount += 1;
      }
    }
  }
  if (count < 30) return null;
  const meanR = sumR / count, meanG = sumG / count, meanB = sumB / count;
  const meanL = sumL / count;
  const variance = Math.max(0, sumL2 / count - meanL * meanL);
  return {
    count,
    meanR, meanG, meanB, meanL,
    std: Math.sqrt(variance),
    redness: sumRedness / count,
    shine: shine / count,
    texture: gradientCount ? gradient / gradientCount / Math.max(20, meanL) : 0,
    lums,
  };
}

function skinReport(context, canvas, points, interocular) {
  const cheekLeft = [2, 3, 4, 31, 48];
  const cheekRight = [12, 13, 14, 35, 54];
  const center = (indices) => ({
    x: avg(indices.map((i) => points[i].x)),
    y: avg(indices.map((i) => points[i].y)),
  });
  const left = center(cheekLeft);
  const right = center(cheekRight);
  const forehead = center([19, 20, 21, 22, 23, 24]);
  const jaw = center([5, 6, 7, 8, 9, 10, 11]);
  const radius = Math.max(8, interocular * 0.55);
  const regions = [
    regionStats(context, canvas, left.x, left.y, radius),
    regionStats(context, canvas, right.x, right.y, radius),
    regionStats(context, canvas, forehead.x, forehead.y - interocular * 0.45, radius * 0.95),
    regionStats(context, canvas, jaw.x, jaw.y + interocular * 0.18, radius * 0.72),
  ].filter(Boolean);
  if (!regions.length) {
    return {
      score: null, undertone: "neutral", depth: "medium", warmth: 0,
      uniformity: 0, redness: 0, texture: 0, shine: 0,
    };
  }
  const total = regions.reduce((sum, region) => sum + region.count, 0);
  const meanR = regions.reduce((s, r) => s + r.meanR * r.count, 0) / total;
  const meanG = regions.reduce((s, r) => s + r.meanG * r.count, 0) / total;
  const meanB = regions.reduce((s, r) => s + r.meanB * r.count, 0) / total;
  const meanL = regions.reduce((s, r) => s + r.meanL * r.count, 0) / total;
  const uniformity = avg(regions.map((r) => r.std / Math.max(24, r.meanL)));
  const redness = avg(regions.map((r) => r.redness / Math.max(36, r.meanL)));
  const texture = avg(regions.map((r) => r.texture));
  const shine = avg(regions.map((r) => r.shine));

  const uniformScore = clamp(100 - Math.max(0, uniformity - 0.13) * 260, 40, 98);
  const rednessScore = clamp(100 - Math.max(0, redness - 0.18) * 240, 40, 98);
  const textureScore = clamp(100 - Math.max(0, texture - 0.045) * 700, 40, 98);
  const shineScore = clamp(100 - Math.max(0, shine - 0.16) * 160, 40, 98);
  const score = Math.round(
    uniformScore * 0.35 + rednessScore * 0.25 + textureScore * 0.25 + shineScore * 0.15
  );

  const warmth = (meanR - meanB) / 255;
  const undertone = warmth > 0.115 ? "warm" : warmth < 0.055 ? "cool" : "neutral";
  const depth =
    meanL < 62 ? "deep" : meanL < 96 ? "rich" : meanL < 132 ? "medium-deep"
      : meanL < 168 ? "medium" : meanL < 202 ? "light" : "fair";

  return {
    score, undertone, depth, warmth,
    uniformity, redness, texture, shine,
    meanR, meanG, meanB, meanL,
  };
}

function laplacianVariance(gray, width, height) {
  let sum = 0, sumSq = 0, count = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const value =
        -4 * gray[i] + gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width];
      sum += value;
      sumSq += value * value;
      count += 1;
    }
  }
  if (!count) return 0;
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

function qualityReport(context, canvas, points, box) {
  const size = 180;
  const crop = document.createElement("canvas");
  crop.width = size;
  crop.height = size;
  const cropContext = crop.getContext("2d", { willReadFrequently: true });
  cropContext.drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, size, size);
  const pixels = cropContext.getImageData(0, 0, size, size).data;
  const gray = new Float32Array(size * size);
  let sum = 0, sumSq = 0;
  for (let i = 0, p = 0; i < pixels.length; i += 4, p += 1) {
    const value = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    gray[p] = value;
    sum += value;
    sumSq += value * value;
  }
  const mean = sum / (size * size);
  const contrast = Math.sqrt(Math.max(0, sumSq / (size * size) - mean * mean));
  const sharpness = laplacianVariance(gray, size, size);
  const faceRatio = (box.width * box.height) / (canvas.width * canvas.height);

  const roll = (Math.atan2(points[45].y - points[36].y, points[45].x - points[36].x) * 180) / Math.PI;
  const interocular = distance(points[39], points[42]) || 1;
  const yaw = (points[30].x - (points[39].x + points[42].x) / 2) / interocular;

  const warnings = [];
  let confidence = 100;
  if (mean < 66) { confidence -= 22; warnings.push("The photo is dark. Natural, even light gives a cleaner read."); }
  if (mean > 208) { confidence -= 16; warnings.push("The photo is very bright. Avoid direct flash or strong backlight."); }
  if (contrast < 26) { confidence -= 14; warnings.push("The photo has low contrast. Stand facing a window, not with it behind you."); }
  if (sharpness < 55) { confidence -= 18; warnings.push("The photo looks a little soft. Hold still and tap to focus."); }
  if (faceRatio < 0.08) { confidence -= 20; warnings.push("Move a little closer, or crop so your head fills more of the frame."); }
  if (Math.abs(roll) > 8) { confidence -= 12; warnings.push("Keep your head level; this photo is tilted."); }
  if (Math.abs(yaw) > 0.16) { confidence -= 14; warnings.push("Face the camera straight on for the most reliable proportions."); }

  return {
    confidence: Math.round(clamp(confidence, 8, 99)),
    warnings,
    brightness: Math.round(mean),
    contrast: Math.round(contrast),
    sharpness: Math.round(sharpness),
    faceRatio,
    roll,
    yaw,
  };
}

function fallbackAnalysis(canvas, context, engineError) {
  const cx = canvas.width * 0.5;
  const cy = canvas.height * 0.46;
  const rx = canvas.width * 0.24;
  const ry = canvas.height * 0.33;
  const x0 = clamp(Math.floor(cx - rx), 0, canvas.width - 1);
  const y0 = clamp(Math.floor(cy - ry), 0, canvas.height - 1);
  const x1 = clamp(Math.ceil(cx + rx), x0 + 1, canvas.width);
  const y1 = clamp(Math.ceil(cy + ry), y0 + 1, canvas.height);
  const width = x1 - x0;
  const height = y1 - y0;
  let data;
  try {
    data = context.getImageData(x0, y0, width, height).data;
  } catch (error) {
    return { ok: false, reason: "unreadable" };
  }
  const lum = (x, y) => {
    const i = (y * width + x) * 4;
    return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  };
  let diff = 0, pairs = 0, sum = 0, sumSq = 0, count = 0;
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const nx = (x - width / 2) / (width / 2);
      const ny = (y - height / 2) / (height / 2);
      if (nx * nx + ny * ny > 1) continue;
      const mirror = width - 1 - x;
      const a = lum(x, y);
      const b = lum(mirror, y);
      diff += Math.abs(a - b);
      pairs += 1;
      sum += a;
      sumSq += a * a;
      count += 1;
    }
  }
  if (!count) return { ok: false, reason: "unreadable" };
  const mean = sum / count;
  const std = Math.sqrt(Math.max(0, sumSq / count - mean * mean));
  const symmetry = clamp(100 - (diff / pairs / Math.max(30, mean)) * 300, 35, 92);
  const uniformity = std / Math.max(24, mean);
  const skin = Math.round(clamp(92 - Math.max(0, uniformity - 0.13) * 240, 40, 94));
  const overall = Math.round(clamp(symmetry * 0.55 + skin * 0.45, 1, 99));
  return {
    ok: true,
    usedFallback: true,
    engineError,
    overall,
    scores: { symmetry: Math.round(symmetry), skin },
    scoreModel: { weighted: Math.round((symmetry * 0.55 + skin * 0.45) * 10) / 10, reliability: 0.2, weights: null },
    landmarkModel: "fallback",
    detail: {},
    shape: "unknown",
    skin: {
      score: skin, undertone: "neutral", depth: "medium", warmth: 0,
      uniformity, redness: 0, texture: 0, shine: 0,
    },
    quality: {
      confidence: 30,
      warnings: [
        "The detailed landmark model could not run, so this is a photo-based estimate.",
        "For precise proportions, reload on a device with WebGL enabled.",
      ],
      brightness: Math.round(mean),
      contrast: Math.round(std),
      sharpness: 0,
      faceRatio: (rx * ry * 4) / (canvas.width * canvas.height),
      roll: 0,
      yaw: 0,
    },
    confidence: 30,
    warnings: ["Detailed landmark mapping unavailable; showing a photo-based estimate."],
    undertone: "neutral",
    skinDepth: "medium",
    landmarks: [],
    box: { x: x0 / canvas.width, y: y0 / canvas.height, width: width / canvas.width, height: height / canvas.height },
  };
}

export async function analyzeImage(image, details = {}) {
  const { canvas, context } = drawToCanvas(image);
  let api;
  try {
    api = await loadEngine();
  } catch (error) {
    return fallbackAnalysis(canvas, context, error?.message || String(error));
  }
  let detection;
  try {
    detection = await detectFace(api.api, canvas, api.landmarkNet);
  } catch (error) {
    return fallbackAnalysis(canvas, context, error?.message || String(error));
  }
  if (!detection) return { ok: false, reason: "noface" };

  const points = detection.landmarks.positions.map((point) => ({
    x: point.x ?? point._x,
    y: point.y ?? point._y,
  }));
  const box = detection.detection.box;
  const detail = landmarkMetrics(points, box);
  const interocular = distance(points[39], points[42]) || 1;
  const skin = skinReport(context, canvas, points, interocular);
  const quality = qualityReport(context, canvas, points, box);

  const scores = {
    symmetry: Math.round(detail.symmetry),
    proportions: detail.proportions,
    jaw: detail.jaw,
    eyes: detail.eyes,
    mouth: detail.mouth,
    nose: detail.nose,
    cheekbones: detail.cheekbones,
    skin: skin.score,
  };
  const weights = {
    symmetry: 0.16, proportions: 0.21, jaw: 0.15, eyes: 0.14,
    mouth: 0.07, nose: 0.07, cheekbones: 0.06, skin: 0.14,
  };
  const weighted =
    scores.symmetry * weights.symmetry + scores.proportions * weights.proportions +
    scores.jaw * weights.jaw + scores.eyes * weights.eyes + scores.mouth * weights.mouth +
    (scores.nose ?? 70) * weights.nose + (scores.cheekbones ?? 70) * weights.cheekbones +
    (scores.skin ?? 70) * weights.skin;
  const reliability = clamp((quality.confidence - 20) / 80, 0.2, 1);
  const calibrated = 50 + (weighted - 50) * (0.62 + reliability * 0.38);
  const overall = Math.round(clamp(calibrated, 1, 99));
  const warnings = [...quality.warnings];
  if (detail.metrics.mouthRatio > 2.2) {
    warnings.push("A broad smile stretches mouth width. A neutral expression gives a more repeatable mouth and proportion read.");
  }
  if (detail.metrics.noseLength > 0.44) {
    warnings.push("A close camera lens can widen the nose. Stand back and use the rear camera for a more faithful proportion read.");
  }

  return {
    ok: true,
    usedFallback: false,
    engineError: null,
    overall,
    scores,
    scoreModel: { weighted: Math.round(weighted * 10) / 10, reliability: Math.round(reliability * 100) / 100, weights },
    landmarkModel: api.landmarkNet,
    detail: detail.metrics,
    shape: detail.shape,
    skin,
    quality,
    confidence: quality.confidence,
    warnings,
    undertone: skin.undertone,
    skinDepth: skin.depth,
    landmarks: points.map((point) => ({ x: point.x / canvas.width, y: point.y / canvas.height })),
    box: {
      x: box.x / canvas.width,
      y: box.y / canvas.height,
      width: box.width / canvas.width,
      height: box.height / canvas.height,
    },
  };
}
