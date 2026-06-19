export function drawRoadScene(ctx, canvas, selectedCase, uploadedImage) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (uploadedImage) {
    const ratio = Math.min(w / uploadedImage.width, h / uploadedImage.height);
    const iw = uploadedImage.width  * ratio;
    const ih = uploadedImage.height * ratio;
    const ix = (w - iw) / 2;
    const iy = (h - ih) / 2;

    ctx.fillStyle = "#17252e";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(uploadedImage, ix, iy, iw, ih);

    let boxX, boxY, boxW, boxH;

    if (selectedCase.plateBbox) {
      // Use exact bbox from OCR (0-1 normalised coords)
      const b = selectedCase.plateBbox;
      boxX = ix + b.x * iw;
      boxY = iy + b.y * ih;
      boxW = b.width  * iw;
      boxH = b.height * ih;
    } else {
      // Smart heuristic: scan lower 50% for brightest horizontal band
      const detectedBbox = detectPlateRegion(uploadedImage, ix, iy, iw, ih);
      if (detectedBbox) {
        boxX = detectedBbox.x;
        boxY = detectedBbox.y;
        boxW = detectedBbox.width;
        boxH = detectedBbox.height;
      } else {
        // Last-resort geometric fallback
        boxX = ix + iw * 0.28;
        boxY = iy + ih * 0.38;
        boxW = iw * 0.50;
        boxH = ih * 0.36;
      }
    }

    drawBox(ctx, boxX, boxY, boxW, boxH, selectedCase.violation, selectedCase.confidence);
    drawPlate(ctx, boxX + boxW * 0.15, boxY + boxH * 0.82, selectedCase.plate);
    return;
  }

  // ── Synthetic road scene ──────────────────────────────────────────────────
  const skyGradient = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  skyGradient.addColorStop(0, "#9fc5d3");
  skyGradient.addColorStop(1, "#e3edf0");
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#d9e2dd";
  ctx.fillRect(0, h * 0.45, w, h * 0.14);

  drawBuilding(ctx, 64,   120, 120, 170, "#cfddd7");
  drawBuilding(ctx, 204,  84,  150, 206, "#b7cbd0");
  drawBuilding(ctx, 816,  94,  170, 196, "#c7d7d2");
  drawBuilding(ctx, 1004, 142, 84,  150, "#aebfc5");

  ctx.fillStyle = "#39454c";
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(w, h);
  ctx.lineTo(w * 0.72, h * 0.44); ctx.lineTo(w * 0.28, h * 0.44);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = "#f3d86a"; ctx.lineWidth = 8;
  ctx.setLineDash([34, 24]);
  ctx.beginPath(); ctx.moveTo(w * 0.5, h); ctx.lineTo(w * 0.5, h * 0.47); ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(w * 0.31, h * 0.54); ctx.lineTo(w * 0.69, h * 0.54); ctx.stroke();

  drawSignal(ctx, w * 0.72, h * 0.25);
  drawVehicle(ctx, w * 0.44, h * 0.58, 250, 118, "#d34b3d",
    selectedCase.violation.includes("Wrong") ? -8 : 0);
  drawMotorcycle(ctx, w * 0.64, h * 0.71, selectedCase.violation.includes("Triple"));
  drawBox(ctx, w * 0.39, h * 0.51, 268, 146, selectedCase.violation, selectedCase.confidence);
  drawBox(ctx, w * 0.7,  h * 0.19, 58,  150, "Red signal", 99);
  drawPlate(ctx, w * 0.47, h * 0.66, selectedCase.plate);
}

// ── Smart plate region scanner ────────────────────────────────────────────────

