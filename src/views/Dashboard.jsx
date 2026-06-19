import React from "react";
import CaseRow from "../components/CaseRow.jsx";
import CityMap from "../components/CityMap.jsx";
import EvidenceCanvas from "../components/EvidenceCanvas.jsx";
import KpiCard from "../components/KpiCard.jsx";
import PanelHeader from "../components/PanelHeader.jsx";
import RecommendationCard from "../components/RecommendationCard.jsx";
import SeverityRing from "../components/SeverityRing.jsx";
import PlateCorrection from "../components/PlateCorrection.jsx";
import {
  getAverageQuality,
  getDangerScore,
  getDynamicRecommendations,
} from "../utils/analytics.js";

export default function Dashboard({
  selectedCase,
  caseRecords,
  isAnalyzing,
  onReport,
  predictionWindow,
  setPredictionWindow,
  notify,
  onUpdateCase,
}) {
  const dangerScore = getDangerScore(caseRecords);
  const recommendations = getDynamicRecommendations(caseRecords);
  const brightness = getAverageQuality(caseRecords, "brightness");
  const sharpness = getAverageQuality(caseRecords, "sharpness");

  return (
    <section className="view active">
      <div className="command-banner">
        <div>
          <p className="eyebrow">Working evidence pipeline</p>
          <h2>
            {isAnalyzing
              ? "Reading vehicle number plate with OCR..."
              : "Upload any vehicle image to extract its number plate"}
          </h2>
        </div>
        <div className="pipeline">
          {["Ingest", "Preprocess", "OCR", "Review", "Report"].map((step) => (
            <span key={step}>{step}</span>
          ))}
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard tone="danger" label="Network danger" value={dangerScore} sub="Live case average" />
        <KpiCard label="Case records" value={caseRecords.length} sub="Stored in this browser" />
        <KpiCard label="Avg brightness" value={`${brightness}%`} sub="Image preprocessing signal" />
        <KpiCard label="Avg sharpness" value={`${sharpness}%`} sub="Evidence quality signal" />
      </div>

      <div className="workspace-grid">
        <section className="panel scan-panel">
          <PanelHeader eyebrow="Live image intelligence" title="Violation Review" badge="High priority" tone="red" />
          <div className="evidence-stage">
            <EvidenceCanvas selectedCase={selectedCase} />
          </div>
          <div className="detection-strip">
            {selectedCase.detections.map(([label, value, confidence]) => (
              <div className="detection-chip" key={label}>
                <strong>
                  {label}: {value}
                </strong>
                <small>Confidence {confidence}%</small>
              </div>
            ))}
          </div>
        </section>

        <aside className="panel decision-panel">
          <PanelHeader eyebrow="Smart priority engine" title="Case Summary" badge="Auto scored" />
          <div className="plate-card">
            <span>Vehicle</span>
            <strong>{selectedCase.plate}</strong>
            <small>
              {selectedCase.area} · {selectedCase.time}
            </small>
            <em>{selectedCase.source}</em>
            <span className={`plate-source ${selectedCase.plateVerified ? "verified" : ""}`}>
              {selectedCase.plateVerified ? "Plate OCR verified" : "Plate needs verification"}
            </span>
            <em>
              {selectedCase.plateSource}
              {Number.isFinite(selectedCase.ocrConfidence)
                ? ` · OCR ${selectedCase.ocrConfidence}%`
                : ""}
            </em>
          </div>
          <PlateCorrection
            currentPlate={selectedCase.plate}
            onSave={(plate) => {
              onUpdateCase({ plate, plateVerified: true, plateSource: "Officer corrected" });
              notify(`Vehicle number corrected to ${plate}.`);
            }}
          />
          <SeverityRing value={selectedCase.severity} />
          <div className="case-list">
            <CaseRow label="Violation" value={selectedCase.violation} />
            <CaseRow label="Suggested fine" value={selectedCase.fine} />
            <CaseRow label="Confidence" value={`${selectedCase.confidence}%`} />
            <CaseRow
              label="Plate OCR"
              value={
                selectedCase.ocrConfidence
                  ? `${selectedCase.ocrConfidence}% confidence`
                  : selectedCase.plateSource ?? "Demo evidence"
              }
            />
            {selectedCase.ocrText && !selectedCase.plateVerified && (
              <CaseRow
                label="Raw OCR"
                value={selectedCase.ocrText.replace(/\s+/g, " ").trim().slice(0, 28) || "No text"}
              />
            )}
            <CaseRow label="Evidence quality" value={`${selectedCase.quality?.sharpness ?? 0}% sharp`} />
          </div>
          <button className="wide-btn" type="button" onClick={onReport}>
            Generate Evidence Report
          </button>
        </aside>
      </div>

      <div className="lower-grid">
        <section className="panel map-panel">
          <PanelHeader
            eyebrow="Predictive heatmap"
            title="Next 2 Hours"
            action={
              <div className="segmented" role="group" aria-label="Heatmap window">
                {["2h", "6h", "24h"].map((item) => (
                  <button
                    className={predictionWindow === item ? "active" : ""}
                    key={item}
                    onClick={() => {
                      setPredictionWindow(item);
                      notify(`${item} prediction window selected.`);
                    }}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </div>
            }
          />
          <CityMap notify={notify} />
        </section>

        <section className="panel recommendations">
          <PanelHeader eyebrow="AI officer recommendation" title="Deployment Plan" />
          <div className="recommendation-list">
            {recommendations.map((item) => (
              <RecommendationCard key={item.area} item={item} />
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
