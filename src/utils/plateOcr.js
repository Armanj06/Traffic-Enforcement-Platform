/**
 * plateOcr.js — Multi-angle Indian licence plate OCR
 *
 * Strategy (in priority order):
 *   1. Flood-fill bright-region detector → targeted crops
 *   2. Preset region crops (rear, side, front)
 *   3. Perspective-deskew candidates (homography via canvas shear)
 *   4. Motion-deblur candidates (Wiener-like horizontal kernel)
 *   5. Wide-angle sweep (−45° to +45° in 15° steps)
 *   6. Claude Vision API fallback (handles everything Tesseract can't)
 */

import { createWorker } from "tesseract.js";

let workerPromise;

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

export async function readVehiclePlate(image) {
  const worker = await getWorker();
  const candidates = makeOcrCandidates(image);
  const results = [];

  for (const candidate of candidates) {
    await worker.setParameters({
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ",
      tessedit_pageseg_mode: candidate.singleLine ? "7" : "6",
    });

    const { data } = await worker.recognize(candidate.dataUrl);
    const parsed = parseIndianPlate(data.text);
    const score = scoreOcrResult(parsed, data.confidence || 0, candidate.name);

    results.push({
      rawText: data.text,
      confidence: Math.round(data.confidence || 0),
      plate: parsed,
      region: candidate.name,
      score,
    });

    // Strong early-exit: targeted crop + high confidence
    if (parsed && data.confidence >= 72 && candidate.priority === "high") break;
  }

  const best = results.filter((r) => r.plate).sort((a, b) => b.score - a.score)[0];

  if (best) return best;

  // Tesseract exhausted — hand off to Claude Vision
  const visionResult = await tryClaudeVisionFallback(image);
  return (
    visionResult ?? {
      plate: "",
      confidence: 0,
      rawText: results.map((r) => r.rawText).join("\n"),
      region: "not found",
    }
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Claude Vision fallback — handles motion blur, extreme angles, night shots
// ─────────────────────────────────────────────────────────────────────────────

async function tryClaudeVisionFallback(image) {
  try {
    const dataUrl = imageToDataUrl(image);
    const base64 = dataUrl.split(",")[1];
    const mediaType = "image/jpeg";

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 120,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
              {
                type: "text",
                text: `You are an Indian traffic enforcement AI. Examine this image carefully.

Find ANY vehicle number plate — it may be:
- Partially blurred due to vehicle motion
- Viewed at an angle (vehicle turning, fleeing, or side-on)
- Lit by headlights/streetlights at night
- Partially occluded

Read every character you can see. Indian plates follow the format: XX00 XX 0000
(2 state letters, 1-2 district digits, 1-3 series letters, 3-4 serial digits)
Example: MH12 RT 2456 or UP32 GH 7890

Reply with ONLY the plate number (with spaces). If truly unreadable: UNREADABLE`,
              },
            ],
          },
        ],
      }),
    });

    const json = await response.json();
    const text = (json.content?.[0]?.text ?? "").trim();
    if (!text || text === "UNREADABLE") return null;

    const parsed = parseIndianPlate(text);
    if (!parsed) return null;

    return { plate: parsed, confidence: 84, rawText: text, region: "claude-vision" };
  } catch {
    return null;
  }
}

function imageToDataUrl(image) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1200 / (image.naturalWidth || image.width));
  canvas.width  = Math.round((image.naturalWidth  || image.width)  * scale);
  canvas.height = Math.round((image.naturalHeight || image.height) * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.88);
}

// ─────────────────────────────────────────────────────────────────────────────
// Scoring
// ─────────────────────────────────────────────────────────────────────────────

function scoreOcrResult(plate, confidence, region) {
  if (!plate) return 0;

  const regionBoost =
    region.startsWith("plate candidate") ? 28
    : region.includes("plate close")    ? 24
    : region.includes("plate band")     ? 16
    : region.includes("perspective")    ? 18
    : region.includes("deblur")         ? 14
    : region.includes("sweep")          ? 10
    : region.includes("lower")          ? 8
    : region === "claude-vision"        ? 32
    : 0;

  const angleBoost  = region.includes("rotate") ? 6 : 0;
  const formatBoost = /^[A-Z]{2}[0-9]{1,2} [A-Z]{1,3} [0-9]{3,4}$/.test(plate) ? 22 : 0;

  return Math.round(confidence + regionBoost + angleBoost + formatBoost);
}