function detectPlateRegion(image, ix, iy, iw, ih) {
  try {
    const scanCanvas = document.createElement("canvas");
    const sw = Math.round(iw);
    const sh = Math.round(ih);
    scanCanvas.width  = sw;
    scanCanvas.height = sh;
    const sCtx = scanCanvas.getContext("2d", { willReadFrequently: true });
    sCtx.drawImage(image, 0, 0, sw, sh);

    const yStart = Math.round(sh * 0.45);
    const yEnd   = Math.round(sh * 0.95);
    const xStart = Math.round(sw * 0.2);
    const xEnd   = Math.round(sw * 0.8);
    const { data } = sCtx.getImageData(0, yStart, sw, yEnd - yStart);

    let bestRow = -1, bestScore = 0;

    for (let row = 0; row < yEnd - yStart; row++) {
      let whitePixels = 0;
      for (let col = xStart; col < xEnd; col++) {
        const idx = (row * sw + col) * 4;
        if ((data[idx] + data[idx + 1] + data[idx + 2]) / 3 > 180) whitePixels++;
      }
      const score = whitePixels / (xEnd - xStart);
      if (score > bestScore) { bestScore = score; bestRow = row; }
    }

    if (bestRow === -1 || bestScore < 0.2) return null;

    const plateH = Math.max(30, Math.round(sh * 0.07));
    return {
      x:      ix + Math.round(sw * 0.275),
      y:      iy + yStart + bestRow - Math.round(plateH * 0.4),
      width:  Math.round(sw * 0.45),
      height: plateH * 2.5,
    };
  } catch {
    return null;
  }
}

// ── Drawing primitives ────────────────────────────────────────────────────────

function drawBuilding(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillRect(x + 18 + col * 34, y + 24 + row * 35, 18, 18);
    }
  }
}

function drawSignal(ctx, x, y) {
  ctx.fillStyle = "#1e2b33"; ctx.fillRect(x - 18, y, 36, 110);
  ctx.fillStyle = "#273842"; ctx.fillRect(x - 7, y + 108, 14, 190);
  ["#e64b3c", "#313e45", "#313e45"].forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y + 22 + index * 34, 12, 0, Math.PI * 2); ctx.fill();
  });
}

function drawVehicle(ctx, x, y, width, height, color, rotation) {
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-width / 2, -height / 2);
  ctx.fillStyle = color; roundedPath(ctx, 0, 34, width, height - 34, 18); ctx.fill();
  ctx.fillStyle = "#b9d5df"; roundedPath(ctx, 55, 0, 118, 58, 16); ctx.fill();
  ctx.fillStyle = "#21292e";
  [54, width - 54].forEach((wheelX) => {
    ctx.beginPath(); ctx.arc(wheelX, height, 25, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

function drawMotorcycle(ctx, x, y, triple) {
  ctx.strokeStyle = "#202b31"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x - 70, y + 40); ctx.lineTo(x + 64, y + 40); ctx.stroke();
  [-70, 64].forEach((wheelX) => {
    ctx.beginPath(); ctx.arc(x + wheelX, y + 52, 24, 0, Math.PI * 2); ctx.stroke();
  });
  const riders = triple ? [-35, 0, 35] : [-12];
  riders.forEach((offset, index) => {
    ctx.fillStyle = index === 0 ? "#0f9f9a" : "#f2b33d";
    ctx.beginPath(); ctx.arc(x + offset, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + offset - 9, y + 16, 18, 40);
  });
  if (triple) drawBox(ctx, x - 82, y - 34, 170, 116, "Triple riding", 95);
}

function drawBox(ctx, x, y, width, height, label, confidence) {
  // Clamp to canvas bounds — prevents off-screen rendering
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const bx = Math.max(0, Math.min(x, cw - 40));
  const by = Math.max(40, Math.min(y, ch - 40));
  const bw = Math.min(width,  cw - bx);
  const bh = Math.min(height, ch - by);

  ctx.strokeStyle = "#e64b3c"; ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);

  const text      = `${label} · ${confidence}%`;
  ctx.font        = "700 20px Inter, system-ui, sans-serif";
  const textWidth = Math.min(ctx.measureText(text).width + 20, cw - bx - 4);

  ctx.fillStyle = "#e64b3c";
  ctx.fillRect(bx, Math.max(0, by - 34), textWidth, 32);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, bx + 10, Math.max(22, by - 10));
}

function drawPlate(ctx, x, y, plate) {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const px = Math.min(x, cw - 200);
  const py = Math.min(y, ch - 50);

  ctx.fillStyle = "#ffffff"; roundedPath(ctx, px, py, 184, 44, 7); ctx.fill();
  ctx.strokeStyle = "#121b22"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#121b22";
  ctx.font = "800 21px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(plate, px + 12, py + 29);
}

function roundedPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}