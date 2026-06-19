import { areas, violationProfiles } from "../data/mockData.js";
import { readVehiclePlate } from "./plateOcr.js";

export async function analyzeEvidenceFile(file) {
  const imageUrl = await readFileAsDataUrl(file);
  const image    = await loadImage(imageUrl);
  const quality  = computeImageQuality(image);
  const ocr      = await readVehiclePlate(image);
  const seed     = hashString(`${file.name}-${file.size}-${quality.brightness}-${quality.contrast}`);
  const profile  = getVehicleCaptureProfile();
  const area     = areas[seed % areas.length];

  // Real confidence from quality metrics (not a flat +12 bump)
  const imageConfidence = Math.round(
    quality.brightness * 0.3 + quality.sharpness * 0.45 + quality.contrast * 0.25
  );

  // 3-way confidence formula:
  //   Claude Vision read it  → 72–94 range
  //   Tesseract read it      → blend of image quality + OCR confidence, capped 98
  //   Unreadable             → reflects image quality (not a hardcoded 45)
  let confidence;
  if (ocr.plate && ocr.region === "claude-vision") {
    confidence = clamp(Math.round((imageConfidence + ocr.confidence) / 2), 72, 94);
  } else if (ocr.plate) {
    confidence = clamp(Math.round((imageConfidence * 0.4 + ocr.confidence * 0.6)), 58, 98);
  } else {
    confidence = clamp(Math.round(imageConfidence * 0.7), 28, 62);
  }

  const plate     = ocr.plate || "UNREADABLE";
  const now       = new Date();
  const plateBbox = ocr.plateBbox ?? null; // normalised 0-1 coords for overlay

  return {
    id: `TQ-${String(now.getTime()).slice(-6)}`,
    plate,
    plateBbox,
    plateSource: ocr.plate
      ? ocr.region === "claude-vision" ? "Vision AI" : `OCR: ${ocr.region}`
      : "OCR unreadable",
    plateVerified:  Boolean(ocr.plate && ocr.confidence >= 55),
    ocrText:        ocr.rawText,
    ocrConfidence:  ocr.confidence,
    area,
    time:      now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    violation: profile.violation,
    fine:      profile.fine,
    confidence,
    severity:  adjustSeverity(profile.severity, confidence),
    status:    ocr.plate ? "Plate extracted" : "Needs plate review",
    risk:      getRisk(profile.severity),
    source:    file.name,
    imageUrl,
    quality,
    detections: profile.detections.map(([label, value, base]) => [
      label,
      label === "Plate" ? (ocr.plate ? "read" : "unreadable") : value,
      label === "Plate"
        ? ocr.confidence
        : clamp(base + Math.round((confidence - 86) / 3), 50, 99),
    ]),
  };
}

// ── File helpers ──────────────────────────────────────────────────────────────

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload  = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

// ── Image quality (128px sample — more accurate than original 96px) ───────────

function computeImageQuality(image) {
  const canvas = document.createElement("canvas");
  const size   = 128;
  canvas.width  = size;
  canvas.height = size;
  const ctx  = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const luminance = [];

  for (let index = 0; index < data.length; index += 4) {
    luminance.push(0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2]);
  }

  const average  = luminance.reduce((sum, v) => sum + v, 0) / luminance.length;
  const variance = luminance.reduce((sum, v) => sum + (v - average) ** 2, 0) / luminance.length;
  const edgeScore = luminance.reduce((sum, v, index) => {
    if (index % size === 0) return sum;
    return sum + Math.abs(v - luminance[index - 1]);
  }, 0);

  return {
    brightness: clamp(Math.round((average / 255) * 100), 1, 100),
    contrast:   clamp(Math.round((Math.sqrt(variance) / 90) * 100), 1, 100),
    sharpness:  clamp(Math.round((edgeScore / luminance.length / 16) * 100), 1, 100),
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function hashString(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getVehicleCaptureProfile() {
  return violationProfiles.find(
    (profile) => profile.violation === "Vehicle number plate captured"
  );
}

function adjustSeverity(base, confidence) {
  const delta = confidence >= 70
    ? Math.round((confidence - 80) * 0.2)
    : Math.round((confidence - 80) * 0.45);
  return clamp(base + delta, 20, 100);
}

function getRisk(severity) {
  if (severity >= 85) return "Critical";
  if (severity >= 65) return "High";
  if (severity >= 45) return "Medium";
  return "Low";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}