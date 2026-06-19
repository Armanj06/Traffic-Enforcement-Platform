import React from "react";

const hotspots = [
  ["Hazratganj", 92, "critical", "55%", "42%"],
  ["Alambagh", 78, "high", "28%", "62%"],
  ["Gomti Nagar", 64, "medium", "72%", "68%"],
  ["Charbagh", 59, "medium", "38%", "26%"],
];

export default function CityMap({ notify }) {
  return (
    <div className="city-map" aria-label="Violation heatmap">
      <div className="road horizontal main-road"></div>
      <div className="road vertical"></div>
      <div className="road diagonal"></div>
      {hotspots.map(([zone, score, tone, left, top]) => (
        <button
          className={`hotspot ${tone}`}
          key={zone}
          style={{ left, top }}
          onClick={() => notify(`${zone}: danger score ${score}/100.`)}
          type="button"
        >
          <span>{score}</span>
        </button>
      ))}
      <div className="map-label" style={{ left: "51%", top: "31%" }}>
        Hazratganj
      </div>
      <div className="map-label" style={{ left: "20%", top: "72%" }}>
        Alambagh
      </div>
      <div className="map-label" style={{ left: "65%", top: "78%" }}>
        Gomti Nagar
      </div>
    </div>
  );
}