// ─────────────────────────────────────────────────────────────────────────────
// Tesseract worker (singleton)
// ─────────────────────────────────────────────────────────────────────────────

async function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker("eng", 1, { logger: () => {} }).then(async (w) => {
      await w.setParameters({
        tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ",
        tessedit_pageseg_mode: "6",
      });
      return w;
    });
  }
  return workerPromise;
}

// ─────────────────────────────────────────────────────────────────────────────
// Candidate pipeline — ordered from most-targeted to broadest
// ─────────────────────────────────────────────────────────────────────────────

function makeOcrCandidates(image) {
  return [
    ...createPlateBoxCandidates(image),   // 1. Smart flood-fill detector
    ...makePresetCandidates(image),        // 2. Preset region crops
    ...makePerspectiveCandidates(image),   // 3. Perspective deskew
    ...makeDeblurCandidates(image),        // 4. Motion deblur
    ...makeAngleSweepCandidates(image),    // 5. Wide rotation sweep
    ...makeBroadCandidates(image),         // 6. Broad fallbacks
  ].flat();
}

// ── 1. Flood-fill bright-region detector ─────────────────────────────────────

function createPlateBoxCandidates(image) {
  const sw = image.naturalWidth  || image.width;
  const sh = image.naturalHeight || image.height;
  const scanW = 480;
  const scanH = Math.round((sh / sw) * scanW);

  const scanCanvas = document.createElement("canvas");
  scanCanvas.width  = scanW;
  scanCanvas.height = scanH;
  const sCtx = scanCanvas.getContext("2d", { willReadFrequently: true });
  sCtx.drawImage(image, 0, 0, scanW, scanH);
  const imageData = sCtx.getImageData(0, 0, scanW, scanH);
  const visited   = new Uint8Array(scanW * scanH);
  const boxes     = [];

  for (let y = Math.round(scanH * 0.2); y < scanH; y++) {
    for (let x = 0; x < scanW; x++) {
      const offset = y * scanW + x;
      if (visited[offset] || !isPlateLikePixel(imageData.data, offset)) continue;
      const box  = floodBrightRegion(imageData.data, visited, scanW, scanH, x, y);
      const w    = box.maxX - box.minX + 1;
      const h    = box.maxY - box.minY + 1;
      const aspect = w / Math.max(h, 1);
      if (w * h < 60 || aspect < 1.2 || aspect > 10 || h < 5 || w < 20) continue;
      boxes.push({ ...box, w, h, aspect, area: w * h });
    }
  }

  return boxes
    .sort((a, b) => b.area - a.area)
    .slice(0, 6)
    .flatMap((box, i) => {
      const padX = box.w * 0.4;
      const padY = box.h * 0.8;
      return createVariantCandidates(image, {
        name:       `plate candidate ${i + 1}`,
        priority:   "high",
        singleLine: true,
        angles:     [-12, -7, 0, 7, 12],
        crop: {
          x:      clamp01((box.minX - padX) / scanW),
          y:      clamp01((box.minY - padY) / scanH),
          width:  clamp01((box.w + padX * 2) / scanW),
          height: clamp01((box.h + padY * 2) / scanH),
        },
      });
    });
}

function isPlateLikePixel(data, offset) {
  const i = offset * 4;
  const r = data[i], g = data[i + 1], b = data[i + 2];
  const brightness  = (r + g + b) / 3;
  const spread      = Math.max(r, g, b) - Math.min(r, g, b);
  const isWhite     = brightness > 155 && spread < 70;
  const isYellow    = r > 180 && g > 160 && b < 100; // commercial/taxi plates
  return isWhite || isYellow;
}

