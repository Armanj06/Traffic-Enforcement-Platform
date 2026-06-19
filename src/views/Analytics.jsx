import React from "react";
import PanelHeader from "../components/PanelHeader.jsx";
import { metrics, signals } from "../data/mockData.js";
import { getAverageQuality, getDangerScore, getViolationMix } from "../utils/analytics.js";

export default function Analytics({ caseRecords }) {
  const chartData = getViolationMix(caseRecords);
  const liveMetrics = [
    ["Cases", String(caseRecords.length)],
    ["Danger", `${getDangerScore(caseRecords)}/100`],
    ["Brightness", `${getAverageQuality(caseRecords, "brightness")}%`],
    ["Sharpness", `${getAverageQuality(caseRecords, "sharpness")}%`],
    ...metrics.slice(0, 2),
  ];

  return (
    <section className="view active">
      <div className="analytics-grid">
        <section className="panel chart-panel">
          <PanelHeader eyebrow="Trend analytics" title="Violation Mix" />
          <div className="bar-chart">
            {chartData.map(([label, value, color]) => (
              <div className="bar-row" key={label}>
                <strong>{label}</strong>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${value * 2.4}%`, background: color }}
                  ></div>
                </div>
                <span>{value}%</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel chart-panel">
          <PanelHeader eyebrow="Model evaluation" title="Performance" />
          <div className="metrics-grid">
            {liveMetrics.map(([label, value]) => (
              <div className="metric" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="panel wide-analytics">
          <PanelHeader eyebrow="Forecast signals" title="Risk Drivers" />
          <div className="signal-grid">
            {signals.map(([label, value]) => (
              <div className="signal" key={label}>
                <strong>{label}</strong>
                <meter min="0" max="100" value={value}></meter>
                <span>{value}% influence</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
