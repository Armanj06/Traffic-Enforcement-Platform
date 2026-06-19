import React, { useEffect, useRef, useState } from "react";
import { drawRoadScene } from "../utils/drawRoadScene.js";

export default function EvidenceCanvas({ selectedCase }) {
  const canvasRef = useRef(null);
  const [caseImage, setCaseImage] = useState(null);

  useEffect(() => {
    if (!selectedCase.imageUrl) {
      setCaseImage(null);
      return;
    }

    const image = new Image();
    image.onload = () => setCaseImage(image);
    image.src = selectedCase.imageUrl;
  }, [selectedCase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    drawRoadScene(ctx, canvas, selectedCase, caseImage);
  }, [selectedCase, caseImage]);

  return (
    <canvas
      ref={canvasRef}
      width="1100"
      height="620"
      aria-label="Annotated traffic evidence"
    ></canvas>
  );
}