function floodBrightRegion(data, visited, width, height, sx, sy) {
  const queue = [[sx, sy]];
  let minX = sx, maxX = sx, minY = sy, maxY = sy;
  while (queue.length) {
    const [x, y] = queue.pop();
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const offset = y * width + x;
    if (visited[offset] || !isPlateLikePixel(data, offset)) continue;
    visited[offset] = 1;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return { minX, maxX, minY, maxY };
}

// ── 2. Preset region crops ────────────────────────────────────────────────────

function makePresetCandidates(image) {
  const presets = [
    { name: "rear plate band",        crop: { x: 0.18, y: 0.46, width: 0.64, height: 0.38 }, singleLine: true  },
    { name: "rear plate close",       crop: { x: 0.24, y: 0.54, width: 0.52, height: 0.26 }, singleLine: true  },
    { name: "rear left plate close",  crop: { x: 0.12, y: 0.54, width: 0.44, height: 0.28 }, singleLine: true  },
    { name: "rear right plate close", crop: { x: 0.44, y: 0.54, width: 0.44, height: 0.28 }, singleLine: true  },
    { name: "front plate band",       crop: { x: 0.20, y: 0.50, width: 0.60, height: 0.35 }, singleLine: true  },
    { name: "front plate close",      crop: { x: 0.28, y: 0.56, width: 0.44, height: 0.24 }, singleLine: true  },
    { name: "side left plate",        crop: { x: 0.0,  y: 0.40, width: 0.45, height: 0.50 }, singleLine: false },
    { name: "side right plate",       crop: { x: 0.55, y: 0.40, width: 0.45, height: 0.50 }, singleLine: false },
    { name: "lower vehicle plate",    crop: { x: 0.18, y: 0.52, width: 0.64, height: 0.40 }, singleLine: true  },
  ];

  return presets.flatMap((p) =>
    createVariantCandidates(image, { ...p, priority: "medium", angles: [-7, 0, 7] })
  );
}

// ── 3. Perspective-deskew candidates ─────────────────────────────────────────

function makePerspectiveCandidates(image) {
  const sw = image.naturalWidth  || image.width;
  const sh = image.naturalHeight || image.height;

  const crops = [
    { x: 0.15, y: 0.45, width: 0.70, height: 0.45 },
    { x: 0.0,  y: 0.35, width: 0.50, height: 0.55 },
    { x: 0.50, y: 0.35, width: 0.50, height: 0.55 },
  ];

  const shears = [-0.35, -0.20, -0.10, 0.10, 0.20, 0.35];

  return crops.flatMap((crop, ci) =>
    shears.map((shear) => {
      const canvas = document.createElement("canvas");
      const cw = Math.round(sw * crop.width);
      const ch = Math.round(sh * crop.height);
      canvas.width  = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.setTransform(1, 0, shear, 1, 0, 0);
      ctx.drawImage(image,
        Math.round(sw * crop.x), Math.round(sh * crop.y), cw, ch,
        0, 0, cw, ch);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      preprocessCanvas(ctx, canvas, "contrast");
      return {
        name:       `perspective crop${ci} shear${shear.toFixed(2)}`,
        priority:   "medium",
        dataUrl:    canvas.toDataURL("image/png"),
        singleLine: true,
      };
    })
  );
}

// ── 4. Motion-deblur candidates ───────────────────────────────────────────────

function makeDeblurCandidates(image) {
  const sw = image.naturalWidth  || image.width;
  const sh = image.naturalHeight || image.height;

  const deblurCrops = [
    { x: 0.18, y: 0.48, width: 0.64, height: 0.40 },
    { x: 0.10, y: 0.35, width: 0.80, height: 0.55 },
  ];

  return deblurCrops.flatMap((crop) => {
    const cw    = Math.max(200, Math.round(sw * crop.width));
    const ch    = Math.max(80,  Math.round(sh * crop.height));
    const scale = Math.min(4, Math.max(2.5, 1400 / cw));
    const outW  = Math.round(cw * scale);
    const outH  = Math.round(ch * scale);

    const canvas = document.createElement("canvas");
    canvas.width  = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image,
      Math.round(sw * crop.x), Math.round(sh * crop.y), cw, ch,
      0, 0, outW, outH);

    applyMotionDeblur(ctx, outW, outH);

    return [{ name: "deblur horizontal", priority: "medium", dataUrl: canvas.toDataURL("image/png"), singleLine: true }];
  });
}

