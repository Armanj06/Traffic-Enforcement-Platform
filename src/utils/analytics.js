export function getViolationMix(cases) {
  const counts = cases.reduce((acc, item) => {
    const label = normalizeViolation(item.violation);
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});
  const total = Math.max(cases.length, 1);
  const colors = ["#e64b3c", "#f2b33d", "#0f9f9a", "#3578c7", "#8db62f"];

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count], index) => [label, Math.round((count / total) * 100), colors[index]]);
}

export function getAverageQuality(cases, key) {
  const values = cases.map((item) => item.quality?.[key]).filter(Number.isFinite);
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function getDangerScore(cases) {
  if (!cases.length) return 0;
  const averageSeverity = cases.reduce((sum, item) => sum + item.severity, 0) / cases.length;
  const criticalBoost = cases.filter((item) => item.severity >= 85).length * 3;
  return Math.min(100, Math.round(averageSeverity + criticalBoost));
}

export function getDynamicRecommendations(cases) {
  const areaCounts = cases.reduce((acc, item) => {
    const key = item.area.replace(" Junction", "").replace(" Circle", "").replace(" Flyover", "");
    const existing = acc[key] || { area: key, count: 0, severity: 0 };
    existing.count += 1;
    existing.severity += item.severity;
    acc[key] = existing;
    return acc;
  }, {});

  return Object.values(areaCounts)
    .map((item) => ({
      icon: item.severity / item.count > 80 ? "users" : "camera",
      area: item.area,
      score: Math.min(100, Math.round(item.severity / item.count + item.count * 4)),
      action:
        item.severity / item.count > 80
          ? "Deploy officers and prioritize manual review for high-risk cases."
          : "Increase camera sampling and keep cases in automated monitoring.",
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function normalizeViolation(violation) {
  if (violation.includes("helmet")) return "No helmet";
  if (violation.includes("Red")) return "Red light";
  if (violation.includes("Wrong")) return "Wrong side";
  if (violation.includes("parking")) return "Illegal parking";
  if (violation.includes("Seatbelt")) return "Seatbelt";
  return violation;
}
