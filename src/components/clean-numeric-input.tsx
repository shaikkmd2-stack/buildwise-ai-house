import React from "react";
import { Minus, Plus } from "lucide-react";

export interface CleanNumericInputProps {
  id?: string;
  value: string | number | undefined;
  onChange: (val: string) => void;
  min?: number;
  max?: number;
  step?: number | string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  autoSelectOnFocus?: boolean;
  allowEmpty?: boolean;
  /** Optional unit suffix shown inside the field (e.g. "sq.ft") */
  unit?: string;
  /** Optional validation message shown under the field */
  error?: string | undefined;
}

/**
 * Clean numeric input that eliminates string concatenation bugs:
 * 1. Automatically selects all text on focus so typing replaces the existing number.
 * 2. Strips accidental leading zeros (e.g. typing '2' when '0' is present produces '2', not '02').
 * 3. Never forces a default fallback on blank inputs while the user is actively typing or clearing.
 */
export function CleanNumericInput({
  id,
  value,
  onChange,
  min = 0,
  max,
  step = "any",
  placeholder = "0",
  className = "",
  disabled = false,
  autoSelectOnFocus = true,
  unit,
  error,
}: CleanNumericInputProps) {
  const baseClass =
    className ||
    "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-semibold tabular-nums outline-none focus:border-ring focus:ring-1 focus:ring-ring";
  const strVal = value === undefined || value === null ? "" : String(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;
    // Strip leading zeros if followed by other digits (e.g. "02" -> "2")
    if (/^0\d+$/.test(raw)) {
      raw = raw.replace(/^0+/, "");
      if (raw === "") raw = "0";
    }
    onChange(raw);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (autoSelectOnFocus) {
      e.target.select();
    }
  };

  const field = (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      value={strVal}
      disabled={disabled}
      onChange={handleChange}
      onFocus={handleFocus}
      className={unit ? `${baseClass} pr-14` : baseClass}
    />
  );

  if (!unit && !error) return field;

  return (
    <div>
      <div className="relative">
        {field}
        {unit ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] font-semibold text-muted-foreground">
            {unit}
          </span>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-[11px] font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

export interface CleanStepperProps {
  id?: string;
  value: string | number;
  onChange: (val: string) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  inputClassName?: string;
  buttonClassName?: string;
  disabled?: boolean;
}

export function CleanStepper({
  id,
  value,
  onChange,
  min = 0,
  max = 99,
  step = 1,
  placeholder = "0",
  inputClassName = "w-14 rounded-md border border-input bg-background py-1 text-center text-xs font-bold tabular-nums outline-none focus:border-ring focus:ring-1 focus:ring-ring",
  buttonClassName = "flex size-7 items-center justify-center rounded-md border border-border bg-background hover:bg-secondary text-foreground transition-colors disabled:opacity-40",
  disabled = false,
}: CleanStepperProps) {
  const numVal = value === "" || value === undefined || value === null ? 0 : Number(value);
  const safeNum = Number.isFinite(numVal) ? numVal : 0;

  const handleIncrement = () => {
    const next = Math.min(max, safeNum + step);
    onChange(String(next));
  };

  const handleDecrement = () => {
    const next = Math.max(min, safeNum - step);
    onChange(String(next));
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleDecrement}
        disabled={disabled || safeNum <= min}
        className={buttonClassName}
        title="Decrease"
      >
        <Minus className="size-3" />
      </button>

      <CleanNumericInput
        id={id}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        placeholder={placeholder}
        disabled={disabled}
        className={inputClassName}
      />

      <button
        type="button"
        onClick={handleIncrement}
        disabled={disabled || safeNum >= max}
        className={buttonClassName}
        title="Increase"
      >
        <Plus className="size-3" />
      </button>
    </div>
  );
}