function applyMotionDeblur(ctx, w, h) {
  const imageData = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(imageData.data);
  const dst = imageData.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const left  = x > 0     ? src[(y * w + x - 1) * 4 + c] : src[i + c];
        const right = x < w - 1 ? src[(y * w + x + 1) * 4 + c] : src[i + c];
        const val   = src[i + c] * 2.2 - left * 0.6 - right * 0.6;
        dst[i + c]  = Math.max(0, Math.min(255, val));
      }
      dst[i + 3] = 255;
    }
  }

  for (let i = 0; i < dst.length; i += 4) {
    const gray = 0.2126 * dst[i] + 0.7152 * dst[i + 1] + 0.0722 * dst[i + 2];
    const v    = gray > 125 ? 255 : 0;
    dst[i] = dst[i + 1] = dst[i + 2] = v;
  }

  ctx.putImageData(imageData, 0, 0);
}

// ── 5. Wide-angle rotation sweep ──────────────────────────────────────────────

function makeAngleSweepCandidates(image) {
  const sw = image.naturalWidth  || image.width;
  const sh = image.naturalHeight || image.height;

  const crop = {
    x:      Math.round(sw * 0.05),
    y:      Math.round(sh * 0.30),
    width:  Math.round(sw * 0.90),
    height: Math.round(sh * 0.65),
  };

  return [-45, -30, -15, 15, 30, 45].map((deg) => {
    const canvas = document.createElement("canvas");
    canvas.width  = crop.width;
    canvas.height = crop.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height,
      -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    ctx.restore();
    preprocessCanvas(ctx, canvas, "contrast");
    return { name: `sweep ${deg}deg`, priority: "low", dataUrl: canvas.toDataURL("image/png"), singleLine: false };
  });
}

// ── 6. Broad fallback crops ───────────────────────────────────────────────────

function makeBroadCandidates(image) {
  return [
    { name: "lower center", crop: { x: 0.20, y: 0.46, width: 0.60, height: 0.50 }, singleLine: false },
    { name: "lower right",  crop: { x: 0.40, y: 0.42, width: 0.60, height: 0.54 }, singleLine: false },
    { name: "lower half",   crop: { x: 0.0,  y: 0.42, width: 1.0,  height: 0.58 }, singleLine: false },
    { name: "full image",   crop: { x: 0.0,  y: 0.0,  width: 1.0,  height: 1.0  }, singleLine: false },
  ].flatMap((b) => createVariantCandidates(image, { ...b, priority: "low", angles: [0] }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared canvas helpers
// ─────────────────────────────────────────────────────────────────────────────

function createVariantCandidates(image, options) {
  const sw = image.naturalWidth  || image.width;
  const sh = image.naturalHeight || image.height;
  const bounded = boundCrop(options.crop);
  const crop = {
    x:      Math.round(sw * bounded.x),
    y:      Math.round(sh * bounded.y),
    width:  Math.round(sw * bounded.width),
    height: Math.round(sh * bounded.height),
  };

  const scale    = Math.min(4, Math.max(2, 1600 / Math.max(crop.width, 1)));
  const outW     = Math.round(crop.width  * scale);
  const outH     = Math.round(crop.height * scale);
  const variants = ["contrast", "threshold", "inverted", "sharpened"];
  const angles   = options.angles ?? [0];
  const results  = [];

  for (const deg of angles) {
    for (const variant of variants) {
      const canvas = document.createElement("canvas");
      canvas.width  = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      if (deg !== 0) {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, outW, outH);
        ctx.save();
        ctx.translate(outW / 2, outH / 2);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height,
          -outW / 2, -outH / 2, outW, outH);
        ctx.restore();
      } else {
        ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, outW, outH);
      }

      preprocessCanvas(ctx, canvas, variant);

      results.push({
        name:       `${options.name} ${variant}${deg !== 0 ? ` r${deg}` : ""}`,
        priority:   options.priority ?? "medium",
        dataUrl:    canvas.toDataURL("image/png"),
        singleLine: Boolean(options.singleLine),
      });
    }
  }

  return results;
}

