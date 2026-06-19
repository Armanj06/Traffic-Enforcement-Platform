import React from "react";
import { Camera, ShieldCheck, Users } from "lucide-react";

const iconMap = {
  camera: Camera,
  shield: ShieldCheck,
  users: Users,
};

export default function RecommendationCard({ item }) {
  const Icon = iconMap[item.icon] ?? Users;

  return (
    <article className="recommendation">
      <div className="recommendation-top">
        <div className="recommendation-title">
          <span className="mini-icon">
            <Icon size={16} />
          </span>
          <strong>{item.area}</strong>
        </div>
        <span className={`badge ${item.score > 85 ? "red" : ""}`}>{item.score}/100</span>
      </div>
      <p>{item.action}</p>
    </article>
  );
}
