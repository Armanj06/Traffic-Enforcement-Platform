import React from "react";

export default function ReportCard({ selectedCase }) {
  const fields = [
    ["Vehicle number", selectedCase.plate],
    ["Plate status", selectedCase.plateVerified ? "Verified" : "Needs verification"],
    ["OCR confidence", selectedCase.ocrConfidence ? `${selectedCase.ocrConfidence}%` : "N/A"],
    ["Violation", selectedCase.violation],
    ["Location", selectedCase.area],
    ["Timestamp", selectedCase.time],
    ["Fine", selectedCase.fine],
    ["Confidence", `${selectedCase.confidence}%`],
    ["Severity", `${selectedCase.severity}/100`],
    ["Status", selectedCase.status],
  ];

  return (
    <div className="report-card">
      <div className="report-head">
        <div>
          <p className="eyebrow">Case ID {selectedCase.id ?? "TQ-12048"}</p>
          <h2>{selectedCase.violation}</h2>
        </div>
        <strong>{selectedCase.plate}</strong>
      </div>
      <div className="report-body">
        {fields.map(([label, value]) => (
          <div className="report-line" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
