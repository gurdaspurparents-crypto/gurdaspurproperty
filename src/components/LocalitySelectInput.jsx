import React, { useState, useEffect } from 'react';
import { GURDASPUR_LOCALITIES } from '../data/initialProperties';

const PRESET_LOCALITIES = GURDASPUR_LOCALITIES.filter((l) => l !== 'All Localities');

/**
 * Reusable Side Area / Road selector with built-in manual edit/type mode
 * so Field Executives, Admins, and Sellers can either pick a preset Gurdaspur road
 * or type/edit any custom area or town manually.
 */
export default function LocalitySelectInput({
  value = 'Tibri Road',
  onChange,
  label = 'Side Area / Road *',
  placeholder = 'e.g. Kalanaur Road, Batala, Doranga',
  required = false,
  selectClassName = 'w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900',
  inputClassName = 'w-full bg-emerald-50/50 border border-emerald-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none',
  labelClassName = 'block text-xs font-bold text-slate-700'
}) {
  const safeValue = String(value || '');
  const isPreset = PRESET_LOCALITIES.includes(safeValue);
  const [manualMode, setManualMode] = useState(Boolean(safeValue && !isPreset));

  useEffect(() => {
    if (safeValue && !PRESET_LOCALITIES.includes(safeValue)) {
      setManualMode(true);
    }
  }, [safeValue]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className={labelClassName}>{label}</label>
        <button
          type="button"
          onClick={() => setManualMode((prev) => !prev)}
          className="text-[10px] font-extrabold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer shrink-0"
        >
          {manualMode ? '📋 Preset List' : '✏️ Edit / Type'}
        </button>
      </div>

      {manualMode ? (
        <input
          type="text"
          required={required}
          value={safeValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputClassName}
          autoFocus
        />
      ) : (
        <select
          value={isPreset ? safeValue : '__custom__'}
          onChange={(e) => {
            const next = e.target.value;
            if (next === '__custom__') {
              setManualMode(true);
            } else {
              onChange(next);
            }
          }}
          className={selectClassName}
        >
          {PRESET_LOCALITIES.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
          <option value="__custom__">✏️ Enter Manually (Edit / Custom Area)...</option>
        </select>
      )}
    </div>
  );
}
