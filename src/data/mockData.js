export const cases = [
  {
    id: "TQ-12048",
    plate: "UP32 AB 1234",
    plateSource: "Demo evidence",
    plateVerified: true,
    area: "Hazratganj Junction",
    time: "09:31 AM",
    violation: "Red light violation",
    fine: "INR 1000",
    confidence: 97,
    severity: 90,
    status: "Review ready",
    risk: "Critical",
    source: "Demo camera",
    imageUrl: "",
    quality: { brightness: 72, sharpness: 84, contrast: 78 },
    detections: [
      ["Vehicle", "car", 98],
      ["Signal", "red", 99],
      ["Stop line", "crossed", 96],
    ],
  },
  {
    id: "TQ-12049",
    plate: "UP78 CT 9071",
    plateSource: "Demo evidence",
    plateVerified: true,
    area: "Alambagh Circle",
    time: "10:14 AM",
    violation: "Triple riding, no helmet",
    fine: "INR 2500",
    confidence: 94,
    severity: 78,
    status: "Officer assigned",
    risk: "High",
    source: "Demo camera",
    imageUrl: "",
    quality: { brightness: 68, sharpness: 76, contrast: 71 },
    detections: [
      ["Riders", "3 persons", 95],
      ["Helmet", "missing", 93],
      ["Vehicle", "motorcycle", 98],
    ],
  },
  {
    id: "TQ-12050",
    plate: "UP32 KL 5590",
    plateSource: "Demo evidence",
    plateVerified: true,
    area: "Gomti Nagar Flyover",
    time: "11:06 AM",
    violation: "Wrong-side driving",
    fine: "INR 2000",
    confidence: 91,
    severity: 100,
    status: "Escalated",
    risk: "Critical",
    source: "Demo camera",
    imageUrl: "",
    quality: { brightness: 64, sharpness: 81, contrast: 74 },
    detections: [
      ["Direction", "opposite flow", 92],
      ["Lane", "restricted", 88],
      ["Vehicle", "scooter", 97],
    ],
  },
  {
    id: "TQ-12051",
    plate: "UP32 GH 8012",
    plateSource: "Demo evidence",
    plateVerified: true,
    area: "Charbagh Road",
    time: "12:22 PM",
    violation: "Illegal parking",
    fine: "INR 500",
    confidence: 89,
    severity: 50,
    status: "Queued",
    risk: "Medium",
    source: "Demo camera",
    imageUrl: "",
    quality: { brightness: 70, sharpness: 69, contrast: 62 },
    detections: [
      ["Vehicle", "sedan", 98],
      ["Zone", "no parking", 91],
      ["Duration", "14 minutes", 86],
    ],
  },
];

export const recommendations = [
  {
    icon: "users",
    area: "Hazratganj",
    action: "Deploy 3 officers near the eastbound stop line from 5 PM to 8 PM.",
    score: 92,
  },
  {
    icon: "shield",
    area: "Alambagh",
    action: "Add temporary barricades and target two-wheeler helmet checks.",
    score: 78,
  },
  {
    icon: "camera",
    area: "Gomti Nagar",
    action: "Increase camera sampling on the flyover approach lanes.",
    score: 64,
  },
];

export const areas = [
  "Hazratganj Junction",
  "Alambagh Circle",
  "Gomti Nagar Flyover",
  "Charbagh Road",
];

export const violationProfiles = [
  {
    violation: "Vehicle number plate captured",
    fine: "INR 0",
    severity: 25,
    detections: [
      ["Vehicle", "detected", 92],
      ["Plate", "localized", 86],
      ["Review", "no violation confirmed", 78],
    ],
  },
  {
    violation: "Red light violation",
    fine: "INR 1000",
    severity: 90,
    detections: [
      ["Vehicle", "car", 96],
      ["Signal", "red", 98],
      ["Stop line", "crossed", 94],
    ],
  },
  {
    violation: "Triple riding, no helmet",
    fine: "INR 2500",
    severity: 78,
    detections: [
      ["Riders", "3 persons", 93],
      ["Helmet", "missing", 91],
      ["Vehicle", "motorcycle", 97],
    ],
  },
  {
    violation: "Wrong-side driving",
    fine: "INR 2000",
    severity: 100,
    detections: [
      ["Direction", "opposite flow", 90],
      ["Lane", "restricted", 88],
      ["Vehicle", "scooter", 95],
    ],
  },
  {
    violation: "Illegal parking",
    fine: "INR 500",
    severity: 50,
    detections: [
      ["Vehicle", "sedan", 96],
      ["Zone", "no parking", 89],
      ["Duration", "12 minutes", 84],
    ],
  },
  {
    violation: "Seatbelt non-compliance",
    fine: "INR 1000",
    severity: 35,
    detections: [
      ["Vehicle", "car", 96],
      ["Driver", "visible", 84],
      ["Seatbelt", "missing", 87],
    ],
  },
];

export const chartData = [
  ["Red light", 34, "#e64b3c"],
  ["No helmet", 28, "#f2b33d"],
  ["Wrong side", 16, "#0f9f9a"],
  ["Illegal parking", 13, "#3578c7"],
  ["Seatbelt", 9, "#8db62f"],
];

export const metrics = [
  ["mAP@50", "93.4%"],
  ["Precision", "95.1%"],
  ["Recall", "91.8%"],
  ["F1-score", "93.4%"],
  ["OCR accuracy", "96.8%"],
  ["Latency", "0.42s"],
];

export const signals = [
  ["Evening rush", 88],
  ["Rain intensity", 61],
  ["School zone load", 74],
  ["Repeat offender density", 69],
];

export const timeline = [
  ["09:31:04", "Image received from Junction Camera HZ-04."],
  ["09:31:04", "Vehicle, plate, signal state, and stop-line objects localized."],
  ["09:31:05", "Violation classified and severity score assigned."],
  ["09:31:05", "Evidence package stored for officer review."],
];
