import React from "react";

export default function SeverityRing({ value }) {
  const dashOffset = 302 - 302 * (value / 100);

  return (
    <div className="score-ring" aria-label="Severity score">
      <svg viewBox="0 0 120 120" role="img">
        <circle cx="60" cy="60" r="48"></circle>
        <circle cx="60" cy="60" r="48" style={{ strokeDashoffset: dashOffset }}></circle>
      </svg>
      <div>
        <strong>{value}</strong>
        <span>severity</span>
      </div>
    </div>
  );
}
