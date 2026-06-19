import React from "react";

export default function CaseRow({ label, value }) {
  return (
    <div className="case-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
