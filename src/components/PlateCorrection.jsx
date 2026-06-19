import React, { useEffect, useState } from "react";
import { Check, Pencil } from "lucide-react";

export default function PlateCorrection({ currentPlate, onSave }) {
  const [value, setValue] = useState(currentPlate);

  useEffect(() => {
    setValue(currentPlate);
  }, [currentPlate]);

  function submit(event) {
    event.preventDefault();
    const normalized = value.toUpperCase().replace(/\s+/g, " ").trim();
    if (!normalized) return;
    onSave(normalized);
  }

  return (
    <form className="plate-correction" onSubmit={submit}>
      <label htmlFor="plateCorrection">
        <Pencil size={15} />
        Correct vehicle number
      </label>
      <div>
        <input
          id="plateCorrection"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="KA03 MP 5567"
        />
        <button type="submit" aria-label="Save corrected vehicle number">
          <Check size={17} />
        </button>
      </div>
    </form>
  );
}
