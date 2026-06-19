import React, { useEffect, useState } from "react";
import { Play, Upload } from "lucide-react";
import Sidebar from "./components/Sidebar.jsx";
import Dashboard from "./views/Dashboard.jsx";
import Evidence from "./views/Evidence.jsx";
import Analytics from "./views/Analytics.jsx";
import Records from "./views/Records.jsx";
import { cases as seedCases } from "./data/mockData.js";
import { analyzeEvidenceFile } from "./utils/analyzeEvidence.js";
import { loadCases, saveCases } from "./utils/storage.js";

export default function App() {
  const [activeView, setActiveView] = useState("dashboard");
  const [activeCase, setActiveCase] = useState(0);
  const [caseRecords, setCaseRecords] = useState(() => loadCases(seedCases));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [predictionWindow, setPredictionWindow] = useState("2h");
  const selectedCase = caseRecords[activeCase] ?? caseRecords[0];

  useEffect(() => {
    saveCases(caseRecords);
  }, [caseRecords]);

  function notify(message) {
    setToast(message);
    globalThis.clearTimeout(notify.timer);
    notify.timer = globalThis.setTimeout(() => setToast(""), 2600);
  }

  function runScan() {
    const next = (activeCase + 1) % caseRecords.length;
    setActiveCase(next);
    notify(`Scan complete: ${caseRecords[next].violation} detected.`);
  }

  async function handleUpload(event) {
    const [file] = event.target.files;
    if (!file) return;

    setIsAnalyzing(true);
    try {
      const analyzedCase = await analyzeEvidenceFile(file);
      setCaseRecords((records) => [analyzedCase, ...records]);
      setActiveCase(0);
      notify(`Evidence analyzed: ${analyzedCase.violation} detected.`);
    } catch {
      notify("Image analysis failed. Try another image file.");
    } finally {
      setIsAnalyzing(false);
      event.target.value = "";
    }
  }

  function resetWorkspace() {
    setCaseRecords(seedCases);
    setActiveCase(0);
    setSearch("");
    notify("Workspace reset to demo evidence.");
  }

  function updateSelectedCase(patch) {
    setCaseRecords((records) =>
      records.map((record, index) => (index === activeCase ? { ...record, ...patch } : record)),
    );
  }

  return (
    <div className="app-shell">
      <Sidebar activeView={activeView} onNavigate={setActiveView} />

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">Lucknow Smart Enforcement Grid</p>
            <h1>AI Traffic Enforcement Intelligence Platform</h1>
          </div>
          <div className="top-actions">
            <label className="file-button" htmlFor="imageUpload">
              <Upload size={17} />
              Analyze Image
            </label>
            <input id="imageUpload" type="file" accept="image/*" onChange={handleUpload} />
            <button className="primary-btn" type="button" onClick={runScan}>
              <Play size={17} fill="currentColor" />
              Run Demo Scan
            </button>
            <button className="ghost-btn" type="button" onClick={resetWorkspace}>
              Reset
            </button>
          </div>
        </header>

        {activeView === "dashboard" && (
          <Dashboard
            selectedCase={selectedCase}
            caseRecords={caseRecords}
            isAnalyzing={isAnalyzing}
            predictionWindow={predictionWindow}
            setPredictionWindow={setPredictionWindow}
            notify={notify}
            onUpdateCase={updateSelectedCase}
            onReport={() => {
              setActiveView("evidence");
              notify("Evidence report generated and queued for review.");
            }}
          />
        )}
        {activeView === "evidence" && <Evidence selectedCase={selectedCase} />}
        {activeView === "analytics" && <Analytics caseRecords={caseRecords} />}
        {activeView === "records" && (
          <Records caseRecords={caseRecords} search={search} setSearch={setSearch} />
        )}
      </main>

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
