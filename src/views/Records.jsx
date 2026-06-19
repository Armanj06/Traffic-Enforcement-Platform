import React, { useMemo } from "react";
import { Search } from "lucide-react";

export default function Records({ caseRecords, search, setSearch }) {
  const rows = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return caseRecords.filter((item) =>
      [item.plate, item.area, item.violation, item.status]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [caseRecords, search]);

  return (
    <section className="view active">
      <section className="panel records-panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Searchable records</p>
            <h2>Violation Registry</h2>
          </div>
          <label className="search-box">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search plate, area, violation"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Plate</th>
                <th>Violation</th>
                <th>Area</th>
                <th>Severity</th>
                <th>Confidence</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item, index) => (
                <tr key={item.id ?? item.plate}>
                  <td>
                    <strong>{item.plate}</strong>
                    <span>
                      {item.id ?? `TQ-${12048 + index}`} ·{" "}
                      {item.plateVerified ? "verified" : "needs plate review"}
                    </span>
                  </td>
                  <td>{item.violation}</td>
                  <td>{item.area}</td>
                  <td>{item.severity}/100</td>
                  <td>{item.confidence}%</td>
                  <td>
                    <span className="status">{item.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
