import React from 'react';
import { GURDASPUR_LOCALITIES } from '../data/initialProperties';

const PRESET_LOCALITIES = GURDASPUR_LOCALITIES.filter((l) => l !== 'All Localities');

/**
 * Shared Side Area / City control with both a quick-pick dropdown AND an
 * always-visible directly editable text box so Field Executives, Admins, and
 * Sellers can pick a preset road/city or immediately edit/type any area name.
 */
export default function LocalitySelectInput({
  value = '',
  onChange,
  label = 'Side Area / City (Editable)',
  placeholder = 'Type Side Area / City (e.g. Pathankot, Jalandhar, Kalanaur Road)',
  required = false,
  selectClassName = 'w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800',
  inputClassName = 'w-full bg-white border border-emerald-400 focus:border-emerald-600 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none',
  labelClassName = 'block text-xs font-bold text-slate-700'
}) {
  const safeValue = String(value || '');
  const isPreset = PRESET_LOCALITIES.includes(safeValue);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className={labelClassName}>{label}</label>
        {safeValue && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[10px] font-bold text-slate-500 hover:text-rose-600 px-1.5 py-0.5 rounded transition-colors cursor-pointer shrink-0"
          >
            ✕ Clear
          </button>
        )}
      </div>

      <select
        value={isPreset ? safeValue : ''}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
        className={selectClassName}
      >
        <option value="">-- Quick Pick Road / City (or type below) --</option>
        {PRESET_LOCALITIES.map((loc) => (
          <option key={loc} value={loc}>
            {loc}
          </option>
        ))}
      </select>

      <input
        type="text"
        required={required}
        value={safeValue}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClassName}
      />
    </div>
  );
}
