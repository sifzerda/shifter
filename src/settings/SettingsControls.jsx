// src/settings/SettingsControls.jsx

import { useId, useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";

export const inputClass = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm";

export function Field({ label, children, description }) {
  return <label className="block space-y-2 text-sm">
    <span>{label}</span>
    {children}
    {description && <p className="text-xs text-zinc-500">{description}</p>}
  </label>;
}

export function SelectField({ label, value, options, onChange, description, disabled }) {
  return <Field label={label} description={description}>
    <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}
      className={`${inputClass} disabled:opacity-40`}>
      {options.map((option) => {
        const [key, text] = Array.isArray(option) ? option : [option, option];
        return <option key={key} value={key}>{text}</option>;
      })}
    </select>
  </Field>;
}

export function NumberField({ label, value, onChange, ...props }) {
  return <Field label={label}>
    <input {...props} type="number" value={value} onChange={(event) => onChange(event.target.value)} className={inputClass} />
  </Field>;
}

export function Checkbox({ label, checked, onChange }) {
  return <label className="flex items-center gap-3 text-sm">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 accent-blue-500 on hover:accent-cyan-500" />
    {label}
  </label>;
}

export function RangeField({ label, value, onChange, suffix = "", description, Icon, ...props }) {
  const id = useId();
  return <div className="space-y-2">
    <div className="flex items-center gap-2 text-sm">
      {Icon && <Icon size={18} />}
      <label htmlFor={id} className="flex-1">{label}</label>
      <span className="text-blue-500">{value}{suffix}</span>
    </div>
    <input {...props} id={id} type="range" value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-blue-500 on hover:accent-cyan-500" />
    {description && <p className="text-xs text-zinc-500">{description}</p>}
  </div>;
}

export function ResetButton({ onClick }) {
  return <button type="button" onClick={onClick} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
    <RotateCcw size={15} /> Reset defaults
  </button>;
}

export function SettingsPanel({ title, disabled, reset, children }) {
  const [expanded, setExpanded] = useState(true);
  return <section className="overflow-hidden rounded-xl border border-border bg-panel">
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="flex w-full items-center gap-3 p-4">
      <SlidersHorizontal size={20} className="text-blue-500" />
      <span className="flex-1 text-left font-semibold">{title}</span>
      <ChevronDown size={18} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
    </button>
    {expanded && <fieldset disabled={disabled} className="space-y-6 border-t border-border p-5 disabled:opacity-60">
      {children}
      <ResetButton onClick={reset} />
    </fieldset>}
  </section>;
}
