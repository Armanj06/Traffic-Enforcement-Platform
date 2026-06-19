import React from "react";
import { BarChart3, ClipboardList, FileText, Gauge, Radar } from "lucide-react";

const navItems = [
  ["dashboard", "Command", Gauge],
  ["evidence", "Evidence", FileText],
  ["analytics", "Analytics", BarChart3],
  ["records", "Records", ClipboardList],
];

export default function Sidebar({ activeView, onNavigate }) {
  return (
    <aside className="sidebar" aria-label="Primary">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Radar size={25} />
        </div>
        <div>
          <strong>TraffiQ Intel</strong>
          <small>Enforcement AI</small>
        </div>
      </div>

      <nav className="nav-list" aria-label="Sections">
        {navItems.map(([id, label, Icon]) => (
          <button
            className={`nav-item ${activeView === id ? "active" : ""}`}
            key={id}
            onClick={() => onNavigate(id)}
            type="button"
          >
            <span className="icon">
              <Icon size={17} />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-card">
        <span className="status-dot"></span>
        <div>
          <strong>Model status</strong>
          <small>YOLO pipeline active</small>
        </div>
      </div>
    </aside>
  );
}