function preprocessCanvas(ctx, canvas, variant) {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data }  = imageData;

  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    let v = gray;
    if (variant === "threshold") v = gray > 126 ? 255 : 0;
    if (variant === "contrast")  v = Math.max(0, Math.min(255, (gray - 108) * 2.0 + 128));
    if (variant === "inverted")  v = gray > 126 ? 0 : 255;
    if (variant === "sharpened") v = Math.max(0, Math.min(255, gray < 80 ? gray * 0.6 : gray * 1.5 - 50));
    data[i] = data[i + 1] = data[i + 2] = v;
  }

  ctx.putImageData(imageData, 0, 0);
}

function boundCrop(crop) {
  const x = clamp01(crop.x);
  const y = clamp01(crop.y);
  return {
    x, y,
    width:  Math.max(0.05, Math.min(crop.width,  1 - x)),
    height: Math.max(0.04, Math.min(crop.height, 1 - y)),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Indian plate parsing  (state-code-safe O/I substitution)
// ─────────────────────────────────────────────────────────────────────────────

export function parseIndianPlate(text) {
  const cleaned = text.toUpperCase().replace(/[^A-Z0-9\s]/g, "").replace(/\s+/g, " ").trim();
  const noSpace = cleaned.replace(/\s/g, "");

  return (
    extractPlate(noSpace) ||
    extractPlate(applySelectiveSubstitution(noSpace)) ||
    extractPlate(repairCommonConfusions(applySelectiveSubstitution(noSpace))) ||
    ""
  );
}

// Only apply O→0 / I→1 AFTER the first two characters (state code).
function applySelectiveSubstitution(value) {
  if (value.length < 4) return value;
  return value.slice(0, 2) + value.slice(2).replace(/O/g, "0").replace(/I/g, "1");
}

function extractPlate(value) {
  const strict = value.match(/[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{3,4}/);
  if (strict) {
    const fmt = formatPlateParts(strict[0]);
    if (fmt) return fmt;
  }
  const loose = value.match(/[A-Z]{2}[0-9]{1,2}[A-Z0-9]{1,3}[0-9]{3,4}/);
  if (loose) return formatPlateParts(moveSeriesDigitToNumber(loose[0]));
  return "";
}

function moveSeriesDigitToNumber(value) {
  const m1 = value.match(/^([A-Z]{2})([0-9]{1,2})([A-Z]{2})([SGBZ])([0-9]{3})$/);
  if (m1) return `${m1[1]}${m1[2]}${m1[3]}${letterToDigit(m1[4])}${m1[5]}`;
  const m2 = value.match(/^([A-Z]{2})([0-9]{1,2})([A-Z]{1,2})([0-9])([0-9]{3})$/);
  if (m2) return `${m2[1]}${m2[2]}${m2[3]}${m2[4]}${m2[5]}`;
  return value;
}

function letterToDigit(v) {
  return { B: "8", G: "6", S: "5", Z: "2" }[v] ?? v;
}

function repairCommonConfusions(value) {
  return value.replace(/^4([A-Z])/, "A$1").replace(/^0([A-Z])/, "O$1");
}

function formatPlateParts(value) {
  const m = value.match(/^([A-Z]{2})([0-9]{1,2})([A-Z]{1,3})([0-9]{3,4})$/);
  if (!m) return "";
  const state = normalizeStateCode(m[1]);
  if (!INDIAN_STATE_CODES.has(state)) return "";

  let series = m[3].replace(/5$/g, "S").slice(0, 3);
  let number = m[4];
  if (series.length === 3 && number.length === 3 && ["B","G","S","Z"].includes(series.at(-1))) {
    number = letterToDigit(series.at(-1)) + number;
    series = series.slice(0, 2);
  }

  return `${state}${m[2]} ${series} ${number}`;
}

function normalizeStateCode(state) {
  return state.replace(/^0/, "O").replace(/^4/, "A");
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

const INDIAN_STATE_CODES = new Set([
  "AN","AP","AR","AS","BR","CG","CH","DD","DL","DN",
  "GA","GJ","HP","HR","JH","JK","KA","KL","LA","LD",
  "MH","ML","MN","MP","MZ","NL","OD","PB","PY","RJ",
  "SK","TN","TR","TS","UK","UP","WB",
]);