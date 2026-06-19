import React from "react";
import PanelHeader from "../components/PanelHeader.jsx";
import ReportCard from "../components/ReportCard.jsx";
import { timeline } from "../data/mockData.js";

export default function Evidence({ selectedCase }) {
  return (
    <section className="view active">
      <div className="evidence-layout">
        <section className="panel report-panel">
          <PanelHeader
            eyebrow="Smart evidence generator"
            title="Charge Sheet Preview"
            badge="Review ready"
            tone="green"
          />
          <ReportCard selectedCase={selectedCase} />
        </section>

        <section className="panel">
          <PanelHeader eyebrow="Evidence trail" title="Audit Timeline" />
          <div className="timeline">
            {timeline.map(([time, text]) => (
              <div className="timeline-item" key={`${time}-${text}`}>
                <time>{time}</time>
                <strong>{text}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
