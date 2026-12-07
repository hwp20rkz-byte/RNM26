import { ReactNode, useEffect, useState } from "react";
import { parseNum } from "../core/format";
import { IconAlert, IconCheck, IconClose, IconInfo, IconX } from "./icons";

export function NumField(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  hint?: string;
  step?: number;
}) {
  const [text, setText] = useState(fmtInput(props.value));
  useEffect(() => {
    if (parseNum(text) !== props.value) setText(fmtInput(props.value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.value]);
  return (
    <label className="field">
      <span>
        {props.label}
        {props.suffix ? `, ${props.suffix}` : ""}
      </span>
      <input
        inputMode="decimal"
        value={text}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d.,\-\s]/g, "");
          setText(t);
          props.onChange(parseNum(t));
        }}
      />
      {props.hint && <p className="hint">{props.hint}</p>}
    </label>
  );
}

function fmtInput(v: number): string {
  if (!Number.isFinite(v)) return "";
  return String(Math.round(v * 10000) / 10000).replace(".", ",");
}

export function TextField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  type?: string;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      {props.multiline ? (
        <textarea value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)} />
      ) : (
        <input
          type={props.type ?? "text"}
          value={props.value}
          placeholder={props.placeholder}
          onChange={(e) => props.onChange(e.target.value)}
          autoCapitalize="off"
        />
      )}
      {props.hint && <p className="hint">{props.hint}</p>}
    </label>
  );
}

export function SelectField<T extends string>(props: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(e.target.value as T)}>
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {props.hint && <p className="hint">{props.hint}</p>}
    </label>
  );
}

export function Switch(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <div>
      <label className="switch">
        <span>{props.label}</span>
        <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      </label>
      {props.hint && <p className="hint">{props.hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>(props: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={props.label}>
      {props.options.map((o) => (
        <button key={o.value} type="button" aria-pressed={props.value === o.value} onClick={() => props.onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export type Status = "good" | "warning" | "critical" | "info";

export function StatusBadge({ status, children }: { status: Status; children: ReactNode }) {
  const Icon = status === "good" ? IconCheck : status === "warning" ? IconAlert : status === "critical" ? IconX : IconInfo;
  return (
    <span className={`badge ${status}`}>
      <Icon />
      {children}
    </span>
  );
}

export function Callout({ status, children }: { status: Status; children: ReactNode }) {
  const Icon = status === "good" ? IconCheck : status === "warning" ? IconAlert : status === "critical" ? IconX : IconInfo;
  return (
    <div className={`callout ${status}`} role={status === "critical" ? "alert" : undefined}>
      <Icon />
      <div>{children}</div>
    </div>
  );
}

export function Kpi({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {sub && <div className="small muted">{sub}</div>}
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Busy({ text }: { text: string }) {
  return (
    <div className="progress" aria-live="polite">
      <span className="spinner" /> {text}
    </div>
  );
}

export function marginStatus(margin: number, target: number): { status: Status; label: string } {
  if (margin < 0) return { status: "critical", label: "Убыток" };
  if (margin < target) return { status: "warning", label: "Ниже цели" };
  return { status: "good", label: "Прибыльно" };
}
