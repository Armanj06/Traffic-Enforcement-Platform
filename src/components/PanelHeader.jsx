import React from "react";

export default function PanelHeader({ eyebrow, title, badge, tone = "", action }) {
  return (
    <div className="panel-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {action}
      {badge && <span className={`badge ${tone}`}>{badge}</span>}
    </div>
  );
}
